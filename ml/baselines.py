import os
import re
import pandas as pd
from transformers import pipeline

POS_WORDS = {
    "surge", "surges", "rally", "rallies", "jump", "jumps", "gain", "gains",
    "profit", "profits", "beat", "beats", "growth", "high", "upgrade", "buy",
    "dividend", "expansion", "record", "zoom", "zooms", "soar", "soars"
}
NEG_WORDS = {
    "fall", "falls", "drop", "drops", "slump", "slumps", "loss", "losses",
    "decline", "plunge", "plunges", "crash", "penalty", "fraud", "default",
    "pledge", "pledges", "nclt", "sebi", "notice", "downgrade", "cut", "cuts",
    "lower circuit", "outflow", "probe", "warning", "debt", "risk"
}
INDIA_JARGON = [
    "promoter", "pledge", "nclt", "sebi", "qip", "fii", "dii",
    "lakh", "crore", "circuit", "rights issue", "rbi", "nifty", "sensex", "ipo"
]


def lexicon_score(text: str) -> str:
    lower = text.lower()
    tokens = set(re.findall(r"[a-z]+", lower))
    pos = len(tokens & POS_WORDS)
    neg = len(tokens & NEG_WORDS)
    if "lower circuit" in lower:
        neg += 1
    if pos > neg:
        return "positive"
    if neg > pos:
        return "negative"
    return "neutral"


def find_indian_terms(text: str) -> str:
    lower = text.lower()
    found = [term for term in INDIA_JARGON if term in lower]
    return ", ".join(found)


if __name__ == "__main__":
    os.makedirs("ml/artifacts", exist_ok=True)
    df = pd.read_csv("data/raw_headlines.csv").head(50).copy()

    print("[INFO] Loading ProsusAI/finbert (first run downloads ~440MB)...")
    clf = pipeline("text-classification", model="ProsusAI/finbert", top_k=None)

    results = []
    for _, row in df.iterrows():
        title = str(row["title"])
        lex_label = lexicon_score(title)
        scores = clf(title, truncation=True, max_length=128)[0]
        score_map = {item["label"].lower(): round(item["score"], 4) for item in scores}
        finbert_label = max(score_map, key=score_map.get)
        finbert_conf = score_map[finbert_label]
        terms = find_indian_terms(title)

        results.append({
            "source": row["source"],
            "title": title,
            "lexicon_label": lex_label,
            "finbert_label": finbert_label,
            "finbert_conf": finbert_conf,
            "pos_prob": score_map.get("positive", 0.0),
            "neg_prob": score_map.get("negative", 0.0),
            "neu_prob": score_map.get("neutral", 0.0),
            "disagree": lex_label != finbert_label,
            "indian_terms": terms,
        })

    out_df = pd.DataFrame(results)
    out_df.to_csv("ml/artifacts/phase1_baseline.csv", index=False, encoding="utf-8")

    disagree_df = out_df[out_df["disagree"]]
    print(f"\n[OK] Scored {len(out_df)} headlines -> ml/artifacts/phase1_baseline.csv")
    print(f"[INFO] Disagreements between Lexicon & Base FinBERT: {len(disagree_df)} / {len(out_df)}")
    print("\nTop 5 Disagreement Examples:")
    for _, r in disagree_df.head(5).iterrows():
        print(f"  - {r['title']}")
        print(f"    Lexicon: {r['lexicon_label']} | FinBERT: {r['finbert_label']} ({r['finbert_conf']}) | Terms: [{r['indian_terms']}]")
