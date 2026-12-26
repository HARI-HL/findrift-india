import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score

silver = pd.read_csv("data/silver_labels.csv").reset_index().rename(columns={"index": "row_id"})
hari = pd.read_csv("data/audit_hari_labeled.csv")
peer = pd.read_csv("data/audit_peer_labeled.csv")
adj = pd.read_csv("data/adjudicate_24_final.csv")

hari["label"] = hari["human_label"].astype(str).str.strip().str.lower()
peer["label"] = peer["human_label"].astype(str).str.strip().str.lower()
adj["final_label"] = adj["final_label"].astype(str).str.strip().str.lower()

# 1. Build 60-row Gold Test Set (36 agreed + 24 adjudicated)
m = pd.merge(hari[["row_id", "source", "title", "label"]], peer[["row_id", "label"]], on="row_id", suffixes=("_hari", "_peer"))
agreed = m[m["label_hari"] == m["label_peer"]][["row_id", "source", "title", "label_hari"]].rename(columns={"label_hari": "label"})
resolved = adj[["row_id", "source", "title", "final_label"]].rename(columns={"final_label": "label"})

gold = pd.concat([agreed, resolved], ignore_index=True).sort_values("row_id").reset_index(drop=True)
gold = gold.merge(silver[["row_id", "has_indian_jargon", "silver_label"]], on="row_id", how="left")

# Silver vs Gold agreement check
silver_acc = accuracy_score(gold["label"], gold["silver_label"])
print(f"[OK] Gold Test Set frozen: {len(gold)} rows -> data/gold_test.csv")
print(f"[INFO] Gold class counts:\n{gold['label'].value_counts().to_string()}")
print(f"[INFO] Silver-vs-Gold accuracy on 60 audit rows: {silver_acc:.1%}")

gold[["row_id", "source", "title", "has_indian_jargon", "label"]].to_csv("data/gold_test.csv", index=False, encoding="utf-8")

# 2. Split remaining 136 rows into train (80%) and val (20%)
pool = silver[~silver["row_id"].isin(gold["row_id"])].copy()
pool = pool.rename(columns={"silver_label": "label"})[["row_id", "source", "title", "has_indian_jargon", "label"]]

train_df, val_df = train_test_split(pool, test_size=0.2, random_state=42, stratify=pool["label"])
train_df.to_csv("data/train.csv", index=False, encoding="utf-8")
val_df.to_csv("data/val.csv", index=False, encoding="utf-8")

print(f"[OK] Train split: {len(train_df)} rows -> data/train.csv")
print(f"[OK] Val split:   {len(val_df)} rows -> data/val.csv")
