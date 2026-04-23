// =============================================================================
// SMART WATER QUALITY MONITORING - NODE.JS BACKEND
// =============================================================================
// Responsibilities:
//  1. Subscribe to MQTT topics and receive live sensor data from ESP32
//  2. Persist sensor readings to MongoDB
//  3. Call the Python ML Inference API for real-time predictions
//  4. Attach ML predictions to the live sensor_update WebSocket event
//  5. Expose REST endpoints: /api/history, /api/stats, /api/health
// =============================================================================

import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import mqtt from 'mqtt';
import dotenv from 'dotenv';
import { connectDB, isDatabaseConnected } from './database/db.js';
import { SensorData } from './database/SensorData.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

// ---------------------------------------------------------------------------
// Configuration (all values come from .env)
// ---------------------------------------------------------------------------
const MQTT_BROKER  = process.env.MQTT_BROKER  || 'mqtt://broker.hivemq.com';
const ML_API_URL   = process.env.ML_API_URL   || 'http://localhost:8000';
const PORT         = process.env.PORT          || 5000;

// ---------------------------------------------------------------------------
// ML Inference helper
// ---------------------------------------------------------------------------
/**
 * Call the Python ML inference API with the current sensor payload.
 * Returns the prediction result or null if the service is unavailable.
 * This is non-blocking: errors are logged but never crash the MQTT pipeline.
 */
async function fetchMLPrediction(sensorPayload) {
  const { sensors } = sensorPayload;
  if (!sensors) return null;

  const ph          = sensors?.ph?.value;
  const tds         = sensors?.tds?.value;
  const turbidity   = sensors?.turbidity?.value;
  const temperature = sensors?.temperature?.value;

  // Only call if all four readings are available
  if ([ph, tds, turbidity, temperature].some(v => v == null || isNaN(v))) {
    return null;
  }

  const body = JSON.stringify({ ph, tds, turbidity, temperature });

  try {
    const response = await fetch(`${ML_API_URL}/predict`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      signal:  AbortSignal.timeout(5000),   // 5-second timeout
    });

    if (!response.ok) {
      console.warn(`[ML API] HTTP ${response.status} from inference service`);
      return null;
    }

    return await response.json();
  } catch (err) {
    // Service may not be running — warn but never block the pipeline
    if (err.name === 'TimeoutError' || err.code === 'ECONNREFUSED') {
      console.warn('[ML API] Inference service unavailable — skipping prediction');
    } else {
      console.warn('[ML API] Prediction error:', err.message);
    }
    return null;
  }
}

// ---------------------------------------------------------------------------
// Database
// ---------------------------------------------------------------------------
await connectDB();

function requireDatabase(res) {
  if (isDatabaseConnected()) {
    return true;
  }

  res.status(503).json({
    error: 'Database unavailable',
    message: 'MongoDB is not connected. Check MONGODB_URI, Atlas network access, and database credentials.',
  });
  return false;
}

// ---------------------------------------------------------------------------
// MQTT
// ---------------------------------------------------------------------------
const mqttClient = mqtt.connect(MQTT_BROKER);

mqttClient.on('connect', () => {
  console.log(`[MQTT] Connected to ${MQTT_BROKER}`);
  mqttClient.subscribe('waterquality/sensors');
  mqttClient.subscribe('waterquality/alerts');
  mqttClient.subscribe('waterquality/status');
  console.log('[MQTT] Subscribed to waterquality/sensors, alerts, status');
});

mqttClient.on('error', (err) => {
  console.error('[MQTT] Connection error:', err.message);
});

mqttClient.on('message', async (topic, message) => {
  let payload;
  try {
    payload = JSON.parse(message.toString());
  } catch {
    console.warn(`[MQTT] Could not parse message on ${topic}`);
    return;
  }

  if (topic === 'waterquality/sensors') {
    // 1. Fetch ML predictions (non-blocking)
    const mlPrediction = await fetchMLPrediction(payload);

    // 2. Build the enriched event (what the frontend receives)
    const enrichedPayload = {
      ...payload,
      ml_prediction: mlPrediction || null,
    };

    // 3. Broadcast live update to all connected frontend clients
    io.emit('sensor_update', enrichedPayload);

    // 4. Persist to MongoDB (async, non-blocking)
    const dbRecord = {
      ...payload,
      ml_prediction: mlPrediction || undefined,
    };
    if (isDatabaseConnected()) {
      SensorData.create(dbRecord).catch(err => {
        console.warn('[MongoDB] Save warning:', err.message);
      });
    } else {
      console.warn('[MongoDB] Skipping save because database is disconnected');
    }

    if (mlPrediction) {
      const quality = mlPrediction.quality_classification?.predicted_quality ?? 'UNKNOWN';
      const anomaly = mlPrediction.anomaly_detection?.prediction_label ?? 'UNKNOWN';
      console.log(`[MQTT] Sensor data received | Quality: ${quality} | Anomaly: ${anomaly}`);
    } else {
      console.log('[MQTT] Sensor data received (no ML prediction)');
    }

  } else if (topic === 'waterquality/alerts') {
    io.emit('alert_trigger', payload);
    console.log('[MQTT] Alert received:', payload.sensor ?? 'unknown');

  } else if (topic === 'waterquality/status') {
    io.emit('device_status', payload);
    console.log('[MQTT] Device status:', payload.status ?? 'unknown');
  }
});

