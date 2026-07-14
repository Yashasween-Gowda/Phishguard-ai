"""
Detection Service
-----------------
Orchestrates URL and text analysis by combining:
  - ML-based prediction (via MLPredictionService)
  - Rule-based heuristic analysis (via helpers)
  - External threat intelligence (Google Safe Browsing + VirusTotal)

The ML model is always tried first; if unavailable or if inference fails,
the service gracefully degrades to heuristic-only scoring.

External APIs are layered on top — if unconfigured or unavailable,
the response degrades cleanly to ML+heuristic only.
"""

import os
import logging
import re
from typing import Dict, Any, List, Optional

from backend.services.ml_predictor import MLPredictionService
from backend.services.safe_browsing_service import SafeBrowsingService
from backend.services.virustotal_service import VirusTotalService
from backend.utils.helpers import extract_domain, check_heuristics

logger = logging.getLogger(__name__)

# Default VT confidence threshold (overridden by env var)
_VT_CONFIDENCE_THRESHOLD = float(os.getenv("VT_CONFIDENCE_THRESHOLD", "0.7"))

# Score boost weights for external intel
_SAFE_BROWSING_THREAT_BOOST = 0.25
_VT_DETECTION_BOOST = 0.15
_VT_DETECTION_RATIO_THRESHOLD = 0.10  # 10% of scanners flagging → boost


