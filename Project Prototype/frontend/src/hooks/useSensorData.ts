import { useState, useEffect, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export interface SensorReading {
  time: string;
  pH: number;
  TDS: number;
  Turbidity: number;
  Temperature: number;
}

export interface CurrentMetrics {
  pH:          { value: number; status: 'Safe' | 'Warning' | 'Danger' };
  TDS:         { value: number; status: 'Safe' | 'Warning' | 'Danger' };
  Turbidity:   { value: number; status: 'Safe' | 'Warning' | 'Danger' };
  Temperature: { value: number; status: 'Safe' | 'Warning' | 'Danger' };
}

export interface MLPrediction {
  anomaly_detection?: {
    is_anomaly:       number;  // 0 or 1
    anomaly_score:    number;
    prediction_label: string;  // 'NORMAL' | 'ANOMALY'
  };
  quality_classification?: {
    predicted_quality: string; // 'GOOD' | 'NORMAL' | 'POOR' | 'CRITICAL'
    confidence:        number;
    probabilities:     Record<string, number>;
  };
  ph_prediction?: {
    predicted_ph: number;
    trend:        string;
    note:         string;
  };
}

export interface BackendStats {
  count:     number;
  hours:     number;
  ph:          { avg: number | null; min: number | null; max: number | null };
  tds:         { avg: number | null; min: number | null; max: number | null };
  turbidity:   { avg: number | null; min: number | null; max: number | null };
  temperature: { avg: number | null; min: number | null; max: number | null };
  anomalies_detected: number;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const SOCKET_SERVER_URL = 'http://localhost:5000';

/** Derive status from a measured value + threshold tuple */
function getStatus(
  val: number,
  safeMin: number,
  safeMax: number,
  dangerMax: number
): 'Safe' | 'Warning' | 'Danger' {
  if (val < safeMin || val > dangerMax) return 'Danger';
  if (val > safeMax) return 'Warning';
  return 'Safe';
}

/** Parse a raw MQTT payload into a SensorReading row */
function payloadToReading(payload: any, timeStr: string): SensorReading {
  return {
    time:        timeStr,
    pH:          payload?.sensors?.ph?.value          ?? 7.0,
    TDS:         payload?.sensors?.tds?.value         ?? 150,
    Turbidity:   payload?.sensors?.turbidity?.value   ?? 0.5,
    Temperature: payload?.sensors?.temperature?.value ?? 25.0,
  };
}

/** Parse a history DB row into a SensorReading row */
function dbRowToReading(item: any): SensorReading {
  return {
    time:        new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    pH:          item.sensors?.ph?.value          ?? 7.0,
    TDS:         item.sensors?.tds?.value         ?? 150,
    Turbidity:   item.sensors?.turbidity?.value   ?? 0.5,
    Temperature: item.sensors?.temperature?.value ?? 25.0,
  };
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------
export const useSensorData = () => {
  const [history, setHistory] = useState<SensorReading[]>([]);
  const [current, setCurrent] = useState<CurrentMetrics>({
    pH:          { value: 7.2,  status: 'Safe' },
    TDS:         { value: 150,  status: 'Safe' },
    Turbidity:   { value: 0.5,  status: 'Safe' },
    Temperature: { value: 25.0, status: 'Safe' },
  });
  const [latestML, setLatestML] = useState<MLPrediction | null>(null);
  const [backendStats, setBackendStats] = useState<BackendStats | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  // Fetch stats from backend (24-hour window)
  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(`${SOCKET_SERVER_URL}/api/stats?hours=24`);
      if (res.ok) {
        const data = await res.json();
        setBackendStats(data);
      }
    } catch {
      // Stats fetch failure is non-critical; silently ignore
    }
  }, []);

  useEffect(() => {
    // -------------------------------------------------------------------
    // 1. WebSocket connection
    // -------------------------------------------------------------------
    const socket: Socket = io(SOCKET_SERVER_URL, { transports: ['websocket', 'polling'] });

    socket.on('connect', () => {
      setIsConnected(true);
      console.log('[Socket.IO] Connected to backend');
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
      console.log('[Socket.IO] Disconnected from backend');
    });

    // -------------------------------------------------------------------
    // 2. Load historical data from database
    // -------------------------------------------------------------------
    fetch(`${SOCKET_SERVER_URL}/api/history?limit=50`)
      .then(res => res.json())
      .then((data: any[]) => {
        if (!Array.isArray(data)) return;
        const loaded = data.map(dbRowToReading);
        setHistory(loaded);

        // Seed current from the most recent DB row
        if (loaded.length > 0) {
          const last = loaded[loaded.length - 1];
          setCurrent({
            pH:          { value: last.pH,          status: getStatus(last.pH,          6.5, 8.0, 8.5) },
            TDS:         { value: last.TDS,         status: getStatus(last.TDS,         50,  300, 500) },
            Turbidity:   { value: last.Turbidity,   status: getStatus(last.Turbidity,   0,   1.5, 5.0) },
            Temperature: { value: last.Temperature, status: getStatus(last.Temperature, 10,  30,  40)  },
          });
        }
      })
      .catch(() => {/* backend may be offline */});

    // -------------------------------------------------------------------
    // 3. Initial stats fetch
    // -------------------------------------------------------------------
    fetchStats();

    // -------------------------------------------------------------------
    // 4. Live sensor updates via Socket.IO
    // -------------------------------------------------------------------
    socket.on('sensor_update', (payload: any) => {
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const reading = payloadToReading(payload, timeStr);

      setCurrent({
        pH:          { value: reading.pH,          status: getStatus(reading.pH,          6.5, 8.0, 8.5) },
        TDS:         { value: reading.TDS,         status: getStatus(reading.TDS,         50,  300, 500) },
        Turbidity:   { value: reading.Turbidity,   status: getStatus(reading.Turbidity,   0,   1.5, 5.0) },
        Temperature: { value: reading.Temperature, status: getStatus(reading.Temperature, 10,  30,  40)  },
      });

      // Store ML prediction if present in the enriched payload
      if (payload?.ml_prediction) {
        setLatestML(payload.ml_prediction);
      }

      setHistory(prev => {
        const next = [...prev, reading];
        return next.length > 60 ? next.slice(-60) : next;
      });

      // Refresh stats periodically after new data arrives
      fetchStats();
    });

    return () => {
      socket.disconnect();
    };
  }, [fetchStats]);

  return { current, history, latestML, backendStats, isConnected };
};
