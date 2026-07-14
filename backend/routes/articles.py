"""
Articles Routes
----------------
API endpoints for cybersecurity educational articles:
  GET  /api/articles          — List articles (optional ?category=, ?featured=true)
  GET  /api/articles/search   — Search articles (?q=)
  GET  /api/articles/categories — List all categories
  GET  /api/articles/stats    — Article statistics
  GET  /api/articles/<id>     — Get a single article
"""

from flask import Blueprint, request, jsonify, current_app
from backend.services.articles_store import ArticlesStore
from backend.utils.limiter import limiter

articles_bp = Blueprint("articles", __name__)


@articles_bp.route("/articles", methods=["GET"])
@limiter.exempt
def list_articles():
    """List articles, optionally filtered by category or featured status."""
    category = request.args.get("category", default=None, type=str)
    featured = request.args.get("featured", default=None, type=str)
    limit = request.args.get("limit", default=50, type=int)

    featured_only = featured and featured.lower() in ("true", "1", "yes")

    try:
        articles = ArticlesStore.list_articles(
            limit=limit, category=category, featured_only=featured_only
        )
        # Return articles without the full body in list view for performance
        summaries = []
        for a in articles:
            summary = {k: v for k, v in a.items() if k != "body"}
            summaries.append(summary)
        return jsonify({"count": len(summaries), "articles": summaries}), 200
    except Exception as exc:
        current_app.logger.error(f"Error listing articles: {exc}", exc_info=True)
        return jsonify({"error": "Internal Server Error"}), 500


@articles_bp.route("/articles/search", methods=["GET"])
@limiter.exempt
def search_articles():
    """Search articles by query string."""
    query = request.args.get("q", default="", type=str).strip()
    if not query:
        return jsonify({"error": "Bad Request", "message": "'q' parameter is required."}), 400

    try:
        results = ArticlesStore.search_articles(query)
        summaries = []
        for a in results:
            summary = {k: v for k, v in a.items() if k != "body"}
            summaries.append(summary)
        return jsonify({"count": len(summaries), "query": query, "articles": summaries}), 200
    except Exception as exc:
        current_app.logger.error(f"Error searching articles: {exc}", exc_info=True)
        return jsonify({"error": "Internal Server Error"}), 500


@articles_bp.route("/articles/categories", methods=["GET"])
@limiter.exempt
def list_categories():
    """List all article categories."""
    try:
        categories = ArticlesStore.get_categories()
        return jsonify({"categories": categories}), 200
    except Exception as exc:
        current_app.logger.error(f"Error fetching categories: {exc}", exc_info=True)
        return jsonify({"error": "Internal Server Error"}), 500


@articles_bp.route("/articles/stats", methods=["GET"])
@limiter.exempt
def article_stats():
    """Get article statistics."""
    try:
        stats = ArticlesStore.get_stats()
        return jsonify(stats), 200
    except Exception as exc:
        current_app.logger.error(f"Error fetching article stats: {exc}", exc_info=True)
        return jsonify({"error": "Internal Server Error"}), 500


@articles_bp.route("/articles/<article_id>", methods=["GET"])
@limiter.exempt
def get_article(article_id):
    """Get a single article by ID, including full body content."""
    try:
        article = ArticlesStore.get_article(article_id)
        if not article:
            return jsonify({"error": "Not Found", "message": "Article not found."}), 404
        return jsonify(article), 200
    except Exception as exc:
        current_app.logger.error(f"Error fetching article: {exc}", exc_info=True)
        return jsonify({"error": "Internal Server Error"}), 500
