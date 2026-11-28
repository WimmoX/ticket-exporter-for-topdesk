const OPTION_IDS = ['includeInternal', 'maskSecrets', 'shortenLinks', 'includeAttachments', 'newestFirst'];
const $ = (id) => document.getElementById(id);
let current = null;

$('appname').textContent = `Ticket Exporter for Topdesk · v${chrome.runtime.getManifest().version}`;

function setStatus(text, isError = false) {
  $('status').textContent = text;
  $('status').className = isError ? 'error' : 'muted';
}

function readOptions() {
  return Object.fromEntries(OPTION_IDS.map((id) => [id, $(id).checked]));
}

async function run() {
  $('copy').disabled = $('download').disabled = true;
  $('output').value = '';
  setStatus('Bezig met ophalen…');

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['src/extract.js'] });
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: (opts) => tdExportTicket(opts), // eslint-disable-line no-undef
      args: [readOptions()],
    });
    if (!result || result.error) {
      setStatus(result ? result.error : 'Geen resultaat.', true);
      return;
    }
    current = result;
    $('ticket').textContent = result.number;
    $('title').textContent = result.title || '';
    $('output').value = result.markdown;
    $('copy').disabled = $('download').disabled = false;
    setStatus('');
  } catch (e) {
    setStatus('Dit werkt alleen op een geopende Topdesk-pagina. ' + (e.message || e), true);
  }
}

// Put both versions on the clipboard: rich text for Gmail/Docs/Word, Markdown as plain text
// for Markdown editors (or when pasting with Cmd/Ctrl+Shift+V).
$('copy').addEventListener('click', async () => {
  const md = $('output').value;
  try {
    const html = markdownToHtml(md); // eslint-disable-line no-undef
    await navigator.clipboard.write([
      new ClipboardItem({
        'text/plain': new Blob([md], { type: 'text/plain' }),
        'text/html': new Blob([html], { type: 'text/html' }),
      }),
    ]);
    setStatus('Gekopieerd. Plakt opgemaakt in Gmail/Docs; ⌘⇧V plakt de Markdown.');
  } catch (e) {
    await navigator.clipboard.writeText(md);
    setStatus('Gekopieerd als Markdown (opgemaakt kopiëren lukte niet).');
  }
});

$('download').addEventListener('click', () => {
  const blob = new Blob([$('output').value], { type: 'text/markdown' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${current.number.replace(/\s+/g, '-')}.md`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

// Remember options per user; re-export when they change.
chrome.storage.sync.get(OPTION_IDS).then((saved) => {
  for (const id of OPTION_IDS) if (typeof saved[id] === 'boolean') $(id).checked = saved[id];
  for (const id of OPTION_IDS) {
    $(id).addEventListener('change', () => {
      chrome.storage.sync.set({ [id]: $(id).checked });
      run();
    });
  }
  run();
});
