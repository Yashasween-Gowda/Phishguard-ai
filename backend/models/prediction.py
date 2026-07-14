"""
Pydantic models for request/response validation.
"""

from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any


class ScanRequest(BaseModel):
    url: str


class SuspiciousIndicator(BaseModel):
    indicator: str = Field(..., description="Human-readable description of the suspicious signal")
    severity: str = Field(..., description="Severity level: critical, high, medium, or low")
    feature: str = Field(..., description="The feature key that triggered this indicator")
    value: str = Field(..., description="The actual value that was detected")


class ScanResponse(BaseModel):
    url: str
    domain: str
    prediction: str = Field(..., description="'phishing' or 'safe'")
    is_phishing: bool
    threat_score: float = Field(..., ge=0.0, le=1.0, description="ML phishing probability (0.0–1.0)")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Model confidence in its prediction (0.0–1.0)")
    risk_score: float = Field(..., description="Backward-compatible risk score")
    risk_level: str = Field(..., description="HIGH, MEDIUM, or LOW")
    suspicious_indicators: List[SuspiciousIndicator] = Field(
        default_factory=list,
        description="Detailed list of suspicious signals found in the URL",
    )
    features_extracted: Dict[str, Any] = Field(
        default_factory=dict,
        description="Raw numerical features extracted from the URL",
    )
    heuristics_flags: List[str] = Field(
        default_factory=list,
        description="Legacy heuristic flag codes",
    )
    model_version: str


class TextScanRequest(BaseModel):
    text: str


class CategoryBreakdown(BaseModel):
    """Per-category analysis result from the NLP keyword engine."""
    label: str = Field(..., description="Human-readable category label")
    icon: str = Field(..., description="Emoji icon for the category")
    score_contribution: float = Field(
        ..., ge=0.0, description="How much this category contributed to the overall score"
    )
    matched_phrases: List[str] = Field(
        default_factory=list,
        description="List of suspicious phrases matched in this category",
    )
    triggered: bool = Field(
        ..., description="Whether this category was triggered (had any matches)"
    )


class AnalysisMetadata(BaseModel):
    """Metadata about the analysis engine run."""
    engine_version: str = Field(..., description="Version of the NLP keyword engine")
    timestamp: float = Field(..., description="Unix timestamp of analysis execution")
    total_categories: int = Field(..., description="Total number of detection categories checked")
    categories_triggered: int = Field(
        ..., description="Number of categories that found matches"
    )


class TextScanResponse(BaseModel):
    text: str
    prediction: str
    is_phishing: bool
    threat_score: float = Field(..., ge=0.0, le=1.0)
    phishing_probability: float = Field(..., ge=0.0, le=1.0)
    confidence: float = Field(..., ge=0.0, le=1.0)
    risk_score: float
    risk_level: str
    suspicious_phrases: List[str] = Field(default_factory=list)
    explainable_reasons: List[str] = Field(default_factory=list)
    suspicious_indicators: List[SuspiciousIndicator] = Field(default_factory=list)
    heuristics_flags: List[str] = Field(default_factory=list)
    model_version: str
    category_breakdown: Dict[str, CategoryBreakdown] = Field(
        default_factory=dict,
        description="Per-category analysis breakdown from the NLP keyword engine",
    )
    detected_brands: List[str] = Field(
        default_factory=list,
        description="Brand names detected for potential impersonation",
    )
    obfuscation_techniques: List[str] = Field(
        default_factory=list,
        description="Obfuscation techniques found in the text",
    )
    analysis_metadata: Optional[AnalysisMetadata] = Field(
        None,
        description="Metadata about the analysis engine run",
    )
