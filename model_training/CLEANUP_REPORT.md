# Model Training Directory - File Analysis

## Current Structure Issue

### ⚠️ UNNECESSARY FILES FOUND:

```
model_training/
├── models/                              ← KEEP ✓ (Main models location)
│   ├── anomaly_model.pkl                  
│   ├── classification_model.pkl           
│   └── regression_model.pkl               
│
├── notebooks/
│   ├── models/                          ← REMOVE ❌ (Duplicates of top-level models/)
│   │   ├── anomaly_model.pkl            (Duplicate)
│   │   ├── classification_model.pkl     (Duplicate)
│   │   └── regression_model.pkl         (Duplicate)
│   │
│   ├── outputs/                         ← REMOVE ❌ (Generated cache/plots)
│   │   ├── plots/
│   │   │   ├── anomalies_highlighted.png  (Analysis plot - not needed for production)
│   │   │   ├── feature_importance.png     (Analysis plot - not needed for production)
│   │   │   ├── overview_tds_ph.png        (Analysis plot - not needed for production)
│   │   │   └── tds_regression.png         (Analysis plot - not needed for production)
│   │   └── results/
│   │       ├── anomaly_results.csv        (Testing CSV - not needed)
│   │       └── predictions.csv            (Testing CSV - not needed)
│   │
│   └── water_quality_analysis.ipynb    ← KEEP ✓ (Training notebook)
│
├── data/
│   └── water_quality_data.csv           ← KEEP ✓ (Source data)
```

---

## Files to Remove

| File/Folder | Size Impact | Reason | Status |
|---|---|---|---|
| `notebooks/models/` (folder + 3 files) | ~2-5 MB | Duplicate of `models/` | **REMOVE** ❌ |
| `notebooks/outputs/plots/` | ~500 KB | Generated plots, not needed for production | **REMOVE** ❌ |
| `notebooks/outputs/results/` | ~50 KB | Generated test CSVs, not needed for production | **REMOVE** ❌ |

---

## What to Keep

| File/Folder | Size | Purpose | Status |
|---|---|---|---|
| `models/anomaly_model.pkl` | ~1 MB | Trained Isolation Forest model | **KEEP** ✓ |
| `models/classification_model.pkl` | ~2 MB | Trained Random Forest classifier | **KEEP** ✓ |
| `models/regression_model.pkl` | ~500 KB | Trained Linear Regression model | **KEEP** ✓ |
| `data/water_quality_data.csv` | ~2 MB | Training dataset | **KEEP** ✓ |
| `notebooks/water_quality_analysis.ipynb` | ~500 KB | Training notebook | **KEEP** ✓ |

---

## Action Summary

- **Total files to remove**: 9
- **Estimated space to free**: ~3-6 MB
- **Impact on production**: None - only removes cache/duplicates
- **Impact on backend integration**: None - keeps production models

