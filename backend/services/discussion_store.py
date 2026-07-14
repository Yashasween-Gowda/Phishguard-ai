"""
Discussion Store Service
------------------------
Manages discussion threads and replies with MongoDB persistence
and in-memory fallback, mirroring the HistoryStore pattern.
"""

import time
import uuid
import logging
from typing import Dict, List, Any, Optional
from backend.config.db import DatabaseConnection

logger = logging.getLogger(__name__)


class DiscussionStore:
    """In-memory fallback store for discussion data."""
    _threads: List[Dict[str, Any]] = []
    _replies: List[Dict[str, Any]] = []

    @classmethod
    def reset(cls):
        cls._threads = []
        cls._replies = []

    # ── Threads ──────────────────────────────────────────────

    @classmethod
    def create_thread(cls, author: str, title: str, body: str, tags: List[str]) -> Dict[str, Any]:
        thread = {
            "id": str(uuid.uuid4()),
            "author": author,
            "title": title,
            "body": body,
            "tags": tags,
            "upvotes": 0,
            "upvoted_by": [],
            "reply_count": 0,
            "created_at": time.time(),
            "updated_at": time.time(),
        }
        cls._threads.insert(0, thread)
        return thread

    @classmethod
    def list_threads(cls, limit: int = 50, tag: Optional[str] = None) -> List[Dict[str, Any]]:
        threads = cls._threads
        if tag:
            threads = [t for t in threads if tag.lower() in [tg.lower() for tg in t.get("tags", [])]]
        # Compute reply counts
        for t in threads:
            t["reply_count"] = sum(1 for r in cls._replies if r.get("thread_id") == t["id"])
        return threads[:limit]

    @classmethod
    def get_thread(cls, thread_id: str) -> Optional[Dict[str, Any]]:
        for t in cls._threads:
            if t["id"] == thread_id:
                t["reply_count"] = sum(1 for r in cls._replies if r.get("thread_id") == thread_id)
                return t
        return None

    @classmethod
    def upvote_thread(cls, thread_id: str, user: str) -> Optional[Dict[str, Any]]:
        for t in cls._threads:
            if t["id"] == thread_id:
                if user not in t.get("upvoted_by", []):
                    t["upvotes"] = t.get("upvotes", 0) + 1
                    t.setdefault("upvoted_by", []).append(user)
                else:
                    # Toggle off
                    t["upvotes"] = max(0, t.get("upvotes", 0) - 1)
                    t["upvoted_by"].remove(user)
                return t
        return None

    # ── Replies ──────────────────────────────────────────────

    @classmethod
    def create_reply(cls, thread_id: str, author: str, body: str) -> Optional[Dict[str, Any]]:
        # Verify thread exists
        thread = cls.get_thread(thread_id)
        if not thread:
            return None
        reply = {
            "id": str(uuid.uuid4()),
            "thread_id": thread_id,
            "author": author,
            "body": body,
            "upvotes": 0,
            "upvoted_by": [],
            "created_at": time.time(),
        }
        cls._replies.append(reply)
        thread["updated_at"] = time.time()
        return reply

    @classmethod
    def list_replies(cls, thread_id: str) -> List[Dict[str, Any]]:
        return [r for r in cls._replies if r.get("thread_id") == thread_id]

    @classmethod
    def get_stats(cls) -> Dict[str, Any]:
        return {
            "total_threads": len(cls._threads),
            "total_replies": len(cls._replies),
        }


