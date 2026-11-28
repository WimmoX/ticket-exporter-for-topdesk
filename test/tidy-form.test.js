// Run: node test/tidy-form.test.js
// tidyForm lives inside tdExportTicket (it runs in the page), so pull its source out of extract.js.
const assert = require('assert');
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/../src/extract.js', 'utf8');
const fn = src.match(/function tidyForm\(text\) \{[\s\S]*?\n  \}\n/)[0];
const tidyForm = new Function(`${fn}; return tidyForm;`)();

const form = `Aanvraag namens (wordt meegenomen in de mailcommunicatie)
-

Gewenste implementatiedatum
- 26 juni 2026 0:00

Reden wijziging
- Op verzoek van leverancier: graag een account.

Details wijzigingverzoek
- Zie W2510 018 Implementatie.

Een account met 2FA.

Doorlooptijd
-

Meer informatie
- Nee`;

const out = tidyForm(form);
console.log(out, '\n');
assert(!out.includes('Aanvraag namens'), 'empty field dropped');
assert(!out.includes('Doorlooptijd'), 'empty field dropped');
assert(out.includes('**Gewenste implementatiedatum**\n26 juni 2026 0:00'), 'label bold, value below without dash');
assert(out.includes('Een account met 2FA.'), 'free text kept');
assert(out.includes('**Meer informatie**\nNee'), 'last field');
const free = 'Gewoon een stuk tekst.\n- met een lijstje\n- nog een punt';
assert.strictEqual(tidyForm(free), free, 'plain text with one list is left alone');
console.log('alle tests geslaagd');
