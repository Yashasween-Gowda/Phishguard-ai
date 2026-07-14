"""
Suspicious Keyword Engine & Phishing Text Analyzer
--------------------------------------------------
Implements NLP-like keyword analysis, category-based weighted matching,
urgency tone detection, credential theft pattern detection, brand
impersonation detection, obfuscation technique identification, and
SMS-specific phishing pattern recognition for emails, SMS messages,
and other communication texts.

Categories:
  1. Urgency & Threatening Tone      (weight 0.40)
  2. Credential Theft / Identity      (weight 0.45)
  3. Financial & Monetary Lures       (weight 0.35)
  4. Call to Action / Impersonal      (weight 0.30)
  5. Brand Impersonation              (weight 0.40)
  6. Obfuscation Techniques           (weight 0.35)
  7. SMS-Specific Lures               (weight 0.30)
"""

import re
import time
import logging
from typing import Dict, Any, List

logger = logging.getLogger(__name__)

ENGINE_VERSION = "v2.0.0-NLPKeywordEngine"


class SuspiciousKeywordEngine:
    """
    Engine to categorize, search, and extract phishing-related keywords,
    phrases, and linguistic patterns with associated weights.
    """

    # Categories of phishing cues with weights and pattern lists
    CATEGORIES = {
        "urgency": {
            "weight": 0.40,
            "patterns": [
                r"\b(?:immediately|urgent|urgently|asap)\b",
                r"\bwithin\s+\d+\s*(?:hours?|minutes?|days?)\b",
                r"\b(?:action\s+required|act\s+now|immediate\s+action)\b",
                r"\b(?:suspended|suspension|deactivated|closed|restricted|blocked|failed|failure)\b",
                r"\b(?:last\s+chance|final\s+notice|expiration|expires|expiry)\b",
                r"\b(?:unauthorized\s+access|security\s+breach|compromised|suspicious)\b",
                r"\b(?:avoid\s+fees|prevent\s+deletion|termination|late\s+fees)\b",
                r"\b(?:time\s+sensitive|respond\s+now|don'?t\s+delay|hurry|limited\s+time)\b",
                r"\b(?:account\s+will\s+be|will\s+be\s+(?:closed|terminated|locked|disabled))\b",
                r"\b(?:warning|alert|critical|important\s+notice|attention)\b",
            ],
            "label": "Urgency & Threatening Tone",
            "icon": "⏰",
        },
        "credential_theft": {
            "weight": 0.45,
            "patterns": [
                r"\b(?:verify|confirm|update|validate|restore|reactivate)\s+(?:your\s+)?(?:account|credentials|profile|identity|info|details|shipping|delivery)\b",
                r"\b(?:login|sign\s*in|authenticate|access)\s+(?:here|now|link|portal)\b",
                r"\b(?:reset|change|update)\s+(?:your\s+)?(?:password|pin|passcode)\b",
                r"\b(?:social\s+security|ssn|tax\s+id|ein)\b",
                r"\b(?:security\s+question|security\s+answer)\b",
                r"\b(?:passcode|mfa|otp|2fa|verification\s+code)\b",
                r"\b(?:enter\s+your|provide\s+your|submit\s+your)\s+(?:password|credentials|details|information)\b",
                r"\b(?:username\s+and\s+password|log\s*in\s+credentials)\b",
                r"\b(?:identity\s+verification|confirm\s+identity|prove\s+your\s+identity)\b",
            ],
            "label": "Credential Theft / Identity Harvesting",
            "icon": "🔑",
        },
        "financial_lure": {
            "weight": 0.35,
            "patterns": [
                r"\b(?:wire\s+transfer|direct\s+deposit|bank\s+account|routing\s+number)\b",
                r"\b(?:refund|rebate|cashback|compensation|overdue\s+payment|late\s+fee)\b",
                r"\b(?:invoice|billing|bill|receipt|payment\s+due)\b",
                r"\b(?:credit\s+card|debit\s+card|cardholder)\b",
                r"\b(?:crypto|bitcoin|ethereum|wallet|seed\s+phrase)\b",
                r"\b(?:lottery|winner|prize|gift\s+card|reward|claim\s+now)\b",
                r"\b(?:tax\s+refund|irs\s+refund|stimulus|unclaimed\s+funds)\b",
                r"\b(?:investment\s+opportunity|guaranteed\s+returns|double\s+your\s+money)\b",
            ],
            "label": "Financial & Monetary Lures",
            "icon": "💰",
        },
        "call_to_action": {
            "weight": 0.30,
            "patterns": [
                r"\b(?:click|follow|open|verify|update|claim|check|use)\s+(?:the\s+)?(?:link|button|attachment|site|page|url|here|details)\b",
                r"\b(?:package|delivery|parcel|shipment|shipping)\s*(?:failed|undelivered|could\s+not\s+be\s+delivered|pending|on\s+hold|alert)\b",
                r"\b(?:claim|receive|collect)\s+(?:your\s+)?(?:package|parcel|gift|reward|funds)\b",
                r"\b(?:dear\s+customer|dear\s+user|valuable\s+customer|attention\s+user)\b",
                r"\b(?:hello|hi|greetings)\s+(?:customer|user|member)\b",
                r"\b(?:download\s+(?:the\s+)?attachment|see\s+attached|open\s+attached)\b",
                r"\b(?:unsubscribe|opt\s*out|remove\s+me)\b",
            ],
            "label": "Call to Action / Impersonal Address",
            "icon": "🎯",
        },
        "brand_impersonation": {
            "weight": 0.40,
            "patterns": [
                r"\b(?:paypal|pay\s*pal)\b",
                r"\b(?:amazon|amaz[o0]n)\b",
                r"\b(?:microsoft|micros[o0]ft)\b",
                r"\b(?:apple|icloud|itunes)\b",
                r"\b(?:netflix|netfl[i1]x)\b",
                r"\b(?:google|gmail|g[o0]{2}gle)\b",
                r"\b(?:facebook|meta|faceb[o0]{2}k)\b",
                r"\b(?:instagram|1nstagram)\b",
                r"\b(?:bank\s+of\s+america|wells\s+fargo|chase|citibank|hsbc)\b",
                r"\b(?:usps|fedex|ups|dhl|royal\s+mail)\b",
                r"\b(?:irs|hmrc|social\s+security\s+administration)\b",
                r"\b(?:walmart|target|costco|best\s+buy)\b",
                r"\b(?:dropbox|linkedin|twitter|whatsapp|telegram)\b",
            ],
            "label": "Brand Impersonation / Spoofing",
            "icon": "🏷️",
        },
        "obfuscation": {
            "weight": 0.35,
            "patterns": [
                # URL-encoded strings in text body
                r"%[0-9a-fA-F]{2}(?:%[0-9a-fA-F]{2}){2,}",
                # Base64-like encoded blocks (40+ characters of base64 alphabet)
                r"\b[A-Za-z0-9+/]{40,}={0,2}\b",
                # Homoglyph / mixed-script (Cyrillic characters in otherwise Latin text)
                r"[\u0400-\u04FF]",
                # Zero-width characters
                r"[\u200B\u200C\u200D\uFEFF\u00AD]",
                # Punycode domains
                r"\bxn--[a-z0-9-]+\b",
                # IP-based URLs embedded in text
                r"https?://\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}",
                # Hex/octal IP obfuscation
                r"https?://0x[0-9a-fA-F]+",
            ],
            "label": "Obfuscation Techniques",
            "icon": "🔀",
        },
        "sms_specific": {
            "weight": 0.30,
            "patterns": [
                # URL shorteners
                r"\b(?:bit\.ly|tinyurl|goo\.gl|t\.co|is\.gd|cutt\.ly|rb\.gy|shorturl|tiny\.cc|ow\.ly)[/\w]*\b",
                # STOP/reply traps
                r"\b(?:reply|text|send|type)\s+(?:STOP|YES|CONFIRM|BACK|OK|1|START)\b",
                r"\breply\s+(?:to\s+)?(?:this\s+)?(?:message|text|sms)\b",
                # Shortcode references
                r"\b(?:text|sms|msg)\s+\d{4,6}\b",
                # Phone number lures
                r"\bcall\s+(?:us\s+)?(?:at\s+)?(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b",
                # Fake "from carrier" patterns
                r"\b(?:your\s+(?:mobile|phone|cell)\s+(?:number|account|plan|service))\b",
                # Typical SMS phishing openers
                r"\b(?:free\s+msg|txt\s+msg|sms\s+alert)\b",
            ],
            "label": "SMS-Specific Phishing Lures",
            "icon": "📱",
        },
    }

    # Known brand names for impersonation detection (used for richer reporting)
    BRAND_REGISTRY = {
        "paypal": "PayPal",
        "pay pal": "PayPal",
        "amazon": "Amazon",
        "microsoft": "Microsoft",
        "apple": "Apple",
        "icloud": "Apple iCloud",
        "itunes": "Apple iTunes",
        "netflix": "Netflix",
        "google": "Google",
        "gmail": "Gmail",
        "facebook": "Facebook",
        "meta": "Meta",
        "instagram": "Instagram",
        "bank of america": "Bank of America",
        "wells fargo": "Wells Fargo",
        "chase": "Chase",
        "citibank": "Citibank",
        "hsbc": "HSBC",
        "usps": "USPS",
        "fedex": "FedEx",
        "ups": "UPS",
        "dhl": "DHL",
        "irs": "IRS",
        "walmart": "Walmart",
        "dropbox": "Dropbox",
        "linkedin": "LinkedIn",
        "twitter": "Twitter",
        "whatsapp": "WhatsApp",
        "telegram": "Telegram",
    }

    # Obfuscation technique labels for richer reporting
    OBFUSCATION_LABELS = {
        r"%[0-9a-fA-F]{2}(?:%[0-9a-fA-F]{2}){2,}": "URL-encoded strings detected",
        r"\b[A-Za-z0-9+/]{40,}={0,2}\b": "Possible Base64-encoded payload",
        r"[\u0400-\u04FF]": "Cyrillic homoglyph characters (visual spoofing)",
        r"[\u200B\u200C\u200D\uFEFF\u00AD]": "Zero-width invisible characters",
        r"\bxn--[a-z0-9-]+\b": "Punycode internationalized domain name",
        r"https?://\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}": "IP-based URL (bypasses domain reputation)",
        r"https?://0x[0-9a-fA-F]+": "Hexadecimal-encoded IP address",
    }

    @classmethod
    def analyze_text(cls, text: str) -> Dict[str, Any]:
        """
        Scans text and returns matched phrases per category,
        raw category scores, total raw score, detected brands,
        and obfuscation techniques found.
        """
        text_lower = text.lower()
        total_score = 0.0
        all_suspicious_phrases = []
        category_matches = {}
        detected_brands = []
        obfuscation_techniques = []

        for cat_id, cat_info in cls.CATEGORIES.items():
            matches = []
            for pattern in cat_info["patterns"]:
                found = re.findall(pattern, text_lower)
                if found:
                    for f in found:
                        if isinstance(f, tuple):
                            phrase = " ".join(f).strip()
                        else:
                            phrase = f.strip()
                        if phrase and phrase not in matches:
                            matches.append(phrase)

                    # Track brand impersonation hits
                    if cat_id == "brand_impersonation":
                        for f in found:
                            brand_key = f.strip().lower() if isinstance(f, str) else " ".join(f).strip().lower()
                            brand_name = cls.BRAND_REGISTRY.get(brand_key)
                            if brand_name and brand_name not in detected_brands:
                                detected_brands.append(brand_name)

                    # Track obfuscation technique hits
                    if cat_id == "obfuscation":
                        technique_label = cls.OBFUSCATION_LABELS.get(pattern)
                        if technique_label and technique_label not in obfuscation_techniques:
                            obfuscation_techniques.append(technique_label)

            match_count = len(matches)
            if match_count > 0:
                # Scaled category contribution: 1 match = 80%, 2+ matches = 100% of category weight
                scale = min(1.0, 0.8 + 0.2 * (match_count - 1))
                cat_score = cat_info["weight"] * scale
                total_score += cat_score
                category_matches[cat_id] = {
                    "label": cat_info["label"],
                    "icon": cat_info["icon"],
                    "score_contribution": round(cat_score, 3),
                    "matched_phrases": matches,
                }
                all_suspicious_phrases.extend(matches)
            else:
                category_matches[cat_id] = {
                    "label": cat_info["label"],
                    "icon": cat_info["icon"],
                    "score_contribution": 0.0,
                    "matched_phrases": [],
                }

        return {
            "raw_score": total_score,
            "category_matches": category_matches,
            "suspicious_phrases": list(set(all_suspicious_phrases)),
            "detected_brands": detected_brands,
            "obfuscation_techniques": obfuscation_techniques,
        }


