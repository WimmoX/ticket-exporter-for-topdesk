// Run: node test/md-render.test.js
const assert = require('assert');
const { markdownToHtml } = require('../src/md-render.js');

const md = `# W2611 025: Met SSO <inloggen>

| Veld | Waarde |
| --- | --- |
| Type | Eenvoudige wijziging |
| Pipe | a \\| b |

## Aanvraag

Gewenste implementatiedatum
- 16 november 2026

Lijst:

- een **vet** item
- twee [link](https://example.com)

***24 augustus 2026, 13:48 · Sem de Kort · intern***

*✉️ E-mail: W2606 050 - Leveranciersaccount*

*📎 Rollen_overzicht_v2.xlsx*

Gewone tekst
Risico: *laag*
[stout](javascript:alert(1))

---
_Geëxporteerd uit Topdesk_

Willem schreef:

> De documentatie is inmiddels binnen.
> Ik heb om uitleg gevraagd.

Wil je de wijziging updaten? Zie *dit*en dat.
Link naar DPIA: https://docs.google.com/spreadsheets/d/1iZ6jcfYph0sq5C1ABlO7RwVrqgl9lLVhsXaziAvlVZw/edit?gid=0#gid=0.`;

const html = markdownToHtml(md);
console.log(html, '\n');
assert(html.includes('<h1>W2611 025: Met SSO &lt;inloggen&gt;</h1>'), 'h1 + escaping');
assert(html.includes('<th') && html.includes('>Eenvoudige wijziging</td>'), 'table');
assert(html.includes('>a | b</td>'), 'escaped pipe in cell');
assert(html.includes('<p>Gewenste implementatiedatum<br>- 16 november 2026</p>'), 'dash after text stays a line');
assert(html.includes('<ul><li>een <strong>vet</strong> item</li><li>twee <a href="https://example.com">link</a></li></ul>'), 'list, bold, link');
assert(html.includes('<em>laag</em>'), 'italics');
assert(!html.includes('javascript:') && html.includes('<p>Gewone tekst<br>Risico: <em>laag</em><br>stout</p>'), 'no javascript links, no stray paren');
assert(html.includes('<hr style="border:none;border-top:1px solid #ddd'), 'light grey divider');
assert(html.includes('<blockquote') && html.includes('De documentatie is inmiddels binnen.<br>Ik heb om uitleg gevraagd.</blockquote>'), 'blockquote');
assert(html.includes('<em>dit</em>en'), 'italic directly followed by a word');
assert(html.includes('<a href="https://docs.google.com/spreadsheets/d/1iZ6jcfYph0sq5C1ABlO7RwVrqgl9lLVhsXaziAvlVZw/edit?gid=0#gid=0">docs.google.com/…</a>.'), 'bare url autolinked, shortened, trailing dot outside');
assert(html.includes('<em><strong>24 augustus 2026, 13:48 · Sem de Kort · intern</strong></em>'), 'header bold italic');
assert(html.includes('<p style="font-size:0.85em"><em>✉️ E-mail: W2606 050 - Leveranciersaccount</em></p>'), 'email caption small italic');
assert(html.includes('<p style="font-size:0.85em"><em>📎 Rollen_overzicht_v2.xlsx</em></p>'), 'attachment caption small italic');
assert(!html.includes('—'), 'no em-dashes');
console.log('alle tests geslaagd');
