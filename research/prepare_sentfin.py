import ast
import re
import pandas as pd
from pathlib import Path
from collections import defaultdict
from sklearn.model_selection import train_test_split

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT.parent / "SEntFiN" / "SEntFiN.csv"
OUT = ROOT / "research" / "data" / "sentfin"
OUT.mkdir(parents=True, exist_ok=True)

df = pd.read_csv(SOURCE)

def parse(value):
    try:
        return ast.literal_eval(value)
    except (SyntaxError, ValueError):
        return ast.literal_eval(
            re.sub(r"(?<=\w)'(?=\w)", r"\\'", value)
        )

groups = defaultdict(dict)
original_titles = {}
company_names = {}

for _, row in df.iterrows():
    title = row["Title"].strip()
    key = " ".join(title.lower().split())
    original_titles.setdefault(key, title)

    for company, label in parse(row["Decisions"]).items():
        assert label in {"positive", "negative", "neutral"}
        ckey = company.strip().lower()
        company_names.setdefault((key, ckey), company.strip())
        groups[key].setdefault(ckey, set()).add(label)

records = []
conflicts = []
headline_records = []

for key, companies in groups.items():
    all_labels = set().union(*companies.values())

    for company, labels in companies.items():
        record = {
            "headline_key": key,
            "headline": original_titles[key],
            "company": company_names[(key, company)]
        }

        if len(labels) > 1:
            conflicts.append({
                **record,
                "conflicting_labels": ", ".join(sorted(labels))
            })
        else:
            records.append({
                **record,
                "label": next(iter(labels))
            })

    if len(all_labels) == 1:
        headline_records.append({
            "headline_key": key,
            "headline": original_titles[key],
            "label": next(iter(all_labels))
        })

company_df = pd.DataFrame(records)
headline_df = pd.DataFrame(headline_records)

keys = sorted(company_df["headline_key"].unique())

train, remaining = train_test_split(
    keys, test_size=0.30, random_state=42
)

dev, test = train_test_split(
    remaining, test_size=0.50, random_state=42
)

assert not set(train) & set(dev)
assert not set(train) & set(test)
assert not set(dev) & set(test)

split_map = {
    key: split
    for split, items in [
        ("train", train),
        ("dev", dev),
        ("test", test)
    ]
    for key in items
}

for data in [company_df, headline_df]:
    data["split"] = data["headline_key"].map(split_map)
    assert data["split"].notna().all()

company_df.to_csv(OUT / "company_labels.csv", index=False)
headline_df.to_csv(OUT / "headline_labels.csv", index=False)
pd.DataFrame(conflicts).to_csv(
    OUT / "contradictory_pairs.csv", index=False
)

print("Original rows:", len(df))
print("Valid company-level pairs:", len(company_df))
print("Excluded contradictory pairs:", len(conflicts))
print("Single-sentiment headlines:", len(headline_df))

print("\nUnique headlines per split:")
print(pd.Series(split_map).value_counts())

print("\nCompany-level examples per split:")
print(company_df["split"].value_counts())

print("\nHeadline overlap: NONE")
print("Files saved to:", OUT)
