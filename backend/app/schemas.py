from typing import Dict, List, Optional, Any
from pydantic import BaseModel


class TextAnalyzeRequest(BaseModel):
    title: Optional[str] = None
    content: str
    explain: bool = True


class UrlAnalyzeRequest(BaseModel):
    url: str
    explain: bool = True


class ModelPrediction(BaseModel):
    label: str
    score: float
    probabilities: Dict[str, float]


class WordWeight(BaseModel):
    """One LIME explanation entry: a word and its signed weight."""
    word: str
    weight: float


class AnalyzeResponse(BaseModel):
    title: str
    content: str
    source_url: Optional[str] = None
    sentiment: ModelPrediction
    fake_news: ModelPrediction
    sentiment_explanation: Optional[List[WordWeight]] = None
    fake_news_explanation: Optional[List[WordWeight]] = None


class BatchRow(BaseModel):
    row_index: int
    title: str
    content: str
    sentiment: ModelPrediction
    fake_news: ModelPrediction
    error: Optional[str] = None


class BatchAnalyzeResponse(BaseModel):
    total_rows: int
    results: List[BatchRow]
