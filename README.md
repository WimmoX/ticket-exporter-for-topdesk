# TOPdesk Markdown Export

Chrome-extensie die een TOPdesk-melding (`I…`) of -wijziging (`W…`) exporteert als nette Markdown. Handig om een gebruiker om een update te vragen, een ticket te delen met iemand zonder TOPdesk-account, of de inhoud in een document te zetten.

TOPdesk klapt lange tekstvelden in, waardoor kopiëren en plakken niet werkt. Deze extensie haalt de volledige inhoud op via de TOPdesk REST API, met je eigen ingelogde sessie.

## Wat het doet

- Herkent het geopende ticket (uit de paginatitel of het zichtbare ticketnummer).
- Haalt kopgegevens, aanvraag en volledige voortgangshistorie (notities, e-mails, bijlagen) op.
- Zet de HTML-opmaak om naar Markdown.
- **Kopiëren** naar het klembord of **downloaden** als `.md`.

### Opties

| Optie | Standaard | Wat |
| --- | --- | --- |
| Interne notities weglaten | uit | Laat regels weg die niet zichtbaar zijn voor de aanmelder |
| Wachtwoorden en pincodes maskeren | aan | `Wachtwoord: abc123` wordt `Wachtwoord: [verwijderd]` |
| Lange (tracking)links inkorten | aan | URL's langer dan 120 tekens worden linktekst + domein |
| Bijlagen vermelden | aan | Bestandsnamen van bijlagen (niet de bestanden zelf) |
| Nieuwste eerst | uit | Volgorde van de voortgang |

> ⚠️ Controleer de export altijd voordat je hem met een derde deelt. Het maskeren van wachtwoorden werkt op patronen en vangt niet alles.

## Privacy

- Alleen-lezen: de extensie doet uitsluitend `GET`-verzoeken naar je eigen TOPdesk-omgeving.
- Geen data verlaat je browser; er is geen server, geen analytics.
- Gebruikt `activeTab`: de extensie krijgt alleen toegang tot een tab als jij op het icoon klikt. Geen vaste toegang tot websites.
- Opties worden opgeslagen in `chrome.storage.sync`.

## Vereisten

- Een TOPdesk-behandelaarsaccount met toegang tot de REST API (`/tas/api/`). Of dat voor jouw account aan staat, bepaalt je TOPdesk-beheerder.

## Installeren (ontwikkelversie)

1. Clone deze repo.
2. Ga in Chrome naar `chrome://extensions` en zet **Ontwikkelaarsmodus** aan.
3. Klik **Uitgepakte extensie laden** en kies deze map.
4. Open een melding of wijziging in TOPdesk en klik op het extensie-icoon.

## Bekende beperkingen

- Wijzigingsactiviteiten worden nog niet meegenomen.
- Een directe link naar het ticket wordt alleen toegevoegd voor meldingen.
- Ticketnummers moeten het formaat `X0000 000` hebben (letter, 4 cijfers, spatie, 3–5 cijfers).

## Licentie

[MIT](LICENSE)
