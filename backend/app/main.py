import io
import pandas as pd
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from contextlib import asynccontextmanager

from app.schemas import TextAnalyzeRequest, UrlAnalyzeRequest, AnalyzeResponse, BatchAnalyzeResponse, BatchRow
from app.models import predict_sentiment, predict_fake_news, preload_models
from app.explain import explain_sentiment, explain_fake_news
from app.scraper import scrape_article, ScrapeError

# Raise this in .env or here to allow larger CSV uploads on faster hardware
MAX_ROWS = 200


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load both HF models once at startup so the first request is fast."""
    preload_models()
    yield


app = FastAPI(
    title="The Verascope API",
    description="Fake-news detection + sentiment analysis with LIME explainability.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["meta"])
def health():
    return {"status": "ok"}


@app.post("/analyze/text", response_model=AnalyzeResponse, tags=["analyze"])
def analyze_text(req: TextAnalyzeRequest):
    """Analyze pasted text: headline + article body."""
    content = req.content
    title = req.title or ""

    sentiment = predict_sentiment(content)
    fake_news = predict_fake_news(title, content)

    sentiment_exp = explain_sentiment(content) if req.explain else None
    fake_news_exp = explain_fake_news(title, content) if req.explain else None

    return AnalyzeResponse(
        title=title,
        content=content,
        sentiment=sentiment,
        fake_news=fake_news,
        sentiment_explanation=sentiment_exp,
        fake_news_explanation=fake_news_exp,
    )


@app.post("/analyze/url", response_model=AnalyzeResponse, tags=["analyze"])
def analyze_url(req: UrlAnalyzeRequest):
    """Scrape a news article URL, then analyze it."""
    try:
        scraped = scrape_article(req.url)
    except ScrapeError as e:
        raise HTTPException(status_code=400, detail=str(e))

    title = scraped["title"]
    content = scraped["content"]

    sentiment = predict_sentiment(content)
    fake_news = predict_fake_news(title, content)

    sentiment_exp = explain_sentiment(content) if req.explain else None
    fake_news_exp = explain_fake_news(title, content) if req.explain else None

    return AnalyzeResponse(
        title=title,
        content=content,
        source_url=req.url,
        sentiment=sentiment,
        fake_news=fake_news,
        sentiment_explanation=sentiment_exp,
        fake_news_explanation=fake_news_exp,
    )


@app.post("/analyze/csv", response_model=BatchAnalyzeResponse, tags=["analyze"])
async def analyze_csv(file: UploadFile = File(...)):
    """Batch-analyze a CSV upload (needs a `content` or `text` column)."""
    raw = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(raw))
    except Exception:
        raise HTTPException(status_code=400, detail="Could not parse uploaded file as CSV.")

    # Normalize column names
    df.columns = [c.lower().strip() for c in df.columns]
    content_col = "content" if "content" in df.columns else "text"
    title_col = "title" if "title" in df.columns else None

    if content_col not in df.columns:
        raise HTTPException(
            status_code=400,
            detail=f"CSV must have a 'content' or 'text' column. Found: {list(df.columns)}",
        )

    results = []
    for idx, row in df.head(MAX_ROWS).iterrows():
        content = str(row[content_col])
        title = str(row[title_col]) if title_col else ""

        try:
            sentiment = predict_sentiment(content)
            fake_news = predict_fake_news(title, content)
            results.append(
                BatchRow(
                    row_index=int(str(idx)),
                    title=title,
                    content=content,
                    sentiment=sentiment,
                    fake_news=fake_news,
                )
            )
        except Exception as exc:
            results.append(
                BatchRow(
                    row_index=int(str(idx)),
                    title=title,
                    content=content,
                    # Supply dummy ModelPrediction so schema validates
                    sentiment={"label": "ERROR", "score": 0.0, "probabilities": {}},
                    fake_news={"label": "ERROR", "score": 0.0, "probabilities": {}},
                    error=str(exc),
                )
            )

    return BatchAnalyzeResponse(total_rows=len(results), results=results)


@app.get("/sample-csv", tags=["meta"])
def sample_csv():
    """Return a minimal sample CSV that demonstrates the expected format."""
    df = pd.DataFrame(
        {
            "title": [
                "Scientists confirm water still boils at 100 °C",
                "BREAKING: Moon confirmed to be made of cheese",
            ],
            "content": [
                (
                    "A peer-reviewed study published today in Nature reconfirmed that "
                    "water boils at 100 degrees Celsius at sea level, consistent with "
                    "physics textbooks worldwide."
                ),
                (
                    "Anonymous insiders claim NASA has covered up evidence that the lunar "
                    "surface is entirely composed of aged Gouda. Aliens are reportedly "
                    "responsible for the cover-up."
                ),
            ],
        }
    )
    buf = io.StringIO()
    df.to_csv(buf, index=False)
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=sample.csv"},
    )
