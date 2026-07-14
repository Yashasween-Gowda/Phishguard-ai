"""
Discussion Routes
-----------------
API endpoints for the cybersecurity discussion forum:
  POST /api/discussions              — Create a new discussion thread
  GET  /api/discussions              — List all threads (optional ?tag=)
  GET  /api/discussions/<id>         — Get a single thread with replies
  POST /api/discussions/<id>/reply   — Reply to a thread
  POST /api/discussions/<id>/upvote  — Upvote/un-upvote a thread
  GET  /api/discussions/stats        — Forum statistics
"""

from flask import Blueprint, request, jsonify, current_app
from backend.services.discussion_store import DiscussionService
from backend.utils.limiter import limiter

discussion_bp = Blueprint("discussion", __name__)


@discussion_bp.route("/discussions", methods=["POST"])
def create_thread():
    """Create a new discussion thread."""
    current_app.logger.info("Creating new discussion thread")
    data = request.get_json(silent=True) or {}

    author = data.get("author", "").strip()
    title = data.get("title", "").strip()
    body = data.get("body", "").strip()
    tags = data.get("tags", [])

    if not author:
        return jsonify({"error": "Bad Request", "message": "'author' is required."}), 400
    if not title:
        return jsonify({"error": "Bad Request", "message": "'title' is required."}), 400
    if not body:
        return jsonify({"error": "Bad Request", "message": "'body' is required."}), 400

    try:
        thread = DiscussionService.create_thread(author, title, body, tags)
        current_app.logger.info(f"Thread created: {thread['id']} by {author}")
        return jsonify(thread), 201
    except Exception as exc:
        current_app.logger.error(f"Error creating thread: {exc}", exc_info=True)
        return jsonify({"error": "Internal Server Error", "message": "Failed to create discussion thread."}), 500


@discussion_bp.route("/discussions", methods=["GET"])
@limiter.exempt
def list_threads():
    """List discussion threads, optionally filtered by tag."""
    tag = request.args.get("tag", default=None, type=str)
    limit = request.args.get("limit", default=50, type=int)

    try:
        threads = DiscussionService.list_threads(limit=limit, tag=tag)
        return jsonify({"count": len(threads), "threads": threads}), 200
    except Exception as exc:
        current_app.logger.error(f"Error listing threads: {exc}", exc_info=True)
        return jsonify({"error": "Internal Server Error", "message": "Failed to fetch threads."}), 500


@discussion_bp.route("/discussions/stats", methods=["GET"])
@limiter.exempt
def discussion_stats():
    """Get forum statistics."""
    try:
        stats = DiscussionService.get_stats()
        return jsonify(stats), 200
    except Exception as exc:
        current_app.logger.error(f"Error fetching discussion stats: {exc}", exc_info=True)
        return jsonify({"error": "Internal Server Error"}), 500


@discussion_bp.route("/discussions/<thread_id>", methods=["GET"])
@limiter.exempt
def get_thread(thread_id):
    """Get a single thread with all its replies."""
    try:
        thread = DiscussionService.get_thread(thread_id)
        if not thread:
            return jsonify({"error": "Not Found", "message": "Thread not found."}), 404
        replies = DiscussionService.list_replies(thread_id)
        return jsonify({"thread": thread, "replies": replies}), 200
    except Exception as exc:
        current_app.logger.error(f"Error fetching thread: {exc}", exc_info=True)
        return jsonify({"error": "Internal Server Error"}), 500


@discussion_bp.route("/discussions/<thread_id>/reply", methods=["POST"])
def reply_to_thread(thread_id):
    """Add a reply to a discussion thread."""
    data = request.get_json(silent=True) or {}
    author = data.get("author", "").strip()
    body = data.get("body", "").strip()

    if not author:
        return jsonify({"error": "Bad Request", "message": "'author' is required."}), 400
    if not body:
        return jsonify({"error": "Bad Request", "message": "'body' is required."}), 400

    try:
        reply = DiscussionService.create_reply(thread_id, author, body)
        if not reply:
            return jsonify({"error": "Not Found", "message": "Thread not found."}), 404
        current_app.logger.info(f"Reply added to thread {thread_id} by {author}")
        return jsonify(reply), 201
    except Exception as exc:
        current_app.logger.error(f"Error replying to thread: {exc}", exc_info=True)
        return jsonify({"error": "Internal Server Error"}), 500


@discussion_bp.route("/discussions/<thread_id>/upvote", methods=["POST"])
def upvote_thread(thread_id):
    """Upvote or un-upvote a thread (toggle)."""
    data = request.get_json(silent=True) or {}
    user = data.get("user", "").strip() or "anonymous"

    try:
        thread = DiscussionService.upvote_thread(thread_id, user)
        if not thread:
            return jsonify({"error": "Not Found", "message": "Thread not found."}), 404
        return jsonify({"upvotes": thread["upvotes"]}), 200
    except Exception as exc:
        current_app.logger.error(f"Error upvoting thread: {exc}", exc_info=True)
        return jsonify({"error": "Internal Server Error"}), 500
