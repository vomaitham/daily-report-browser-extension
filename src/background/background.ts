// background.ts — Service Worker for Daily Report Mailer Extension
// Handles opening Outlook Web compose tab and relaying email data to content script

let pendingComposeTabId: number | null = null;

// ── Message handler ────────────────────────────────────────────────────────────
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'OPEN_COMPOSE') {
    openComposeTab(message.url)
      .then(() => {
        sendResponse({ ok: true });
      })
      .catch((err: Error) => {
        console.error('OPEN_COMPOSE error:', err);
        sendResponse({ ok: false, error: err.message });
      });
    return true; // Keep message channel open for async
  }
  return false;
});

// ── Open Outlook compose tab ──────────────────────────────────────────────────
async function openComposeTab(url: string) {
  // Check if there's already an OWA tab open
  const owaTabs = await chrome.tabs.query({
    url: ['https://outlook.office.com/*', 'https://outlook.office365.com/*']
  });

  let tab: chrome.tabs.Tab | undefined;
  if (owaTabs.length > 0 && owaTabs[0].id !== undefined) {
    // Navigate existing OWA tab to compose URL
    tab = await chrome.tabs.update(owaTabs[0].id, { url, active: true });
    pendingComposeTabId = owaTabs[0].id;
  } else {
    // Open new tab
    tab = await chrome.tabs.create({ url, active: true });
    if (tab.id !== undefined) {
      pendingComposeTabId = tab.id;
    }
  }

  // Focus the window containing the tab
  if (tab && tab.windowId) {
    await chrome.windows.update(tab.windowId, { focused: true });
  }
}

// ── Tab update listener — inject data once compose page is ready ──────────────
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  // Only care about our pending compose tab when it finishes loading
  if (tabId !== pendingComposeTabId) return;
  if (changeInfo.status !== 'complete') return;
  if (!tab.url) return;

  const isOwa = tab.url.includes('outlook.office.com') ||
                tab.url.includes('outlook.office365.com');
  if (!isOwa) return;

  // Retrieve pending compose data from storage
  try {
    const stored = await chrome.storage.local.get('pendingCompose') as { pendingCompose?: any };
    const pendingData = stored.pendingCompose;

    if (!pendingData) return;
    // Expire after 5 minutes
    if (Date.now() - pendingData.timestamp > 5 * 60 * 1000) return;

    // Give OWA a moment to render the compose form
    await delay(2000);

    // Send data to content script
    await chrome.tabs.sendMessage(tabId, {
      type: 'FILL_COMPOSE',
      data: pendingData,
    });

    // Clear pending data
    await chrome.storage.local.remove('pendingCompose');
    pendingComposeTabId = null;

  } catch (err) {
    console.error('Failed to send FILL_COMPOSE to tab:', err);
  }
});

// ── Utility ───────────────────────────────────────────────────────────────────
function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
