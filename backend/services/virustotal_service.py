"""
VirusTotal Service
------------------
Integrates the VirusTotal Public API v3 to retrieve URL scan reports from
70+ antivirus engines for enhanced phishing detection.

Design constraints for free-tier optimization (500 req/day, 4 req/min):
  - In-memory TTL cache (2 hours) keyed by URL to avoid re-querying
  - Internal rate limiter: 15-second cooldown between API requests
  - Uses GET /urls/{id} (retrieve existing report) instead of POST /urls
    (submit for scan) to avoid burning quota on new submissions
  - Only called when ML confidence > 70% (enforced in DetectionService)
  - 10-second timeout (VT can be slow)
  - Thread-safe access to cache and rate limiter
"""

import os
import time
import base64
import logging
import threading
from typing import Optional, Dict, Any

import requests

logger = logging.getLogger(__name__)

# ── Configuration ────────────────────────────────────────────────────
_CACHE_TTL_SECONDS = 7200   # 2 hours (VT results change slowly)
_REQUEST_TIMEOUT = 10       # seconds
_MIN_REQUEST_INTERVAL = 15  # seconds between API calls (4 req/min limit)


class _CacheEntry:
    """Wrapper for a cached lookup result with expiry timestamp."""
    __slots__ = ("result", "expires_at")

    def __init__(self, result: Optional[Dict[str, Any]], ttl: int):
        self.result = result
        self.expires_at = time.time() + ttl


