import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from itertools import combinations
from pathlib import Path

root = Path("research/data/sentfin")

df = pd.read_csv(root / "company_labels.csv")
df = df[["headline_key", "headline", "split"]]
df = df.drop_duplicates("headline_key").reset_index(drop=True)

THRESHOLD = 0.65

vectorizer = TfidfVectorizer(
    analyzer="char_wb",
    ngram_range=(3, 5),
    norm="l2"
)

X = vectorizer.fit_transform(df["headline_key"])

records = []

for split_a, split_b in combinations(["train", "dev", "test"], 2):

    a = df.index[df["split"] == split_a].tolist()
    b = df.index[df["split"] == split_b].tolist()

    count = 0

    for start in range(0, len(a), 256):
        batch = a[start:start+256]

        scores = (X[batch] @ X[b].T).tocoo()

        for i, j, score in zip(
            scores.row, scores.col, scores.data
        ):
            if score >= THRESHOLD:
                records.append({
                    "split_a": split_a,
                    "split_b": split_b,
                    "headline_a": df.loc[batch[i], "headline"],
                    "headline_b": df.loc[b[j], "headline"],
                    "similarity": round(float(score), 4)
                })
                count += 1

    print(f"{split_a} vs {split_b}: {count} candidates")

columns = [
    "split_a", "split_b",
    "headline_a", "headline_b", "similarity"
]

result = pd.DataFrame(records, columns=columns)
result = result.sort_values("similarity", ascending=False)

output = root / "same_story_candidates.csv"
result.to_csv(output, index=False)

print("\nTotal candidates:", len(result))
print("Saved:", output)
print("\nTop 10 candidates:")
print(result.head(10).to_string(index=False))
