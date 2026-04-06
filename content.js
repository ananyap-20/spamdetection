// SpamGuard - Content Script
// Runs on Gmail, reads open email, checks for spam, injects result banner

const API_URL = 'https://quixotically-unbloody-alfred.ngrok-free.dev/classify';
const BANNER_ID = 'spamguard-banner';
const CHECKED_ATTR = 'data-spamguard-checked';

// ── Styles injected into Gmail page ──────────────────────────────────────────
const STYLES = `
  #spamguard-banner {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 16px;
    margin: 6px 0 2px;
    border-radius: 10px;
    font-family: 'Google Sans', Roboto, sans-serif;
    font-size: 13px;
    font-weight: 500;
    animation: sg-slide-in 0.35s cubic-bezier(.22,.68,0,1.2) both;
    position: relative;
    z-index: 9999;
  }
  #spamguard-banner.sg-spam {
    background: rgba(239, 68, 68, 0.1);
    border: 1px solid rgba(239, 68, 68, 0.35);
    color: #b91c1c;
  }
  #spamguard-banner.sg-safe {
    background: rgba(16, 185, 129, 0.08);
    border: 1px solid rgba(16, 185, 129, 0.3);
    color: #065f46;
  }
  #spamguard-banner.sg-loading {
    background: rgba(99, 102, 241, 0.07);
    border: 1px solid rgba(99, 102, 241, 0.25);
    color: #4338ca;
  }
  #spamguard-banner.sg-error {
    background: rgba(245, 158, 11, 0.08);
    border: 1px solid rgba(245, 158, 11, 0.3);
    color: #92400e;
  }
  .sg-icon { font-size: 18px; flex-shrink: 0; }
  .sg-text { flex: 1; line-height: 1.4; }
  .sg-label { font-weight: 700; font-size: 13px; }
  .sg-meta { font-size: 11px; opacity: 0.7; margin-top: 1px; }
  .sg-close {
    cursor: pointer;
    opacity: 0.5;
    font-size: 16px;
    line-height: 1;
    padding: 2px 4px;
    border-radius: 4px;
    transition: opacity 0.15s;
  }
  .sg-close:hover { opacity: 1; }
  @keyframes sg-slide-in {
    from { opacity: 0; transform: translateY(-8px) scale(0.98); }
    to   { opacity: 1; transform: translateY(0)   scale(1); }
  }
`;

function injectStyles() {
  if (document.getElementById('spamguard-styles')) return;
  const style = document.createElement('style');
  style.id = 'spamguard-styles';
  style.textContent = STYLES;
  document.head.appendChild(style);
}

function createBanner(type, label, meta) {
  const icons = { spam: '🚨', safe: '✅', loading: '⏳', error: '⚠️' };
  const banner = document.createElement('div');
  banner.id = BANNER_ID;
  banner.className = `sg-${type}`;
  banner.innerHTML = `
    <span class="sg-icon">${icons[type]}</span>
    <div class="sg-text">
      <div class="sg-label">${label}</div>
      ${meta ? `<div class="sg-meta">${meta}</div>` : ''}
    </div>
    <span class="sg-close" title="Dismiss">✕</span>
  `;
  banner.querySelector('.sg-close').addEventListener('click', () => banner.remove());
  return banner;
}

function getEmailBody() {
  // Gmail email body selector (works for open/expanded emails)
  const selectors = [
    '.a3s.aiL',        // Standard open email
    '.gs .ii.gt div',  // Another common selector
    '[data-message-id] .a3s',
  ];
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el && el.innerText.trim().length > 10) return el;
  }
  return null;
}

function getEmailContainer() {
  // The toolbar/header area of an open email to inject banner near
  const selectors = [
    '.ha h2',           // Email subject header area
    '.hP',              // Subject line
    '.nH .nH .no',      // Email action bar
    '.adn.ads',         // Email body wrapper
  ];
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el) return el.closest('.adn') || el.parentElement;
  }
  return null;
}

async function checkEmail(bodyEl, containerEl) {
  if (bodyEl.getAttribute(CHECKED_ATTR) === 'true') return;
  bodyEl.setAttribute(CHECKED_ATTR, 'true');

  // Remove existing banner
  document.getElementById(BANNER_ID)?.remove();

  // Show loading banner
  const loadingBanner = createBanner('loading', 'SpamGuard is analysing…', null);
  containerEl.insertBefore(loadingBanner, containerEl.firstChild);

  const text = bodyEl.innerText.trim();

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });

    if (!res.ok) throw new Error(`API error: ${res.status}`);
    const data = await res.json();

    loadingBanner.remove();

    let banner;
    if (data.spam) {
      banner = createBanner(
        'spam',
        '🚨 Spam Detected',
        `SpamGuard flagged this message · ${data.word_count} words · ${data.char_count} characters`
      );
    } else {
      banner = createBanner(
        'safe',
        '✅ Looks Legitimate',
        `No spam indicators found · ${data.word_count} words · ${data.char_count} characters`
      );
    }
    containerEl.insertBefore(banner, containerEl.firstChild);

    // Notify popup
    chrome.runtime.sendMessage({ type: 'SPAM_RESULT', result: data });

  } catch (err) {
    loadingBanner.remove();
    const errBanner = createBanner(
      'error',
      'SpamGuard: Could not connect',
      'Make sure your API server is running on localhost:5000'
    );
    containerEl.insertBefore(errBanner, containerEl.firstChild);
    console.error('[SpamGuard]', err);
  }
}

function scanPage() {
  const bodyEl = getEmailBody();
  if (!bodyEl) return;

  const containerEl = getEmailContainer() || bodyEl.parentElement;
  injectStyles();
  checkEmail(bodyEl, containerEl);
}

// ── Watch for Gmail navigation (SPA) ─────────────────────────────────────────
let lastUrl = location.href;
const observer = new MutationObserver(() => {
  if (location.href !== lastUrl) {
    lastUrl = location.href;
    // Reset checked state on navigation
    document.getElementById(BANNER_ID)?.remove();
    setTimeout(scanPage, 800); // Wait for Gmail to render email
  } else {
    scanPage();
  }
});

observer.observe(document.body, { childList: true, subtree: true });

// Initial scan
setTimeout(scanPage, 1500);
