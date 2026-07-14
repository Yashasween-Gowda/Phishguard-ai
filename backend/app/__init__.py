import logging
from logging.config import dictConfig
from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

from backend.config.settings import Config
from backend.utils.limiter import limiter
from backend.routes.analysis import analysis_bp
from backend.routes.discussion import discussion_bp
from backend.routes.articles import articles_bp

def configure_logging(app: Flask):
    # Configure custom structured logging
    dictConfig({
        'version': 1,
        'formatters': {
            'default': {
                'format': '[%(asctime)s] %(levelname)s in %(module)s: %(message)s',
            }
        },
        'handlers': {
            'wsgi': {
                'class': 'logging.StreamHandler',
                'stream': 'ext://flask.logging.wsgi_errors_stream',
                'formatter': 'default'
            },
            'file': {
                'class': 'logging.handlers.RotatingFileHandler',
                'filename': 'app.log',
                'maxBytes': 1024 * 1024 * 5,  # 5 MB
                'backupCount': 3,
                'formatter': 'default'
            }
        },
        'root': {
            'level': 'INFO',
            'handlers': ['wsgi', 'file']
        }
    })

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)
    
    # 1. Enable Structured Logging
    configure_logging(app)
    app.logger.info("Initializing PhishGuard AI Service...")

    # 2. CORS Management
    CORS(app, resources={r"/api/*": {"origins": "*"}})
    
    # 3. Initialize Rate Limiting
    limiter.init_app(app)
    limiter._default_limits = [config_class.RATELIMIT_DEFAULT]
    
    # 4. Register Blueprints
    app.register_blueprint(analysis_bp, url_prefix="/api")
    app.register_blueprint(discussion_bp, url_prefix="/api")
    app.register_blueprint(articles_bp, url_prefix="/api")
    
    # 5. Global Custom Error Handlers
    @app.errorhandler(404)
    def resource_not_found(e):
        app.logger.warning(f"404 error encountered: {request.url}")
        return jsonify({
            "error": "Not Found",
            "message": "The requested resource could not be found on this server."
        }), 404

    @app.errorhandler(429)
    def ratelimit_handler(e):
        app.logger.warning("429 rate limit reached for client IP")
        return jsonify({
            "error": "Too Many Requests",
            "message": "Rate limit exceeded. Please try again later.",
            "limit": str(e.description)
        }), 429

    @app.errorhandler(500)
    def internal_server_error(e):
        app.logger.error("Global 500 error triggered")
        return jsonify({
            "error": "Internal Server Error",
            "message": "A critical system anomaly was detected. Please check application logs."
        }), 500

    # Basic root health verification endpoint
    @app.route("/health", methods=["GET"])
    @limiter.limit("5 per minute")
    def health_check():
        return jsonify({
            "status": "healthy",
            "service": "PhishGuard AI Backend",
            "environment": app.config["FLASK_ENV"]
        }), 200
        
    app.logger.info("PhishGuard AI Backend Engine successfully loaded.")
    return app
