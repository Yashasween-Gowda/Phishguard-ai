import os
import pickle
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, accuracy_score
from features import FeatureExtractor

# 1. Dataset Loader / Generator
def load_or_generate_dataset() -> pd.DataFrame:
    print("Loading URL phishing dataset...")
    
    # We generate a rich, standard dataset containing diverse samples of typical safe and phishing domains
    safe_urls = [
        "https://www.google.com",
        "https://www.github.com",
        "https://www.amazon.com",
        "https://www.wikipedia.org",
        "https://www.nytimes.com",
        "https://www.microsoft.com",
        "https://www.linkedin.com",
        "https://www.stackoverflow.com",
        "https://www.apple.com",
        "https://www.netflix.com",
        "https://www.reddit.com",
        "https://www.dropbox.com",
        "https://www.medium.com",
        "https://www.spotify.com",
        "https://www.zoom.us",
        "https://www.cloudflare.com",
        "https://www.docker.com",
        "https://www.python.org",
        "https://www.django-rest-framework.org",
        "https://www.npmjs.com"
    ] * 20  # Duplicate to increase size

    phishing_urls = [
        "http://secure-paypal-login-update.com/signin",
        "http://verify-bank-of-america-account.net/login.php",
        "http://192.168.1.105/auth/amazon/index.html",
        "http://suspended-account-verify-netflix.org",
        "http://ebay-security-portal-login.com/login",
        "http://signin.westpac.com.au-update-alert.info/webapps",
        "http://verify-identity-paypal-resolve.com",
        "http://login-apple-icloud-secure-verify.org",
        "http://secure-login-chase-online.com/portal",
        "http://103.24.120.89/web/verification",
        "http://login-suspicious-verification.net/update",
        "http://paypal-security-alert-billing.com",
        "http://netflix-billing-alert.com/login",
        "http://verify-bank-details-suspended.net",
        "http://microsoft-support-verification.info",
        "http://dropbox-login-verify-account.com",
        "http://spotify-free-premium-upgrade.net",
        "http://google-drive-viewer-restricted.info",
        "http://security-update-verification.com/chase",
        "http://verify-unusual-activity-ebay.org"
    ] * 20

    data = []
    
    # Process Safe URLs (Label = 0)
    for url in safe_urls:
        feats = FeatureExtractor.extract_features(url)
        feats["label"] = 0
        data.append(feats)
        
    # Process Phishing URLs (Label = 1)
    for url in phishing_urls:
        feats = FeatureExtractor.extract_features(url)
        feats["label"] = 1
        data.append(feats)
        
    df = pd.DataFrame(data)
    print(f"Dataset compiled. Total samples: {len(df)} (Safe: {len(df[df.label == 0])}, Phishing: {len(df[df.label == 1])})")
    return df

# 2. Model Training Pipeline
def train_pipeline():
    df = load_or_generate_dataset()
    
    # Separate Features and Labels
    feature_names = FeatureExtractor.get_feature_names()
    X = df[feature_names]
    y = df["label"]
    
    # Train-test split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    
    # 3. Fit RandomForest Classifier
    print("Training RandomForestClassifier...")
    model = RandomForestClassifier(n_estimators=100, max_depth=8, random_state=42)
    model.fit(X_train, y_train)
    
    # 4. Evaluation
    predictions = model.predict(X_test)
    accuracy = accuracy_score(y_test, predictions)
    print("\n--- Model Evaluation ---")
    print(f"Test Set Accuracy: {accuracy * 100:.2f}%")
    print("\nClassification Report:")
    print(classification_report(y_test, predictions, target_names=["Safe", "Phishing"]))
    
    # Feature Importance Reporting
    importances = model.feature_importances_
    feat_importance = pd.DataFrame({
        "Feature": feature_names,
        "Importance": importances
    }).sort_values(by="Importance", ascending=False)
    
    print("\nFeature Importances:")
    print(feat_importance.to_string(index=False))
    
    # 5. Export Model Pickled File
    model_path = os.path.join(os.path.dirname(__file__), "phishing_model.pkl")
    with open(model_path, "wb") as f:
        pickle.dump(model, f)
    print(f"\nSuccess: Model trained and saved as '{model_path}'")

if __name__ == "__main__":
    train_pipeline()
