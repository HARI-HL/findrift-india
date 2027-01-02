import pandas as pd
from pathlib import Path

root = Path("research/data/sentfin")

quarantine = pd.read_csv(root / "story_quarantine.csv")
excluded = set(quarantine["headline_key"])

for name in ["headline_labels", "company_labels"]:
    df = pd.read_csv(root / f"{name}.csv")

    screened = df[
        ~df["headline_key"].isin(excluded)
    ].copy()

    assert screened[screened["split"] == "train"].equals(
        df[df["split"] == "train"]
    )

    assert not screened["headline_key"].isin(excluded).any()

    screened.to_csv(
        root / f"{name}_screened.csv",
        index=False
    )

    print(f"\n{name}_screened.csv")
    print(screened["split"].value_counts())
    print("Training unchanged: PASS")
    print("Quarantine exclusion: PASS")
