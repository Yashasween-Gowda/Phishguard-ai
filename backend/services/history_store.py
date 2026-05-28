import threading
import time
from typing import Dict, List, Any

class HistoryStore:
    _lock = threading.Lock()
    _history: List[Dict[str, Any]] = []
    _stats = {
        "total_url_predictions": 0,
        "total_text_predictions": 0,
        "phishing_urls_detected": 0,
        "phishing_texts_detected": 0,
        "safe_urls_detected": 0,
        "safe_texts_detected": 0,
        "uptime_start": time.time()
    }

    @classmethod
    def add_url_record(cls, url: str, is_phishing: bool, risk_score: float, risk_level: str, flags: List[str]):
        with cls._lock:
            record = {
                "id": len(cls._history) + 1,
                "type": "url",
                "target": url,
                "is_phishing": is_phishing,
                "risk_score": risk_score,
                "risk_level": risk_level,
                "flags": flags,
                "timestamp": time.time()
            }
            cls._history.append(record)
            cls._stats["total_url_predictions"] += 1
            if is_phishing:
                cls._stats["phishing_urls_detected"] += 1
            else:
                cls._stats["safe_urls_detected"] += 1

    @classmethod
    def add_text_record(cls, text: str, is_phishing: bool, risk_score: float, risk_level: str, flags: List[str]):
        with cls._lock:
            # Mask or truncate long text in history for readability
            display_text = text if len(text) <= 60 else f"{text[:57]}..."
            record = {
                "id": len(cls._history) + 1,
                "type": "text",
                "target": display_text,
                "is_phishing": is_phishing,
                "risk_score": risk_score,
                "risk_level": risk_level,
                "flags": flags,
                "timestamp": time.time()
            }
            cls._history.append(record)
            cls._stats["total_text_predictions"] += 1
            if is_phishing:
                cls._stats["phishing_texts_detected"] += 1
            else:
                cls._stats["safe_texts_detected"] += 1

    @classmethod
    def get_history(cls, limit: int = 50) -> List[Dict[str, Any]]:
        with cls._lock:
            # Return reversed list (latest first) up to the limit
            return list(reversed(cls._history))[:limit]

    @classmethod
    def get_stats(cls) -> Dict[str, Any]:
        with cls._lock:
            stats_copy = cls._stats.copy()
            stats_copy["uptime_seconds"] = int(time.time() - cls._stats["uptime_start"])
            return stats_copy
