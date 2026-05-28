# PhishGuard AI - ML Pipeline

This directory manages the data collection, feature extraction, training, and compilation of the machine learning phishing classification models.

## Model Details
- **Primary Model**: Random Forest & LightGBM URL Classifier
- **Features Used**:
  - Lexical URL attributes (length, digit count, special symbol frequency)
  - Domain age, registrar trust, SSL presence
  - TF-IDF vectors of path contents
- **Target Accuracy**: > 98.4%

## Subdirectories
- `data/` - Raw datasets (e.g. PhishTank, OpenPhish)
- `notebooks/` - Model exploration and feature engineering
- `src/` - Production extraction and pipeline scripts
- `build/` - Compiled `.pkl` or `.onnx` models
