import pandas as pd
from sklearn.pipeline import Pipeline
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score

df = pd.read_csv("research/data/sentfin/headline_labels.csv")
train = df[df["split"] == "train"]
dev = df[df["split"] == "dev"]

model = Pipeline([
    ("tfidf", TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)),
    ("classifier", LogisticRegression(max_iter=1000, random_state=42))
])

model.fit(train["headline"], train["label"])
pred = model.predict(dev["headline"])

print("Model: TF-IDF + Logistic Regression")
print("Accuracy:", accuracy_score(dev["label"], pred))
print("Macro-F1:", f1_score(dev["label"], pred, average="macro"))
