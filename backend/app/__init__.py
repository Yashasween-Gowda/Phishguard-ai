from flask import Flask, jsonify
from flask_cors import CORS
from backend.config.settings import Config
from backend.routes.detection import detection_bp

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)
    
    # Enable Cross-Origin Resource Sharing
    CORS(app, resources={r"/api/*": {"origins": "*"}})
    
    # Register Blueprints
    app.register_blueprint(detection_bp, url_prefix="/api/detection")
    
    # Basic healthcheck route
    @app.route("/health", methods=["GET"])
    def health_check():
        return jsonify({
            "status": "healthy",
            "service": "PhishGuard AI Backend",
            "environment": app.config["FLASK_ENV"]
        }), 200
        
    return app
