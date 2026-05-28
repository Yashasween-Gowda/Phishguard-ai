# PhishGuard AI

Production-ready, clean-architecture AI platform designed to detect and block phishing attacks in real time.

## Directory Structure

```
phishguard-ai/
 ├── frontend/               # Vite + React (TypeScript) SPA
 ├── backend/                # Flask (Python) threat prevention API
 ├── extension/              # Manifest V3 browser extension protection
 ├── model/                  # AI/ML threat classifiers
 └── docs/                   # Platform architecture and specs
```

## Quick Start

### 1. Prerequisites
- Node.js (v18+)
- Python (3.9+)

### 2. Run Backend API
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py
```
The backend API server will run at `http://localhost:5000`. You can inspect health status at `http://localhost:5000/health`.

### 3. Run Frontend Web App
```bash
cd frontend
npm install
npm run dev
```
The React development server will start at the address printed in the console (usually `http://localhost:5173`).

---

## Clean Architecture Features
- **Heuristics & ML:** Combines lexical rules with machine learning classification for high-precision detection.
- **Microservice Layout:** Decoupled front-ends and back-ends.
- **Glassmorphic Theme:** Dark-mode interface built with high-fidelity visual elements.
