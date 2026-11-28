# Privacybeleid · Privacy policy

*Ticket Exporter for Topdesk · laatst bijgewerkt / last updated: 28 november 2026*

[Nederlands](#nederlands) · [English](#english)

## Nederlands

**Kort gezegd: de extensie verzamelt, bewaart en verstuurt geen gegevens. Alles gebeurt in je eigen browser.**

### Wat de extensie doet
Als je op het extensie-icoon klikt in een Topdesk-tab, leest de extensie het geopende ticket via de REST API van jouw eigen Topdesk-omgeving. Dat gebeurt met je bestaande, ingelogde sessie. De inhoud wordt in je browser omgezet naar tekst, die je kunt kopiëren of downloaden.

### Welke gegevens
- **Ticketinhoud** (zoals titel, beschrijving, voortgang, namen van behandelaars en aanmelders) wordt alleen gelezen op het moment dat jij op het icoon klikt. Die wordt nergens opgeslagen en verlaat je browser niet, behalve als jij de tekst zelf kopieert, downloadt of deelt.
- **Instellingen** (de vinkjes in de popup) worden opgeslagen met `chrome.storage.sync`. Als Chrome-synchronisatie aan staat, synchroniseert Google die tussen je eigen apparaten. Er staat geen ticketinhoud in.

### Wat de extensie níet doet
- Geen gegevens naar de ontwikkelaar of derden sturen.
- Geen analytics, tracking, advertenties of cookies.
- Niets wijzigen in Topdesk: de extensie doet alleen leesverzoeken (`GET`).
- Geen toegang tot andere websites. Dankzij de permissie `activeTab` werkt de extensie alleen in de tab waarin jij op het icoon klikt, en alleen op dat moment.

### Permissies
| Permissie | Waarom |
| --- | --- |
| `activeTab` | Tijdelijke toegang tot de Topdesk-tab waarin je op het icoon klikt |
| `scripting` | Het leesscript in die tab uitvoeren |
| `storage` | Je instellingen onthouden |

### Contact
Vragen of problemen: open een issue op [github.com/WimmoX/ticket-exporter-for-topdesk](https://github.com/WimmoX/ticket-exporter-for-topdesk/issues).

Deze extensie is niet verbonden aan Topdesk.

## English

**In short: the extension does not collect, store or transmit any data. Everything happens in your own browser.**

### What the extension does
When you click the extension icon in a Topdesk tab, the extension reads the open ticket through the REST API of your own Topdesk environment, using your existing signed-in session. The content is converted to text in your browser, which you can copy or download.

### What data
- **Ticket content** (such as title, description, progress trail, names of operators and callers) is only read at the moment you click the icon. It is not stored anywhere and does not leave your browser, unless you copy, download or share the text yourself.
- **Settings** (the checkboxes in the popup) are stored with `chrome.storage.sync`. If Chrome sync is enabled, Google syncs them between your own devices. They contain no ticket content.

### What the extension does not do
- Send any data to the developer or third parties.
- Use analytics, tracking, advertising or cookies.
- Change anything in Topdesk: it only makes read requests (`GET`).
- Access other websites. With the `activeTab` permission it only works in the tab where you click the icon, and only at that moment.

### Permissions
| Permission | Why |
| --- | --- |
| `activeTab` | Temporary access to the Topdesk tab where you click the icon |
| `scripting` | Run the read script in that tab |
| `storage` | Remember your settings |

### Contact
Questions or problems: open an issue at [github.com/WimmoX/ticket-exporter-for-topdesk](https://github.com/WimmoX/ticket-exporter-for-topdesk/issues).

This extension is not affiliated with Topdesk.
