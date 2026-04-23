"""
Water Quality ML Inference API
================================
A lightweight FastAPI service that exposes the trained ML models.
The Node.js backend calls this service via HTTP to get predictions.

Endpoints:
  GET  /health        - Liveness check
  POST /predict       - Run all 3 models on sensor input
  POST /predict/anomaly      - Anomaly detection only
  POST /predict/quality      - Quality classification only
  POST /predict/ph           - pH regression prediction only

Run:
  python inference_api.py
  -- or --
  uvicorn inference_api:app --host 0.0.0.0 --port 8000 --reload
"""

import os
import sys
from datetime import datetime
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Ensure model_inference is importable from same directory
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from model_inference import WaterQualityModelInference

# ---------------------------------------------------------------------------
# App setup
# ---------------------------------------------------------------------------
app = FastAPI(
    title="Water Quality ML Inference API",
    description="ML inference service for the IoT Water Quality Monitoring System",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Load models at startup
# ---------------------------------------------------------------------------
models_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "models")
_inference = WaterQualityModelInference(models_path)


# ---------------------------------------------------------------------------
# Request / Response schemas
# ---------------------------------------------------------------------------
class SensorInput(BaseModel):
    ph: float = Field(..., ge=0, le=14, description="pH reading (0-14)")
    tds: float = Field(..., ge=0, description="Total Dissolved Solids in ppm")
    turbidity: float = Field(..., ge=0, description="Turbidity in NTU")
    temperature: float = Field(..., description="Water temperature in Celsius")
    timestamp_unix: Optional[int] = Field(None, description="Unix timestamp; defaults to now")


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/health")
def health():
    return {
        "status": "ok",
        "models_loaded": _inference.is_ready,
        "timestamp": datetime.now().isoformat(),
    }


@app.post("/predict")
def predict_all(data: SensorInput):
    """Run all 3 ML models and return combined prediction result."""
    if not _inference.is_ready:
        raise HTTPException(status_code=503, detail="Models not loaded. Check model files.")

    result = _inference.predict_all(
        ph=data.ph,
        tds=data.tds,
        turbidity=data.turbidity,
        temperature=data.temperature,
        timestamp_unix=data.timestamp_unix,
    )
    if "error" in result:
        raise HTTPException(status_code=500, detail=result["error"])
    return result


@app.post("/predict/anomaly")
def predict_anomaly(data: SensorInput):
    """Detect anomalies using Isolation Forest."""
    if not _inference.anomaly_model:
        raise HTTPException(status_code=503, detail="Anomaly model not loaded.")
    result = _inference.predict_anomaly(data.ph, data.tds, data.turbidity, data.temperature, data.timestamp_unix)
    if "error" in result:
        raise HTTPException(status_code=500, detail=result["error"])
    return result


@app.post("/predict/quality")
def predict_quality(data: SensorInput):
    """Classify water quality (GOOD/NORMAL/POOR/CRITICAL) using Random Forest."""
    if not _inference.classification_model:
        raise HTTPException(status_code=503, detail="Classification model not loaded.")
    result = _inference.predict_quality(data.ph, data.tds, data.turbidity, data.temperature, data.timestamp_unix)
    if "error" in result:
        raise HTTPException(status_code=500, detail=result["error"])
    return result


@app.post("/predict/ph")
def predict_ph(data: SensorInput):
    """Predict pH value from other sensor readings using Random Forest Regressor."""
    if not _inference.regression_model:
        raise HTTPException(status_code=503, detail="Regression model not loaded.")
    result = _inference.predict_ph(data.tds, data.turbidity, data.temperature, data.timestamp_unix)
    if "error" in result:
        raise HTTPException(status_code=500, detail=result["error"])
    return result


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("ML_API_PORT", 8000))
    print(f"Starting ML Inference API on port {port}...")
    uvicorn.run("inference_api:app", host="0.0.0.0", port=port, reload=False)
