from flask import Flask, request, jsonify
from flask_cors import CORS
import pickle
import string
import nltk
from nltk.corpus import stopwords
from nltk.stem.porter import PorterStemmer

# Download required NLTK data
for resource, path in [
    ('punkt',     'tokenizers/punkt'),
    ('punkt_tab', 'tokenizers/punkt_tab'),
    ('stopwords', 'corpora/stopwords'),
]:
    try:
        nltk.data.find(path)
    except LookupError:
        nltk.download(resource)

ps = PorterStemmer()
stop_words = set(stopwords.words('english'))

# Load model and vectorizer (place model.pkl and vectorizer.pkl in same folder)
tfidf = pickle.load(open('vectorizer.pkl', 'rb'))
model = pickle.load(open('model.pkl', 'rb'))

app = Flask(__name__)
CORS(app)  # Allow requests from the Chrome extension


def transform_text(text):
    text = text.lower()
    words = nltk.word_tokenize(text)
    words = [w for w in words if w.isalnum()]
    words = [w for w in words if w not in stop_words and w not in string.punctuation]
    words = [ps.stem(w) for w in words]
    return " ".join(words)


@app.route('/classify', methods=['POST'])
def classify():
    data = request.get_json()
    if not data or 'text' not in data:
        return jsonify({'error': 'Missing text field'}), 400

    text = data['text'].strip()
    if not text:
        return jsonify({'error': 'Empty text'}), 400

    transformed = transform_text(text)
    vector = tfidf.transform([transformed])
    prediction = model.predict(vector)[0]

    return jsonify({
        'spam': bool(prediction == 1),
        'label': 'spam' if prediction == 1 else 'not_spam',
        'word_count': len(text.split()),
        'char_count': len(text)
    })


@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok'})


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=False)
