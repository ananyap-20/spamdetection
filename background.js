// SpamGuard - Background Service Worker

// Store last result for popup to read
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'SPAM_RESULT') {
    chrome.storage.local.set({ lastResult: msg.result });
  }

  if (msg.type === 'GET_LAST_RESULT') {
    chrome.storage.local.get('lastResult', (data) => {
      sendResponse(data.lastResult || null);
    });
    return true; // Keep channel open for async response
  }

  if (msg.type === 'CHECK_MANUAL') {
    // Called from popup for manual text check
    fetch('http://localhost:5000/classify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: msg.text })
    })
    .then(r => r.json())
    .then(data => sendResponse({ success: true, data }))
    .catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }
});
