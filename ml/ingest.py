import os
from datetime import datetime, timezone
import feedparser
import pandas as pd
import yfinance as yf

RSS_FEEDS = {
    "ET_Stocks": "https://economictimes.indiatimes.com/markets/stocks/rssfeeds/2146842.cms",
    "ET_Top": "https://economictimes.indiatimes.com/rssfeedsdefault.cms",
    "Mint_Markets": "https://www.livemint.com/rss/markets",
    "Mint_Companies": "https://www.livemint.com/rss/companies",
}

TICKERS = ["^NSEI", "RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "INFY.NS", "ICICIBANK.NS"]


def fetch_headlines():
    rows = []
    for source, url in RSS_FEEDS.items():
        feed = feedparser.parse(url)
        for entry in feed.entries:
            title = (entry.get("title") or "").strip()
            link = (entry.get("link") or "").strip()
            published = entry.get("published", "")
            if title:
                rows.append({
                    "source": source,
                    "title": title,
                    "link": link,
                    "published": published,
                    "fetched_utc": datetime.now(timezone.utc).isoformat(),
                })
    df = pd.DataFrame(rows).drop_duplicates(subset=["title"]).reset_index(drop=True)
    return df


def fetch_prices(period="1mo"):
    data = yf.download(TICKERS, period=period, auto_adjust=True, progress=False)["Close"]
    return data.reset_index()


if __name__ == "__main__":
    os.makedirs("data", exist_ok=True)

    headlines_df = fetch_headlines()
    headlines_df.to_csv("data/raw_headlines.csv", index=False, encoding="utf-8")
    print(f"[OK] Saved {len(headlines_df)} unique Indian headlines -> data/raw_headlines.csv")
    print("\nSample headlines:")
    for t in headlines_df["title"].head(5):
        print(f"  - {t}")

    prices_df = fetch_prices()
    prices_df.to_csv("data/nifty_prices.csv", index=False)
    print(f"\n[OK] Saved {len(prices_df)} trading days of prices -> data/nifty_prices.csv")
    print(prices_df.tail(3))
