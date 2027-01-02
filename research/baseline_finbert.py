import pandas as pd
import torch
from transformers import AutoTokenizer, AutoModelForSequenceClassification
from sklearn.metrics import accuracy_score, f1_score

df = pd.read_csv("research/data/sentfin/headline_labels.csv")
dev = df[df["split"] == "dev"].copy()

model_name = "ProsusAI/finbert"
tokenizer = AutoTokenizer.from_pretrained(model_name)
model = AutoModelForSequenceClassification.from_pretrained(model_name)

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
model.to(device)
model.eval()

label_map = {
    int(k): v.lower()
    for k, v in model.config.id2label.items()
}

assert set(label_map.values()) == {"positive", "negative", "neutral"}

print("Device:", device)
print("Label mapping:", label_map)
print("Development headlines:", len(dev))

predictions = []
headlines = dev["headline"].tolist()

with torch.inference_mode():
    for i in range(0, len(headlines), 16):
        inputs = tokenizer(
            headlines[i:i+16],
            padding=True,
            truncation=True,
            max_length=64,
            return_tensors="pt"
        ).to(device)

        logits = model(**inputs).logits
        predictions.extend(
            label_map[p] for p in logits.argmax(dim=1).tolist()
        )

        if i % 160 == 0:
            print("Processed:", len(predictions), "/", len(dev))

print("Model: Base FinBERT")
print("Accuracy:", accuracy_score(dev["label"], predictions))
print("Macro-F1:", f1_score(
    dev["label"], predictions, average="macro"
))

dev["prediction"] = predictions
dev.to_csv("research/data/sentfin/base_dev_predictions.csv", index=False)
