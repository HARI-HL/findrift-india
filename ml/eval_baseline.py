import json
import numpy as np
import pandas as pd
import torch
from transformers import AutoTokenizer, AutoModelForSequenceClassification
from sklearn.metrics import accuracy_score, f1_score, classification_report

MODEL_NAME = "ProsusAI/finbert"
df = pd.read_csv("data/gold_test.csv")

tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
model = AutoModelForSequenceClassification.from_pretrained(MODEL_NAME)
model.eval()

id2label = {int(k): v.lower() for k, v in model.config.id2label.items()}

preds, confs = [], []
with torch.no_grad():
    for text in df["title"].tolist():
        inputs = tokenizer(text, return_tensors="pt", truncation=True, max_length=128)
        probs = torch.softmax(model(**inputs).logits, dim=-1).squeeze().numpy()
        idx = int(np.argmax(probs))
        preds.append(id2label[idx])
        confs.append(float(probs[idx]))

df["pred"] = preds
df["conf"] = confs
df["correct"] = (df["pred"] == df["label"]).astype(int)

def compute_ece(y_correct, y_conf, n_bins=10):
    bins = np.linspace(0.0, 1.0, n_bins + 1)
    ece = 0.0
    for i in range(n_bins):
        mask = (y_conf > bins[i]) & (y_conf <= bins[i + 1])
        if mask.sum() > 0:
            ece += (mask.sum() / len(y_conf)) * abs(y_correct[mask].mean() - y_conf[mask].mean())
    return float(ece)

acc = accuracy_score(df["label"], df["pred"])
macro_f1 = f1_score(df["label"], df["pred"], average="macro")
ece = compute_ece(df["correct"].values, df["conf"].values)

jargon_df = df[df["has_indian_jargon"] == "yes"]
general_df = df[df["has_indian_jargon"] == "no"]

jargon_f1 = f1_score(jargon_df["label"], jargon_df["pred"], average="macro")
general_f1 = f1_score(general_df["label"], general_df["pred"], average="macro")

print("\n=== Phase 3 'BEFORE' Baseline (Untouched ProsusAI/finbert on 60-row Gold Test) ===")
print(f"Overall Accuracy : {acc:.4f}")
print(f"Overall Macro-F1 : {macro_f1:.4f}")
print(f"Overall ECE      : {ece:.4f}")
print(f"Jargon Macro-F1  : {jargon_f1:.4f} (n={len(jargon_df)})")
print(f"General Macro-F1 : {general_f1:.4f} (n={len(general_df)})")
print("\nClassification Report:")
print(classification_report(df["label"], df["pred"], digits=4))

metrics = {
    "model": MODEL_NAME,
    "n_test": len(df),
    "accuracy": round(acc, 4),
    "macro_f1": round(macro_f1, 4),
    "ece": round(ece, 4),
    "jargon_macro_f1": round(jargon_f1, 4),
    "general_macro_f1": round(general_f1, 4),
}
with open("ml/artifacts/phase3_before_metrics.json", "w", encoding="utf-8") as f:
    json.dump(metrics, f, indent=2)

df.to_csv("ml/artifacts/phase3_before_preds.csv", index=False, encoding="utf-8")
print("[OK] Saved ml/artifacts/phase3_before_metrics.json and phase3_before_preds.csv")