// ---------------------------------------------------------------------------
// REST API Endpoints
// ---------------------------------------------------------------------------

/** GET /api/health - Service health check */
app.get('/api/health', async (req, res) => {
  // Check ML API health
  let mlStatus = 'unavailable';
  try {
    const r = await fetch(`${ML_API_URL}/health`, { signal: AbortSignal.timeout(2000) });
    if (r.ok) mlStatus = 'ok';
  } catch {
    // ignore
  }

  res.json({
    status:  'ok',
    database: isDatabaseConnected() ? 'connected' : 'disconnected',
    mqtt:    mqttClient.connected ? 'connected' : 'disconnected',
    ml_api:  mlStatus,
    timestamp: new Date().toISOString(),
  });
});

/** GET /api/history?limit=50 - Recent sensor readings from database */
app.get('/api/history', async (req, res) => {
  if (!requireDatabase(res)) return;

  try {
    const limit   = Math.min(parseInt(req.query.limit) || 50, 500);
    const history = await SensorData.find()
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();
    res.json(history.reverse());
  } catch (err) {
    console.error('[API] /api/history error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

/** GET /api/stats - Aggregated statistics from stored readings */
app.get('/api/stats', async (req, res) => {
  if (!requireDatabase(res)) return;

  try {
    const hours  = parseInt(req.query.hours) || 24;
    const since  = new Date(Date.now() - hours * 3600 * 1000);
    const rows   = await SensorData.find({ timestamp: { $gte: since } }).lean();

    if (!rows.length) {
      return res.json({ count: 0, message: 'No data in requested timeframe' });
    }

    const extract = key => rows
      .map(r => r.sensors?.[key]?.value)
      .filter(v => v != null && !isNaN(v));

    const avg = arr => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null;
    const min = arr => arr.length ? Math.min(...arr) : null;
    const max = arr => arr.length ? Math.max(...arr) : null;

    const phArr    = extract('ph');
    const tdsArr   = extract('tds');
    const turbArr  = extract('turbidity');
    const tempArr  = extract('temperature');

    // Count anomalies from stored ML predictions
    const anomalyCount = rows.filter(r => r.ml_prediction?.anomaly_detection?.is_anomaly === 1).length;

    res.json({
      count:     rows.length,
      hours,
      ph:          { avg: avg(phArr),   min: min(phArr),   max: max(phArr)   },
      tds:         { avg: avg(tdsArr),  min: min(tdsArr),  max: max(tdsArr)  },
      turbidity:   { avg: avg(turbArr), min: min(turbArr), max: max(turbArr) },
      temperature: { avg: avg(tempArr), min: min(tempArr), max: max(tempArr) },
      anomalies_detected: anomalyCount,
    });
  } catch (err) {
    console.error('[API] /api/stats error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

/** GET /api/alerts - Recent sensor readings that triggered alerts */
app.get('/api/alerts', async (req, res) => {
  if (!requireDatabase(res)) return;

  try {
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    // Return readings where water_quality is UNSAFE or ML detected anomaly
    const alerts = await SensorData.find({
      $or: [
        { water_quality: 'UNSAFE' },
        { 'ml_prediction.anomaly_detection.is_anomaly': 1 },
        { 'ml_prediction.quality_classification.predicted_quality': { $in: ['CRITICAL', 'POOR'] } },
      ]
    })
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();
    res.json(alerts);
  } catch (err) {
    console.error('[API] /api/alerts error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// WebSocket
// ---------------------------------------------------------------------------
io.on('connection', (socket) => {
  console.log(`[Socket.IO] Client connected: ${socket.id}`);
  socket.on('disconnect', () => {
    console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
  });
});

// ---------------------------------------------------------------------------
// Start Server
// ---------------------------------------------------------------------------
server.listen(PORT, () => {
  console.log(`\n[Server] Water Quality Backend running on http://localhost:${PORT}`);
  console.log(`[Server] ML Inference API expected at ${ML_API_URL}`);
  console.log('[Server] Waiting for MQTT messages on waterquality/#\n');
});
