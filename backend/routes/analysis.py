"""
Analysis Routes
---------------
API endpoints for phishing detection:
  POST /api/predict-url   — ML-powered URL analysis
  POST /api/predict-text  — Text/message analysis
  GET  /api/stats         — Aggregated telemetry
  GET  /api/history       — Analysis log records
"""

from flask import Blueprint, request, jsonify, current_app
from backend.services.detector import DetectionService
from backend.services.mongo_store import MongoStoreService
from backend.utils.limiter import limiter

analysis_bp = Blueprint("analysis", __name__)


@analysis_bp.route("/predict-url", methods=["POST"])
def predict_url():
    """
    Accepts a URL, extracts features, runs ML inference, and returns:
      - prediction (phishing / safe)
      - threat_score (0.0 – 1.0)
      - confidence (0.0 – 1.0)
      - suspicious_indicators (detailed list)
    """
    current_app.logger.info("Received URL prediction request")

    # 1. Parse & validate input
    data = request.get_json(silent=True) or {}
    url = data.get("url", "").strip()

    if not url:
        current_app.logger.warning("Prediction failed: Missing or empty 'url' parameter")
        return jsonify({
            "error": "Bad Request",
            "message": "The 'url' parameter is required and must be a non-empty string.",
        }), 400

    # 2. Run ML + heuristic analysis
    try:
        result = DetectionService.analyze_url(url)

        # 3. Persist telemetry record
        MongoStoreService.insert_record(
            target_type="url",
            target=result["url"],
            is_phishing=result["is_phishing"],
            risk_score=result["risk_score"],
            risk_level=result["risk_level"],
            flags=result["heuristics_flags"],
        )

        current_app.logger.info(
            "URL analysis complete — Prediction: %s | Threat: %.2f%% | Confidence: %.2f%% | Indicators: %d",
            result["prediction"].upper(),
            result["threat_score"] * 100,
            result["confidence"] * 100,
            len(result["suspicious_indicators"]),
        )
        return jsonify(result), 200

    except Exception as exc:
        current_app.logger.error(
            "Internal error during URL detection: %s", exc, exc_info=True
        )
        return jsonify({
            "error": "Internal Server Error",
            "message": "An unexpected error occurred during URL analysis.",
        }), 500


@analysis_bp.route("/predict-text", methods=["POST"])
def predict_text():
    """Analyze free-form text/message for phishing indicators."""
    current_app.logger.info("Received Text prediction request")

    data = request.get_json(silent=True) or {}
    text = data.get("text", "").strip()

    if not text:
        current_app.logger.warning("Prediction failed: Missing or empty 'text' parameter")
        return jsonify({
            "error": "Bad Request",
            "message": "The 'text' parameter is required and must be a non-empty string.",
        }), 400

    try:
        result = DetectionService.analyze_text(text)

        MongoStoreService.insert_record(
            target_type="text",
            target=result["text"],
            is_phishing=result["is_phishing"],
            risk_score=result["risk_score"],
            risk_level=result["risk_level"],
            flags=result["heuristics_flags"],
        )

        current_app.logger.info(
            "Text analysis complete — Prediction: %s | Threat: %.2f%% | Confidence: %.2f%%",
            result["prediction"].upper(),
            result["threat_score"] * 100,
            result["confidence"] * 100,
        )
        return jsonify(result), 200

    except Exception as exc:
        current_app.logger.error(
            "Internal error during text detection: %s", exc, exc_info=True
        )
        return jsonify({
            "error": "Internal Server Error",
            "message": "An unexpected error occurred during text analysis.",
        }), 500


@analysis_bp.route("/stats", methods=["GET"])
@limiter.exempt
def get_stats():
    current_app.logger.info("Fetching real-time server telemetry aggregates")
    stats = MongoStoreService.fetch_statistics()
    return jsonify(stats), 200


@analysis_bp.route("/history", methods=["GET"])
@limiter.exempt
def get_history():
    current_app.logger.info("Fetching analysis log records")
    limit = request.args.get("limit", default=50, type=int)
    history_logs = MongoStoreService.fetch_history(limit=limit)
    return jsonify({
        "limit": limit,
        "count": len(history_logs),
        "history": history_logs,
    }), 200
