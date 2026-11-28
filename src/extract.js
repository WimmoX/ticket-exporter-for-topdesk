// Runs inside the TOPdesk tab (content-script world), injected on demand by the popup.
// Reads the open ticket via the TOPdesk REST API using the user's own session.
// Read-only: only GET requests, never changes anything in TOPdesk.

/* exported tdExportTicket */
async function tdExportTicket(opts = {}) {
  const options = {
    hideInternal: false,   // leave out entries marked invisible for the caller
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
    if (!res.ok) throw new Error(`TOPdesk API ${res.status} op ${path.split('?')[0]}`);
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
  const fmtDate = (s) => {
    if (!s) return '';
    const d = new Date(s);
    if (isNaN(d)) return s;
    return d.toLocaleString('nl-NL', { dateStyle: 'short', timeStyle: 'short' });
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

  // Minimal HTML -> Markdown for TOPdesk memo fields (br, b, i, u, a, lists, p).
  function htmlToMarkdown(html) {
    if (!html) return '';
    const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
    function walk(node, ctx) {
      if (node.nodeType === Node.TEXT_NODE) return node.nodeValue.replace(/\s+/g, ' ');
      if (node.nodeType !== Node.ELEMENT_NODE) return '';
      const kids = (c = ctx) => [...node.childNodes].map((n) => walk(n, c)).join('');
      switch (node.tagName) {
        case 'BR': return '\n';
        case 'P': case 'DIV': return `\n${kids()}\n`;
        case 'B': case 'STRONG': { const t = kids(); return t.trim() ? `**${t.trim()}**` : t; }
        case 'I': case 'EM': { const t = kids(); return t.trim() ? `*${t.trim()}*` : t; }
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
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  const entryText = (e) => maskSecrets(e.memoText ? htmlToMarkdown(e.memoText) : (e.plainText || '').trim());

  function table(rows) {
    const filled = rows.filter(([, v]) => v);
    if (!filled.length) return '';
    return ['| Veld | Waarde |', '| --- | --- |',
      ...filled.map(([k, v]) => `| ${k} | ${String(v).replace(/\|/g, '\\|').replace(/\n/g, ' ')} |`)].join('\n');
  }

  function trailSection(entries) {
    let list = entries.filter((e) => !(options.hideInternal && e.invisibleForCaller));
    if (!options.includeAttachments) list = list.filter((e) => e.type !== 'attachment');
    // Skip entries without any content (e.g. empty memo from an automatic import).
    list = list.filter((e) => e.type === 'attachment' || e.type === 'email' || entryText(e));
    list.sort((a, b) => new Date(a.entryDate || a.creationDate) - new Date(b.entryDate || b.creationDate));
    if (options.newestFirst) list.reverse();
    if (!list.length) return '';
    const parts = list.map((e) => {
      const who = name(e.operator) || name(e.person) || name(e.sender) || '';
      const when = fmtDate(e.entryDate || e.creationDate);
      const internal = e.invisibleForCaller ? ' · _intern_' : '';
      if (e.type === 'attachment') {
        return `### ${when}${who ? ` — ${who}` : ''}${internal}\n\n📎 Bijlage: ${e.fileName || 'bestand'}`;
      }
      const label = e.type === 'email' ? `✉️ E-mail${e.title ? `: ${e.title}` : ''}\n\n` : '';
      return `### ${when}${who ? ` — ${who}` : ''}${internal}\n\n${label}${entryText(e)}`;
    });
    return `## Voortgang\n\n${parts.join('\n\n')}`;
  }

  function lookupLink(number) {
    return `${location.origin}/tas/secure/incident?action=lookup&lookup=naam&lookupValue=${encodeURIComponent(number)}`;
  }

  // ---------- incidents ----------
  async function exportIncident(inc) {
    const trail = await getIncidentTrail(inc.id);
    // Incidents keep request/action as long text with its own history; the trail holds the same
    // entries split up, so prefer the trail and only fall back to the raw request text.
    const header = [
      `# ${inc.number} — ${inc.briefDescription || ''}`.trim(),
      '',
      table([
        ['Type', 'Melding'],
        ['Aanmelder', name(inc.caller)],
        ['Vestiging', name(inc.callerBranch)],
        ['Categorie', [name(inc.category), name(inc.subcategory)].filter(Boolean).join(' / ')],
        ['Behandelaarsgroep', name(inc.operatorGroup)],
        ['Behandelaar', name(inc.operator)],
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
      `# ${ch.number} — ${ch.briefDescription || ''}`.trim(),
      '',
      table([
        ['Type', ch.changeType === 'extensive' ? 'Uitgebreide wijziging' : 'Eenvoudige wijziging'],
        ['Aanvrager', name(ch.requester)],
        ['Coördinator', name(ch.coordinator)],
        ['Uitvoerder', name(s.assignee)],
        ['Categorie', [name(ch.category), name(ch.subcategory)].filter(Boolean).join(' / ')],
        ['Status', name(ch.status)],
        ['Impact', name(ch.impact)],
        ['Aangevraagd', fmtDate(ch.requestDate)],
        ['Geplande implementatie', fmtDate(s.plannedImplementationDate)],
        ['Gesloten', fmtDate(s.closedDate)],
      ]),
    ];
    const req = requests.map(entryText).filter(Boolean).join('\n\n---\n\n');
    const sections = [];
    if (req) sections.push(`## Aanvraag\n\n${req}`);
    const t = trailSection(trail);
    if (t) sections.push(t);
    return { number: ch.number, title: ch.briefDescription, markdown: [...header, '', ...sections].join('\n\n').replace(/\n{3,}/g, '\n\n') };
  }

  // ---------- main ----------
  const number = options.number || findNumber();
  if (!number) {
    return { error: 'Geen ticketnummer gevonden. Open een melding of wijziging in TOPdesk en probeer opnieuw.' };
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
    // Deep link only verified for incidents; changes just mention the number.
    const link = inc && inc.id ? ` · [${number} openen in TOPdesk](${lookupLink(number)}) (alleen met TOPdesk-account)` : '';
    const footer = `\n\n---\n_Geëxporteerd uit TOPdesk op ${fmtDate(new Date().toISOString())}${link}_`;
    result.markdown = result.markdown.trim() + footer + '\n';
    return result;
  } catch (e) {
    return { error: String(e.message || e) };
  }
}
