from flask import Blueprint, request, jsonify
from backend.services.detector import DetectionService

detection_bp = Blueprint("detection", __name__)

@detection_bp.route("/scan-url", methods=["POST"])
def scan_url():
    data = request.get_json() or {}
    url = data.get("url")
    
    if not url:
        return jsonify({"error": "URL is required"}), 400
        
    result = DetectionService.analyze_url(url)
    return jsonify(result), 200
