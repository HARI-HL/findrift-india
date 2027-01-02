import pandas as pd
from sklearn.metrics import accuracy_score, f1_score

df = pd.read_csv("research/data/sentfin/headline_labels.csv")

train = df[df["split"] == "train"]
dev = df[df["split"] == "dev"]

majority = train["label"].mode()[0]
predictions = [majority] * len(dev)

print("Model: Majority Class")
print("Training headlines:", len(train))
print("Development headlines:", len(dev))
print("Majority label:", majority)
print("Accuracy:", accuracy_score(dev["label"], predictions))
print("Macro-F1:", f1_score(
    dev["label"], predictions,
    labels=["positive", "negative", "neutral"],
    average="macro", zero_division=0
))
