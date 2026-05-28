from pydantic import BaseModel, HttpUrl
from typing import List, Optional

class ScanRequest(BaseModel):
    url: str

class ScanResponse(BaseModel):
    url: str
    domain: str
    is_phishing: bool
    risk_score: float
    risk_level: str
    heuristics_flags: List[str]
    model_version: str
