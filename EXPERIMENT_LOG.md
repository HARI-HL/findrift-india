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

## [Phase 2] - 2026-12-26 - Human Audit & Frozen Splits
- **What we did:** Silver-labeled 196 headlines via Indian rubric; ran 60-row blind dual-annotation (30 jargon + 30 general); adjudicated 24 disagreements; froze train/val/gold_test splits.
- **Key Numbers / Output:** Raw agreement 36/60 (60.0%), Cohen Kappa = 0.3885; Silver-vs-Gold accuracy = 66.7% on 60 audit rows. Splits: 108 train / 28 val / 60 gold_test.
- **Saved Artifacts:** ml/make_audit_slice.py, ml/compute_kappa.py, ml/freeze_splits.py, data/gold_test.csv
# FinDrift India - Experiment Log

## 2027-01-02 - Step 0
- Preserved v1 on GitHub.
- Created v2 branch.
- Retracted invalid regex-based accuracy claims.
- Corrected frontend and backend.
- Frontend build passed.
- Resolved local database connectivity failure.
- Verified adapted API values return null.
- Verified local email and production Google login.
- Local dotenv formatting warning remains.
- Deployment pending.
- No model training performed.
- Retracted 61.7% accuracy and +11.7-point improvement because regex rules mirrored evaluation headlines and were not a fine-tuned model.

### Step 0 - Final verification
- Production commit: 84a5331.
- Render and Vercel deployments successful.
- Live API adapted accuracy returns null.
- Invalid performance claims removed.
- Production Google login verified.
- Step 0 completed: 2/2 pass marks.
- No new model training performed.
