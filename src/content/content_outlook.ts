// content_outlook.ts — Content script injected into Outlook Web (OWA)
// Fills the compose form (subject is already set via URL params; this fills the HTML body)

import type { ComposeData } from '../types';

console.log('[DailyReportMailer] Content script loaded on OWA');

// ── Message listener ─────────────────────────────────────────────────────────
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'FILL_COMPOSE') {
    console.log('[DailyReportMailer] FILL_COMPOSE received');
    fillComposeForm(message.data)
      .then(() => sendResponse({ ok: true }))
      .catch((err: Error) => {
        console.error('[DailyReportMailer] Fill error:', err);
        sendResponse({ ok: false, error: err.message });
      });
    return true; // async
  }
  return false;
});

// ── Helpers ───────────────────────────────────────────────────────────────────
function delay(ms: number) {
  return new Promise(r => setTimeout(r, ms));
}

/**
 * Wait for any of the DOM elements matching the selectors to appear.
 * Checks periodically and resolves with the first matching element.
 */
function waitForAny(selectors: string[], timeoutMs: number = 20000): Promise<Element> {
  return new Promise((resolve, reject) => {
    // Check immediately first
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el) return resolve(el);
    }

    const start = Date.now();
    const interval = setInterval(() => {
      for (const sel of selectors) {
        const el = document.querySelector(sel);
        if (el) {
          clearInterval(interval);
          resolve(el);
          return;
        }
      }
      if (Date.now() - start > timeoutMs) {
        clearInterval(interval);
        reject(new Error(`Timeout: None of the selectors found in ${timeoutMs}ms`));
      }
    }, 100);
  });
}

/**
 * Simulate native React/Angular input so OWA registers the value change.
 */
