import os
from datetime import datetime, timezone
import feedparser
import pandas as pd
import yfinance as yf

FEEDS = {
    "ET_Stocks": "https://economictimes.indiatimes.com/markets/stocks/rssfeeds/2146842.cms",
    "ET_Markets": "https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms",
    "Livemint_Markets": "https://www.livemint.com/rss/markets",
    "Livemint_Companies": "https://www.livemint.com/rss/companies",
}

os.makedirs("data", exist_ok=True)
now_utc = datetime.now(timezone.utc).isoformat()

rows = []
for source, url in FEEDS.items():
    feed = feedparser.parse(url)
    for entry in feed.entries:
        title = entry.get("title", "").strip()
        if title:
            rows.append({
                "source": source,
                "title": title,
                "link": entry.get("link", "").strip(),
                "published": entry.get("published", "").strip(),
                "fetched_utc": now_utc,
            })

new_df = pd.DataFrame(rows).drop_duplicates(subset=["title"])
raw_path = "data/raw_headlines.csv"

if os.path.exists(raw_path):
    old_df = pd.read_csv(raw_path)
    combined = pd.concat([old_df, new_df], ignore_index=True)
    combined = combined.drop_duplicates(subset=["title"], keep="first").reset_index(drop=True)
    added = len(combined) - len(old_df)
else:
    combined = new_df.reset_index(drop=True)
    added = len(combined)

combined.to_csv(raw_path, index=False, encoding="utf-8")
print(f"[OK] Added {added} new unique headlines. Total in {raw_path}: {len(combined)}")

# Refresh Nifty 50 price history
nifty = yf.download("^NSEI", period="6mo", interval="1d", progress=False)
nifty.to_csv("data/nifty50_prices.csv")
print(f"[OK] Updated data/nifty50_prices.csv ({len(nifty)} trading days)")
