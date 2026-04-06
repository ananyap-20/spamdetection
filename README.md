# SpamGuard Chrome Extension

AI-powered spam detection for Gmail, connected to your local ML model.

---

## 📁 Files Included

| File | Purpose |
|------|---------|
| `api.py` | Flask API wrapper for your model |
| `api_requirements.txt` | Python deps for the API |
| `manifest.json` | Chrome extension config |
| `content.js` | Gmail scraper + banner injector |
| `background.js` | Service worker |
| `popup.html` | Extension popup UI |
| `icons/` | Extension icons |

---

## 🚀 Setup in 3 Steps

### Step 1 — Start the Flask API

Place `api.py` in the same folder as your `model.pkl` and `vectorizer.pkl`, then run:

```bash
pip install -r api_requirements.txt
python api.py
```

The API will start on **http://localhost:5000**

Test it:
```bash
curl -X POST http://localhost:5000/classify \
  -H "Content-Type: application/json" \
  -d '{"text": "Congratulations! You won a free prize, click here now!"}'
```

---

### Step 2 — Load the Extension in Chrome

1. Open Chrome → go to `chrome://extensions`
2. Enable **Developer Mode** (top-right toggle)
3. Click **"Load unpacked"**
4. Select this folder (`spamguard-extension/`)
5. The SpamGuard 🛡️ icon will appear in your toolbar

---

### Step 3 — Use It

1. Go to **https://mail.google.com**
2. Open any email
3. A banner will appear automatically:
   - 🚨 **Spam Detected** — red banner
   - ✅ **Looks Legitimate** — green banner
4. Click the 🛡️ icon in toolbar to:
   - See the last scan result
   - Manually check any text
   - Check API connection status

---

## 🔧 Customization

**Change API URL**: Edit the `API_URL` constant in both `content.js` and `popup.html`.

**Deploy to a server**: Replace `http://localhost:5000` with your hosted API URL and update `host_permissions` in `manifest.json`.

---

## 📦 Publish to Chrome Web Store

1. Zip the entire extension folder
2. Go to [Chrome Web Store Developer Console](https://chrome.google.com/webstore/devconsole)
3. Pay one-time $5 developer fee
4. Upload the zip and submit for review
