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

## Step 1 - SEntFiN preprocessing
- Original headlines: 10753.
- Recovered 13 parsing failures.
- Excluded 7 contradictory pairs.
- Valid company-level pairs: 14318.
- Single-sentiment headlines: 9451.
- Earlier count: 9385; discrepancy unverified.
- Split seed: 42.
- Headline overlap: None.
- Reproducibility: Identical CSV hashes.

### Model 1 - Majority-class baseline
- Train: 6618 headlines.
- Dev: 1417 headlines.
- Majority class: neutral.
- Accuracy: 0.3733239237826394.
- Macro-F1: 0.18122644741349778.
- Test set not evaluated.

### Model 2 - TF-IDF + Logistic Regression
- Accuracy: 0.8115737473535639.
- Macro-F1: 0.8114119379839234.
- Development set evaluated.
- Test set untouched.

### Model 3 - Base FinBERT
- Model: ProsusAI/finbert.
- Development headlines: 1417.
- Accuracy: 0.7402964008468595.
- Macro-F1: 0.7431445431125585.
- Label mapping verified.
- No fine-tuning performed.
- Test set untouched.

### Model 4 - Headline-only Fine-tuned FinBERT
- Seed: 42.
- Learning rate: 2e-5.
- Batch size: 16.
- Epochs: 3.
- Max length: 64.
- Training losses: 0.438094, 0.244200, 0.141731.
- Accuracy: 0.8637967537050106.
- Macro-F1: 0.864324566733016.
- Test set untouched.
- Additional seeds pending.

### Model 4 - Three-seed evaluation
Dataset: Historical SEntFiN development set (1417 headlines).

Seed 42: Accuracy=0.863797, Macro-F1=0.864325
Seed 43: Accuracy=0.872265, Macro-F1=0.873434
Seed 44: Accuracy=0.880028, Macro-F1=0.881775

Mean accuracy: 0.872030
Mean Macro-F1: 0.873178
Sample SD accuracy: 0.008118
Sample SD Macro-F1: 0.008728

All three prediction files recovered from Google Drive.
No test evaluation performed.
Temporal generalization and novelty remain unverified.

### Model 5 - Company-aware Fine-tuned FinBERT
Training examples: 9991
Development examples: 2161
Headline overlap: 0
Input: [CLS] Company [SEP] Headline [SEP]

Learning rate: 2e-5
Batch size: 16
Epochs: 3
Maximum length: 64

Seed 42: Accuracy=0.860250, Macro-F1=0.859614
Seed 43: Accuracy=0.875058, Macro-F1=0.875916
Seed 44: Accuracy=0.877372, Macro-F1=0.877898

Mean accuracy: 0.870893
Mean Macro-F1: 0.871143
Sample SD accuracy: 0.009290
Sample SD Macro-F1: 0.010033

All three prediction files verified.
Direct comparison with Model 4 is inappropriate
because evaluation samples differ.
No test evaluation performed.

### Fair historical development comparison
Common evaluation set: 1417 single-sentiment headlines.
Model 5 target selection: Alphabetically first company per headline.
Verified identical headline coverage and sentiment labels.

M1: Accuracy=0.373324, Macro-F1=0.181226
M2: Accuracy=0.811574, Macro-F1=0.811412
M3: Accuracy=0.740296, Macro-F1=0.743145
M4: Accuracy=0.872030, Macro-F1=0.873178
M5: Accuracy=0.884027, Macro-F1=0.884801

Model 5 common-subset results:
Seed 42: Accuracy=0.875794, Macro-F1=0.875964
Seed 43: Accuracy=0.884968, Macro-F1=0.885806
Seed 44: Accuracy=0.891320, Macro-F1=0.892632

M5 sample SD accuracy: 0.007806
M5 sample SD Macro-F1: 0.008379

M4 and M5 scores are three-seed means.
Training dataset differences remain a confounding factor.
Statistical significance and temporal generalization unverified.
No test evaluation performed.

### Historical single-company vs multi-company evaluation

Three-seed mean results on identical company-level examples:

Single-company (n=1174):
M4: Accuracy=0.8685, Macro-F1=0.8688
M5: Accuracy=0.8867, Macro-F1=0.8872
Accuracy improvement: +1.82 percentage points

Multi-company (n=987):
M4: Accuracy=0.7231, Macro-F1=0.7234
M5: Accuracy=0.8521, Macro-F1=0.8492
Accuracy improvement: +12.90 percentage points

Overall (n=2161):
M4: Accuracy=0.8021, Macro-F1=0.8033
M5: Accuracy=0.8709, Macro-F1=0.8711
Accuracy improvement: +6.88 percentage points

M4 predictions broadcast to each annotated entity.
Groups defined by valid annotated entity counts.
M5 outperformed M4 across all three seeds.
Training dataset differences confound causal attribution.
Statistical significance, novelty and temporal generalization unverified.
No test evaluation performed.

### Independent retraining reproducibility verification

Environment: Google Colab, Tesla T4 GPU.
Fresh-runtime reproduction of Models 4 and 5.
Seeds: 42, 43, 44.

Model 4:
Seed 42: 0/1417 mismatches
Seed 43: 0/1417 mismatches
Seed 44: 0/1417 mismatches

