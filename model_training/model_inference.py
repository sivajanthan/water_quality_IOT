"""
Model Inference Module - Load and use trained water quality models
================================================================

This module handles:
1. Loading 3 trained models from disk (no external scaler/encoder wrappers needed)
2. Preprocessing sensor input as named pandas DataFrames
3. Making predictions (anomaly, classification, regression)
4. Returning results in JSON-ready format

Model details (from training notebook):
 - anomaly_model.pkl     : IsolationForest, features=['ph','tds','turbidity','temperature','timestamp_unix']
 - classification_model.pkl : RandomForestClassifier, features same as above, classes=['CRITICAL','GOOD','NORMAL','POOR']
 - regression_model.pkl  : RandomForestRegressor, features=['tds','turbidity','temperature','timestamp_unix']
                           predicts pH from other measurements
"""

import os
import sys
import joblib
import numpy as np
import pandas as pd
from datetime import datetime
from typing import Dict, Any

# Add parent directory to path for imports
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))


class WaterQualityModelInference:
    """Load and use trained water quality models for inference"""

    # Feature columns MUST match what the models were trained on
    ANOMALY_FEATURES = ["ph", "tds", "turbidity", "temperature", "timestamp_unix"]
    CLASSIFICATION_FEATURES = ["ph", "tds", "turbidity", "temperature", "timestamp_unix"]
    REGRESSION_FEATURES = ["tds", "turbidity", "temperature", "timestamp_unix"]

    def __init__(self, models_path: str = None):
        """
        Initialize model loader

        Args:
            models_path: Path to directory containing model files.
                         Defaults to ./models relative to this script.
        """
        if models_path is None:
            models_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "models")

        self.models_path = models_path
        self.anomaly_model = None
        self.classification_model = None
        self.regression_model = None
        self._loaded = False

        self._load_models()

    def _load_models(self):
        """Load all trained models from disk"""
        try:
            print("Loading water quality models...")

            # Load Anomaly Detection Model (IsolationForest)
            anomaly_path = os.path.join(self.models_path, "anomaly_model.pkl")
            self.anomaly_model = joblib.load(anomaly_path)
            print(f"  [OK] Anomaly Detection (Isolation Forest) - {self.anomaly_model.n_features_in_} features")

            # Load Classification Model (RandomForestClassifier)
            clf_path = os.path.join(self.models_path, "classification_model.pkl")
            self.classification_model = joblib.load(clf_path)
            print(f"  [OK] Quality Classification (Random Forest) - classes: {list(self.classification_model.classes_)}")

            # Load Regression Model (RandomForestRegressor - predicts pH)
            reg_path = os.path.join(self.models_path, "regression_model.pkl")
            self.regression_model = joblib.load(reg_path)
            print(f"  [OK] pH Regression (Random Forest) - {self.regression_model.n_features_in_} features")

            self._loaded = True
            print("All 3 models loaded successfully.\n")

        except FileNotFoundError as e:
            print(f"[ERROR] Model file not found: {e}")
            print(f"  Expected directory: {os.path.abspath(self.models_path)}")
        except Exception as e:
            print(f"[ERROR] Failed to load models: {e}")
            import traceback
            traceback.print_exc()

    @property
    def is_ready(self) -> bool:
        """Returns True if all models are loaded and ready"""
        return self._loaded and all([
            self.anomaly_model is not None,
            self.classification_model is not None,
            self.regression_model is not None,
        ])

    def _make_row(self, features: list, columns: list) -> pd.DataFrame:
        """Create a single-row DataFrame with named columns (required for models fitted with feature names)"""
        return pd.DataFrame([features], columns=columns)

    def predict_anomaly(self, ph: float, tds: float, turbidity: float,
                        temperature: float, timestamp_unix: int = None) -> Dict[str, Any]:
        """
        Detect anomalies using Isolation Forest

        Returns:
            Dict with is_anomaly (0/1), anomaly_score, prediction_label
        """
        if not self.anomaly_model:
            return {"error": "Anomaly model not loaded"}
        try:
            if timestamp_unix is None:
                timestamp_unix = int(datetime.now().timestamp())

            X = self._make_row(
                [ph, tds, turbidity, temperature, timestamp_unix],
                self.ANOMALY_FEATURES
            )
            prediction = self.anomaly_model.predict(X)[0]  # 1 = normal, -1 = anomaly
            # score_samples returns negative anomaly scores; higher = more anomalous
            score = float(-self.anomaly_model.score_samples(X)[0])
            is_anomaly = int(prediction == -1)

            return {
                "is_anomaly": is_anomaly,
                "anomaly_score": round(score, 4),
                "prediction_label": "ANOMALY" if is_anomaly else "NORMAL",
            }
        except Exception as e:
            return {"error": str(e)}

    def predict_quality(self, ph: float, tds: float, turbidity: float,
                        temperature: float, timestamp_unix: int = None) -> Dict[str, Any]:
        """
        Classify water quality using Random Forest

        Returns:
            Dict with predicted_quality (GOOD/NORMAL/POOR/CRITICAL), confidence, probabilities
        """
        if not self.classification_model:
            return {"error": "Classification model not loaded"}
        try:
            if timestamp_unix is None:
                timestamp_unix = int(datetime.now().timestamp())

            X = self._make_row(
                [ph, tds, turbidity, temperature, timestamp_unix],
                self.CLASSIFICATION_FEATURES
            )
            predicted_class = self.classification_model.predict(X)[0]  # returns string label directly
            probabilities = self.classification_model.predict_proba(X)[0]
            classes = self.classification_model.classes_

            prob_map = {str(cls): round(float(prob), 4) for cls, prob in zip(classes, probabilities)}
            confidence = round(float(max(probabilities)), 4)

            return {
                "predicted_quality": str(predicted_class),
                "confidence": confidence,
                "probabilities": prob_map,
            }
        except Exception as e:
            return {"error": str(e)}

    def predict_ph(self, tds: float, turbidity: float,
                   temperature: float, timestamp_unix: int = None) -> Dict[str, Any]:
        """
        Predict pH value using Regression Model (RandomForestRegressor)
        The model was trained to predict pH from TDS, turbidity, temperature, timestamp.

        Returns:
            Dict with predicted_ph, trend description
        """
        if not self.regression_model:
            return {"error": "Regression model not loaded"}
        try:
            if timestamp_unix is None:
                timestamp_unix = int(datetime.now().timestamp())

            X = self._make_row(
                [tds, turbidity, temperature, timestamp_unix],
                self.REGRESSION_FEATURES
            )
            predicted_ph = float(self.regression_model.predict(X)[0])

            # Classify pH prediction
            if predicted_ph < 6.5:
                trend = "ACIDIC"
                note = "Below safe drinking range"
            elif predicted_ph > 8.5:
                trend = "ALKALINE"
                note = "Above safe drinking range"
            else:
                trend = "NEUTRAL"
                note = "Within safe drinking range (6.5-8.5)"

            return {
                "predicted_ph": round(predicted_ph, 3),
                "trend": trend,
                "note": note,
            }
        except Exception as e:
            return {"error": str(e)}

    def predict_all(self, ph: float, tds: float, turbidity: float,
                    temperature: float, timestamp_unix: int = None) -> Dict[str, Any]:
        """
        Run all 3 models on sensor input (recommended for API use)

        Args:
            ph, tds, turbidity, temperature: Sensor readings
            timestamp_unix: Unix timestamp (defaults to current time)

        Returns:
            Comprehensive dict with anomaly, quality, and pH prediction outputs
        """
        if not self.is_ready:
            return {"error": "Models not loaded. Check model files in models/ directory."}

        if timestamp_unix is None:
            timestamp_unix = int(datetime.now().timestamp())

        return {
            "timestamp": datetime.now().isoformat(),
            "input": {
                "ph": ph,
                "tds": tds,
                "turbidity": turbidity,
                "temperature": temperature,
                "timestamp_unix": timestamp_unix,
            },
            "anomaly_detection": self.predict_anomaly(ph, tds, turbidity, temperature, timestamp_unix),
            "quality_classification": self.predict_quality(ph, tds, turbidity, temperature, timestamp_unix),
            "ph_prediction": self.predict_ph(tds, turbidity, temperature, timestamp_unix),
        }


