"""
evaluate_fake_news.py
----------------------
Portfolio-grade evaluation of the pretrained fake-news model
(hamzab/roberta-fake-news-classification) against a real labeled dataset,
producing accuracy / precision / recall / F1 and a confusion matrix plot.

This does NOT fine-tune anything -- it measures how well the off-the-shelf
pretrained model (used in the app) generalizes to a dataset of your choice,
which is exactly the kind of evaluation you'd write up in a project report.

Supports two dataset formats out of the box:

1. Kaggle "Fake and Real News Dataset" (clmentbisaillon)
   https://www.kaggle.com/datasets/clmentbisaillon/fake-and-real-news-dataset
   -> Download True.csv and Fake.csv, put them in evaluation/data/

2. LIAR dataset (William Yang Wang, 2017)
   https://www.cs.ucsb.edu/~william/data/liar_dataset.zip
   -> Put train.tsv / test.tsv / valid.tsv in evaluation/data/
   -> LIAR has 6 fine-grained labels; this script collapses them to a
      binary Fake/Real label (see LIAR_LABEL_MAP below) since our pretrained
      model is a binary classifier.

Usage:
    python evaluate_fake_news.py --dataset kaggle --data_dir data --sample_size 500
    python evaluate_fake_news.py --dataset liar   --data_dir data --sample_size 500

Outputs:
    - Printed classification report (precision/recall/F1/accuracy)
    - confusion_matrix.png saved to the evaluation/ folder
"""

import argparse
import os
import random
import sys

import pandas as pd
import torch
import torch.nn.functional as F
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
)
from transformers import AutoModelForSequenceClassification, AutoTokenizer

MODEL_NAME = "hamzab/roberta-fake-news-classification"
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

# LIAR's six fine-grained truthfulness labels collapsed to binary.
# "half-true" is genuinely ambiguous -- we drop it rather than force it
# into either bucket, which would just add label noise to the eval.
LIAR_LABEL_MAP = {
    "true": "Real",
    "mostly-true": "Real",
    "false": "Fake",
    "barely-true": "Fake",
    "pants-fire": "Fake",
    "half-true": None,  # dropped
}


def load_kaggle(data_dir: str, sample_size: int) -> pd.DataFrame:
    true_path = os.path.join(data_dir, "True.csv")
    fake_path = os.path.join(data_dir, "Fake.csv")
    if not (os.path.exists(true_path) and os.path.exists(fake_path)):
        sys.exit(
            f"Expected True.csv and Fake.csv in {data_dir}. "
            "Download the Kaggle 'Fake and Real News Dataset' first."
        )
    true_df = pd.read_csv(true_path)
    fake_df = pd.read_csv(fake_path)
    true_df["label"] = "Real"
    fake_df["label"] = "Fake"
    df = pd.concat([true_df, fake_df], ignore_index=True)
    df = df.rename(columns={"title": "title", "text": "content"})
    df = df[["title", "content", "label"]].dropna()
    if sample_size and sample_size < len(df):
        df = df.sample(n=sample_size, random_state=42)
    return df.reset_index(drop=True)


def load_liar(data_dir: str, sample_size: int) -> pd.DataFrame:
    test_path = os.path.join(data_dir, "test.tsv")
    if not os.path.exists(test_path):
        sys.exit(f"Expected test.tsv in {data_dir}. Download the LIAR dataset first.")
    # LIAR has no header row; column 1 = label, column 2 = statement text.
    cols = [
        "id", "label", "statement", "subject", "speaker", "job_title",
        "state", "party", "barely_true_c", "false_c", "half_true_c",
        "mostly_true_c", "pants_fire_c", "context",
    ]
    df = pd.read_csv(test_path, sep="\t", header=None, names=cols)
    df["label"] = df["label"].map(LIAR_LABEL_MAP)
    df = df.dropna(subset=["label", "statement"])
    df["title"] = ""
    df = df.rename(columns={"statement": "content"})
    df = df[["title", "content", "label"]]
    if sample_size and sample_size < len(df):
        df = df.sample(n=sample_size, random_state=42)
    return df.reset_index(drop=True)


def predict_batch(tokenizer, model, titles, contents, batch_size=16):
    preds = []
    for i in range(0, len(contents), batch_size):
        batch_titles = titles[i : i + batch_size]
        batch_contents = contents[i : i + batch_size]
        inputs = [
            f"<title>{t}<content>{c}<end>" for t, c in zip(batch_titles, batch_contents)
        ]
        encoded = tokenizer(
            inputs, max_length=512, padding="max_length", truncation=True, return_tensors="pt"
        )
        with torch.no_grad():
            logits = model(
                encoded["input_ids"].to(DEVICE),
                attention_mask=encoded["attention_mask"].to(DEVICE),
            ).logits
            probs = F.softmax(logits, dim=-1)
        batch_preds = ["Fake" if p[0] > p[1] else "Real" for p in probs.cpu().tolist()]
        preds.extend(batch_preds)
        print(f"  {min(i + batch_size, len(contents))}/{len(contents)}", end="\r")
    print()
    return preds


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dataset", choices=["kaggle", "liar"], required=True)
    parser.add_argument("--data_dir", default="data")
    parser.add_argument("--sample_size", type=int, default=500)
    parser.add_argument("--batch_size", type=int, default=16)
    args = parser.parse_args()

    random.seed(42)

    print(f"Loading {args.dataset} dataset...")
    if args.dataset == "kaggle":
        df = load_kaggle(args.data_dir, args.sample_size)
    else:
        df = load_liar(args.data_dir, args.sample_size)

    print(f"Evaluating on {len(df)} examples...")
    print(f"Loading model {MODEL_NAME} (first run downloads it)...")
    tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
    model = AutoModelForSequenceClassification.from_pretrained(MODEL_NAME).to(DEVICE)
    model.eval()

    preds = predict_batch(
        tokenizer, model, df["title"].tolist(), df["content"].tolist(), args.batch_size
    )
    y_true = df["label"].tolist()

    acc = accuracy_score(y_true, preds)
    print(f"\nAccuracy: {acc:.4f}\n")
    print(classification_report(y_true, preds, labels=["Fake", "Real"]))

    cm = confusion_matrix(y_true, preds, labels=["Fake", "Real"])
    try:
        import matplotlib.pyplot as plt

        fig, ax = plt.subplots(figsize=(4.5, 4))
        im = ax.imshow(cm, cmap="Greens")
        ax.set_xticks([0, 1])
        ax.set_yticks([0, 1])
        ax.set_xticklabels(["Fake", "Real"])
        ax.set_yticklabels(["Fake", "Real"])
        ax.set_xlabel("Predicted")
        ax.set_ylabel("Actual")
        ax.set_title(f"Confusion Matrix ({args.dataset}, n={len(df)})")
        for i in range(2):
            for j in range(2):
                ax.text(j, i, str(cm[i, j]), ha="center", va="center", color="black")
        fig.colorbar(im)
        out_path = os.path.join(os.path.dirname(__file__), "confusion_matrix.png")
        fig.tight_layout()
        fig.savefig(out_path, dpi=150)
        print(f"Saved confusion matrix plot to {out_path}")
    except ImportError:
        print("matplotlib not installed -- skipping confusion matrix plot.")


if __name__ == "__main__":
    main()
