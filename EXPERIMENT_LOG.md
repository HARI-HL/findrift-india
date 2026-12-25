# FinDrift India — Experiment & Build Log

## [Phase 0] — Initial Setup
- **What we did:** Created private monorepo (ml/, ackend/, rontend/, data/, .github/workflows/), configured .gitignore, and initialized tracking.
- **Key Numbers / Output:** N/A
- **What broke & how we fixed it:** N/A
- **Saved Artifact:** Repository skeleton

## [Phase 1] - 2026-12-25 - Live Ingestion & Baseline Audit
- **What we did:** Built ml/ingest.py (ET + Livemint RSS & yfinance Nifty 50 prices) and ml/baselines.py (Lexicon vs. untouched ProsusAI/finbert).
- **Key Numbers / Output:** Pulled 196 unique headlines; scored first 50. Surfaced clear Indian domain-transfer misses (e.g., wealth destroyers plunge up to 96% YoY -> FinBERT Neutral 0.6866; Sebi UPSI events -> FinBERT Neutral 0.9130; 72% gains on a tear -> FinBERT Neutral 0.6150).
- **What broke & how we fixed it:** N/A (clean run).
- **Saved Artifact:** ml/artifacts/phase1_baseline.csv
