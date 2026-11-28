// Runs inside the Topdesk tab (content-script world), injected on demand by the popup.
// Reads the open ticket via the Topdesk REST API using the user's own session.
// Read-only: only GET requests, never changes anything in Topdesk.

/* exported tdExportTicket */
async function tdExportTicket(opts = {}) {
  const options = {
    includeInternal: false, // include entries marked invisible for the caller
    maskSecrets: true,     // replace "Wachtwoord: xyz" etc. with a placeholder
    newestFirst: false,    // order of the progress trail
    includeAttachments: true,
    shortenLinks: true,    // drop long (tracking) URLs, keep link text + domain
    ...opts,
  };

  const NUMBER_RE = /\b([A-Z]{1,2}\d{4} \d{3,5})\b/;

  // ---------- find the ticket number ----------
  function findNumber() {
    const fromTitle = document.title.match(NUMBER_RE);
    if (fromTitle) return fromTitle[1];
    // Fall back to visible text nodes that consist of just a ticket number.
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = walker.currentNode.nodeValue.trim();
      const el = walker.currentNode.parentElement;
      if (el && el.offsetParent !== null && /^[A-Z]{1,2}\d{4} \d{3,5}$/.test(text)) {
        return text;
      }
    }
    return null;
  }

  // ---------- API helpers ----------
  async function getJson(path) {
    const res = await fetch(path, { credentials: 'include', headers: { Accept: 'application/json' } });
    if (res.status === 204 || res.status === 404) return null;
    if (!res.ok) throw new Error(`Topdesk API ${res.status} op ${path.split('?')[0]}`);
    return res.json();
  }

  // Incidents: plain array, paged with start/page_size (206 = more pages).
  async function getIncidentTrail(id) {
    const all = [];
    for (let start = 0; start < 1000; start += 100) {
      const page = await getJson(`/tas/api/incidents/id/${id}/progresstrail?start=${start}&page_size=100`);
      if (!Array.isArray(page) || page.length === 0) break;
      all.push(...page);
      if (page.length < 100) break;
    }
    return all;
  }

  // Changes: { results, next } with pageSize.
  async function getPagedResults(path) {
    const all = [];
    let url = path;
    for (let i = 0; url && i < 20; i++) {
      const page = await getJson(url);
      if (!page) break;
      all.push(...(page.results || []));
      url = page.next || null;
    }
    return all;
  }

  // ---------- formatting helpers ----------
  const name = (o) => (o && (o.dynamicName || o.name)) || '';
  // "Geldrop, Willem van" -> "Willem van Geldrop". Only for people, not groups or categories.
  const person = (o) => {
    const n = name(o);
    const m = n.match(/^([^,]+),\s*(.+)$/);
    return m ? `${m[2]} ${m[1]}` : n;
  };
  // Strip Markdown markers from captions so they can't break the surrounding italics.
  const plain = (t) => String(t).replace(/\*/g, '').trim();
  const fmtDate = (s) => {
    if (!s) return '';
    const d = new Date(s);
    if (isNaN(d)) return s;
    return d.toLocaleString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  function maskSecrets(text) {
    if (!options.maskSecrets || !text) return text;
    return text.replace(
      /((?:wachtwoord|password|wachtw|ww|pincode|pin)\s*[:=]\s*)(\S+)/gi,
      '$1[verwijderd]'
    );
  }

  // Outlook "Safe Links" wrap every URL in a long redirect; show the real target instead.
  function unwrapSafeLink(href) {
    try {
      const u = new URL(href);
      if (/safelinks\.protection\.outlook\.com$/i.test(u.hostname) && u.searchParams.get('url')) {
        return u.searchParams.get('url');
      }
    } catch (e) { /* relative or invalid URL: keep as is */ }
    return href;
  }

  // Minimal HTML -> Markdown for Topdesk memo fields (br, b, i, u, a, lists, p).
  function htmlToMarkdown(html) {
    if (!html) return '';
    const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
    function walk(node, ctx) {
      if (node.nodeType === Node.TEXT_NODE) return node.nodeValue.replace(/\s+/g, ' ');
      if (node.nodeType !== Node.ELEMENT_NODE) return '';
      const kids = (c = ctx) => [...node.childNodes].map((n) => walk(n, c)).join('');
      const lead = (s) => (/^\s/.test(s) ? ' ' : '');
      const trail = (s) => (/\s$/.test(s) ? ' ' : '');
      switch (node.tagName) {
        case 'BR': return '\n';
        case 'P': case 'DIV': return `\n${kids()}\n`;
        // Spaces just inside <b>/<em> ("<b>ip 1.2.3.4 </b>inloggen") must move outside the
        // markers, not disappear, or words get glued together.
        case 'B': case 'STRONG': {
          const raw = kids();
          const t = raw.trim();
          return t ? `${lead(raw)}**${t}**${trail(raw)}` : raw;
        }
        case 'I': case 'EM': {
          const raw = kids();
          const t = raw.trim();
          if (!t) return raw;
          // Long italic passages in Topdesk are almost always quotes of earlier text:
          // render them as a block quote on their own lines.
          if (t.length > 80 || t.includes('\n')) {
            return `\n\n${t.split('\n').map((l) => `> ${l.trim()}`).join('\n')}\n\n`;
          }
          return `${lead(raw)}*${t}*${trail(raw)}`;
        }
        case 'U': return kids();
        case 'STYLE': case 'SCRIPT': case 'HEAD': return '';
        case 'A': {
          const href = unwrapSafeLink(node.getAttribute('href') || '');
          const t = kids().trim();
          // Long URLs are usually tracking links with tokens in them: keep text + domain only.
          if (options.shortenLinks && href.length > 120) {
            let host = '';
            try { host = new URL(href).hostname; } catch (e) { /* ignore */ }
            return t ? `${t}${host ? ` (${host})` : ''}` : host;
          }
          return href && href !== t ? `[${t}](${href})` : t || href;
        }
        case 'UL': case 'OL': {
          let i = 0;
          return '\n' + [...node.children].filter((c) => c.tagName === 'LI')
            .map((li) => `${node.tagName === 'OL' ? `${++i}.` : '-'} ${walk(li, ctx).trim()}`)
            .join('\n') + '\n';
        }
        case 'IMG': return '[afbeelding]';
        default: return kids();
      }
    }
    return walk(doc.body.firstChild, {})
      .replace(/ {2,}/g, ' ')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n[ \t]+/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  // Deep links as Topdesk itself builds them. I = incident (melding), W = change (wijziging).
  function lookupLink(number) {
    const value = number.replace(/ /g, '+');
    return number.startsWith('W')
      ? `${location.origin}/tas/secure/newchange?action=lookup&lookup=number&lookupValue=${value}`
      : `${location.origin}/tas/secure/incident?action=lookup&lookup=naam&lookupValue=${value}`;
  }

  // Topdesk stores ticket references as plain text and only links them on screen; do the same.
  // Existing Markdown links are left alone.
  function linkTickets(md) {
    return md.split(/(\[[^\]]*\]\([^)]*\))/).map((part, i) => (i % 2
      ? part
      : part.replace(/\b([IW]\d{4} \d{3,5})\b/g, (n) => `[${n}](${lookupLink(n)})`))).join('');
  }

  const entryText = (e) => linkTickets(maskSecrets(e.memoText ? htmlToMarkdown(e.memoText) : (e.plainText || '').trim()));

  // Request forms come in as "Label\n- value" pairs with "-" for empty fields. Turn them into
  // bold labels with the value below, and leave out empty fields. Free text is left alone.
  function tidyForm(text) {
    const lines = text.split('\n');
    const isLabel = (i) => lines[i] && lines[i].trim() && !/^-(\s|$)/.test(lines[i]) &&
      i + 1 < lines.length && /^-(\s|$)/.test(lines[i + 1]);
    let pairs = 0;
    for (let i = 0; i < lines.length; i++) if (isLabel(i)) pairs++;
    if (pairs < 2) return text;
    const out = [];
    for (let i = 0; i < lines.length; i++) {
      if (!isLabel(i)) { out.push(lines[i]); continue; }
      const label = lines[i].trim();
      const value = [];
      let j = i + 1;
      // The value runs until the next blank line or the next label.
      while (j < lines.length && lines[j].trim() && !isLabel(j)) {
        value.push(lines[j].replace(/^-\s?/, '').trim());
        j++;
      }
      i = j - 1;
      const v = value.filter(Boolean);
      if (!v.length) continue; // empty field ("-")
      out.push(`**${label}**`, ...v.map((l, k) => (k < v.length - 1 ? `${l}  ` : l)), '');
    }
    return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  function table(rows) {
    const filled = rows.filter(([, v]) => v);
    if (!filled.length) return '';
    return ['| Veld | Waarde |', '| --- | --- |',
      ...filled.map(([k, v]) => `| ${k} | ${String(v).replace(/\|/g, '\\|').replace(/\n/g, ' ')} |`)].join('\n');
  }

  function trailSection(entries) {
    let list = entries.filter((e) => options.includeInternal || !e.invisibleForCaller);
    if (!options.includeAttachments) list = list.filter((e) => e.type !== 'attachment');
    // Skip entries without any content (e.g. empty memo from an automatic import).
    list = list.filter((e) => e.type === 'attachment' || e.type === 'email' || entryText(e));
    list.sort((a, b) => new Date(a.entryDate || a.creationDate) - new Date(b.entryDate || b.creationDate));
    if (options.newestFirst) list.reverse();
    if (!list.length) return '';

    // Group consecutive entries by the same person within 2 minutes (e.g. a note plus its
    // attachment) under one header.
    const whoOf = (e) => person(e.operator) || person(e.person) || name(e.sender) || '';
    const timeOf = (e) => new Date(e.entryDate || e.creationDate).getTime();
    const groups = [];
    for (const e of list) {
      const last = groups[groups.length - 1];
      if (last && last.who === whoOf(e) && last.internal === !!e.invisibleForCaller &&
          Math.abs(timeOf(e) - last.time) <= 2 * 60 * 1000) {
        last.entries.push(e);
      } else {
        groups.push({ who: whoOf(e), internal: !!e.invisibleForCaller, time: timeOf(e),
          when: fmtDate(e.entryDate || e.creationDate), entries: [e] });
      }
    }

    const parts = groups.map((g) => {
      // Date + person in bold italics: ***24 augustus 2026, 13:48 · Sem de Kort***
      const header = `***${[g.when, g.who, g.internal ? 'intern' : ''].filter(Boolean).join(' · ')}***`;
      // Text first, attachments last within a group.
      const texts = g.entries.filter((e) => e.type !== 'attachment').map((e) => {
        // Email and attachment captions are italic; the renderer also shows them a bit smaller.
        const label = e.type === 'email' ? `*✉️ E-mail${e.title ? `: ${plain(e.title)}` : ''}*\n\n` : '';
        return `${label}${entryText(e)}`.trim();
      });
      const files = g.entries.filter((e) => e.type === 'attachment')
        .map((e) => `*📎 ${plain(e.fileName || 'bijlage')}*`);
      return [header, ...texts, files.join('\n')].filter(Boolean).join('\n\n');
    });
    // Divider between blocks, like the Topdesk progress trail itself.
    return `## Voortgang\n\n${parts.join('\n\n---\n\n')}`;
  }


  // ---------- incidents ----------
  async function exportIncident(inc) {
    const trail = await getIncidentTrail(inc.id);
    // Incidents keep request/action as long text with its own history; the trail holds the same
    // entries split up, so prefer the trail and only fall back to the raw request text.
    const header = [
      `# ${inc.number}: ${inc.briefDescription || ''}`.trim(),
      '',
      table([
        ['Type', 'Melding'],
        ['Aanmelder', person(inc.caller)],
        ['Vestiging', name(inc.callerBranch)],
        ['Categorie', [name(inc.category), name(inc.subcategory)].filter(Boolean).join(' / ')],
        ['Behandelaarsgroep', name(inc.operatorGroup)],
        ['Behandelaar', person(inc.operator)],
        ['Status', name(inc.processingStatus)],
        ['Prioriteit', name(inc.priority)],
        ['Aangemeld', fmtDate(inc.callDate)],
        ['Streefdatum', fmtDate(inc.targetDate)],
        ['Afgemeld', inc.completed ? fmtDate(inc.completedDate) : ''],
      ]),
    ];
    const body = trail.length
      ? trailSection(trail)
      : `## Verzoek\n\n${maskSecrets((inc.request || '').trim())}`;
    return { number: inc.number, title: inc.briefDescription, markdown: [...header, '', body].join('\n') };
  }

  // ---------- changes ----------
  async function exportChange(ch) {
    const [requests, trail] = await Promise.all([
      getPagedResults(`/tas/api/operatorChanges/${ch.id}/requests`),
      getPagedResults(`/tas/api/operatorChanges/${ch.id}/progresstrail?pageSize=100`),
    ]);
    const s = ch.simple || {};
    const header = [
      `# ${ch.number}: ${ch.briefDescription || ''}`.trim(),
      '',
      table([
        ['Type', ch.changeType === 'extensive' ? 'Uitgebreide wijziging' : 'Eenvoudige wijziging'],
        ['Aanvrager', person(ch.requester)],
        ['Coördinator', person(ch.coordinator)],
        ['Uitvoerder', person(s.assignee)],
        ['Categorie', [name(ch.category), name(ch.subcategory)].filter(Boolean).join(' / ')],
        ['Status', name(ch.status)],
        ['Impact', name(ch.impact)],
        ['Aangevraagd', fmtDate(ch.requestDate)],
        ['Geplande implementatie', fmtDate(s.plannedImplementationDate)],
        ['Gesloten', fmtDate(s.closedDate)],
      ]),
    ];
    const req = requests.map(entryText).map(tidyForm).filter(Boolean).join('\n\n---\n\n');
    const sections = [];
    if (req) sections.push(`## Aanvraag\n\n${req}`);
    const t = trailSection(trail);
    if (t) sections.push(t);
    return { number: ch.number, title: ch.briefDescription, markdown: [...header, '', ...sections].join('\n\n').replace(/\n{3,}/g, '\n\n') };
  }

  // ---------- main ----------
  const number = options.number || findNumber();
  if (!number) {
    return { error: 'Geen ticketnummer gevonden. Open een melding of wijziging in Topdesk en probeer opnieuw.' };
  }
  try {
    const enc = encodeURIComponent(number);
    let result = null;
    const inc = await getJson(`/tas/api/incidents/number/${enc}`).catch(() => null);
    if (inc && inc.id) result = await exportIncident(inc);
    if (!result) {
      const ch = await getJson(`/tas/api/operatorChanges/${enc}`).catch(() => null);
      if (ch && ch.id) result = await exportChange(ch);
    }
    if (!result) {
      return { error: `Ticket ${number} niet gevonden via de API. Mogelijk heeft je account geen API-rechten voor dit type.` };
    }
    const link = ` · [${number} openen in Topdesk](${lookupLink(number)}) (alleen met Topdesk-account)`;
    const footer = `\n\n---\n_Geëxporteerd uit Topdesk op ${fmtDate(new Date().toISOString())}${link}_`;
    result.markdown = result.markdown.trim() + footer + '\n';
    return result;
  } catch (e) {
    return { error: String(e.message || e) };
  }
}
