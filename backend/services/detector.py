from backend.utils.helpers import extract_domain, check_heuristics

class DetectionService:
    @staticmethod
    def analyze_url(url: str) -> dict:
        # Step 1: Run Heuristics
        heuristics_score, flags = check_heuristics(url)
        
        # Step 2: Extract details for response
        domain = extract_domain(url)
        
        # Stub for ML Model inference
        # In a real environment, you would load the model from ML_MODEL_PATH and call model.predict()
        is_phishing = heuristics_score > 0.6
        risk_level = "HIGH" if heuristics_score > 0.7 else "MEDIUM" if heuristics_score > 0.3 else "LOW"
        
        return {
            "url": url,
            "domain": domain,
            "is_phishing": is_phishing,
            "risk_score": round(heuristics_score, 2),
            "risk_level": risk_level,
            "heuristics_flags": flags,
            "model_version": "v1.0.0-beta"
        }
