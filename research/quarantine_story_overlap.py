import pandas as pd
from pathlib import Path

root = Path("research/data/sentfin")

pairs = pd.read_csv(root / "same_story_candidates.csv")

df = pd.read_csv(
    root / "company_labels.csv",
    usecols=["headline_key", "headline", "split"]
).drop_duplicates("headline_key")

# Quarantine flagged development headlines
dev_flags = pairs.loc[
    (pairs["split_a"] == "train") &
    (pairs["split_b"] == "dev"),
    "headline_b"
]

# Quarantine flagged historical test headlines
test_flags = pairs.loc[
    pairs["split_b"] == "test",
    "headline_b"
]

quarantine = df[
    ((df["split"] == "dev") &
     df["headline"].isin(dev_flags)) |
    ((df["split"] == "test") &
     df["headline"].isin(test_flags))
].copy()

assert not quarantine["split"].eq("train").any()

quarantine.to_csv(
    root / "story_quarantine.csv",
    index=False
)

print("Quarantined headlines:")
print(quarantine["split"].value_counts())

retained = df[
    ~df["headline_key"].isin(quarantine["headline_key"])
]

print("\nRetained headlines:")
print(retained["split"].value_counts())

print("\nTraining data unchanged:",
      len(retained[retained["split"] == "train"]) == 7475)

print("Original datasets preserved.")
