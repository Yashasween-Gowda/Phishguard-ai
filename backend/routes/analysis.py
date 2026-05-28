from flask import Blueprint, request, jsonify, current_app
from backend.services.detector import DetectionService
from backend.services.mongo_store import MongoStoreService

analysis_bp = Blueprint("analysis", __name__)

@analysis_bp.route("/predict-url", methods=["POST"])
def predict_url():
    current_app.logger.info("Received URL prediction request")
    
    # 1. Parse Input
    data = request.get_json() or {}
    url = data.get("url")
    
    if not url:
        current_app.logger.warning("Prediction failed: Missing URL parameter")
        return jsonify({"error": "Bad Request", "message": "URL parameter 'url' is required."}), 400
        
    # 2. Run Analytics
    try:
        result = DetectionService.analyze_url(url)
        
        # 3. Store Telemetry Record in MongoDB Atlas
        MongoStoreService.insert_record(
            target_type="url",
            target=result["url"],
            is_phishing=result["is_phishing"],
            risk_score=result["risk_score"],
            risk_level=result["risk_level"],
            flags=result["heuristics_flags"]
        )
        
        current_app.logger.info(f"URL analysis complete. Verdict: {'PHISHING' if result['is_phishing'] else 'SAFE'}")
        return jsonify(result), 200
        
    except Exception as e:
        current_app.logger.error(f"Internal error during URL detection: {str(e)}")
        return jsonify({"error": "Internal Server Error", "message": "An unexpected error occurred during URL parsing."}), 500


@analysis_bp.route("/predict-text", methods=["POST"])
def predict_text():
    current_app.logger.info("Received Text prediction request")
    
    # 1. Parse Input
    data = request.get_json() or {}
    text = data.get("text")
    
    if not text:
        current_app.logger.warning("Prediction failed: Missing Text parameter")
        return jsonify({"error": "Bad Request", "message": "Text parameter 'text' is required."}), 400
        
    # 2. Run Analytics
    try:
        result = DetectionService.analyze_text(text)
        
        # 3. Store Telemetry Record in MongoDB Atlas
        MongoStoreService.insert_record(
            target_type="text",
            target=result["text"],
            is_phishing=result["is_phishing"],
            risk_score=result["risk_score"],
            risk_level=result["risk_level"],
            flags=result["heuristics_flags"]
        )
        
        current_app.logger.info(f"Text analysis complete. Verdict: {'PHISHING' if result['is_phishing'] else 'SAFE'}")
        return jsonify(result), 200
        
    except Exception as e:
        current_app.logger.error(f"Internal error during text detection: {str(e)}")
        return jsonify({"error": "Internal Server Error", "message": "An unexpected error occurred during text analysis."}), 500


@analysis_bp.route("/stats", methods=["GET"])
def get_stats():
    current_app.logger.info("Fetching real-time server telemetry aggregates")
    stats = MongoStoreService.fetch_statistics()
    return jsonify(stats), 200


@analysis_bp.route("/history", methods=["GET"])
def get_history():
    current_app.logger.info("Fetching analysis log records")
    limit = request.args.get("limit", default=50, type=int)
    history_logs = MongoStoreService.fetch_history(limit=limit)
    return jsonify({
        "limit": limit,
        "count": len(history_logs),
        "history": history_logs
    }), 200