class VirusTotalService:
    """Thread-safe singleton service for VirusTotal Public API v3 lookups."""

    _cache: Dict[str, _CacheEntry] = {}
    _cache_lock = threading.Lock()
    _last_request_time: float = 0.0
    _rate_lock = threading.Lock()

    _API_BASE = "https://www.virustotal.com/api/v3"

    # ── API Key ──────────────────────────────────────────────────────

    @classmethod
    def _get_api_key(cls) -> str:
        """Retrieve the API key from environment."""
        return os.getenv("VIRUSTOTAL_API_KEY", "").strip()

    @classmethod
    def is_configured(cls) -> bool:
        """Check whether the service has a valid API key."""
        return bool(cls._get_api_key())

    # ── URL Identifier ───────────────────────────────────────────────

    @staticmethod
    def _url_to_id(url: str) -> str:
        """
        Convert a URL to its VT identifier.

        VirusTotal v3 identifies URLs by their base64url-encoded form
        (without trailing '=' padding).
        """
        return base64.urlsafe_b64encode(url.encode()).rstrip(b"=").decode("ascii")

    # ── Cache Management ─────────────────────────────────────────────

    @classmethod
    def _get_cached(cls, url: str) -> Optional[Dict[str, Any]]:
        """Return cached result if it exists and hasn't expired."""
        with cls._cache_lock:
            entry = cls._cache.get(url)
            if entry is None:
                return None
            if time.time() > entry.expires_at:
                del cls._cache[url]
                return None
            return entry.result

    @classmethod
    def _set_cached(cls, url: str, result: Dict[str, Any]) -> None:
        """Store a result in the cache with TTL."""
        with cls._cache_lock:
            cls._cache[url] = _CacheEntry(result, _CACHE_TTL_SECONDS)

    @classmethod
    def cache_stats(cls) -> Dict[str, int]:
        """Return current cache size (for diagnostics)."""
        with cls._cache_lock:
            now = time.time()
            valid = sum(1 for e in cls._cache.values() if now <= e.expires_at)
            return {"total_entries": len(cls._cache), "valid_entries": valid}

    # ── Rate Limiting ────────────────────────────────────────────────

    @classmethod
    def _check_rate_limit(cls) -> bool:
        """
        Return True if we can make a request now; False if we need to wait.
        Updates the last request timestamp if allowed.
        """
        with cls._rate_lock:
            now = time.time()
            elapsed = now - cls._last_request_time
            if elapsed < _MIN_REQUEST_INTERVAL:
                logger.debug(
                    "VT rate limiter: %.1fs since last request (min: %ds). Skipping.",
                    elapsed, _MIN_REQUEST_INTERVAL,
                )
                return False
            cls._last_request_time = now
            return True

    # ── Lookup ───────────────────────────────────────────────────────

    @classmethod
    def lookup(cls, url: str) -> Optional[Dict[str, Any]]:
        """
        Retrieve a VirusTotal URL scan report.

        Returns:
            {
                "malicious_count": int,
                "total_scanners": int,
                "detection_ratio": float,  (0.0 – 1.0)
                "community_score": int,
                "categories": {...},
                "cached": bool,
            }
            or None if the service is unavailable / unconfigured / rate-limited.
        """
        api_key = cls._get_api_key()
        if not api_key:
            logger.debug("VirusTotal API key not configured; skipping lookup.")
            return None

        # ── Check cache first ────────────────────────────────────
        cached_result = cls._get_cached(url)
        if cached_result is not None:
            logger.info("VirusTotal cache HIT for '%s'.", url)
            result_copy = dict(cached_result)
            result_copy["cached"] = True
            return result_copy

        # ── Rate limit check ─────────────────────────────────────
        if not cls._check_rate_limit():
            logger.info(
                "VirusTotal rate limit active; skipping lookup for '%s'.", url
            )
            return None

        # ── Make API request ─────────────────────────────────────
        url_id = cls._url_to_id(url)
        endpoint = f"{cls._API_BASE}/urls/{url_id}"

        headers = {
            "accept": "application/json",
            "x-apikey": api_key,
        }

        try:
            response = requests.get(
                endpoint,
                headers=headers,
                timeout=_REQUEST_TIMEOUT,
            )

            if response.status_code == 404:
                # URL has never been scanned on VT — treat as "no data"
                logger.info("VirusTotal has no report for '%s' (404).", url)
                result = {
                    "malicious_count": 0,
                    "total_scanners": 0,
                    "detection_ratio": 0.0,
                    "community_score": 0,
                    "categories": {},
                    "cached": False,
                    "no_report": True,
                    "skipped": False,
                }
                cache_entry = {k: v for k, v in result.items() if k != "cached"}
                cls._set_cached(url, cache_entry)
                return result

            if response.status_code == 429:
                logger.warning("VirusTotal API rate limit exceeded (429).")
                return None

            if response.status_code != 200:
                logger.warning(
                    "VirusTotal API returned HTTP %d: %s",
                    response.status_code,
                    response.text[:200],
                )
                return None

            data = response.json()
            attributes = data.get("data", {}).get("attributes", {})
            last_analysis = attributes.get("last_analysis_stats", {})

            malicious = last_analysis.get("malicious", 0)
            suspicious = last_analysis.get("suspicious", 0)
            total = sum(last_analysis.values()) if last_analysis else 0
            combined_threats = malicious + suspicious

            detection_ratio = round(combined_threats / total, 4) if total > 0 else 0.0
            community_score = attributes.get("reputation", 0)
            categories = attributes.get("categories", {})

            result = {
                "malicious_count": combined_threats,
                "total_scanners": total,
                "detection_ratio": detection_ratio,
                "community_score": community_score,
                "categories": categories,
                "cached": False,
                "skipped": False,
            }

            # Cache the result
            cache_entry = {k: v for k, v in result.items() if k != "cached"}
            cls._set_cached(url, cache_entry)

            logger.info(
                "VirusTotal lookup for '%s': %d/%d scanners flagged (ratio: %.1f%%), "
                "community score: %d",
                url, combined_threats, total,
                detection_ratio * 100, community_score,
            )
            return result

        except requests.Timeout:
            logger.warning("VirusTotal API request timed out for '%s'.", url)
            return None
        except requests.RequestException as exc:
            logger.warning("VirusTotal API request failed for '%s': %s", url, exc)
            return None
        except Exception as exc:
            logger.error(
                "Unexpected error in VirusTotal lookup for '%s': %s",
                url, exc, exc_info=True,
            )
            return None
