import re
from typing import Optional

NIFTY50_TICKERS = {
    "RELIANCE.NS": [r"\breliance\b", r"\bjio\b"],
    "TCS.NS": [r"\btcs\b", r"\btata consultancy\b"],
    "HDFCBANK.NS": [r"\bhdfc bank\b", r"\bhdfcbank\b"],
    "INFY.NS": [r"\binfosys\b", r"\binfy\b"],
    "ICICIBANK.NS": [r"\bicici bank\b", r"\bicicibank\b"],
    "HINDUNILVR.NS": [r"\bhindustan unilever\b", r"\bhul\b"],
    "SBIN.NS": [r"\bstate bank\b", r"\bsbi\b"],
    "BHARTIARTL.NS": [r"\bharti airtel\b", r"\bairtel\b"],
    "ITC.NS": [r"\bitc\b"],
    "KOTAKBANK.NS": [r"\bkotak\b"],
    "LT.NS": [r"\blarsen\b", r"\bl&t\b"],
    "AXISBANK.NS": [r"\baxis bank\b"],
    "ASIANPAINT.NS": [r"\basian paints\b"],
    "MARUTI.NS": [r"\bmaruti\b", r"\bmaruti suzuki\b"],
    "SUNPHARMA.NS": [r"\bsun pharma\b"],
    "TITAN.NS": [r"\btitan\b"],
    "BAJFINANCE.NS": [r"\bbajaj finance\b"],
    "ULTRACEMCO.NS": [r"\bultratech\b"],
    "WIPRO.NS": [r"\bwipro\b"],
    "HCLTECH.NS": [r"\bhcl tech\b", r"\bhcltech\b"],
    "M&M.NS": [r"\bmahindra\b", r"\bm&m\b"],
    "TATAMOTORS.NS": [r"\btata motors\b"],
    "POWERGRID.NS": [r"\bpower grid\b"],
    "NTPC.NS": [r"\bntpc\b"],
    "ADANIENT.NS": [r"\badani enterprises\b", r"\badani enterprises\b"],
    "COALINDIA.NS": [r"\bcoal india\b"],
    "ONGC.NS": [r"\bongc\b"],
    "EICHERMOT.NS": [r"\beicher\b", r"\broyal enfield\b"],
    "TVSMOTOR.NS": [r"\btvs motor\b", r"\btvs\b"],
    "TECHM.NS": [r"\btech mahindra\b"],
    "INDUSINDBK.NS": [r"\bindusind\b"],
    "BAJAJFINSV.NS": [r"\bbajaj finserv\b"],
    "NESTLEIND.NS": [r"\bnestle\b"],
    "JSWSTEEL.NS": [r"\bjsw steel\b"],
    "TATASTEEL.NS": [r"\btata steel\b"],
    "HINDALCO.NS": [r"\bhindalco\b"],
    "GRASIM.NS": [r"\bgrasim\b"],
    "CIPLA.NS": [r"\bcipla\b"],
    "DRREDDY.NS": [r"\bdr reddy\b"],
    "APOLLOHOSP.NS": [r"\bapollo hospitals\b", r"\bapollo\b"],
    "SBILIFE.NS": [r"\bsbi life\b"],
    "HDFCLIFE.NS": [r"\bhdfc life\b"],
    "BRITANNIA.NS": [r"\bbritannia\b"],
    "HEROMOTOCO.NS": [r"\bhero motocorp\b", r"\bhero moto\b"],
    "BPCL.NS": [r"\bbpcl\b"],
    "DIVISLAB.NS": [r"\bdivi's\b", r"\bdivis\b"],
    "TATACONSUM.NS": [r"\btata consumer\b"],
    "SHRIRAMFIN.NS": [r"\bshriram finance\b"],
    "TRENT.NS": [r"\btrent\b"],
    "BEL.NS": [r"\bbharat electronics\b", r"\bbel\b"],
}

COMPILED_RULES = [
    (ticker, [re.compile(pat, re.IGNORECASE) for pat in patterns])
    for ticker, patterns in NIFTY50_TICKERS.items()
]


def extract_tickers(headline: str) -> list[str]:
    if not headline:
        return []
    matched = []
    for ticker, patterns in COMPILED_RULES:
        if any(p.search(headline) for p in patterns):
            matched.append(ticker)
    return matched


def primary_ticker(headline: str) -> Optional[str]:
    matches = extract_tickers(headline)
    return matches[0] if matches else None
