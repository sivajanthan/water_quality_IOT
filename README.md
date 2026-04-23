# IoT Water Quality Monitoring System

A full-stack IoT system that monitors water quality in real time using an ESP32 microcontroller, a Node.js backend, a Python ML inference service, and a React dashboard.

**Team:** IT4021 Group Assignment — Ajanthan S, Kabisek S, Ekanayake S D S, Navashanthan T

---

## System Architecture

```
ESP32 (pH + TDS + Turbidity + Temperature)
    │  WiFi / MQTT
    ▼
MQTT Broker (broker.hivemq.com — public)
    │
    ▼
Node.js Backend  ────────────────────► Python ML API (FastAPI)
 (server.js)                            (inference_api.py)
    │                                       │
    ├─ MongoDB (historical storage)         │  Isolation Forest (anomaly)
    ├─ /api/history                         │  Random Forest (quality class.)
    ├─ /api/stats                           │  Random Forest Regressor (pH)
    └─ Socket.IO ──────────────────────► React Frontend
                                          (Vite + TypeScript)
```

---

## Prerequisites

| Tool              | Version  | Purpose                        |
|-------------------|----------|--------------------------------|
| Node.js           | ≥ 18     | Backend runtime                |
| Python            | ≥ 3.10   | ML inference service           |
| MongoDB Atlas     | —        | Cloud database (or local)      |
| PlatformIO        | —        | ESP32 firmware build           |

Python packages required:
```
pip install fastapi uvicorn joblib numpy pandas scikit-learn
```

---

## Quick Start

### 1. Python ML Inference API

```bash
cd model_training
python inference_api.py
# Service starts on http://localhost:8000
# Test: GET http://localhost:8000/health
```

### 2. Node.js Backend

```bash
cd "Project Prototype/backend"
# Copy .env.example to .env and fill in your values:
cp .env.example .env
npm install
npm start
# Server starts on http://localhost:5000
```

### 3. React Frontend

```bash
cd "Project Prototype/frontend"
npm install
npm run dev
# App opens on http://localhost:5173
```

### 4. ESP32 Firmware

```bash
cd myfoldername
# Edit include/config.h with your WiFi credentials
pio run -t upload
pio device monitor
```

---

## Environment Variables (backend/.env)

| Variable       | Default                              | Description                        |
|----------------|--------------------------------------|------------------------------------|
| `PORT`         | `5000`                               | Backend HTTP port                  |
| `MONGODB_URI`  | MongoDB Atlas URI                    | Database connection string         |
| `MQTT_BROKER`  | `mqtt://broker.hivemq.com`           | MQTT broker URL                    |
| `ML_API_URL`   | `http://localhost:8000`              | Python ML inference service URL    |

---

## ML Models

Located in `model_training/models/`:

| Model                    | Algorithm            | Input Features                                        | Output                          |
|--------------------------|----------------------|-------------------------------------------------------|---------------------------------|
| `anomaly_model.pkl`      | Isolation Forest     | ph, tds, turbidity, temperature, timestamp_unix       | NORMAL / ANOMALY + score        |
| `classification_model.pkl`| Random Forest       | ph, tds, turbidity, temperature, timestamp_unix       | GOOD / NORMAL / POOR / CRITICAL |
| `regression_model.pkl`   | Random Forest Regr.  | tds, turbidity, temperature, timestamp_unix           | Predicted pH value              |

Run inference test:
```bash
cd model_training
python model_inference.py
```

---

## API Endpoints

### Backend (Node.js — port 5000)

| Method | Endpoint              | Description                           |
|--------|-----------------------|---------------------------------------|
| GET    | `/api/health`         | Service health + ML API status        |
| GET    | `/api/history?limit=N`| Last N sensor readings from MongoDB   |
| GET    | `/api/stats?hours=N`  | Aggregated stats for last N hours     |
| GET    | `/api/alerts?limit=N` | Recent alert/anomaly readings         |

### ML Inference (Python — port 8000)

| Method | Endpoint          | Description                              |
|--------|-------------------|------------------------------------------|
| GET    | `/health`         | Service health + model status            |
| POST   | `/predict`        | Run all 3 models on sensor input         |
| POST   | `/predict/anomaly`| Anomaly detection only                   |
| POST   | `/predict/quality`| Quality classification only              |
| POST   | `/predict/ph`     | pH regression prediction only            |

**POST /predict body:**
```json
{
  "ph": 7.2,
  "tds": 150,
  "turbidity": 0.4,
  "temperature": 24.5
}
```

---

## MQTT Topics

| Topic                    | Publisher | Description                         |
|--------------------------|-----------|-------------------------------------|
| `waterquality/sensors`   | ESP32     | All 4 sensor readings (every 15s)   |
| `waterquality/alerts`    | ESP32     | Alert events when thresholds exceeded|
| `waterquality/status`    | ESP32     | Device online/offline               |

---

## Frontend Pages

| Route                | Component     | Description                          |
|----------------------|---------------|--------------------------------------|
| `/login`             | LoginPage     | Authentication page                  |
| `/dashboard`         | Dashboard     | Live sensor overview + ML predictions|
| `/analysis/ph`       | PHDetail      | pH trends and 24-hour stats          |
| `/analysis/tds`      | TDSDetail     | TDS trends and 24-hour stats         |
| `/analysis/turbidity`| TurbidityDetail| Turbidity trends                    |
| `/analysis/temp`     | TempDetail    | Temperature trends                   |
| `/backend-alerts`    | Alerts        | Real alert history and statistics    |
| `/iot-setup`         | DeviceSetup   | ESP32 connection guide               |

---

## Limitations

- The Isolation Forest anomaly model flags most readings as anomalies (scores >0.5) because the training dataset and production sensor ranges differ. This is expected behavior — the anomaly score is still meaningful for ranking.
- The `dailyHistory` / `weeklyHistory` / `monthlyHistory` views were removed; the app now shows only live + 24-hour real data from MongoDB.
- The ML API must be running for predictions to appear in the dashboard. If it is offline, sensor data still flows and is stored normally.
- WiFi credentials in `config.h` are not encrypted — use a network-specific password.
