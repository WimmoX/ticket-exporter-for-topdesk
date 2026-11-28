# Ticket Exporter for Topdesk

Chrome-extensie die een Topdesk-melding (`I…`) of -wijziging (`W…`) exporteert als nette Markdown. Handig om een gebruiker om een update te vragen, een ticket te delen met iemand zonder Topdesk-account, of de inhoud in een document te zetten.

Topdesk klapt lange tekstvelden in, waardoor kopiëren en plakken niet werkt. Deze extensie haalt de volledige inhoud op via de Topdesk REST API, met je eigen ingelogde sessie.

## Wat het doet

- Herkent het geopende ticket (uit de paginatitel of het zichtbare ticketnummer).
- Haalt kopgegevens, aanvraag en volledige voortgangshistorie (notities, e-mails, bijlagen) op.
- Zet de HTML-opmaak om naar Markdown.
- **Kopiëren** naar het klembord of **downloaden** als `.md`.

### Plakken in Gmail, Google Docs of Word

**Kopiëren** zet twee versies op het klembord: opgemaakte tekst (koppen, tabel, vet) en de Markdown zelf. Gmail, Docs en Word plakken automatisch de opgemaakte versie. Wil je de Markdown, plak dan met ⌘⇧V (Mac) of Ctrl+Shift+V (Windows). De opgemaakte versie wordt gemaakt uit de Markdown ([src/md-render.js](src/md-render.js)), dus er is maar één formaat om te onderhouden.

## Testen

```bash
node test/md-render.test.js
node test/tidy-form.test.js
node test/link-tickets.test.js
```

### Opties

| Optie | Standaard | Wat |
| --- | --- | --- |
| Inclusief interne notities | uit | Neemt ook regels mee die niet zichtbaar zijn voor de aanmelder |
| Wachtwoorden en pincodes maskeren | aan | `Wachtwoord: abc123` wordt `Wachtwoord: [verwijderd]` |
| Lange (tracking)links inkorten | aan | URL's langer dan 120 tekens worden linktekst + domein |
| Bijlagen vermelden | aan | Bestandsnamen van bijlagen (niet de bestanden zelf) |
| Nieuwste eerst | uit | Volgorde van de voortgang |

> ⚠️ Controleer de export altijd voordat je hem met een derde deelt. Het maskeren van wachtwoorden werkt op patronen en vangt niet alles.

## Privacy

- Alleen-lezen: de extensie doet uitsluitend `GET`-verzoeken naar je eigen Topdesk-omgeving.
- Geen data verlaat je browser; er is geen server, geen analytics.
- Gebruikt `activeTab`: de extensie krijgt alleen toegang tot een tab als jij op het icoon klikt. Geen vaste toegang tot websites.
- Opties worden opgeslagen in `chrome.storage.sync`.

## Vereisten

- Een Topdesk-behandelaarsaccount met toegang tot de REST API (`/tas/api/`). Of dat voor jouw account aan staat, bepaalt je Topdesk-beheerder.

## Installeren (ontwikkelversie)

1. Clone deze repo.
2. Ga in Chrome naar `chrome://extensions` en zet **Ontwikkelaarsmodus** aan.
3. Klik **Uitgepakte extensie laden** en kies deze map.
4. Open een melding of wijziging in Topdesk en klik op het extensie-icoon.

## Publiceren in de Chrome Web Store

```bash
./scripts/build-zip.sh
```

Dit draait eerst de tests en maakt daarna `dist/ticket-exporter-for-topdesk-<versie>.zip`. Upload die in de [Developer Console](https://chrome.google.com/webstore/devconsole). Alle teksten om in te vullen staan in [store/listing.md](store/listing.md). De screenshots staan in `store/screenshots/` en maak je opnieuw met `store/screenshots/render.sh`. Verhoog bij elke nieuwe upload de versie in `manifest.json`.

## Bekende beperkingen

- Wijzigingsactiviteiten worden nog niet meegenomen.
- Alleen verwijzingen naar meldingen (I) en wijzigingen (W) worden klikbaar gemaakt.
- Ticketnummers moeten het formaat `X0000 000` hebben (letter, 4 cijfers, spatie, 3–5 cijfers).

## Disclaimer

Dit is een onafhankelijk open-sourceproject. Het is niet verbonden aan, gesponsord door of goedgekeurd door Topdesk. Topdesk is een merknaam van de betreffende eigenaar.

## Licentie

[MIT](LICENSE)
