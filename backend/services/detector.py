from backend.utils.helpers import extract_domain, check_heuristics
import re

class DetectionService:
    @staticmethod
    def analyze_url(url: str) -> dict:
        heuristics_score, flags = check_heuristics(url)
        domain = extract_domain(url)
        
        is_phishing = heuristics_score > 0.4
        risk_level = "HIGH" if heuristics_score > 0.6 else "MEDIUM" if heuristics_score > 0.2 else "LOW"
        
        return {
            "url": url,
            "domain": domain,
            "is_phishing": is_phishing,
            "risk_score": round(heuristics_score, 2),
            "risk_level": risk_level,
            "heuristics_flags": flags,
            "model_version": "v1.0.0-beta"
        }

    @staticmethod
    def analyze_text(text: str) -> dict:
        flags = []
        score = 0.0
        
        # 1. Look for urgent/suspicious vocabulary
        phishing_words = ["verify", "update", "suspended", "security", "unusual", "action required", "login", "password", "bank", "credit"]
        found_words = []
        for word in phishing_words:
            if re.search(r'\b' + re.escape(word) + r'\b', text.lower()):
                found_words.append(word)
                score += 0.2
        
        if found_words:
            flags.append(f"SUSPICIOUS_KEYWORDS_{len(found_words)}")
            
        # 2. Look for explicit urgency indicators
        urgency_patterns = [r"immediately", r"within \d+ hours", r"urgent", r"will be closed", r"locked"]
        urgency_found = False
        for pattern in urgency_patterns:
            if re.search(pattern, text.lower()):
                urgency_found = True
        if urgency_found:
            flags.append("URGENT_TONE")
            score += 0.3
            
        # 3. Look for URLs inside text
        url_pattern = r'https?://[^\s<>"]+|www\.[^\s<>"]+'
        urls = re.findall(url_pattern, text)
        if urls:
            flags.append("CONTAINS_LINKS")
            score += 0.2
            # Inspect the first link inside text as well
            link_analysis = check_heuristics(urls[0])
            score += link_analysis[0] * 0.5
            
        score = min(score, 1.0)
        is_phishing = score > 0.4
        risk_level = "HIGH" if score > 0.6 else "MEDIUM" if score > 0.2 else "LOW"
        
        return {
            "text": text,
            "is_phishing": is_phishing,
            "risk_score": round(score, 2),
            "risk_level": risk_level,
            "heuristics_flags": flags,
            "model_version": "v1.0.0-beta"
        }
