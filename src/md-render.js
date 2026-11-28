// Renders the Markdown produced by extract.js to simple HTML, only for the clipboard
// (so Gmail/Google Docs paste it with formatting). Markdown stays the single source:
// this supports exactly the subset extract.js emits, not general Markdown.

/* exported markdownToHtml */
function markdownToHtml(md) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // Show long bare URLs as "host/…" so they don't run over several lines.
  function shortUrl(url) {
    try {
      const u = new URL(url.replace(/&amp;/g, '&'));
      const path = u.pathname === '/' ? '' : u.pathname;
      const full = u.hostname + path;
      return full.length > 50 ? `${u.hostname}/…` : full;
    } catch (e) { return url; }
  }

  function inline(text) {
    let s = esc(text);
    // Links become placeholders first, so the bare-URL pass below doesn't touch them.
    const links = [];
    const keep = (html) => `\u0000${links.push(html) - 1}\u0000`;
    // href may contain one level of parentheses (e.g. Wikipedia URLs).
    s = s.replace(/\[([^\]]*)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/g, (m, t, href) =>
      /^https?:/i.test(href) ? keep(`<a href="${href}">${t || href}</a>`) : t);
    s = s.replace(/https?:\/\/[^\s<>"\u0000]+[^\s<>"\u0000.,;:!?)]/g, (url) =>
      keep(`<a href="${url}">${shortUrl(url)}</a>`));
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*\w])\*([^*\s][^*\n]*?)\*/g, '$1<em>$2</em>');
    s = s.replace(/(^|[^\w])_([^_\n]+)_(?!\w)/g, '$1<em>$2</em>');
    s = s.replace(/\\\|/g, '|');
    return s.replace(/\u0000(\d+)\u0000/g, (m, i) => links[i]);
  }

  const cells = (row) => row.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split(/(?<!\\)\|/).map((c) => c.trim());

  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let para = [];
  const flush = () => {
    if (!para.length) return;
    // Captions (email subject, attachment names) are shown slightly smaller.
    const caption = /^[*_]?(✉️|📎)/.test(para[0]);
    out.push(`<p${caption ? ' style="font-size:0.85em"' : ''}>${para.map(inline).join('<br>')}</p>`);
    para = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) { flush(); out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); continue; }

    if (/^---+\s*$/.test(line)) {
      flush();
      out.push('<hr style="border:none;border-top:1px solid #ddd;margin:12px 0">');
      continue;
    }

    if (/^>\s?/.test(line)) {
      flush();
      const quoted = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) quoted.push(lines[i++].replace(/^>\s?/, ''));
      i--;
      out.push('<blockquote style="margin:0 0 0 4px;padding-left:10px;border-left:3px solid #ccc;color:#555">' +
        `${quoted.map(inline).join('<br>')}</blockquote>`);
      continue;
    }

    // Table: header row followed by a | --- | separator row.
    if (/^\s*\|/.test(line) && i + 1 < lines.length && /^\s*\|\s*:?-{3,}/.test(lines[i + 1])) {
      flush();
      const head = cells(line);
      const rows = [];
      i += 2;
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(cells(lines[i++]));
      i--;
      // No wrapping inside cells: Google Docs otherwise squeezes the columns and breaks words
      // halfway ("Behandelaarsgroe-p"). Explicit widths are what Docs actually honours on paste.
      const base = 'border:1px solid #ccc;padding:4px 8px;text-align:left;vertical-align:top;white-space:nowrap';
      const widths = head.length === 2 ? [170, 300] : head.map(() => null);
      const cell = (tag, c, k) => {
        const w = widths[k] ? ` width="${widths[k]}"` : '';
        const ws = widths[k] ? `width:${widths[k]}px;` : '';
        return `<${tag}${w} style="${ws}${base}">${inline(c)}</${tag}>`;
      };
      out.push(
        '<table style="border-collapse:collapse">' +
        `<colgroup>${widths.map((w) => (w ? `<col width="${w}">` : '<col>')).join('')}</colgroup>` +
        `<thead><tr>${head.map((c, k) => cell('th', c, k)).join('')}</tr></thead>` +
        `<tbody>${rows.map((r) => `<tr>${r.map((c, k) => cell('td', c, k)).join('')}</tr>`).join('')}</tbody>` +
        '</table>'
      );
      continue;
    }

    // Lists (- item / 1. item) only when every consecutive line is an item.
    const li = line.match(/^(\s*)(-|\d+\.)\s+(.*)$/);
    if (li && para.length === 0) {
      const ordered = li[2] !== '-';
      const items = [];
      while (i < lines.length) {
        const m = lines[i].match(/^(\s*)(-|\d+\.)\s+(.*)$/);
        if (!m || (m[2] !== '-') !== ordered) break;
        items.push(m[3]);
        i++;
      }
      i--;
      flush();
      const tag = ordered ? 'ol' : 'ul';
      out.push(`<${tag}>${items.map((t) => `<li>${inline(t)}</li>`).join('')}</${tag}>`);
      continue;
    }

    if (line.trim() === '') { flush(); continue; }
    para.push(line);
  }
  flush();
  return out.join('\n');
}

if (typeof module !== 'undefined') module.exports = { markdownToHtml };