function setNativeInputValue(el: HTMLInputElement, value: string) {
  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype, 'value'
  )?.set;
  if (nativeInputValueSetter) {
    nativeInputValueSetter.call(el, value);
  } else {
    el.value = value;
  }
  el.dispatchEvent(new Event('input',  { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

// ── Main fill function ────────────────────────────────────────────────────────
async function fillComposeForm(data: ComposeData) {
  console.log('[DailyReportMailer] Starting fill…', data);

  // ── 1. Subject ────────────────────────────────────────────────────────────
  // Subject is already pre-filled via URL param. We overwrite to be safe.
  const subjectSelectors = [
    'input[placeholder="Add a subject"]',
    'input[aria-label="Subject"]',
    'input[placeholder*="subject" i]',
    'input[aria-label*="subject" i]',
  ];
  try {
    const subjectEl = (await waitForAny(subjectSelectors, 30000)) as HTMLInputElement;
    subjectEl.focus();
    setNativeInputValue(subjectEl, data.subject || '');
    console.log('[DailyReportMailer] Subject filled');
  } catch (e: any) {
    console.warn('[DailyReportMailer] Could not find subject field:', e.message);
  }

  await delay(800);

  // ── 2. Body (HTML) ────────────────────────────────────────────────────────
  // OWA compose body is a contenteditable div (sometimes in an iframe)
  const bodySelectors = [
    // New Outlook
    'div[contenteditable="true"][aria-label*="body" i]',
    'div[contenteditable="true"][aria-label*="message" i]',
    // Classic OWA
    'div[aria-label="Message body, press Alt+F10 to exit"]',
    // Fallback: any large contenteditable
    'div[contenteditable="true"][class*="editor"]',
    'div[contenteditable="true"][role="textbox"]',
    'div.elementToProof',
  ];

  let bodyEl: HTMLElement | null = null;

  // Try direct document first
  for (const sel of bodySelectors) {
    bodyEl = document.querySelector(sel) as HTMLElement;
    if (bodyEl) break;
  }

  // If not found directly, try inside iframes
  if (!bodyEl) {
    const frames = document.querySelectorAll('iframe');
    for (const frame of frames) {
      try {
        const doc = frame.contentDocument || frame.contentWindow?.document;
        if (!doc) continue;
        for (const sel of bodySelectors) {
          bodyEl = doc.querySelector(sel) as HTMLElement;
          if (bodyEl) { console.log('[DailyReportMailer] Body found in iframe'); break; }
        }
        if (bodyEl) break;
      } catch (e) {} // cross-origin iframe — skip
    }
  }

  // Wait for body if still not found
  if (!bodyEl) {
    try {
      bodyEl = (await waitForAny(bodySelectors, 30000)) as HTMLElement;
    } catch (e: any) {
      console.warn('[DailyReportMailer] Body element not found:', e.message);
    }
  }

  if (bodyEl && data.bodyHtml) {
    try {
      bodyEl.focus();
      await delay(300);

      // Try synthetic paste event first so Outlook's paste handler processes it
      console.log('[DailyReportMailer] Attempting synthetic paste event...');
      const dataTransfer = new DataTransfer();
      dataTransfer.setData('text/html', data.bodyHtml);
      
      const parser = new DOMParser();
      const doc = parser.parseFromString(data.bodyHtml, 'text/html');
      const plainText = doc.body.textContent || 'Daily Report';
      dataTransfer.setData('text/plain', plainText);

      const pasteEvent = new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
        clipboardData: dataTransfer
      });

      const initialHTML = bodyEl.innerHTML;
      bodyEl.dispatchEvent(pasteEvent);
      
      // Wait a moment to let Outlook process the paste
      await delay(200);

      // Check if the paste event successfully inserted content
      if (bodyEl.innerHTML === initialHTML) {
        console.log('[DailyReportMailer] Synthetic paste did not change DOM, falling back to insertHTML');
        // Select all existing content
        const range = document.createRange();
        range.selectNodeContents(bodyEl);
        const sel = window.getSelection();
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(range);
        }

        // Insert HTML directly
        const ok = document.execCommand('insertHTML', false, data.bodyHtml);
        if (!ok) {
          bodyEl.innerHTML = data.bodyHtml;
        }
      } else {
        console.log('[DailyReportMailer] Synthetic paste succeeded');
      }

      console.log('[DailyReportMailer] Body HTML inserted');
    } catch (e) {
      console.error('[DailyReportMailer] Could not insert HTML body:', e);
      // Last resort: try direct innerHTML
      try {
        bodyEl.innerHTML = data.bodyHtml;
      } catch (e2) {
        console.error('[DailyReportMailer] Direct insert fallback failed:', e2);
      }
    }
  } else {
    console.warn('[DailyReportMailer] No body element or no HTML data to insert');
  }

  // ── 3. Show notification in page ─────────────────────────────────────────
  showInPageNotification('✅ Daily Report đã được điền vào Outlook — kiểm tra và nhấn Gửi!');
}

// ── In-page notification banner ───────────────────────────────────────────────
function showInPageNotification(message: string) {
  const existing = document.getElementById('drm-notification');
  if (existing) existing.remove();

  const banner = document.createElement('div');
  banner.id = 'drm-notification';
  banner.style.cssText = [
    'position: fixed',
    'top: 12px',
    'left: 50%',
    'transform: translateX(-50%)',
    'background: #16a34a',
    'color: #ffffff',
    'font-family: Inter, system-ui, sans-serif',
    'font-size: 13px',
    'font-weight: 600',
    'padding: 10px 20px',
    'border-radius: 24px',
    'z-index: 999999',
    'box-shadow: 0 4px 20px rgba(0,0,0,0.3)',
    'display: flex',
    'align-items: center',
    'gap: 8px',
    'cursor: pointer',
    'animation: drmSlideDown 0.3s ease',
  ].join(';');
  banner.textContent = message;
  banner.addEventListener('click', () => banner.remove());

  // Inject animation CSS
  if (!document.getElementById('drm-style')) {
    const style = document.createElement('style');
    style.id = 'drm-style';
    style.textContent = `
      @keyframes drmSlideDown {
        from { opacity: 0; transform: translateX(-50%) translateY(-10px); }
        to   { opacity: 1; transform: translateX(-50%) translateY(0); }
      }
    `;
    document.head.appendChild(style);
  }

  document.body.appendChild(banner);
  setTimeout(() => banner?.remove(), 6000);
}
