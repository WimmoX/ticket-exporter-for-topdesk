// Run: node test/link-tickets.test.js
// lookupLink/linkTickets live inside tdExportTicket (they run in the page), so pull them out of extract.js.
const assert = require('assert');
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/../src/extract.js', 'utf8');
const grab = (name) => src.match(new RegExp(`function ${name}\\(\\w+\\) \\{[\\s\\S]*?\\n  \\}\\n`))[0];
const location = { origin: 'https://topdesk.example.nl' };
const linkTickets = new Function('location', `${grab('lookupLink')}${grab('linkTickets')}; return linkTickets;`)(location);

const out = linkTickets('alleen vanaf ip 1.2.3.4 inloggen (conform W2510 018 en I2512 4255)');
console.log(out);
assert(out.includes('[W2510 018](https://topdesk.example.nl/tas/secure/newchange?action=lookup&lookup=number&lookupValue=W2510+018)'), 'change link');
assert(out.includes('[I2512 4255](https://topdesk.example.nl/tas/secure/incident?action=lookup&lookup=naam&lookupValue=I2512+4255)'), 'incident link');
const existing = 'zie [W2510 018](https://x.nl/a) en verder';
assert.strictEqual(linkTickets(existing), existing, 'existing links untouched');
assert.strictEqual(linkTickets('postcode 1234 567 en X2510 018'), 'postcode 1234 567 en X2510 018', 'only I and W');
console.log('alle tests geslaagd');
