import os
import pandas as pd
from db import get_conn

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREDS_CSV = os.path.join(ROOT, "ml", "artifacts", "phase3_before_preds.csv")
NIFTY_CSV = os.path.join(ROOT, "data", "nifty50_prices.csv")

# 1. Load audited headlines + Base FinBERT predictions
df_h = pd.read_csv(PREDS_CSV)

# 2. Load Nifty 50 CSV robustly (handles yfinance multi-row headers)
raw_nifty = pd.read_csv(NIFTY_CSV)
date_col = raw_nifty.columns[0]
raw_nifty["_date"] = pd.to_datetime(raw_nifty[date_col], errors="coerce")
df_n = raw_nifty.dropna(subset=["_date"]).copy()

def get_num(row, names, fallback_idx):
    for name in names:
        if name in row.index:
            val = pd.to_numeric(row[name], errors="coerce")
            if pd.notna(val):
                return float(val)
    val = pd.to_numeric(row.iloc[fallback_idx], errors="coerce")
    return float(val) if pd.notna(val) else None

with get_conn() as conn:
    with conn.cursor() as cur:
        # Insert headlines
        h_count = 0
        for _, row in df_h.iterrows():
            jargon = str(row.get("has_indian_jargon", "no")).strip().lower() in ("yes", "true", "1")
            cur.execute(
                '''
                INSERT INTO headlines (
                    source, title, link, published_at,
                    has_indian_jargon, gold_label, base_label, base_conf
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (title) DO UPDATE SET
                    has_indian_jargon = EXCLUDED.has_indian_jargon,
                    gold_label = EXCLUDED.gold_label,
                    base_label = EXCLUDED.base_label,
                    base_conf = EXCLUDED.base_conf
                ''',
                (
                    str(row.get("source", "Audit_Slice")),
                    str(row["title"]).strip(),
                    str(row.get("link", "")) if pd.notna(row.get("link", None)) else None,
                    str(row.get("published", "")) if pd.notna(row.get("published", None)) else None,
                    jargon,
                    str(row["label"]).strip().lower(),
                    str(row["pred"]).strip().lower(),
                    float(row["conf"]),
                ),
            )
            h_count += 1

        # Insert Nifty 50 prices
        n_count = 0
        for _, row in df_n.iterrows():
            trade_date = row["_date"].date()
            close_p = get_num(row, ["Close", "close"], 1)
            high_p = get_num(row, ["High", "high"], 2)
            low_p = get_num(row, ["Low", "low"], 3)
            open_p = get_num(row, ["Open", "open"], 4)
            vol_val = get_num(row, ["Volume", "volume"], 5)
            volume = int(vol_val) if vol_val is not None else 0

            if close_p is None:
                continue

            cur.execute(
                '''
                INSERT INTO nifty_prices (trade_date, open_price, high_price, low_price, close_price, volume)
                VALUES (%s, %s, %s, %s, %s, %s)
                ON CONFLICT (trade_date) DO UPDATE SET
                    open_price = EXCLUDED.open_price,
                    high_price = EXCLUDED.high_price,
                    low_price = EXCLUDED.low_price,
                    close_price = EXCLUDED.close_price,
                    volume = EXCLUDED.volume
                ''',
                (trade_date, open_p, high_p, low_p, close_p, volume),
            )
            n_count += 1

    conn.commit()

print(f"[OK] Seeded {h_count} audited headlines into Neon.")
print(f"[OK] Seeded {n_count} Nifty 50 trading days into Neon.")