class DiscussionService:
    """MongoDB-backed discussion service with in-memory fallback."""
    THREADS_COLLECTION = "discussion_threads"
    REPLIES_COLLECTION = "discussion_replies"

    @classmethod
    def _get_threads_col(cls):
        db = DatabaseConnection.get_db()
        if db is not None:
            return db[cls.THREADS_COLLECTION]
        return None

    @classmethod
    def _get_replies_col(cls):
        db = DatabaseConnection.get_db()
        if db is not None:
            return db[cls.REPLIES_COLLECTION]
        return None

    # ── Threads ──────────────────────────────────────────────

    @classmethod
    def create_thread(cls, author: str, title: str, body: str, tags: List[str]) -> Dict[str, Any]:
        col = cls._get_threads_col()
        thread_doc = {
            "id": str(uuid.uuid4()),
            "author": author,
            "title": title,
            "body": body,
            "tags": tags,
            "upvotes": 0,
            "upvoted_by": [],
            "reply_count": 0,
            "created_at": time.time(),
            "updated_at": time.time(),
        }
        if col is not None:
            try:
                col.insert_one(thread_doc.copy())
                logger.info("Persisted discussion thread to MongoDB.")
                # Remove the _id from the return
                thread_doc.pop("_id", None)
                return thread_doc
            except Exception as e:
                logger.error(f"Failed to insert thread to MongoDB: {e}")

        logger.warning("Using in-memory fallback for discussion thread.")
        return DiscussionStore.create_thread(author, title, body, tags)

    @classmethod
    def list_threads(cls, limit: int = 50, tag: Optional[str] = None) -> List[Dict[str, Any]]:
        col = cls._get_threads_col()
        replies_col = cls._get_replies_col()

        if col is not None:
            try:
                query = {}
                if tag:
                    query["tags"] = {"$regex": tag, "$options": "i"}
                cursor = col.find(query).sort("updated_at", -1).limit(limit)
                threads = []
                for doc in cursor:
                    doc["_id"] = str(doc["_id"])
                    # Compute reply count
                    if replies_col is not None:
                        doc["reply_count"] = replies_col.count_documents({"thread_id": doc["id"]})
                    threads.append(doc)
                return threads
            except Exception as e:
                logger.error(f"Failed to fetch threads from MongoDB: {e}")

        return DiscussionStore.list_threads(limit, tag)

    @classmethod
    def get_thread(cls, thread_id: str) -> Optional[Dict[str, Any]]:
        col = cls._get_threads_col()
        replies_col = cls._get_replies_col()

        if col is not None:
            try:
                doc = col.find_one({"id": thread_id})
                if doc:
                    doc["_id"] = str(doc["_id"])
                    if replies_col is not None:
                        doc["reply_count"] = replies_col.count_documents({"thread_id": thread_id})
                    return doc
            except Exception as e:
                logger.error(f"Failed to fetch thread from MongoDB: {e}")

        return DiscussionStore.get_thread(thread_id)

    @classmethod
    def upvote_thread(cls, thread_id: str, user: str) -> Optional[Dict[str, Any]]:
        col = cls._get_threads_col()

        if col is not None:
            try:
                doc = col.find_one({"id": thread_id})
                if not doc:
                    return None
                upvoted_by = doc.get("upvoted_by", [])
                if user not in upvoted_by:
                    col.update_one(
                        {"id": thread_id},
                        {"$inc": {"upvotes": 1}, "$push": {"upvoted_by": user}}
                    )
                else:
                    col.update_one(
                        {"id": thread_id},
                        {"$inc": {"upvotes": -1}, "$pull": {"upvoted_by": user}}
                    )
                updated = col.find_one({"id": thread_id})
                if updated:
                    updated["_id"] = str(updated["_id"])
                    return updated
            except Exception as e:
                logger.error(f"Failed to upvote thread in MongoDB: {e}")

        return DiscussionStore.upvote_thread(thread_id, user)

    # ── Replies ──────────────────────────────────────────────

    @classmethod
    def create_reply(cls, thread_id: str, author: str, body: str) -> Optional[Dict[str, Any]]:
        col = cls._get_replies_col()
        threads_col = cls._get_threads_col()

        # Verify thread exists
        thread = cls.get_thread(thread_id)
        if not thread:
            return None

        reply_doc = {
            "id": str(uuid.uuid4()),
            "thread_id": thread_id,
            "author": author,
            "body": body,
            "upvotes": 0,
            "upvoted_by": [],
            "created_at": time.time(),
        }

        if col is not None:
            try:
                col.insert_one(reply_doc.copy())
                # Update thread's updated_at
                if threads_col is not None:
                    threads_col.update_one(
                        {"id": thread_id},
                        {"$set": {"updated_at": time.time()}}
                    )
                reply_doc.pop("_id", None)
                logger.info("Persisted discussion reply to MongoDB.")
                return reply_doc
            except Exception as e:
                logger.error(f"Failed to insert reply to MongoDB: {e}")

        return DiscussionStore.create_reply(thread_id, author, body)

    @classmethod
    def list_replies(cls, thread_id: str) -> List[Dict[str, Any]]:
        col = cls._get_replies_col()

        if col is not None:
            try:
                cursor = col.find({"thread_id": thread_id}).sort("created_at", 1)
                replies = []
                for doc in cursor:
                    doc["_id"] = str(doc["_id"])
                    replies.append(doc)
                return replies
            except Exception as e:
                logger.error(f"Failed to fetch replies from MongoDB: {e}")

        return DiscussionStore.list_replies(thread_id)

    @classmethod
    def get_stats(cls) -> Dict[str, Any]:
        col = cls._get_threads_col()
        replies_col = cls._get_replies_col()

        if col is not None:
            try:
                return {
                    "total_threads": col.count_documents({}),
                    "total_replies": replies_col.count_documents({}) if replies_col else 0,
                }
            except Exception as e:
                logger.error(f"Failed to compute discussion stats: {e}")

        return DiscussionStore.get_stats()
