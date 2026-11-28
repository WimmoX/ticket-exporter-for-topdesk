const OPTION_IDS = ['hideInternal', 'maskSecrets', 'shortenLinks', 'includeAttachments', 'newestFirst'];
const $ = (id) => document.getElementById(id);
let current = null;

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
    $('output').value = result.markdown;
    $('copy').disabled = $('download').disabled = false;
    setStatus('');
  } catch (e) {
    setStatus('Dit werkt alleen op een geopende TOPdesk-pagina. ' + (e.message || e), true);
  }
}

$('copy').addEventListener('click', async () => {
  await navigator.clipboard.writeText($('output').value);
  setStatus('Gekopieerd naar klembord.');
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
