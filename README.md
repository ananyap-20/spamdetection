# SpamGuard — Gmail Spam Detection Extension

SpamGuard is a browser-extension prototype paired with a local Flask API and a trained text-classification model. The repository brings together the extension interface, Gmail-page integration, and the Python inference service.

## Architecture

1. The browser extension provides the user interface and page integration.
2. The extension sends message text to the configured API.
3. The Flask service preprocesses the text with NLTK.
4. A TF-IDF vectorizer transforms the text for the trained classifier.
5. The API returns a spam / not-spam label and basic text statistics.

## Main components

| File | Purpose |
|---|---|
| `manifest.json` | Browser extension manifest |
| `content.js` | Gmail page integration |
| `background.js` | Extension background service worker |
| `popup.html` | Extension popup interface |
| `api.py` | Flask inference API |
| `model.pkl`, `vectorizer.pkl` | Trained model artifacts |
| `requirements.txt`, `api_requirements.txt` | Python dependencies |

## Local setup

### 1. Start the API

```bash
python -m venv .venv
# Activate the environment, then:
pip install -r api_requirements.txt
python api.py
```

The API code uses port 5000 by default. Keep the service local while testing.

### 2. Load the extension

1. Open `chrome://extensions` in Chrome.
2. Enable Developer mode.
3. Select **Load unpacked**.
4. Choose this repository's extension directory.
5. Open Gmail and test only with non-sensitive sample messages.

## API endpoints

- `GET /health` — service health check
- `POST /classify` — classify JSON containing a `text` field

## Security and limitations

This is a prototype, not a verified Gmail security product. Review extension permissions, API access controls, CORS configuration, and data handling before deployment. Do not send confidential email content to an untrusted or publicly exposed API. Pickle model files should only be loaded from trusted sources.
