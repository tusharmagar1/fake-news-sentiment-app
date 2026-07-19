from transformers import pipeline

sentiment_model_name = "distilbert-base-uncased-finetuned-sst-2-english"
fake_news_model_name = "hamzab/roberta-fake-news-classification"

# Global variables to cache the pipelines
sentiment_pipeline = None
fake_news_pipeline = None

def preload_models():
    global sentiment_pipeline, fake_news_pipeline
    if sentiment_pipeline is None:
        sentiment_pipeline = pipeline("text-classification", model=sentiment_model_name, top_k=None)
    if fake_news_pipeline is None:
        fake_news_pipeline = pipeline("text-classification", model=fake_news_model_name, top_k=None)

def predict_sentiment(text: str) -> dict:
    global sentiment_pipeline
    if not sentiment_pipeline:
        preload_models()
    
    results = sentiment_pipeline(text[:512]) # basic truncation
    raw_probs = {res["label"]: res["score"] for res in results[0]}
    
    neg_score = 0.5
    pos_score = 0.5
    for k, v in raw_probs.items():
        kl = k.lower()
        if kl.startswith('n'):
            neg_score = v
        elif kl.startswith('p') or kl.startswith('pos') or kl.startswith('1') or kl.startswith('positive'):
            pos_score = v
            
    probs = {
        "NEGATIVE": neg_score,
        "POSITIVE": pos_score
    }
    best_label = "NEGATIVE" if neg_score > pos_score else "POSITIVE"
    return {
        "label": best_label,
        "score": probs[best_label],
        "probabilities": probs
    }

def predict_fake_news(title: str, content: str) -> dict:
    global fake_news_pipeline
    if not fake_news_pipeline:
        preload_models()
        
    text = (title + " " + content).strip()
    results = fake_news_pipeline(text[:512]) # basic truncation
    raw_probs = {res["label"]: res["score"] for res in results[0]}
    
    # Map FAKE/TRUE or other variants to Fake/Real
    fake_score = 0.5
    real_score = 0.5
    for k, v in raw_probs.items():
        kl = k.lower()
        if kl.startswith('f') or kl == 'label_0':
            fake_score = v
        elif kl.startswith('t') or kl.startswith('r') or kl == 'label_1':
            real_score = v
            
    probs = {
        "Fake": fake_score,
        "Real": real_score
    }
    
    best_label = "Fake" if fake_score > real_score else "Real"
    return {
        "label": best_label,
        "score": probs[best_label],
        "probabilities": probs
    }
