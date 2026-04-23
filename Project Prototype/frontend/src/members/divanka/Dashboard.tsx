import React, { useMemo } from 'react';
import { 
  Droplet, 
  AlignJustify, 
  Thermometer, 
  Activity, 
  Download, 
  RefreshCw,
  BrainCircuit,
  ShieldCheck,
  AlertTriangle,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AreaChart, Area, ResponsiveContainer, YAxis } from 'recharts';
import { Button } from '../../components/shared/Button';
import { Card } from '../../components/shared/Card';
import { useSensorData } from '../../hooks/useSensorData';
import PHDetail from '../ajanth/PHDetail';
import TDSDetail from '../kabi/TDSDetail';
import TurbidityDetail from './TurbidityDetail';
import TempDetail from '../navashanth/TempDetail';
import styles from './Dashboard.module.css';

// ── Helpers ─────────────────────────────────────────────────────────────────

const qualityColor = (q: string): string => {
  switch (q?.toUpperCase()) {
    case 'GOOD':     return '#10b981';
    case 'NORMAL':   return '#3b82f6';
    case 'POOR':     return '#f59e0b';
    case 'CRITICAL': return '#ef4444';
    default:         return '#94a3b8';
  }
};

const anomalyColor = (isAnomaly: number): string =>
  isAnomaly ? '#ef4444' : '#10b981';

// ── Dashboard ────────────────────────────────────────────────────────────────

