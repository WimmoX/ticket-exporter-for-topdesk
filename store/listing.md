# Chrome Web Store: invulteksten

Alles wat je in de Developer Console moet invullen, per tabblad. Kopieer de blokken.

## Tabblad "Store listing"

**Naam** (komt uit `manifest.json`): Ticket Exporter for Topdesk

**Korte beschrijving** (komt ook uit `manifest.json`, max. 132 tekens):

> Exporteer een Topdesk-melding of -wijziging als nette tekst, inclusief ingeklapte velden. Niet verbonden aan Topdesk.

**Categorie:** Workflow & Planning (of: Productivity → Tools)

**Taal:** Nederlands. Voeg Engels toe als tweede taal met de Engelse tekst hieronder.

### Uitgebreide beschrijving (Nederlands)

```
Deel een Topdesk-ticket in een paar seconden met iemand die geen Topdesk heeft, of zet het in een document.

Topdesk klapt lange tekstvelden in en laat zich niet goed kopiëren. Ticket Exporter for Topdesk haalt met één klik het volledige ticket op en zet het om naar nette tekst:

• Kopgegevens in een overzichtelijke tabel (aanmelder, categorie, status, datums)
• De aanvraag, zonder lege formuliervelden
• De volledige voortgang: notities, e-mails en bijlagen, per moment gegroepeerd
• Verwijzingen naar andere meldingen en wijzigingen worden klikbare links

Kopiëren plakt opgemaakt in Gmail, Google Docs en Word. Liever Markdown? Plak met Ctrl+Shift+V, of download een .md-bestand.

Veilig delen
• Interne notities blijven standaard buiten de export
• Wachtwoorden en pincodes met een label ("Wachtwoord: …") worden gemaskeerd
• Lange trackinglinks uit e-mails worden ingekort

Privacy
De extensie leest alleen, verandert niets in Topdesk en stuurt niets naar buiten. Alles gebeurt in je eigen browser. De extensie heeft alleen toegang tot de tab waarin je op het icoon klikt.

Werkt met meldingen (I…) en wijzigingen (W…). Je Topdesk-account heeft toegang tot de REST API nodig.

Open source: https://github.com/WimmoX/ticket-exporter-for-topdesk

Deze extensie is niet verbonden aan, gesponsord door of goedgekeurd door Topdesk.
```

### Uitgebreide beschrijving (English)

```
Share a Topdesk ticket in seconds with someone who has no Topdesk account, or put it in a document.

Topdesk collapses long text fields and doesn't copy well. Ticket Exporter for Topdesk fetches the complete ticket with one click and turns it into clean text:

• Ticket details in a clear table (caller, category, status, dates)
• The request, without empty form fields
• The full progress trail: notes, emails and attachments, grouped per moment
• References to other incidents and changes become clickable links

Copy pastes formatted into Gmail, Google Docs and Word. Prefer Markdown? Paste with Ctrl+Shift+V, or download a .md file.

Share safely
• Internal notes are left out by default
• Labelled passwords and PIN codes ("Password: …") are masked
• Long tracking links from emails are shortened

Privacy
The extension only reads, never changes anything in Topdesk and sends nothing anywhere. Everything happens in your own browser. It only has access to the tab where you click the icon.

Works with incidents (I…) and changes (W…). Your Topdesk account needs access to the REST API. The interface is in Dutch.

Open source: https://github.com/WimmoX/ticket-exporter-for-topdesk

This extension is not affiliated with, sponsored or endorsed by Topdesk.
```

**Afbeeldingen**
- Store-icoon 128×128: `icons/icon128.png` (nog een placeholder)
- Screenshots 1280×800: `store/screenshots/1-popup.png` en `store/screenshots/2-resultaat.png`

**Homepage-URL:** https://github.com/WimmoX/ticket-exporter-for-topdesk
**Support-URL:** https://github.com/WimmoX/ticket-exporter-for-topdesk/issues

## Tabblad "Privacy practices"

**Single purpose description:**

> Exporteert het geopende Topdesk-ticket (melding of wijziging) als leesbare tekst, zodat de gebruiker het kan kopiëren of downloaden.

**Permission justification: activeTab**

> Nodig om het ticket te lezen in de Topdesk-tab waarin de gebruiker op het extensie-icoon klikt. De extensie heeft geen vaste toegang tot websites; Topdesk draait op een eigen domein per organisatie, dus vaste hostrechten zijn niet mogelijk en niet nodig.

**Permission justification: scripting**

> Voert bij een klik op het icoon een leesscript uit in de actieve Topdesk-tab. Dat script haalt het ticket op via de Topdesk REST API van die omgeving, met de sessie van de gebruiker. Het doet alleen GET-verzoeken en verandert niets.

**Permission justification: storage**

> Onthoudt de instellingen van de gebruiker (de vinkjes in de popup). Er wordt geen ticketinhoud opgeslagen.

**Remote code:** No, I am not using remote code.

**Data usage.** Vink aan wat van toepassing is. Advies:
- *Website content*: aanvinken. De extensie leest ticketinhoud van de pagina, ook al blijft die lokaal.
- *Personally identifiable information*: aanvinken. Ticketinhoud bevat namen van aanmelders en behandelaars.
- Verder niets.

> ❓ Twijfelgeval: Google definieert "collect" als gegevens die de extensie verwerkt, niet alleen als gegevens die het apparaat verlaten. Aanvinken en in het privacybeleid uitleggen dat alles lokaal blijft is de veilige kant. Niets aanvinken kan tot afwijzing leiden als de reviewer het anders ziet.

**Certificeringen:** alle drie aanvinken (geen verkoop aan derden, geen gebruik buiten het doel, geen kredietbeoordeling).

**Privacy policy URL:**

> https://github.com/WimmoX/ticket-exporter-for-topdesk/blob/main/PRIVACY.md

Werkt pas als de repo openbaar is.

## Tabblad "Distribution"

- **Visibility:** Public, Unlisted of Private (zie README)
- **Regio's:** alle regio's, of alleen Nederland en België
