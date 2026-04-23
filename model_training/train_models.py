"""
Train and save the three water quality models used by inference_api.py.

This script recreates the model files expected by model_inference.py:
  models/anomaly_model.pkl
  models/classification_model.pkl
  models/regression_model.pkl

Run from the model_training directory:
  python train_models.py
"""

import os
from pathlib import Path

import joblib
import pandas as pd
from sklearn.ensemble import IsolationForest, RandomForestClassifier, RandomForestRegressor
from sklearn.metrics import accuracy_score, classification_report, mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split


BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "data" / "water_quality_data.csv"
MODELS_DIR = BASE_DIR / "models"

ANOMALY_FEATURES = ["ph", "tds", "turbidity", "temperature", "timestamp_unix"]
CLASSIFICATION_FEATURES = ["ph", "tds", "turbidity", "temperature", "timestamp_unix"]
REGRESSION_FEATURES = ["tds", "turbidity", "temperature", "timestamp_unix"]


def load_dataset() -> pd.DataFrame:
    """Load the CSV and prepare the timestamp feature used during inference."""
    if not DATA_PATH.exists():
        raise FileNotFoundError(f"Dataset not found: {DATA_PATH}")

    df = pd.read_csv(DATA_PATH)

    required_columns = {
        "timestamp",
        "ph",
        "tds",
        "turbidity",
        "temperature",
        "water_quality",
    }
    missing = required_columns.difference(df.columns)
    if missing:
        raise ValueError(f"Dataset is missing required columns: {sorted(missing)}")

    df["timestamp"] = pd.to_datetime(df["timestamp"], errors="coerce", utc=True)
    df["timestamp_unix"] = df["timestamp"].astype("int64") // 10**9

    numeric_columns = ["ph", "tds", "turbidity", "temperature", "timestamp_unix"]
    for column in numeric_columns:
        df[column] = pd.to_numeric(df[column], errors="coerce")

    df["water_quality"] = df["water_quality"].astype(str).str.upper().str.strip()
    df = df.dropna(subset=[*numeric_columns, "water_quality"])

    if df.empty:
        raise ValueError("No usable rows found after cleaning the dataset.")

    return df


def train_anomaly_model(df: pd.DataFrame) -> IsolationForest:
    """
    Train anomaly detection.

    IsolationForest does not need water_quality labels. It learns the normal
    shape of the numeric sensor data and flags unusual readings.
    """
    x = df[ANOMALY_FEATURES]
    model = IsolationForest(
        n_estimators=200,
        contamination=0.05,
        random_state=42,
    )
    model.fit(x)
    return model


def train_classification_model(df: pd.DataFrame) -> RandomForestClassifier:
    """Train water-quality class prediction: GOOD/NORMAL/POOR/CRITICAL."""
    x = df[CLASSIFICATION_FEATURES]
    y = df["water_quality"]

    stratify = y if y.value_counts().min() >= 2 else None
    x_train, x_test, y_train, y_test = train_test_split(
        x,
        y,
        test_size=0.2,
        random_state=42,
        stratify=stratify,
    )

    model = RandomForestClassifier(
        n_estimators=200,
        random_state=42,
        class_weight="balanced",
    )
    model.fit(x_train, y_train)

    y_pred = model.predict(x_test)
    print("\nClassification model")
    print(f"  Accuracy: {accuracy_score(y_test, y_pred):.4f}")
    print(classification_report(y_test, y_pred, zero_division=0))

    return model


def train_regression_model(df: pd.DataFrame) -> RandomForestRegressor:
    """
    Train pH regression.

    This matches model_inference.py, where pH is predicted from TDS,
    turbidity, temperature, and timestamp_unix.
    """
    x = df[REGRESSION_FEATURES]
    y = df["ph"]

    x_train, x_test, y_train, y_test = train_test_split(
        x,
        y,
        test_size=0.2,
        random_state=42,
    )

    model = RandomForestRegressor(
        n_estimators=200,
        random_state=42,
    )
    model.fit(x_train, y_train)

    y_pred = model.predict(x_test)
    print("\nRegression model")
    print(f"  MAE: {mean_absolute_error(y_test, y_pred):.4f}")
    print(f"  R2 : {r2_score(y_test, y_pred):.4f}")

    return model


def save_models(
    anomaly_model: IsolationForest,
    classification_model: RandomForestClassifier,
    regression_model: RandomForestRegressor,
) -> None:
    """Save plain model objects in the exact format expected by inference."""
    MODELS_DIR.mkdir(parents=True, exist_ok=True)

    joblib.dump(anomaly_model, MODELS_DIR / "anomaly_model.pkl")
    joblib.dump(classification_model, MODELS_DIR / "classification_model.pkl")
    joblib.dump(regression_model, MODELS_DIR / "regression_model.pkl")

    print("\nSaved models")
    print(f"  {MODELS_DIR / 'anomaly_model.pkl'}")
    print(f"  {MODELS_DIR / 'classification_model.pkl'}")
    print(f"  {MODELS_DIR / 'regression_model.pkl'}")


def main() -> None:
    print("Loading dataset...")
    df = load_dataset()
    print(f"Rows used for training: {len(df)}")
    print(f"Quality labels: {sorted(df['water_quality'].unique())}")

    print("\nTraining anomaly model...")
    anomaly_model = train_anomaly_model(df)

    print("\nTraining classification model...")
    classification_model = train_classification_model(df)

    print("\nTraining regression model...")
    regression_model = train_regression_model(df)

    save_models(anomaly_model, classification_model, regression_model)
    print("\nTraining complete. Restart inference_api.py to load the new models.")


if __name__ == "__main__":
    os.environ.setdefault("PYTHONWARNINGS", "ignore")
    main()
