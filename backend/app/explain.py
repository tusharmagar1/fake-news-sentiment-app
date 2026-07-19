from lime.lime_text import LimeTextExplainer
import numpy as np
from . import models

# Limit samples for speed in this demo
NUM_SAMPLES = 50


def explain_sentiment(text: str):
    """Return LIME word weights for the sentiment model.

    Returns a list of dicts: [{"word": str, "weight": float}, ...]
    Positive weight → pushed model toward POSITIVE/Real.
    Negative weight → pushed model toward NEGATIVE/Fake.
    """
    if not models.sentiment_pipeline:
        models.preload_models()

    explainer = LimeTextExplainer(class_names=["NEGATIVE", "POSITIVE"])

    def predict_proba(texts):
        results = models.sentiment_pipeline(texts, top_k=None)
        # We need a 2-D NumPy array of shape (len(texts), 2) for LIME.
        # Index 0 = NEGATIVE, 1 = POSITIVE — sorted alphabetically.
        probs = []
        for res in results:
            res.sort(key=lambda x: x["label"])
            probs.append([x["score"] for x in res])
        return np.array(probs)

    exp = explainer.explain_instance(
        text, predict_proba, num_features=10, num_samples=NUM_SAMPLES
    )
    # Cast to python native str and float to prevent JSON serialization issues with numpy types
    return [{"word": str(word), "weight": float(weight)} for word, weight in exp.as_list()]


def explain_fake_news(title: str, content: str):
    """Return LIME word weights for the fake-news model.

    Returns a list of dicts: [{"word": str, "weight": float}, ...]
    Positive weight → pushed model toward Real.
    Negative weight → pushed model toward Fake.
    """
    if not models.fake_news_pipeline:
        models.preload_models()

    text = (title + " " + content).strip()
    explainer = LimeTextExplainer(class_names=["Fake", "Real"])

    def predict_proba(texts):
        results = models.fake_news_pipeline(texts, top_k=None)
        # We need a 2-D NumPy array of shape (len(texts), 2) for LIME.
        probs = []
        for res in results:
            res.sort(key=lambda x: x["label"])  # FAKE, TRUE
            probs.append([x["score"] for x in res])
        return np.array(probs)

    exp = explainer.explain_instance(
        text, predict_proba, num_features=10, num_samples=NUM_SAMPLES
    )
    # Cast to python native str and float to prevent JSON serialization issues with numpy types
    return [{"word": str(word), "weight": float(weight)} for word, weight in exp.as_list()]
