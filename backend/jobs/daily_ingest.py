import os
import sys
import feedparser
import torch
import yfinance as yf
from transformers import AutoModelForSequenceClassification, AutoTokenizer

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from db import get_conn

RSS_FEEDS = [
    ("Economic Times Markets", "https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms"),
    ("Livemint Markets", "https://www.livemint.com/rss/markets"),
]

JARGON_KEYWORDS = (
    "rbi", "repo", "sebi", "nifty", "sensex", "fii", "dii", "ipo",
    "rupee", "inr", "gst", "budget", "promoter", "q1", "q2", "q3", "q4",
)

MODEL_NAME = "ProsusAI/finbert"
LABELS = ("positive", "negative", "neutral")


def score_headlines(titles):
    if not titles:
        return []
    tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
    model = AutoModelForSequenceClassification.from_pretrained(MODEL_NAME)
    model.eval()
    results = []
    batch_size = 16
    with torch.no_grad():
        for i in range(0, len(titles), batch_size):
            batch = titles[i : i + batch_size]
            enc = tokenizer(batch, padding=True, truncation=True, max_length=128, return_tensors="pt")
            probs = torch.softmax(model(**enc).logits, dim=-1)
            for p in probs:
                idx = int(torch.argmax(p).item())
                results.append((LABELS[idx], float(p[idx].item())))
    return results


def ingest_rss():
    candidates = []
    seen = set()
    for source, url in RSS_FEEDS:
        feed = feedparser.parse(url)
        for entry in feed.entries:
            title = " ".join((entry.get("title") or "").split()).strip()
            if not title or title in seen:
                continue
            seen.add(title)
            candidates.append({
                "source": source,
                "title": title,
                "link": entry.get("link"),
                "published_at": entry.get("published") or entry.get("updated"),
                "has_indian_jargon": any(k in title.lower() for k in JARGON_KEYWORDS),
            })

    if not candidates:
        print("[INFO] No RSS entries fetched.")
        return 0

    with get_conn() as conn:
        with conn.cursor() as cur:
            titles = [c["title"] for c in candidates]
            cur.execute("SELECT title FROM headlines WHERE title = ANY(%s)", (titles,))
            existing = {r["title"] for r in cur.fetchall()}

            new_rows = [c for c in candidates if c["title"] not in existing]
            if not new_rows:
                print("[INFO] All fetched headlines already exist in Neon.")
                return 0

            scores = score_headlines([c["title"] for c in new_rows])
            insert_sql = """
                INSERT INTO headlines (
                    source, title, link, published_at, has_indian_jargon,
                    gold_label, base_label, base_conf
                )
                VALUES (%s, %s, %s, %s, %s, NULL, %s, %s)
                ON CONFLICT (title) DO NOTHING
            """
            rows = [
                (
                    c["source"], c["title"], c["link"], c["published_at"],
                    c["has_indian_jargon"], label, conf,
                )
                for c, (label, conf) in zip(new_rows, scores)
            ]
            cur.executemany(insert_sql, rows)
        conn.commit()
    print(f"[OK] Inserted {len(rows)} new headlines (gold_label=NULL).")
    return len(rows)


def ingest_nifty():
    df = yf.download("^NSEI", period="10d", interval="1d", progress=False, auto_adjust=False)
    if df is None or df.empty:
        print("[WARN] No Nifty 50 price rows returned.")
        return 0

    if hasattr(df.columns, "nlevels") and df.columns.nlevels > 1:
        df.columns = df.columns.get_level_values(0)

    upsert_sql = """
        INSERT INTO nifty_prices (trade_date, open_price, high_price, low_price, close_price, volume)
        VALUES (%s, %s, %s, %s, %s, %s)
        ON CONFLICT (trade_date) DO UPDATE SET
            open_price = EXCLUDED.open_price,
            high_price = EXCLUDED.high_price,
            low_price = EXCLUDED.low_price,
            close_price = EXCLUDED.close_price,
            volume = EXCLUDED.volume
    """
    rows = []
    for idx, r in df.iterrows():
        close_val = r.get("Close")
        if close_val is None or close_val != close_val:
            continue
        rows.append((
            idx.date(),
            None if r.get("Open") != r.get("Open") else float(r["Open"]),
            None if r.get("High") != r.get("High") else float(r["High"]),
            None if r.get("Low") != r.get("Low") else float(r["Low"]),
            float(close_val),
            None if r.get("Volume") != r.get("Volume") else int(r["Volume"]),
        ))

    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.executemany(upsert_sql, rows)
        conn.commit()
    print(f"[OK] Upserted {len(rows)} Nifty 50 rows.")
    return len(rows)




def ingest_tickers_and_stocks():
    from jobs.ticker_map import extract_tickers

    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT h.id, h.title
                FROM headlines h
                LEFT JOIN headline_tickers ht ON ht.headline_id = h.id
                WHERE ht.headline_id IS NULL;
            """)
            unmapped = cur.fetchall()

            mappings = []
            for r in unmapped:
                tickers = extract_tickers(r["title"])
                for idx, t in enumerate(tickers):
                    mappings.append((r["id"], t, idx == 0))

            if mappings:
                cur.executemany("""
                    INSERT INTO headline_tickers (headline_id, ticker, is_primary)
                    VALUES (%s, %s, %s)
                    ON CONFLICT (headline_id, ticker) DO NOTHING;
                """, mappings)

            cur.execute("SELECT DISTINCT ticker FROM headline_tickers ORDER BY ticker;")
            active_tickers = [r["ticker"] for r in cur.fetchall()]
        conn.commit()

    print(f"[OK] Mapped {len(mappings)} new headline-ticker links across {len(active_tickers)} active tickers.")

    if not active_tickers:
        return 0

    df = yf.download(
        active_tickers,
        period="10d",
        interval="1d",
        group_by="ticker",
        auto_adjust=False,
        progress=False,
        threads=True,
    )
    if df is None or df.empty:
        print("[WARN] No stock price rows returned.")
        return 0

    rows = []
    for t in active_tickers:
        try:
            sub = df[t] if len(active_tickers) > 1 else df
        except KeyError:
            continue
        if sub is None or sub.empty:
            continue
        for ts, r in sub.iterrows():
            close_val = r.get("Close")
            if close_val is None or close_val != close_val:
                continue
            rows.append((
                t,
                ts.date(),
                None if r.get("Open") != r.get("Open") else float(r["Open"]),
                None if r.get("High") != r.get("High") else float(r["High"]),
                None if r.get("Low") != r.get("Low") else float(r["Low"]),
                float(close_val),
                0 if r.get("Volume") != r.get("Volume") else int(r["Volume"]),
            ))

    if rows:
        upsert_sql = """
            INSERT INTO stock_prices (ticker, trade_date, open_price, high_price, low_price, close_price, volume)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (ticker, trade_date) DO UPDATE SET
                open_price = EXCLUDED.open_price,
                high_price = EXCLUDED.high_price,
                low_price = EXCLUDED.low_price,
                close_price = EXCLUDED.close_price,
                volume = EXCLUDED.volume;
        """
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.executemany(upsert_sql, rows)
            conn.commit()

    print(f"[OK] Upserted {len(rows)} stock_prices rows.")
    return len(rows)


if __name__ == "__main__":
    ingest_rss()
    ingest_nifty()
    ingest_tickers_and_stocks()
