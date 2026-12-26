import pandas as pd

df = pd.read_csv("data/silver_labels.csv")

# Take 30 Indian-jargon headlines + 30 general headlines (fixed seed for reproducibility)
jargon_df = df[df["has_indian_jargon"] == "yes"].sample(n=30, random_state=42)
other_df = df[df["has_indian_jargon"] == "no"].sample(n=30, random_state=42)

audit = pd.concat([jargon_df, other_df]).sample(frac=1, random_state=42).reset_index()
audit = audit.rename(columns={"index": "row_id"})

# Blind version: hide silver_label and rationale so annotators don't get biased
blind = audit[["row_id", "source", "title"]].copy()
blind["human_label"] = ""

blind.to_csv("data/audit_hari.csv", index=False, encoding="utf-8")
blind.to_csv("data/audit_peer.csv", index=False, encoding="utf-8")

print(f"[OK] Created 60-row blind audit files:")
print("  -> data/audit_hari.csv (for you)")
print("  -> data/audit_peer.csv (send to your peer)")
print("Instructions: Fill 'human_label' with ONLY: positive, negative, or neutral.")
