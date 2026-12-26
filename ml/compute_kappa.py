import pandas as pd
from sklearn.metrics import cohen_kappa_score

hari = pd.read_csv("data/audit_hari_labeled.csv")
peer = pd.read_csv("data/audit_peer_labeled.csv")

hari["label"] = hari["human_label"].astype(str).str.strip().str.lower()
peer["label"] = peer["human_label"].astype(str).str.strip().str.lower()

m = pd.merge(
    hari[["row_id", "source", "title", "label"]],
    peer[["row_id", "label"]],
    on="row_id",
    suffixes=("_hari", "_peer"),
)

kappa = cohen_kappa_score(m["label_hari"], m["label_peer"])
agree_n = (m["label_hari"] == m["label_peer"]).sum()
print(f"[OK] Agreement: {agree_n}/{len(m)} ({agree_n/len(m):.1%})")
print(f"[OK] Cohen's Kappa: {kappa:.4f}")

dis = m[m["label_hari"] != m["label_peer"]].copy()
dis["final_label"] = ""
dis.to_csv("data/adjudicate_24.csv", index=False, encoding="utf-8")
print(f"[OK] Exported {len(dis)} disagreements -> data/adjudicate_24.csv")
