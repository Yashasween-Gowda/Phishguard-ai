# Architecture Design - PhishGuard AI

This document details the high-level and component architecture of the PhishGuard AI Phishing Prevention Platform.

## System Flow Diagram

```mermaid
graph TD
    User([User Browse / Input URL]) -->|Enters URL| FE[React Web App]
    User -->|Visits Page| EXT[Browser Extension]
    FE -->|HTTP POST /api/detection/scan-url| BE[Flask API Server]
    EXT -->|HTTP POST /api/detection/scan-url| BE
    
    subgraph Backend Services
        BE --> Route[Routes / Blueprints]
        Route --> DetService[Detection Service]
        DetService --> Heuristics[Heuristics Engine]
        DetService --> MLModel[ML Predictor / ONNX Model]
    end
```

## Core Modules

### 1. Frontend SPA (React + Vite)
Responsive dark-mode UI with statistical dashboards, visual threat logs, and scan histories.

### 2. Extension Agent (Manifest V3 Chrome)
A background script listening to navigation events, issuing quick queries to the detection API, and showing warning banners for threats.

### 3. Backend Engine (Flask API)
A high-throughput API validating input, executing lightweight regex checks, and invoking ML models.

### 4. Detection Model (Random Forest / Heuristics)
Feature extractor feeding domain metadata and linguistic signals to evaluate real-time risks.
