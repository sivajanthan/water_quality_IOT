import mongoose from 'mongoose';

// ML Prediction sub-schema (attached when inference service is running)
const mlPredictionSchema = new mongoose.Schema({
  anomaly_detection: {
    is_anomaly:       Number,   // 0 = normal, 1 = anomaly
    anomaly_score:    Number,
    prediction_label: String,   // 'NORMAL' or 'ANOMALY'
  },
  quality_classification: {
    predicted_quality: String,  // 'GOOD' | 'NORMAL' | 'POOR' | 'CRITICAL'
    confidence:        Number,
    probabilities:     mongoose.Schema.Types.Mixed,
  },
  ph_prediction: {
    predicted_ph: Number,
    trend:        String,       // 'NEUTRAL' | 'ACIDIC' | 'ALKALINE'
    note:         String,
  },
}, { _id: false });

// Main sensor data schema (mirrors the JSON published by the ESP32)
const sensorDataSchema = new mongoose.Schema({
  device_id:     { type: String, required: true },
  timestamp:     { type: Date, default: Date.now },
  uptime_ms:     Number,
  sensors: {
    ph: {
      value: Number,
      unit:  String,
      safe:  Boolean,
    },
    tds: {
      value: Number,
      unit:  String,
      safe:  Boolean,
    },
    turbidity: {
      value: Number,
      unit:  String,
      safe:  Boolean,
    },
    temperature: {
      value: Number,
      unit:  String,
      safe:  Boolean,
    },
  },
  water_quality:  String,         // 'SAFE' | 'UNSAFE' (from ESP32 rule-based check)
  ml_prediction:  mlPredictionSchema,  // from Python ML service (may be absent)
}, {
  timestamps: false,              // we manage timestamp manually
});

// Index for efficient time-range queries
sensorDataSchema.index({ timestamp: -1 });
sensorDataSchema.index({ device_id: 1, timestamp: -1 });

export const SensorData = mongoose.model('SensorData', sensorDataSchema);
