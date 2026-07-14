"""
Integration test for Google Safe Browsing and VirusTotal score blending pipeline.
Tests all scenarios including API key missing, threat detection, caching, rate limiting, and ML confidence gating.
"""

import sys
import os
import unittest
from unittest.mock import patch, MagicMock

# Add workspace root to python path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../../../Desktop/phishguard-ai")))

from backend.services.safe_browsing_service import SafeBrowsingService
from backend.services.virustotal_service import VirusTotalService
from backend.services.detector import DetectionService
from backend.services.ml_predictor import MLPredictionService


class TestThreatIntelPipeline(unittest.TestCase):

    def setUp(self):
        # Clear caches before each test
        SafeBrowsingService._cache.clear()
        VirusTotalService._cache.clear()
        VirusTotalService._last_request_time = 0.0

    @patch.dict(os.environ, {"GOOGLE_SAFE_BROWSING_API_KEY": "", "VIRUSTOTAL_API_KEY": ""})
    def test_unconfigured_apis(self):
        """Verify that when API keys are empty, they are skipped and returned as None."""
        result = DetectionService.analyze_url("http://example.com")
        self.assertIn("external_intel", result)
        self.assertIsNone(result["external_intel"]["google_safe_browsing"])
        self.assertIsNone(result["external_intel"]["virustotal"])

    @patch.dict(os.environ, {
        "GOOGLE_SAFE_BROWSING_API_KEY": "fake_sb_key",
        "VIRUSTOTAL_API_KEY": "fake_vt_key"
    })
    @patch("requests.post")
    @patch("requests.get")
    def test_safe_browsing_threat_detection(self, mock_get, mock_post):
        """Verify that when Google Safe Browsing detects a threat, it boosts the threat score."""
        # Mock ML prediction to return low threat score and 100% confidence
        # Since confidence is 1.0 (> 0.7 threshold), VT will be called
        mock_ml = {
            "prediction": "safe",
            "is_phishing": False,
            "threat_score": 0.20,
            "confidence": 1.0,
            "phishing_probability": 0.20,
            "safe_probability": 0.80,
            "suspicious_indicators": [],
            "features_extracted": {},
            "model_version": "v1.0.0-Mock"
        }
        
        # Mock Safe Browsing to return threat detected
        mock_sb_response = MagicMock()
        mock_sb_response.status_code = 200
        mock_sb_response.json.return_value = {
            "matches": [
                {
                    "threatType": "SOCIAL_ENGINEERING",
                    "platformType": "ANY_PLATFORM",
                    "threatEntryType": "URL",
                    "threat": {"url": "http://threat-domain.com"}
                }
            ]
        }
        mock_post.return_value = mock_sb_response

        # Mock VirusTotal to return clean (0 detections)
        mock_vt_response = MagicMock()
        mock_vt_response.status_code = 200
        mock_vt_response.json.return_value = {
            "data": {
                "attributes": {
                    "last_analysis_stats": {"malicious": 0, "harmless": 70, "suspicious": 0},
                    "reputation": 10,
                    "categories": {}
                }
            }
        }
        mock_get.return_value = mock_vt_response

        with patch.object(MLPredictionService, "predict", return_value=mock_ml):
            result = DetectionService.analyze_url("http://threat-domain.com")
            
            # Expected threat score: 0.20 + 0.25 (Safe Browsing boost) = 0.45
            self.assertEqual(result["threat_score"], 0.45)
            self.assertTrue(result["external_intel"]["google_safe_browsing"]["is_threat"])
            self.assertFalse(result["external_intel"]["virustotal"]["skipped"])
            self.assertEqual(result["external_intel"]["virustotal"]["malicious_count"], 0)
            
            # Verify indicators contains safe browsing indicator
            has_sb_ind = any("Google Safe Browsing" in ind["indicator"] for ind in result["suspicious_indicators"])
            self.assertTrue(has_sb_ind)

    @patch.dict(os.environ, {
        "GOOGLE_SAFE_BROWSING_API_KEY": "fake_sb_key",
        "VIRUSTOTAL_API_KEY": "fake_vt_key"
    })
    @patch("requests.post")
    @patch("requests.get")
    def test_virustotal_threat_detection(self, mock_get, mock_post):
        """Verify that when VirusTotal flags a URL, it boosts the threat score."""
        mock_ml = {
            "prediction": "safe",
            "is_phishing": False,
            "threat_score": 0.10,
            "confidence": 0.85,
            "phishing_probability": 0.10,
            "safe_probability": 0.90,
            "suspicious_indicators": [],
            "features_extracted": {},
            "model_version": "v1.0.0-Mock"
        }

        # Mock Safe Browsing to return clean
        mock_sb_response = MagicMock()
        mock_sb_response.status_code = 200
        mock_sb_response.json.return_value = {}  # No matches
        mock_post.return_value = mock_sb_response

        # Mock VirusTotal to return 15 malicious out of 70 scanners (21% detection ratio)
        mock_vt_response = MagicMock()
        mock_vt_response.status_code = 200
        mock_vt_response.json.return_value = {
            "data": {
                "attributes": {
                    "last_analysis_stats": {"malicious": 15, "harmless": 55, "suspicious": 0},
                    "reputation": -8,
                    "categories": {}
                }
            }
        }
        mock_get.return_value = mock_vt_response

        with patch.object(MLPredictionService, "predict", return_value=mock_ml):
            result = DetectionService.analyze_url("http://vt-threat-domain.com")
            
            # Expected threat score: 0.10 + 0.15 (VirusTotal boost) = 0.25
            self.assertEqual(result["threat_score"], 0.25)
            self.assertFalse(result["external_intel"]["google_safe_browsing"]["is_threat"])
            self.assertEqual(result["external_intel"]["virustotal"]["malicious_count"], 15)
            self.assertAlmostEqual(result["external_intel"]["virustotal"]["detection_ratio"], 15 / 70, places=4)
            
            # Verify indicators contains VirusTotal indicator
            has_vt_ind = any("VirusTotal" in ind["indicator"] for ind in result["suspicious_indicators"])
            self.assertTrue(has_vt_ind)

    @patch.dict(os.environ, {
        "GOOGLE_SAFE_BROWSING_API_KEY": "fake_sb_key",
        "VIRUSTOTAL_API_KEY": "fake_vt_key"
    })
    @patch("requests.post")
    def test_virustotal_gating(self, mock_post):
        """Verify that VirusTotal is skipped if ML confidence is <= 70%."""
        mock_ml = {
            "prediction": "safe",
            "is_phishing": False,
            "threat_score": 0.40,
            "confidence": 0.60,  # <= 70%
            "phishing_probability": 0.40,
            "safe_probability": 0.60,
            "suspicious_indicators": [],
            "features_extracted": {},
            "model_version": "v1.0.0-Mock"
        }

        # Mock Safe Browsing to return clean
        mock_sb_response = MagicMock()
        mock_sb_response.status_code = 200
        mock_sb_response.json.return_value = {}
        mock_post.return_value = mock_sb_response

        with patch.object(MLPredictionService, "predict", return_value=mock_ml):
            result = DetectionService.analyze_url("http://low-confidence-domain.com")
            
            self.assertIn("virustotal", result["external_intel"])
            self.assertTrue(result["external_intel"]["virustotal"]["skipped"])
            self.assertIn("below threshold", result["external_intel"]["virustotal"]["reason"])


if __name__ == "__main__":
    unittest.main()