def run_tests():
    """Test models with representative water quality scenarios"""
    print("=" * 65)
    print("WATER QUALITY MODEL INFERENCE - VALIDATION TEST")
    print("=" * 65)

    models_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "models")
    inference = WaterQualityModelInference(models_path)

    if not inference.is_ready:
        print("[FAIL] Could not load models. Aborting tests.")
        return

    test_cases = [
        {"name": "Ideal Drinking Water",       "ph": 7.2, "tds": 150, "turbidity": 0.4, "temperature": 22},
        {"name": "Borderline (High TDS)",      "ph": 8.3, "tds": 550, "turbidity": 2.8, "temperature": 26},
        {"name": "Contaminated (Anomaly)",     "ph": 10.5,"tds": 950, "turbidity": 12.0,"temperature": 38},
        {"name": "Cold Clean Water",           "ph": 7.0, "tds": 80,  "turbidity": 0.2, "temperature": 12},
    ]

    all_passed = True
    for i, tc in enumerate(test_cases, 1):
        print(f"\n--- Test {i}: {tc['name']} ---")
        print(f"  Input: pH={tc['ph']}, TDS={tc['tds']} ppm, Turbidity={tc['turbidity']} NTU, Temp={tc['temperature']}C")
        result = inference.predict_all(tc["ph"], tc["tds"], tc["turbidity"], tc["temperature"])

        anom = result["anomaly_detection"]
        qual = result["quality_classification"]
        ph_pred = result["ph_prediction"]

        if "error" in anom or "error" in qual or "error" in ph_pred:
            print(f"  [FAIL] Errors: anomaly={anom.get('error')}, quality={qual.get('error')}, ph={ph_pred.get('error')}")
            all_passed = False
        else:
            print(f"  Anomaly:     {anom['prediction_label']} (score={anom['anomaly_score']:.3f})")
            print(f"  Quality:     {qual['predicted_quality']} (confidence={qual['confidence']:.1%})")
            print(f"  pH Forecast: {ph_pred['predicted_ph']} pH ({ph_pred['trend']})")

    print("\n" + "=" * 65)
    print("ALL TESTS PASSED" if all_passed else "SOME TESTS FAILED - review output above")
    print("=" * 65)


if __name__ == "__main__":
    run_tests()
