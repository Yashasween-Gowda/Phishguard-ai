import logging
from pymongo import MongoClient
from pymongo.errors import ConnectionFailure, ConfigurationError
from backend.config.settings import Config

logger = logging.getLogger(__name__)

class DatabaseConnection:
    _client = None
    _db = None

    @classmethod
    def get_db(cls):
        if cls._db is not None:
            return cls._db

        # Attempt to establish database connection with PyMongo
        try:
            logger.info("Initializing MongoDB client...")
            # Enforce 3-second server selection timeout to avoid long hangs on startup
            cls._client = MongoClient(
                Config.MONGO_URI,
                serverSelectionTimeoutMS=3000,
                connectTimeoutMS=3000
            )
            # Trigger connection check
            cls._client.admin.command('ping')
            cls._db = cls._client[Config.MONGO_DB_NAME]
            logger.info(f"MongoDB connection successfully established. Active Database: '{Config.MONGO_DB_NAME}'")
        except (ConnectionFailure, ConfigurationError, Exception) as e:
            logger.error(f"MongoDB Connection failed: {str(e)}")
            logger.warning("Falling back to safe In-Memory mock storage. Database writes will not persist permanently.")
            # Set db to None so the service layer knows to use a local backup/mock
            cls._db = None
            cls._client = None

        return cls._db

    @classmethod
    def close(cls):
        if cls._client is not None:
            cls._client.close()
            cls._client = None
            cls._db = None
            logger.info("MongoDB client connection closed.")
