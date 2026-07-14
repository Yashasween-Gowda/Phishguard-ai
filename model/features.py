import re
from urllib.parse import urlparse

class FeatureExtractor:
    SUSPICIOUS_WORDS = ["login", "verify", "update", "security", "suspended", "banking", "secure", "ebay", "paypal", "amazon"]

    @classmethod
    def extract_features(cls, url: str) -> dict:
        features = {}
        
        # 1. URL Length
        features["url_length"] = len(url)
        
        # 2. HTTPS Usage (1 if https, 0 otherwise)
        features["is_https"] = 1 if url.lower().startswith("https") else 0
        
        # Parse URL parts
        try:
            parsed = urlparse(url)
            if not parsed.scheme:
                parsed = urlparse(f"http://{url}")
            domain = parsed.netloc
            path = parsed.path
        except Exception:
            domain = url
            path = ""

        # 3. Number of Dots
        features["dot_count"] = url.count(".")
        
        # 4. '@' Symbol Presence
        features["has_at_symbol"] = 1 if "@" in url else 0
        
        # 5. IP Address Detection (in place of domain name)
        ip_pattern = r"^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$"
        features["is_ip_domain"] = 1 if re.match(ip_pattern, domain) else 0
        
        # 6. Suspicious Keywords (Count how many keywords exist)
        keyword_count = 0
        for word in cls.SUSPICIOUS_WORDS:
            if word in url.lower():
                keyword_count += 1
        features["suspicious_keyword_count"] = keyword_count
        
        # 7. Hyphen Usage (Hyphens in domain indicate phishing spoofing usually)
        features["hyphen_count"] = domain.count("-")
        
        # 8. Redirect Count (Presence of "//" inside the URL path)
        features["redirect_count"] = path.count("//")
        
        return features

    @classmethod
    def get_feature_names(cls) -> list:
        return [
            "url_length",
            "is_https",
            "dot_count",
            "has_at_symbol",
            "is_ip_domain",
            "suspicious_keyword_count",
            "hyphen_count",
            "redirect_count"
        ]
