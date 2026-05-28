import time
import logging
from typing import Dict, List, Any
from backend.config.db import DatabaseConnection
from backend.services.history_store import HistoryStore

logger = logging.getLogger(__name__)

class MongoStoreService:
    COLLECTION_NAME = "threat_history"

    @classmethod
    def _get_collection(cls):
        db = DatabaseConnection.get_db()
        if db is not None:
            return db[cls.COLLECTION_NAME]
        return None

    @classmethod
    def insert_record(cls, target_type: str, target: str, is_phishing: bool, risk_score: float, risk_level: str, flags: List[str]) -> bool:
        collection = cls._get_collection()
        
        # Build Document
        doc = {
            "type": target_type,            # "url" or "text"
            "target": target,               # Scanned URL or raw text string
            "is_phishing": is_phishing,
            "risk_score": risk_score,
            "risk_level": risk_level,
            "detection_reasons": flags,     # Heuristic / ML model flags
            "timestamp": time.time()
        }

        # If MongoDB is active, insert document
        if collection is not None:
            try:
                collection.insert_one(doc)
                logger.info(f"Successfully persisted analysis record to MongoDB.")
                return True
            except Exception as e:
                logger.error(f"Failed to insert record to MongoDB: {str(e)}")
        
        # Database fallback to in-memory store
        logger.warning("Persisting record into local in-memory fallback...")
        if target_type == "url":
            HistoryStore.add_url_record(target, is_phishing, risk_score, risk_level, flags)
        else:
            HistoryStore.add_text_record(target, is_phishing, risk_score, risk_level, flags)
        return False

    @classmethod
    def fetch_history(cls, limit: int = 50) -> List[Dict[str, Any]]:
        collection = cls._get_collection()
        
        # If MongoDB is active, query records
        if collection is not None:
            try:
                cursor = collection.find().sort("timestamp", -1).limit(limit)
                records = []
                for doc in cursor:
                    # Clean the MongoDB ObjectId for JSON parsing compatibility
                    doc["_id"] = str(doc["_id"])
                    records.append(doc)
                return records
            except Exception as e:
                logger.error(f"Failed to fetch records from MongoDB: {str(e)}")

        # Database fallback to in-memory store
        logger.warning("Fetching records from local in-memory fallback...")
        return HistoryStore.get_history(limit=limit)

    @classmethod
    def fetch_statistics(cls) -> Dict[str, Any]:
        collection = cls._get_collection()
        
        # If MongoDB is active, execute live database aggregates
        if collection is not None:
            try:
                total_url = collection.count_documents({"type": "url"})
                total_text = collection.count_documents({"type": "text"})
                phish_url = collection.count_documents({"type": "url", "is_phishing": True})
                phish_text = collection.count_documents({"type": "text", "is_phishing": True})
                safe_url = collection.count_documents({"type": "url", "is_phishing": False})
                safe_text = collection.count_documents({"type": "text", "is_phishing": False})
                
                # Fetch memory start time for uptime tracking
                mem_stats = HistoryStore.get_stats()
                
                return {
                    "total_url_predictions": total_url,
                    "total_text_predictions": total_text,
                    "phishing_urls_detected": phish_url,
                    "phishing_texts_detected": phish_text,
                    "safe_urls_detected": safe_url,
                    "safe_texts_detected": safe_text,
                    "uptime_seconds": mem_stats["uptime_seconds"],
                    "storage_engine": "MongoDB Atlas"
                }
            except Exception as e:
                logger.error(f"Failed to calculate stats from MongoDB: {str(e)}")

        # Database fallback to in-memory store
        stats = HistoryStore.get_stats()
        stats["storage_engine"] = "In-Memory Memory Store (Fallback)"
        return stats
