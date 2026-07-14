"""
ML Prediction Service
---------------------
Encapsulates all machine-learning inference logic:
  - Singleton model loading with thread safety
  - Feature extraction via the trained FeatureExtractor
  - Probability-based prediction with confidence scoring
  - Suspicious indicator analysis derived from feature values
"""

import os
import sys
import pickle
import logging
import threading
from typing import Optional, Dict, Any, List

# Ensure the model package is importable for pickle deserialization
_model_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../model"))
if _model_dir not in sys.path:
    sys.path.append(_model_dir)

from model.features import FeatureExtractor

logger = logging.getLogger(__name__)


class MLPredictionService:
    """Thread-safe singleton service for ML-based phishing prediction."""

    _model = None
    _model_loaded: bool = False
    _load_lock = threading.Lock()

    # ── Thresholds for suspicious indicator detection ──────────────────
    INDICATOR_RULES = {
        "url_length": {
            "threshold": 75,
            "comparison": "gt",
            "label": "Abnormally long URL",
            "severity": "medium",
        },
        "is_https": {
            "threshold": 0,
            "comparison": "eq",
            "label": "Missing HTTPS encryption",
            "severity": "high",
        },
        "dot_count": {
            "threshold": 4,
            "comparison": "gt",
            "label": "Excessive dots in URL (possible subdomain abuse)",
            "severity": "medium",
        },
        "has_at_symbol": {
            "threshold": 1,
            "comparison": "eq",
            "label": "Contains '@' symbol (URL obfuscation technique)",
            "severity": "high",
        },
        "is_ip_domain": {
            "threshold": 1,
            "comparison": "eq",
            "label": "IP address used instead of domain name",
            "severity": "critical",
        },
        "suspicious_keyword_count": {
            "threshold": 1,
            "comparison": "gte",
            "label": "Contains phishing-associated keywords",
            "severity": "medium",
        },
        "hyphen_count": {
            "threshold": 2,
            "comparison": "gt",
            "label": "Excessive hyphens in domain (spoofing pattern)",
            "severity": "medium",
        },
        "redirect_count": {
            "threshold": 0,
            "comparison": "gt",
            "label": "Suspicious redirect patterns detected in URL path",
            "severity": "high",
        },
    }

    # ── Model Loading ─────────────────────────────────────────────────

    @classmethod
    def _load_model(cls):
        """Load the pickled RandomForest model exactly once (thread-safe)."""
        if cls._model_loaded:
            return cls._model

        with cls._load_lock:
            # Double-checked locking
            if cls._model_loaded:
                return cls._model

            model_path = os.path.join(_model_dir, "phishing_model.pkl")

            if not os.path.exists(model_path):
                logger.warning(
                    f"ML model file not found at '{model_path}'. "
                    "Predictions will fall back to heuristic-only mode."
                )
                return None

            try:
                with open(model_path, "rb") as fh:
                    cls._model = pickle.load(fh)
                cls._model_loaded = True
                logger.info(
                    "ML model (RandomForest) loaded successfully from '%s'.",
                    model_path,
                )
            except Exception as exc:
                logger.error("Failed to load ML model: %s", exc, exc_info=True)
                cls._model = None

        return cls._model

    @classmethod
    def is_model_available(cls) -> bool:
        """Check whether the ML model can be loaded."""
        return cls._load_model() is not None

    # ── Feature Extraction ────────────────────────────────────────────

    @staticmethod
    def extract_features(url: str) -> Dict[str, Any]:
        """Extract the numerical feature vector from a URL string."""
        return FeatureExtractor.extract_features(url)

    @staticmethod
    def get_feature_names() -> List[str]:
        """Return the ordered list of feature names expected by the model."""
        return FeatureExtractor.get_feature_names()

    # ── Suspicious Indicator Analysis ─────────────────────────────────

    @classmethod
    def analyze_indicators(cls, features: Dict[str, Any]) -> List[Dict[str, str]]:
        """
        Inspect extracted feature values against known suspicious thresholds.

        Returns a list of indicator dicts, each with:
            - indicator : human-readable description
            - severity  : critical | high | medium | low
            - feature   : the raw feature key that triggered it
            - value     : the actual value found
        """
        indicators: List[Dict[str, str]] = []

        for feature_key, rule in cls.INDICATOR_RULES.items():
            value = features.get(feature_key)
            if value is None:
                continue

            triggered = False
            if rule["comparison"] == "gt":
                triggered = value > rule["threshold"]
            elif rule["comparison"] == "gte":
                triggered = value >= rule["threshold"]
            elif rule["comparison"] == "eq":
                triggered = value == rule["threshold"]

            if triggered:
                indicators.append({
                    "indicator": rule["label"],
                    "severity": rule["severity"],
                    "feature": feature_key,
                    "value": str(value),
                })

        # Sort by severity: critical → high → medium → low
        severity_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
        indicators.sort(key=lambda i: severity_order.get(i["severity"], 99))

        return indicators

    # ── Prediction ────────────────────────────────────────────────────

    @classmethod
    def predict(cls, url: str) -> Optional[Dict[str, Any]]:
        """
        Run ML inference on a URL.

        Returns None if the model is unavailable, allowing callers to
        gracefully fall back to heuristic-only scoring.

        On success returns:
        {
            "prediction": "phishing" | "safe",
            "threat_score": float   (0.0 – 1.0),
            "confidence": float     (0.0 – 1.0),
            "phishing_probability": float,
            "safe_probability": float,
            "suspicious_indicators": [...],
            "features_extracted": {...},
            "model_version": str,
        }
        """
        model = cls._load_model()
        if model is None:
            return None

        try:
            # 1. Extract features
            features = cls.extract_features(url)
            feature_names = cls.get_feature_names()
            feature_row = [features[name] for name in feature_names]

            # 2. Run model inference
            probabilities = model.predict_proba([feature_row])[0]
            safe_prob = float(probabilities[0])
            phishing_prob = float(probabilities[1])

            # 3. Derive prediction outputs
            is_phishing = phishing_prob > 0.5
            prediction_label = "phishing" if is_phishing else "safe"
            threat_score = round(phishing_prob, 4)
            confidence = round(max(safe_prob, phishing_prob), 4)

            # 4. Analyze suspicious indicators from features
            indicators = cls.analyze_indicators(features)

            logger.info(
                "ML prediction complete — URL: %s | Verdict: %s | "
                "Threat: %.2f%% | Confidence: %.2f%%",
                url,
                prediction_label.upper(),
                threat_score * 100,
                confidence * 100,
            )

            return {
                "prediction": prediction_label,
                "is_phishing": is_phishing,
                "threat_score": threat_score,
                "confidence": confidence,
                "phishing_probability": round(phishing_prob, 4),
                "safe_probability": round(safe_prob, 4),
                "suspicious_indicators": indicators,
                "features_extracted": features,
                "model_version": "v1.0.0-RandomForest",
            }

        except Exception as exc:
            logger.error(
                "ML inference failed for URL '%s': %s", url, exc, exc_info=True
            )
            return None
