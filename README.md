# The Verascope — Fake News Detection + Sentiment Analysis

A combined web app that takes a news article (pasted text, a URL, or a CSV of
articles) and returns two things side by side: a **fake-news verdict** and a
**sentiment reading** — both powered by pretrained Hugging Face transformer
models, with word-level **explainability** (LIME) showing exactly which
words drove each decision.

Built as a portfolio project to demonstrate applied NLP: using pretrained
transformer models correctly, building a real API around them, and making
model behavior interpretable rather than a black box.

![status](https://img.shields.io/badge/status-portfolio--project-blue)
![python](https://img.shields.io/badge/python-3.10+-blue)
![react](https://img.shields.io/badge/react-19-61dafb)

---

## What it does

| Input | How |
|---|---|
| Paste text | Type/paste a headline + article body directly |
| URL | Give it a news article link; it scrapes the title + body, then analyzes it |
| CSV upload | Upload a CSV of many articles (`title`, `content` columns) and get a batch report |

For every article it returns:

- **Fake News Verdict** — `Fake` vs `Real` with a confidence split (e.g. Fake 12% / Real 88%)
- **Sentiment** — `POSITIVE` vs `NEGATIVE` with a confidence split
- **Explainability** — the article text re-rendered with each word tinted green
  (pushed the model toward Real/Positive) or red (pushed it toward
  Fake/Negative), generated with **LIME**
- A rotated "rubber stamp" (**VERIFIED** / **DISPUTED**) on the result card,
  echoing how a real newsroom fact-checking desk would mark a story

---

## Why these models

| Task | Model | Why |
|---|---|---|
| Sentiment Analysis | [`distilbert-base-uncased-finetuned-sst-2-english`](https://huggingface.co/distilbert-base-uncased-finetuned-sst-2-english) | The standard, well-benchmarked pretrained sentiment classifier on the HF Hub. Fast (DistilBERT), general-purpose, works well on headlines and short text. |
| Fake News Detection | [`hamzab/roberta-fake-news-classification`](https://huggingface.co/hamzab/roberta-fake-news-classification) | A `roberta-base` model fine-tuned specifically on the **Kaggle "Fake and Real News" dataset** — the exact dataset this project targets — so its training distribution matches the intended use case. Reports 100% accuracy on its own held-out test set (see `evaluation/` for an independent sanity check). |

Both are used **as pretrained, off-the-shelf models** (no fine-tuning) —
loaded via the `transformers` library and served behind a FastAPI backend.
This keeps the project fast to build and run, while `evaluation/evaluate_fake_news.py`
still lets you benchmark the pretrained model against real data (Kaggle
Fake-and-Real-News or LIAR) for a proper methodology write-up.

---

## Architecture

```
fake-news-sentiment-app/
├── backend/                  FastAPI service
│   ├── app/
│   │   ├── main.py           API routes: /analyze/text, /analyze/url, /analyze/csv
│   │   ├── models.py         Loads & caches the two HF models, predict_* functions
│   │   ├── explain.py        LIME explainability wrappers
│   │   ├── scraper.py        Requests+BeautifulSoup URL → {title, content}
│   │   └── schemas.py        Pydantic request/response models
│   └── requirements.txt
├── frontend/                 React (Vite) single-page app
│   └── src/
│       ├── App.jsx           Page shell, state, API calls
│       ├── api.js            fetch() wrapper around the backend
│       └── components/
│           ├── InputDock.jsx        Tabbed input: Paste Text / URL / CSV
│           ├── ResultClipping.jsx   Result card: verdict + gauges + explanation
│           ├── VerdictStamp.jsx     The VERIFIED/DISPUTED rubber-stamp
│           ├── ConfidenceBar.jsx    Fake↔Real / Negative↔Positive split bar
│           ├── HighlightedText.jsx  LIME word-highlighting renderer
│           └── BatchTable.jsx       CSV batch-results table
├── evaluation/
│   └── evaluate_fake_news.py Benchmarks the pretrained model on Kaggle/LIAR data
└── README.md                 (this file)
```

**Data flow:** React frontend → FastAPI `/analyze/*` endpoint → `models.py`
runs both pretrained pipelines → `explain.py` runs LIME on top of the same
`predict_proba` functions → JSON response → frontend renders the verdict
stamp, confidence bars, and highlighted text.

---

## Setup & running locally

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The first request will download both models from the Hugging Face Hub
(a few hundred MB total) and cache them locally — this only happens once.
Once running, visit `http://localhost:8000/docs` for interactive API docs
(FastAPI's built-in Swagger UI).

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The frontend expects the backend at
`http://localhost:8000` by default — override with a `.env` file:

```
VITE_API_BASE=http://localhost:8000
```

### 3. Try it

- **Paste Text tab** — paste any headline + article body
- **From URL tab** — paste a news article link (works best on standard
  article pages; JS-heavy or paywalled sites may fail to scrape)
- **Upload CSV tab** — download the sample CSV from the app (or hit
  `GET /sample-csv` on the backend) to see the expected format, then upload
  your own (needs a `content` or `text` column, `title` optional)

---

## Explainability (LIME)

Both models are treated as black boxes exposing a `predict_proba(texts) -> ndarray`
function. LIME perturbs the input (randomly dropping words), re-runs the
model many times, and fits a small local linear model to see which words
mattered most for the prediction. This is model-agnostic — it would work the
same way even if the underlying model were swapped out entirely — and needs
no access to model internals (attention weights, gradients, etc.).

The frontend renders this as word-level highlighting: green tint = pushed
the model toward **Real** / **Positive**, red tint = pushed it toward
**Fake** / **Negative**, with opacity proportional to the strength of that
word's contribution.

**Trade-off:** LIME requires several hundred forward passes per explanation
(`num_samples=300` by default in `explain.py`), so each analysis takes a
couple of seconds on CPU. Reduce `NUM_SAMPLES` in `backend/app/explain.py`
for faster (slightly less stable) explanations, or increase it for more
stable ones.

---

## Evaluating the pretrained fake-news model on real data

`evaluation/evaluate_fake_news.py` runs the exact same pretrained model used
by the app against a labeled dataset and reports accuracy, precision,
recall, F1, and a confusion matrix — useful for a project report's
"methodology & results" section.

```bash
cd evaluation
pip install -r requirements.txt

# Option A: Kaggle "Fake and Real News Dataset"
# Download True.csv + Fake.csv from:
# https://www.kaggle.com/datasets/clmentbisaillon/fake-and-real-news-dataset
# and place them in evaluation/data/
python evaluate_fake_news.py --dataset kaggle --data_dir data --sample_size 500

# Option B: LIAR dataset
# Download from https://www.cs.ucsb.edu/~william/data/liar_dataset.zip
# and place test.tsv in evaluation/data/
python evaluate_fake_news.py --dataset liar --data_dir data --sample_size 500
```

This prints a classification report and saves `confusion_matrix.png`.

> Note on LIAR: it's a 6-way fine-grained truthfulness dataset (`pants-fire`
> → `true`), not natively binary. The script collapses it to Fake/Real
> (dropping the ambiguous `half-true` label) so it can be scored against our
> binary classifier — worth calling out explicitly in a report, since this
> collapsing is a modeling decision, not ground truth.

---

## Design notes

The UI is themed around a newsroom fact-checking desk: a masthead-style
header, a "clipping" card for results with a rotated verified/disputed
rubber stamp, and monospace figures for confidence scores (evoking a wire
service ticker). Color coding is consistent throughout: green = Real /
Positive, red = Fake / Negative, amber = interactive/neutral UI accents.

---

## Known limitations

- **CPU inference**: no GPU handling beyond an automatic CUDA check; on a
  laptop CPU, a single analysis (2 models + 2 LIME explanations) takes a
  few seconds.
- **Scraping**: the URL scraper uses static HTML parsing (no headless
  browser), so JS-rendered or paywalled articles may fail to extract cleanly.
- **Fake-news model scope**: `hamzab/roberta-fake-news-classification` was
  trained on a specific 2016–2017-era news dataset; it will be less reliable
  on very recent events, satire, or non-English text. Treat its output as a
  signal, not ground truth — same caveat applies to any automated
  fake-news classifier.
- **CSV batch cap**: capped at 200 rows per upload to keep the demo
  responsive on CPU; raise `MAX_ROWS` in `backend/app/main.py` if needed.

## Possible extensions

- Deploy to Hugging Face Spaces (Gradio/Streamlit version) or a small
  Docker Compose setup for one-command startup
- Swap in a fine-tuned model trained on your own labeled data (see
  `evaluation/evaluate_fake_news.py` as a starting point for a training script)
- Add a real headless-browser scraper (Playwright) for JS-heavy sites
- Persist analysis history (SQLite) for a "recently checked" view