const Dashboard: React.FC = () => {
  const { current, history, latestML, backendStats, isConnected } = useSensorData();
  const [selectedSensor, setSelectedSensor] = React.useState<string | null>(null);

  const getPercentage = (val: number, max: number) => Math.min(100, (val / max) * 100);

  // ── Sensor cards config ────────────────────────────────────────────────
  const sensors = [
    { id: 'ph',        name: 'pH Level',       value: current.pH.value,          unit: 'pH',  status: current.pH.status,          icon: <Droplet />,      color: 'blue',   max: 14,  dataKey: 'pH'         },
    { id: 'tds',       name: 'TDS (Solids)',    value: current.TDS.value,         unit: 'ppm', status: current.TDS.status,         icon: <AlignJustify />, color: 'orange', max: 600, dataKey: 'TDS'        },
    { id: 'turbidity', name: 'Turbidity',       value: current.Turbidity.value,   unit: 'NTU', status: current.Turbidity.status,   icon: <Activity />,     color: 'yellow', max: 6,   dataKey: 'Turbidity'  },
    { id: 'temp',      name: 'Temperature',     value: current.Temperature.value, unit: '°C',  status: current.Temperature.status, icon: <Thermometer />,  color: 'red',    max: 50,  dataKey: 'Temperature'},
  ];

  // ── Overall quality derived from live thresholds ───────────────────────
  const overallStatus = useMemo(() => {
    const statuses = [current.pH.status, current.TDS.status, current.Turbidity.status, current.Temperature.status];
    if (statuses.includes('Danger'))  return 'Unsafe';
    if (statuses.includes('Warning')) return 'Moderate';
    return 'Safe';
  }, [current]);

  // ── ML prediction values ───────────────────────────────────────────────
  const mlQuality  = latestML?.quality_classification?.predicted_quality ?? null;
  const mlConfidence = latestML?.quality_classification?.confidence ?? null;
  const mlAnomaly  = latestML?.anomaly_detection?.is_anomaly ?? null;
  const mlScore    = latestML?.anomaly_detection?.anomaly_score ?? null;
  const mlPhPred   = latestML?.ph_prediction?.predicted_ph ?? null;
  const mlPhTrend  = latestML?.ph_prediction?.trend ?? null;

  // ── Stats from backend (real 24-hour aggregates) ───────────────────────
  const stats = backendStats;

  const fmt = (n: number | null | undefined, decimals = 1): string =>
    n != null && !isNaN(n) ? n.toFixed(decimals) : '—';

  return (
    <div className={styles.container}>
      {/* ── Header ── */}
      <header className={styles.header}>
        <div className={styles.welcome}>
          <h1>Welcome to AquaMonitor</h1>
          <p style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {isConnected
              ? <><Wifi size={14} color="#10b981" /> Live data stream active</>
              : <><WifiOff size={14} color="#f59e0b" /> Waiting for backend connection…</>
            }
          </p>
        </div>
        <div className={styles.headerActions}>
          <Button variant="primary" className={styles.refreshBtn} onClick={() => window.location.reload()}>
            <RefreshCw size={18} /> Refresh
          </Button>
          <Button variant="outline">
            <Download size={18} /> Export PDF
          </Button>
        </div>
      </header>

      {/* ── Summary Metrics (from real backend stats) ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '16px', marginBottom: '32px' }}>
        <Card variant="white" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em' }}>OVERALL QUALITY</span>
          <h3 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '8px 0 0 0', color: overallStatus === 'Safe' ? 'var(--safe)' : overallStatus === 'Moderate' ? 'var(--warning)' : 'var(--danger)' }}>
            {overallStatus}
          </h3>
        </Card>
        <Card variant="white" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em' }}>AVG pH (24H)</span>
          <h3 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '8px 0 0 0', color: '#1e293b' }}>
            {fmt(stats?.ph?.avg)} <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-muted)' }}>pH</span>
          </h3>
        </Card>
        <Card variant="white" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em' }}>AVG TEMP (24H)</span>
          <h3 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '8px 0 0 0', color: '#1e293b' }}>
            {fmt(stats?.temperature?.avg)} <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-muted)' }}>°C</span>
          </h3>
        </Card>
        <Card variant="white" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em' }}>MAX TURBIDITY (24H)</span>
          <h3 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '8px 0 0 0', color: '#1e293b' }}>
            {fmt(stats?.turbidity?.max, 2)} <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-muted)' }}>NTU</span>
          </h3>
        </Card>
        <Card variant="white" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em' }}>AVG TDS (24H)</span>
          <h3 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '8px 0 0 0', color: '#1e293b' }}>
            {fmt(stats?.tds?.avg, 0)} <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-muted)' }}>ppm</span>
          </h3>
        </Card>
      </div>

      {/* ── Sensor Cards ── */}
      <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: '#1e293b' }}>Live Sensor Nodes</h2>
        <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>(Click a card for detailed analytics)</span>
      </div>

      <div className={styles.sensorGrid}>
        {sensors.map((sensor, idx) => (
          <Card
            key={idx}
            className={styles.sensorCard}
            onClick={() => setSelectedSensor(selectedSensor === sensor.id ? null : sensor.id)}
            style={{
              cursor: 'pointer',
              transition: 'transform 0.2s',
              border: selectedSensor === sensor.id ? `2px solid var(--${sensor.color})` : '1px solid var(--border)'
            }}
          >
            <div className={styles.sensorHeader}>
              <div className={`${styles.sensorIcon} ${styles[sensor.color]}`}>{sensor.icon}</div>
              <span className={`${styles.badge} ${styles[sensor.status.toLowerCase()]}`}>{sensor.status}</span>
            </div>
            <div className={styles.sensorBody}>
              <span className={styles.sensorLabel}>{sensor.name}</span>
              <div className={styles.sensorValueRow}>
                <span className={styles.sensorValue}>{sensor.value.toFixed(sensor.id === 'ph' ? 2 : 1)}</span>
                <span className={styles.sensorUnit}>{sensor.unit}</span>
              </div>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
                {sensor.id === 'ph'        && (sensor.value >= 6.5 && sensor.value <= 8.5 ? 'Ideal for drinking' : 'Needs adjustment')}
                {sensor.id === 'tds'       && (sensor.value < 300 ? 'Highly pure water' : sensor.value < 600 ? 'Good for consumption' : 'Poor quality')}
                {sensor.id === 'turbidity' && (sensor.value < 1 ? 'Crystal clear' : sensor.value < 5 ? 'Acceptable clarity' : 'Cloudy water')}
                {sensor.id === 'temp'      && (sensor.value < 25 ? 'Cool & refreshing' : 'Warm water')}
              </p>
            </div>

            <div className={styles.sparklineContainer}>
              <ResponsiveContainer width="100%" height={40}>
                <AreaChart data={history}>
                  <YAxis domain={['dataMin', 'dataMax']} hide />
                  <Area type="monotone" dataKey={sensor.dataKey} stroke={`var(--${sensor.color})`} fill={`var(--${sensor.color}-light)`} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className={styles.sensorFooter}>
              <div className={styles.progressBar}>
                <div className={styles.progressFill} style={{ width: `${getPercentage(sensor.value, sensor.max)}%`, backgroundColor: `var(--${sensor.color})` }} />
              </div>
              <div className={styles.rangeLabels}>
                <span>Low</span>
                <span>Normal</span>
                <span>High</span>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* ── ML Inference Panel ── */}
      {!selectedSensor && (
        <div style={{ marginTop: '20px', borderTop: '2px dashed var(--border)', paddingTop: '40px' }}>
          <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BrainCircuit size={20} color="var(--primary)" />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: '#1e293b' }}>ML Model Predictions</h2>
            {latestML
              ? <span style={{ fontSize: '0.75rem', background: '#dcfce7', color: '#166534', padding: '2px 10px', borderRadius: 20, fontWeight: 700 }}>Live</span>
              : <span style={{ fontSize: '0.75rem', background: '#fef3c7', color: '#92400e', padding: '2px 10px', borderRadius: 20, fontWeight: 700 }}>Awaiting data</span>
            }
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
            {/* Anomaly Detection */}
            <Card variant="white" style={{ padding: '24px' }}>
              <p style={{ margin: '0 0 8px 0', fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Anomaly Detection</p>
              <p style={{ margin: '0 0 4px 0', fontSize: '0.8rem', color: '#94a3b8' }}>Isolation Forest</p>
              <div style={{ marginTop: 16 }}>
                {mlAnomaly != null ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                      {mlAnomaly
                        ? <AlertTriangle size={20} color="#ef4444" />
                        : <ShieldCheck size={20} color="#10b981" />
                      }
                      <span style={{ fontWeight: 800, fontSize: '1.1rem', color: anomalyColor(mlAnomaly) }}>
                        {mlAnomaly ? 'ANOMALY DETECTED' : 'NORMAL'}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b' }}>Score: {mlScore?.toFixed(4)}</p>
                  </>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.9rem', color: '#94a3b8', fontStyle: 'italic' }}>Waiting for live sensor data…</p>
                )}
              </div>
            </Card>

            {/* Quality Classification */}
            <Card variant="white" style={{ padding: '24px' }}>
              <p style={{ margin: '0 0 8px 0', fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Quality Classification</p>
              <p style={{ margin: '0 0 4px 0', fontSize: '0.8rem', color: '#94a3b8' }}>Random Forest</p>
              <div style={{ marginTop: 16 }}>
                {mlQuality ? (
                  <>
                    <div style={{ fontWeight: 800, fontSize: '1.4rem', color: qualityColor(mlQuality), marginBottom: 8 }}>
                      {mlQuality}
                    </div>
                    <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b' }}>
                      Confidence: {mlConfidence != null ? `${(mlConfidence * 100).toFixed(1)}%` : '—'}
                    </p>
                    {latestML?.quality_classification?.probabilities && (
                      <div style={{ marginTop: 12 }}>
                        {Object.entries(latestML.quality_classification.probabilities).map(([cls, prob]) => (
                          <div key={cls} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#64748b', marginBottom: 4 }}>
                            <span>{cls}</span>
                            <span style={{ fontWeight: 700 }}>{(prob * 100).toFixed(1)}%</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.9rem', color: '#94a3b8', fontStyle: 'italic' }}>Waiting for live sensor data…</p>
                )}
              </div>
            </Card>

            {/* pH Prediction */}
            <Card variant="white" style={{ padding: '24px' }}>
              <p style={{ margin: '0 0 8px 0', fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>pH Forecast</p>
              <p style={{ margin: '0 0 4px 0', fontSize: '0.8rem', color: '#94a3b8' }}>Random Forest Regressor</p>
              <div style={{ marginTop: 16 }}>
                {mlPhPred != null ? (
                  <>
                    <div style={{ fontWeight: 800, fontSize: '1.6rem', color: '#3b82f6', marginBottom: 8 }}>
                      {mlPhPred.toFixed(3)} <span style={{ fontSize: '1rem', color: '#94a3b8' }}>pH</span>
                    </div>
                    <p style={{ margin: '0 0 4px 0', fontSize: '0.8rem', color: '#64748b' }}>
                      Trend: <strong style={{ color: mlPhTrend === 'NEUTRAL' ? '#10b981' : '#f59e0b' }}>{mlPhTrend}</strong>
                    </p>
                    <p style={{ margin: 0, fontSize: '0.75rem', color: '#94a3b8' }}>
                      {latestML?.ph_prediction?.note}
                    </p>
                  </>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.9rem', color: '#94a3b8', fontStyle: 'italic' }}>Waiting for live sensor data…</p>
                )}
              </div>
            </Card>
          </div>

          {/* Backend anomaly count */}
          {stats && stats.anomalies_detected != null && (
            <div style={{ marginTop: 16, padding: '12px 20px', background: stats.anomalies_detected > 0 ? '#fef2f2' : '#f0fdf4', borderRadius: 12, border: `1px solid ${stats.anomalies_detected > 0 ? '#fee2e2' : '#dcfce7'}`, display: 'flex', alignItems: 'center', gap: 12 }}>
              {stats.anomalies_detected > 0 ? <AlertTriangle size={18} color="#ef4444" /> : <ShieldCheck size={18} color="#10b981" />}
              <span style={{ fontSize: '0.875rem', fontWeight: 600, color: stats.anomalies_detected > 0 ? '#991b1b' : '#166534' }}>
                {stats.anomalies_detected > 0
                  ? `${stats.anomalies_detected} anomaly reading${stats.anomalies_detected > 1 ? 's' : ''} detected in the past 24 hours`
                  : 'No anomalies detected in the past 24 hours'}
              </span>
              <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginLeft: 'auto' }}>based on {stats.count} readings</span>
            </div>
          )}
        </div>
      )}

      {/* ── Inline Detail View ── */}
      {selectedSensor && (
        <div style={{ marginTop: '20px', borderTop: '2px dashed var(--border)', paddingTop: '40px' }}>
          {selectedSensor === 'ph'        && <PHDetail        onClose={() => setSelectedSensor(null)} />}
          {selectedSensor === 'tds'       && <TDSDetail       onClose={() => setSelectedSensor(null)} />}
          {selectedSensor === 'turbidity' && <TurbidityDetail onClose={() => setSelectedSensor(null)} />}
          {selectedSensor === 'temp'      && <TempDetail      onClose={() => setSelectedSensor(null)} />}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