class PhishingTextAnalyzer:
    """
    Main service to analyze text strings for phishing threats.
    Calculates probability, extracts suspicious phrases, categorizes risk,
    and returns explainable reasons with full per-category breakdown.
    """

    @classmethod
    def analyze(cls, text: str) -> Dict[str, Any]:
        """
        Analyzes a message text.

        Returns:
            - text (string)
            - prediction ("phishing" | "safe")
            - phishing_probability (0.0 to 1.0)
            - suspicious_phrases (list of strings)
            - risk_level ("LOW", "MEDIUM", "HIGH")
            - explainable_reasons (list of strings explaining the decision)
            - is_phishing (boolean)
            - confidence (probability-based confidence rating)
            - category_breakdown (dict of per-category analysis results)
            - detected_brands (list of brand names found)
            - obfuscation_techniques (list of technique descriptions)
            - analysis_metadata (dict with engine version, timestamp, etc.)
        """
        if not text or not text.strip():
            return {
                "text": text,
                "prediction": "safe",
                "phishing_probability": 0.0,
                "suspicious_phrases": [],
                "risk_level": "LOW",
                "explainable_reasons": ["Empty input text provided."],
                "is_phishing": False,
                "confidence": 1.0,
                "category_breakdown": {},
                "detected_brands": [],
                "obfuscation_techniques": [],
                "analysis_metadata": cls._build_metadata(0),
            }

        # 1. Run through Suspicious Keyword Engine
        analysis = SuspiciousKeywordEngine.analyze_text(text)
        raw_score = analysis["raw_score"]
        suspicious_phrases = analysis["suspicious_phrases"]
        category_matches = analysis["category_matches"]
        detected_brands = analysis["detected_brands"]
        obfuscation_techniques = analysis["obfuscation_techniques"]

        # 2. Check for URL patterns in the text
        url_pattern = r'https?://[^\s<>"]+|www\.[^\s<>"]+'
        urls = re.findall(url_pattern, text)
        url_present = len(urls) > 0

        if url_present:
            if raw_score > 0.1:
                raw_score += 0.25
            else:
                raw_score += 0.1

        # 3. Check for multiple exclamation marks / ALL CAPS sentences (urgency amplifier)
        exclamation_count = text.count("!")
        caps_words = re.findall(r"\b[A-Z]{3,}\b", text)
        if exclamation_count >= 3 or len(caps_words) >= 3:
            raw_score += 0.08

        # Normalize probability between 0.0 and 1.0
        phishing_probability = min(1.0, raw_score)
        phishing_probability = max(0.0, round(phishing_probability, 4))

        # 4. Determine Risk Level and Is Phishing status
        is_phishing = phishing_probability >= 0.5
        prediction = "phishing" if is_phishing else "safe"

        if phishing_probability >= 0.7:
            risk_level = "HIGH"
        elif phishing_probability >= 0.35:
            risk_level = "MEDIUM"
        else:
            risk_level = "LOW"

        # 5. Compute Confidence Score
        confidence = round(0.5 + abs(phishing_probability - 0.5), 4)

        # 6. Build category breakdown for response
        active_categories = sum(
            1 for cm in category_matches.values() if cm["matched_phrases"]
        )
        category_breakdown = {}
        for cat_id, matches_info in category_matches.items():
            category_breakdown[cat_id] = {
                "label": matches_info["label"],
                "icon": matches_info["icon"],
                "score_contribution": matches_info["score_contribution"],
                "matched_phrases": matches_info["matched_phrases"],
                "triggered": len(matches_info["matched_phrases"]) > 0,
            }

        # 7. Formulate Explainable Reasons
        explainable_reasons = []

        for cat_id, matches_info in category_matches.items():
            if matches_info["matched_phrases"]:
                phrases_list = ", ".join(
                    [f"'{p}'" for p in matches_info["matched_phrases"][:3]]
                )
                contribution_pct = round(matches_info["score_contribution"] * 100, 1)
                explainable_reasons.append(
                    f"{matches_info['icon']} Detected {matches_info['label'].lower()} "
                    f"indicators ({contribution_pct}% contribution): {phrases_list}."
                )

        if detected_brands:
            brand_list = ", ".join(detected_brands)
            explainable_reasons.append(
                f"🏷️ Potential brand impersonation detected — mentions of: {brand_list}. "
                f"Verify sender identity before interacting."
            )

        if obfuscation_techniques:
            tech_list = "; ".join(obfuscation_techniques)
            explainable_reasons.append(
                f"🔀 Text obfuscation techniques found: {tech_list}. "
                f"This is a common tactic to evade automated filters."
            )

        if url_present:
            explainable_reasons.append(
                f"🔗 Contains {len(urls)} embedded URL link(s), a common delivery "
                f"method for credential harvesting."
            )

        if exclamation_count >= 3:
            explainable_reasons.append(
                f"❗ Excessive punctuation detected ({exclamation_count} exclamation marks), "
                f"indicating pressure tactics."
            )

        if len(caps_words) >= 3:
            explainable_reasons.append(
                f"🔠 Aggressive capitalization detected ({len(caps_words)} ALL-CAPS words), "
                f"a common urgency amplification technique."
            )

        if not explainable_reasons:
            explainable_reasons.append(
                "✅ No suspicious keywords, urgent tones, financial lures, or "
                "impersonation indicators detected."
            )
        else:
            explainable_reasons.append(
                f"📊 Overall threat analysis classifies this text as {risk_level} risk "
                f"with a threat rating of {round(phishing_probability * 100, 1)}% "
                f"across {active_categories} active detection categor{'y' if active_categories == 1 else 'ies'}."
            )

        return {
            "text": text,
            "prediction": prediction,
            "phishing_probability": phishing_probability,
            "suspicious_phrases": suspicious_phrases,
            "risk_level": risk_level,
            "explainable_reasons": explainable_reasons,
            "is_phishing": is_phishing,
            "confidence": confidence,
            "category_breakdown": category_breakdown,
            "detected_brands": detected_brands,
            "obfuscation_techniques": obfuscation_techniques,
            "analysis_metadata": cls._build_metadata(active_categories),
        }

    @staticmethod
    def _build_metadata(categories_triggered: int) -> Dict[str, Any]:
        """Build analysis metadata for audit and debugging."""
        return {
            "engine_version": ENGINE_VERSION,
            "timestamp": time.time(),
            "total_categories": len(SuspiciousKeywordEngine.CATEGORIES),
            "categories_triggered": categories_triggered,
        }