Model 5:
Seed 42: 0/2161 mismatches
Seed 43: 0/2161 mismatches
Seed 44: 0/2161 mismatches

Total predictions compared: 10734
Total mismatches: 0
Prediction agreement: 100%

Original checkpoints preserved in separate Drive folder.
Company dataset upload interrupted and subsequently resumed.
All six retraining runs completed successfully.
No test evaluation performed.
Cross-environment reproducibility remains unverified.

### Baseline reproducibility verification
Dataset preparation reproduced original counts.
Zero identical headline overlap.

M1: Accuracy=0.3733239237826394, Macro-F1=0.18122644741349778
M2: Accuracy=0.8115737473535639, Macro-F1=0.8114119379839234
M3: Accuracy=0.7402964008468595, Macro-F1=0.7431445431125585

All three baseline scores exactly reproduced.
All five models successfully rerun.
No test evaluation performed.
Same-story leakage audit pending.

### Published SEntFiN benchmark comparison

Reference: Sinha et al. (2022).
DOI: 10.1002/asi.24634
Sections 4.3 and 4.4, Table 5.

Published FinBERT Macro-F1: 0.9327
Our Model 5 full development Macro-F1: 0.871143

Protocol differences:
- Published: 80/10/10 split, five-fold validation.
- Ours: 70/15/15 headline-grouped split, three seeds.
- Published: Target/Other entity replacement.
- Ours: Company-headline paired inputs.
- Published batch size 64; ours 16.
- Published maximum token length 30; ours 64.
- Published warmup proportion 0.2; ours no warmup.
- Published test evaluation versus our development evaluation.

These differences limit direct comparability.
Exact causes of the performance gap remain unverified.
No hyperparameter changes made to chase published scores.

### Same-story leakage audit

Method: Character-level TF-IDF cosine similarity.
Character n-grams: 3-5.
Similarity threshold: 0.65.

Cross-split candidate pairs:
- Train vs dev: 420
- Train vs test: 437
- Dev vs test: 94
- Total: 951

Flagged development headlines: 149/1602 (9.30%).
Flagged common evaluation headlines: 137/1417.
Screened evaluation headlines: 1280.

Model | Original Accuracy | Screened Accuracy | Original Macro-F1 | Screened Macro-F1
M1 | 0.3733 | 0.3688 | 0.1812 | 0.1796
M2 | 0.8116 | 0.7992 | 0.8114 | 0.7986
M3 | 0.7403 | 0.7375 | 0.7431 | 0.7404
M4 | 0.8720 | 0.8612 | 0.8732 | 0.8620
M5 | 0.8840 | 0.8763 | 0.8848 | 0.8769

Observations:
- Model ranking remains unchanged after screening.
- Fine-tuned models retain their advantage.
- Candidate pairs are not all confirmed duplicates.
- Screening does not guarantee a leakage-free dataset.
- Full manual adjudication remains incomplete.
- Original training data and checkpoints unchanged.
- No test performance evaluated.


### Same-story leakage correction

Quarantined unique headlines:
Development: 149
Historical test: 136
Training: 0

Screened headline-level dataset:
Train: 6618
Dev: 1280
Test: 1290

Screened company-level dataset:
Train: 9991
Dev: 1970
Test: 1982

Original flagged cross-split pairs: 951
Remaining flagged pairs: 0
Quarantine verification: PASS
Training data unchanged: PASS

Original datasets and checkpoints preserved.
Screened datasets will be used for subsequent historical evaluations.
No retraining required because training data is unchanged.
Undetected semantic duplicates remain a possible limitation.
No test performance evaluated.

### Dataset provenance

Dataset: SEntFiN
Source commit: eba43610fe3cb57a3e5773cd6c037da1f8992ad5
SHA256: 570AF7BA58F724F3FCC414DD5BA80DA5B1A3B342134D76C6EBDF53A32C54A92F

All five models reproduced successfully.
Six independent retraining runs verified.
Detected cross-split story candidates quarantined.
Original datasets and checkpoints preserved.
No test performance evaluated.

## Approved Specification Amendments - 2027-01-02

Effective before Step 2.

1. Publication target:
   Target an IEEE conference in India.
   Acceptance and novelty are not assumed.

2. Revised topic groups:
   - Earnings
   - Deals and flows
   - Regulatory, promoter and governance
   - Other

3. Annotation agreement:
   Cohen's kappa target increased from 0.70 to 0.75.
   Measure agreement before adjudication.

4. Temporal contamination prevention:
   Sealed test headlines must postdate the comparison
   LLM's documented training cutoff.
   Verify and record the model version and cutoff before
   selecting the test period.
   A later publication date reduces contamination risk
   but does not independently prove contamination absence.

5. Dataset publication:
   Release source links and sentiment labels.
   Release headline text only where explicitly permitted.

6. Sealed test protection:
   Never train, fine-tune, adapt, calibrate or tune
   hyperparameters using the sealed test set.

7. No rule-based sentiment post-processing:
   No keyword overrides, prediction corrections or
   handcrafted sentiment rules after model inference.
   Relevance filtering remains a separate operation.

Research integrity:
- Report actual results regardless of performance.
- Preserve original and revised experimental records.
- No accuracy-driven deviations from the specification.
- Primary contribution remains the pre-adaptation
  topic-wise sentiment error map.

All other original specification requirements remain unchanged.
