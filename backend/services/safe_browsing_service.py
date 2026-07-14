"""
Google Safe Browsing Service
-----------------------------
Integrates the Google Safe Browsing v4 Lookup API to check URLs against
Google's constantly-updated lists of unsafe web resources.

Threat lists checked:
  - SOCIAL_ENGINEERING  (phishing)
  - MALWARE
  - UNWANTED_SOFTWARE
  - POTENTIALLY_HARMFUL_APPLICATION

Design:
  - In-memory TTL cache (1 hour) prevents redundant API calls
  - 5-second request timeout with graceful None fallback
  - Thread-safe cache access
  - Returns None when API key is unconfigured or request fails
"""

import os
import time
import logging
import threading
from typing import Optional, Dict, Any

import requests

logger = logging.getLogger(__name__)

# ── Cache Configuration ──────────────────────────────────────────────
_CACHE_TTL_SECONDS = 3600  # 1 hour
_REQUEST_TIMEOUT = 5       # seconds


class _CacheEntry:
    """Wrapper for a cached lookup result with expiry timestamp."""
    __slots__ = ("result", "expires_at")

    def __init__(self, result: Optional[Dict[str, Any]], ttl: int):
        self.result = result
        self.expires_at = time.time() + ttl


class SafeBrowsingService:
    """Thread-safe singleton service for Google Safe Browsing v4 lookups."""

    _cache: Dict[str, _CacheEntry] = {}
    _cache_lock = threading.Lock()

    # Google Safe Browsing v4 Lookup endpoint
    _API_URL = "https://safebrowsing.googleapis.com/v4/threatMatches:find"

    # Threat types to check against
    _THREAT_TYPES = [
        "SOCIAL_ENGINEERING",
        "MALWARE",
        "UNWANTED_SOFTWARE",
        "POTENTIALLY_HARMFUL_APPLICATION",
    ]

    _PLATFORM_TYPES = ["ANY_PLATFORM"]
    _THREAT_ENTRY_TYPES = ["URL"]

    # ── API Key ──────────────────────────────────────────────────────

    @classmethod
    def _get_api_key(cls) -> str:
        """Retrieve the API key from environment."""
        return os.getenv("GOOGLE_SAFE_BROWSING_API_KEY", "").strip()

    @classmethod
    def is_configured(cls) -> bool:
        """Check whether the service has a valid API key."""
        return bool(cls._get_api_key())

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

    # ── Lookup ───────────────────────────────────────────────────────

    @classmethod
    def lookup(cls, url: str) -> Optional[Dict[str, Any]]:
        """
        Check a URL against Google Safe Browsing.

        Returns:
            {
                "is_threat": bool,
                "threat_types": ["SOCIAL_ENGINEERING", ...],
                "platforms": ["ANY_PLATFORM", ...],
                "cached": bool,
            }
            or None if the service is unavailable / unconfigured.
        """
        api_key = cls._get_api_key()
        if not api_key:
            logger.debug("Google Safe Browsing API key not configured; skipping lookup.")
            return None

        # ── Check cache first ────────────────────────────────────
        cached_result = cls._get_cached(url)
        if cached_result is not None:
            logger.info("Safe Browsing cache HIT for '%s'.", url)
            result_copy = dict(cached_result)
            result_copy["cached"] = True
            return result_copy

        # ── Build v4 request payload ─────────────────────────────
        payload = {
            "client": {
                "clientId": "phishguard-ai",
                "clientVersion": "1.0.0",
            },
            "threatInfo": {
                "threatTypes": cls._THREAT_TYPES,
                "platformTypes": cls._PLATFORM_TYPES,
                "threatEntryTypes": cls._THREAT_ENTRY_TYPES,
                "threatEntries": [{"url": url}],
            },
        }

        try:
            response = requests.post(
                cls._API_URL,
                params={"key": api_key},
                json=payload,
                timeout=_REQUEST_TIMEOUT,
            )

            if response.status_code != 200:
                logger.warning(
                    "Safe Browsing API returned HTTP %d: %s",
                    response.status_code,
                    response.text[:200],
                )
                return None

            data = response.json()
            matches = data.get("matches", [])

            if matches:
                threat_types = list({m.get("threatType", "UNKNOWN") for m in matches})
                platforms = list({m.get("platformType", "UNKNOWN") for m in matches})

                result = {
                    "is_threat": True,
                    "threat_types": threat_types,
                    "platforms": platforms,
                    "cached": False,
                }
            else:
                result = {
                    "is_threat": False,
                    "threat_types": [],
                    "platforms": [],
                    "cached": False,
                }

            # Cache the result (without the "cached" key itself)
            cache_entry = {k: v for k, v in result.items() if k != "cached"}
            cls._set_cached(url, cache_entry)

            logger.info(
                "Safe Browsing lookup for '%s': %s (threats: %s)",
                url,
                "THREAT" if result["is_threat"] else "CLEAN",
                result["threat_types"],
            )
            return result

        except requests.Timeout:
            logger.warning("Safe Browsing API request timed out for '%s'.", url)
            return None
        except requests.RequestException as exc:
            logger.warning("Safe Browsing API request failed for '%s': %s", url, exc)
            return None
        except Exception as exc:
            logger.error(
                "Unexpected error in Safe Browsing lookup for '%s': %s",
                url, exc, exc_info=True,
            )
            return None