class DetectionService:
    """Unified detection facade for both URL and text analysis."""

    # ── URL Analysis ──────────────────────────────────────────────────

    @classmethod
    def analyze_url(cls, url: str) -> Dict[str, Any]:
        """
        Analyze a URL for phishing indicators.

        Pipeline:
            1. Attempt ML model prediction (feature extraction → inference)
            2. Run lexical heuristics for additional signal flags
            3. Query Google Safe Browsing (always, if configured)
            4. Query VirusTotal (only if ML confidence > threshold)
            5. Merge results, producing a rich response
        """
        domain = extract_domain(url)

        # Always collect heuristic signals (cheap, always available)
        heuristics_score, heuristic_flags = check_heuristics(url)

        # Attempt ML prediction
        ml_result = MLPredictionService.predict(url)

        if ml_result is not None:
            # ── ML model succeeded ────────────────────────────────
            ml_indicator_labels = {
                ind["indicator"] for ind in ml_result["suspicious_indicators"]
            }
            merged_flags = list(heuristic_flags)

            threat_score = ml_result["threat_score"]
            confidence = ml_result["confidence"]
            indicators = list(ml_result["suspicious_indicators"])

            # ── External Threat Intelligence ──────────────────────
            external_intel, score_boost, ext_flags, ext_indicators = (
                cls._query_external_intel(url, confidence)
            )

            # Apply external intel boost to threat score
            if score_boost > 0:
                threat_score = min(1.0, round(threat_score + score_boost, 4))

            # Merge external flags and indicators
            merged_flags.extend(ext_flags)
            indicators.extend(ext_indicators)

            # Recompute is_phishing after boost
            is_phishing = threat_score > 0.5

            logger.info(
                "ML + Heuristic + External Intel analysis complete for '%s'. "
                "Threat score: %.2f%% (boost: +%.2f%%), Confidence: %.2f%%",
                url,
                threat_score * 100,
                score_boost * 100,
                confidence * 100,
            )

            return {
                "url": url,
                "domain": domain,
                "prediction": "phishing" if is_phishing else "safe",
                "is_phishing": is_phishing,
                "threat_score": threat_score,
                "confidence": confidence,
                "risk_score": threat_score,
                "risk_level": cls._score_to_level(threat_score),
                "suspicious_indicators": indicators,
                "features_extracted": ml_result["features_extracted"],
                "heuristics_flags": merged_flags,
                "model_version": ml_result["model_version"],
                "external_intel": external_intel,
            }

        # ── Heuristic fallback ────────────────────────────────────
        logger.warning(
            "ML model unavailable; using heuristic-only scoring for '%s'.", url
        )
        is_phishing = heuristics_score > 0.4
        prediction = "phishing" if is_phishing else "safe"
        confidence = round(
            heuristics_score if is_phishing else (1.0 - heuristics_score), 4
        )

        # Build indicator list from heuristic flags
        fallback_indicators = [
            {"indicator": flag, "severity": "medium", "feature": "heuristic", "value": "triggered"}
            for flag in heuristic_flags
        ]

        # Still try external intel even in fallback mode
        external_intel, score_boost, ext_flags, ext_indicators = (
            cls._query_external_intel(url, confidence)
        )

        adjusted_score = min(1.0, round(heuristics_score + score_boost, 4))
        if score_boost > 0:
            is_phishing = adjusted_score > 0.4
            prediction = "phishing" if is_phishing else "safe"

        fallback_indicators.extend(ext_indicators)
        merged_flags = list(heuristic_flags) + ext_flags

        return {
            "url": url,
            "domain": domain,
            "prediction": prediction,
            "is_phishing": is_phishing,
            "threat_score": adjusted_score,
            "confidence": confidence,
            "risk_score": round(adjusted_score, 2),
            "risk_level": cls._score_to_level(adjusted_score),
            "suspicious_indicators": fallback_indicators,
            "features_extracted": {},
            "heuristics_flags": merged_flags,
            "model_version": "v1.0.0-HeuristicsFallback",
            "external_intel": external_intel,
        }

    # ── External Intel Helper ─────────────────────────────────────────

    @classmethod
    def _query_external_intel(
        cls, url: str, ml_confidence: float
    ) -> tuple:
        """
        Query external threat intelligence APIs and compute score boosts.

        Returns:
            (external_intel_dict, score_boost, extra_flags, extra_indicators)
        """
        external_intel: Dict[str, Any] = {
            "google_safe_browsing": None,
            "virustotal": None,
        }
        score_boost = 0.0
        extra_flags: List[str] = []
        extra_indicators: List[Dict[str, str]] = []

        # ── Google Safe Browsing (always, if configured) ─────────
        sb_result = SafeBrowsingService.lookup(url)
        if sb_result is not None:
            external_intel["google_safe_browsing"] = sb_result

            if sb_result.get("is_threat"):
                score_boost += _SAFE_BROWSING_THREAT_BOOST
                threat_types = ", ".join(sb_result.get("threat_types", []))
                extra_flags.append("GOOGLE_SAFE_BROWSING_THREAT")
                extra_indicators.append({
                    "indicator": f"Google Safe Browsing flagged this URL as a threat ({threat_types})",
                    "severity": "critical",
                    "feature": "google_safe_browsing",
                    "value": threat_types,
                })
                logger.info(
                    "Safe Browsing THREAT for '%s': %s → +%.0f%% boost",
                    url, threat_types, _SAFE_BROWSING_THREAT_BOOST * 100,
                )
            else:
                logger.info("Safe Browsing reports '%s' as CLEAN.", url)

        # ── VirusTotal (only if ML confidence > threshold) ───────
        if ml_confidence > _VT_CONFIDENCE_THRESHOLD:
            vt_result = VirusTotalService.lookup(url)
            if vt_result is not None:
                external_intel["virustotal"] = vt_result

                detection_ratio = vt_result.get("detection_ratio", 0.0)
                if detection_ratio > _VT_DETECTION_RATIO_THRESHOLD:
                    score_boost += _VT_DETECTION_BOOST
                    extra_flags.append("VIRUSTOTAL_DETECTION")
                    extra_indicators.append({
                        "indicator": (
                            f"VirusTotal: {vt_result['malicious_count']}/{vt_result['total_scanners']} "
                            f"scanners flagged this URL ({detection_ratio*100:.1f}% detection rate)"
                        ),
                        "severity": "critical" if detection_ratio > 0.3 else "high",
                        "feature": "virustotal",
                        "value": f"{detection_ratio*100:.1f}%",
                    })
                    logger.info(
                        "VT DETECTION for '%s': %d/%d (%.1f%%) → +%.0f%% boost",
                        url, vt_result["malicious_count"],
                        vt_result["total_scanners"],
                        detection_ratio * 100,
                        _VT_DETECTION_BOOST * 100,
                    )

                # Negative community score is also a signal
                community_score = vt_result.get("community_score", 0)
                if community_score < -5:
                    extra_indicators.append({
                        "indicator": f"VirusTotal community score is negative ({community_score}), indicating poor reputation",
                        "severity": "medium",
                        "feature": "virustotal_community",
                        "value": str(community_score),
                    })
        else:
            logger.debug(
                "VT skipped for '%s': ML confidence (%.2f) <= threshold (%.2f)",
                url, ml_confidence, _VT_CONFIDENCE_THRESHOLD,
            )
            external_intel["virustotal"] = {
                "skipped": True,
                "reason": f"ML confidence ({ml_confidence*100:.0f}%) below threshold ({_VT_CONFIDENCE_THRESHOLD*100:.0f}%)",
            }

        return external_intel, score_boost, extra_flags, extra_indicators

    # ── Text Analysis ─────────────────────────────────────────────────

    # Map category IDs to heuristic flag codes
    _CATEGORY_FLAG_MAP = {
        "urgency": "URGENCY_DETECTED",
        "credential_theft": "CREDENTIAL_THEFT",
        "financial_lure": "FINANCIAL_LURE",
        "call_to_action": "CALL_TO_ACTION",
        "brand_impersonation": "BRAND_IMPERSONATION",
        "obfuscation": "OBFUSCATION_DETECTED",
        "sms_specific": "SMS_LURE",
    }

    @classmethod
    def analyze_text(cls, text: str) -> Dict[str, Any]:
        """Analyze free-form text for phishing indicators using the NLP-like analyzer."""
        from backend.services.text_analyzer import PhishingTextAnalyzer, ENGINE_VERSION

        # Analyze the text using the dedicated PhishingTextAnalyzer
        analysis = PhishingTextAnalyzer.analyze(text)

        # Map parameters to ensure backward compatibility and add requested fields
        score = analysis["phishing_probability"]
        is_phishing = analysis["is_phishing"]
        prediction = analysis["prediction"]
        confidence = analysis["confidence"]
        risk_level = analysis["risk_level"]

        # Build heuristic flags dynamically from triggered detection categories
        flags = []
        category_breakdown = analysis.get("category_breakdown", {})
        for cat_id, cat_data in category_breakdown.items():
            if cat_data.get("triggered"):
                flag_code = cls._CATEGORY_FLAG_MAP.get(cat_id, cat_id.upper())
                flags.append(flag_code)

        if is_phishing and "SUSPICIOUS_CONTENT" not in flags:
            flags.insert(0, "SUSPICIOUS_CONTENT")

        # Build suspicious indicators from explainable reasons with dynamic severity
        indicators = []
        for reason in analysis["explainable_reasons"]:
            # Determine severity based on content of the reason
            if any(kw in reason.lower() for kw in ["credential", "identity", "brand impersonation"]):
                severity = "critical"
            elif any(kw in reason.lower() for kw in ["urgency", "threatening", "obfuscation"]):
                severity = "high"
            elif is_phishing:
                severity = "high"
            else:
                severity = "medium"

            indicators.append({
                "indicator": reason,
                "severity": severity,
                "feature": "text_analysis",
                "value": "detected",
            })

        return {
            "text": text,
            "prediction": prediction,
            "is_phishing": is_phishing,
            "threat_score": score,
            "phishing_probability": score,
            "confidence": confidence,
            "risk_score": round(score, 2),
            "risk_level": risk_level,
            "suspicious_phrases": analysis["suspicious_phrases"],
            "explainable_reasons": analysis["explainable_reasons"],
            "suspicious_indicators": indicators,
            "heuristics_flags": flags,
            "category_breakdown": category_breakdown,
            "detected_brands": analysis.get("detected_brands", []),
            "obfuscation_techniques": analysis.get("obfuscation_techniques", []),
            "analysis_metadata": analysis.get("analysis_metadata", {}),
            "model_version": ENGINE_VERSION,
        }

    # ── Helpers ───────────────────────────────────────────────────────

    @staticmethod
    def _score_to_level(score: float) -> str:
        if score > 0.7:
            return "HIGH"
        if score > 0.3:
            return "MEDIUM"
        return "LOW"
