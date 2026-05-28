import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    FLASK_ENV = os.getenv("FLASK_ENV", "production")
    DEBUG = os.getenv("FLASK_DEBUG", "0") == "1"
    PORT = int(os.getenv("PORT", 5000))
    HOST = os.getenv("HOST", "0.0.0.0")
    ML_MODEL_PATH = os.getenv("ML_MODEL_PATH", "model/phishguard_model.pkl")
    
    # Rate Limiting Configuration
    RATELIMIT_DEFAULT = os.getenv("RATELIMIT_DEFAULT", "100 per day;20 per hour")
    RATELIMIT_STRATEGY = "moving-window"
    RATELIMIT_STORAGE_URI = "memory://"
    
    # MongoDB Configuration
    MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/")
    MONGO_DB_NAME = os.getenv("MONGO_DB_NAME", "phishguard_db")
