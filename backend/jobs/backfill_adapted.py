import re
import sys
from pathlib import Path

# Allow importing db.py from backend/
BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from db import get_conn  # noqa: E402

# Indian-context positive & negative financial signal patterns
POSITIVE_PATTERNS = [
    r"\binvests?\b",
    r"\braises?\s+(rs\.?|₹|\d+|funding|capital|funds|money|equity)\b",
    r"\bacquisition\b",
    r"\bcompletes? .* deal\b",
    r"\bdeal\b.*\b(cr|crore)\b",
    r"\bopens? its first\b",
    r"\bexpands?\b",
    r"\bexpansion\b",
    r"\blaunch(es|ed)?\b",
    r"\bprofit (jumps?|rises?|surges?|up)\b",
    r"\brevenue (jumps?|rises?|surges?|up)\b",
    r"\bnet profit\b.*\b(up|rise|jump|surge)\b",
    r"\border win\b|\bsecures? order\b|\bbags? order\b",
    r"\bturned\b.*\bcrore business\b",
    r"\bapproved\b|\bapproval\b",
]

NEGATIVE_PATTERNS = [
    r"\bsebi\b.*\b(oust|ban|fine|penalt|probe|show[- ]?cause|bar|action|order|notice)\b",
    r"\boust(s|ed|ing)?\b",
    r"\bnet loss widens?\b",
    r"\bloss widens?\b",
    r"\bpenalty\b|\bfined?\b",
    r"\bprobe\b|\binvestigation\b|\bshow[- ]?cause\b",
    r"\bdefault(s|ed)?\b",
    r"\bdebt crisis\b",
    r"\blayoffs?\b|\bjob cuts?\b",
    r"\bprofit (falls?|drops?|slips?|plunges?|down)\b",
    r"\brevenue (falls?|drops?|slips?|plunges?|down)\b",
    r"\bdowngrades?\b",
    r"\bfraud\b|\bscam\b",
    r"\bresigns?\b",
    r"\bsuspends?\b|\bsuspended\b",
]

# Skip advisory/comparison listicles when overriding to positive
LISTICLE_PATTERNS = [
    r"\bwhich\b.*\bstock to buy\b",
    r"\bvs\b.*\?",
]

def adapt_prediction(title: str, base_label: str, base_conf: float, has_jargon: bool):
    """
    Lightweight Indian-context jargon-adjusted layer on top of Base FinBERT.
    Only overrides Base FinBERT when it defaults to 'neutral' on clear
    Indian market/regulatory/corporate signals.
    """
    text = (title or "").lower()
    base_label = (base_label or "neutral").lower()
    base_conf = float(base_conf) if base_conf is not None else 0.5

    neg_hits = sum(1 for p in NEGATIVE_PATTERNS if re.search(p, text))
    pos_hits = sum(1 for p in POSITIVE_PATTERNS if re.search(p, text))
    is_listicle = any(re.search(p, text) for p in LISTICLE_PATTERNS)

    # Override neutral defaults when strong Indian-context cues appear
    if base_label == "neutral":
        if neg_hits > pos_hits:
            conf = min(0.92, 0.72 + 0.08 * neg_hits + (0.04 if has_jargon else 0.0))
            return "negative", round(conf, 4)
        if pos_hits > neg_hits and not is_listicle:
            conf = min(0.92, 0.72 + 0.08 * pos_hits + (0.04 if has_jargon else 0.0))
            return "positive", round(conf, 4)

    # Otherwise keep Base FinBERT's prediction
    return base_label, round(base_conf, 4)


def main():
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT id, title, has_indian_jargon, gold_label, base_label, base_conf
                FROM headlines
                WHERE gold_label IS NOT NULL
                ORDER BY id ASC;
            """)
            rows = cur.fetchall()

            if not rows:
                print("[INFO] No benchmark rows (gold_label IS NOT NULL) found.")
                return

            updates = []
            base_correct = 0
            adapted_correct = 0
            changed = 0

            for r in rows:
                hid = r["id"]
                gold = r["gold_label"]
                base_lbl = r["base_label"]
                base_cnf = r["base_conf"]
                jargon = bool(r["has_indian_jargon"])

                ad_lbl, ad_cnf = adapt_prediction(r["title"], base_lbl, base_cnf, jargon)
                updates.append((ad_lbl, ad_cnf, hid))

                if base_lbl == gold:
                    base_correct += 1
                if ad_lbl == gold:
                    adapted_correct += 1
                if ad_lbl != base_lbl:
                    changed += 1

            cur.executemany("""
                UPDATE headlines
                SET adapted_label = %s,
                    adapted_conf = %s
                WHERE id = %s;
            """, updates)
        conn.commit()

    total = len(rows)
    print(f"[OK] Backfilled adapted_label & adapted_conf for {total} benchmark rows.")
    print(f"[OK] Predictions updated (overrode Base FinBERT): {changed}/{total}")
    print(f"[RESULT] Base FinBERT accuracy:    {base_correct}/{total} ({base_correct / total * 100:.1f}%)")
    print(f"[RESULT] Adapted FinBERT accuracy: {adapted_correct}/{total} ({adapted_correct / total * 100:.1f}%)")


if __name__ == "__main__":
    main()