import React, { useState, useEffect } from 'react';
import { ShieldCheck, AlertCircle, AlertTriangle, RefreshCw } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from 'recharts';
import { Card } from '../../components/shared/Card';
import { Button } from '../../components/shared/Button';

const BACKEND_URL = 'http://localhost:5000';

interface AlertRecord {
  _id: string;
  timestamp: string;
  device_id: string;
  water_quality: string;
  sensors?: {
    ph?: { value: number; safe: boolean };
    tds?: { value: number; safe: boolean };
    turbidity?: { value: number; safe: boolean };
    temperature?: { value: number; safe: boolean };
  };
  ml_prediction?: {
    anomaly_detection?: { is_anomaly: number; prediction_label: string };
    quality_classification?: { predicted_quality: string; confidence: number };
  };
}

interface Stats {
  count: number;
  anomalies_detected: number;
  ph?: { avg: number | null; min: number | null; max: number | null };
  tds?: { avg: number | null; min: number | null; max: number | null };
  turbidity?: { avg: number | null; min: number | null; max: number | null };
  temperature?: { avg: number | null; min: number | null; max: number | null };
}

const qualityColor = (q: string) => {
  switch (q?.toUpperCase()) {
    case 'CRITICAL': return '#ef4444';
    case 'POOR':     return '#f59e0b';
    case 'NORMAL':   return '#3b82f6';
    case 'GOOD':     return '#10b981';
    default:         return '#94a3b8';
  }
};

const Alerts: React.FC = () => {
  const [activeTab, setActiveTab]   = useState<'alerts' | 'stats'>('alerts');
  const [alerts,    setAlerts]      = useState<AlertRecord[]>([]);
  const [stats,     setStats]       = useState<Stats | null>(null);
  const [loading,   setLoading]     = useState(false);
  const [lastFetch, setLastFetch]   = useState<Date | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [alertsRes, statsRes] = await Promise.all([
        fetch(`${BACKEND_URL}/api/alerts?limit=20`),
        fetch(`${BACKEND_URL}/api/stats?hours=24`),
      ]);
      if (alertsRes.ok) setAlerts(await alertsRes.json());
      if (statsRes.ok)  setStats(await statsRes.json());
      setLastFetch(new Date());
    } catch {
      // backend may be offline
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Build pie chart data from real alert records
  const pieData = React.useMemo(() => {
    const counts: Record<string, number> = {};
    alerts.forEach(a => {
      const q = a.ml_prediction?.quality_classification?.predicted_quality ?? (a.water_quality === 'UNSAFE' ? 'POOR' : 'NORMAL');
      counts[q] = (counts[q] ?? 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value, color: qualityColor(name) }));
  }, [alerts]);

  const fmt = (n: number | null | undefined, d = 1) => n != null && !isNaN(n) ? n.toFixed(d) : '—';

  return (
    <div style={{ padding: '40px', maxWidth: '1400px', margin: '0 auto' }}>
      <header style={{ marginBottom: '40px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#1e293b' }}>Alerts &amp; Statistics</h1>
          <p style={{ color: 'var(--text-muted)' }}>
            Real anomaly events and quality classifications from ML inference
            {lastFetch && ` · Updated ${lastFetch.toLocaleTimeString()}`}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <Button variant={activeTab === 'alerts' ? 'primary' : 'outline'} onClick={() => setActiveTab('alerts')}>Alert History</Button>
          <Button variant={activeTab === 'stats'  ? 'primary' : 'outline'} onClick={() => setActiveTab('stats')}>24H Statistics</Button>
          <Button variant="outline" onClick={fetchData}>
            <RefreshCw size={16} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} /> Refresh
          </Button>
        </div>
      </header>

      {activeTab === 'alerts' ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          {/* Pie Chart */}
          <Card padding="lg" variant="white">
            <h3 style={{ marginBottom: '24px', fontSize: '1.25rem', fontWeight: 700 }}>
              Alert Distribution
              {alerts.length === 0 && <span style={{ fontWeight: 400, color: '#94a3b8', fontSize: '0.9rem' }}> — no alerts in database</span>}
            </h3>
            <div style={{ height: '350px' }}>
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={80} outerRadius={120} paddingAngle={5} dataKey="value">
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip contentStyle={{ borderRadius: '12px' }} />
                    <Legend verticalAlign="bottom" height={36} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12 }}>
                  <ShieldCheck size={48} color="#10b981" />
                  <p style={{ color: '#64748b', fontSize: '1rem', textAlign: 'center' }}>
                    No alerts recorded yet.<br />Start the ESP32 and backend to collect real data.
                  </p>
                </div>
              )}
            </div>
          </Card>

          {/* Alert Queue */}
          <Card padding="lg" variant="white">
            <h3 style={{ marginBottom: '24px', fontSize: '1.25rem', fontWeight: 700 }}>Recent Alert Events</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: 350, overflowY: 'auto' }}>
              {alerts.length === 0 ? (
                <div style={{ padding: '32px', textAlign: 'center', color: '#94a3b8' }}>
                  <ShieldCheck size={32} color="#10b981" style={{ marginBottom: 8 }} />
                  <p>No alert events in database. System is healthy.</p>
                </div>
              ) : (
                alerts.map((alert, i) => {
                  const q = alert.ml_prediction?.quality_classification?.predicted_quality ?? (alert.water_quality === 'UNSAFE' ? 'POOR' : 'NORMAL');
                  const isAnomaly = alert.ml_prediction?.anomaly_detection?.is_anomaly === 1;
                  return (
                    <div key={alert._id ?? i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', border: '1px solid var(--border)', borderRadius: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <AlertCircle color={qualityColor(q)} size={20} />
                        <div>
                          <p style={{ fontWeight: 600, color: '#1e293b', margin: 0 }}>
                            Quality: <span style={{ color: qualityColor(q) }}>{q}</span>
                            {isAnomaly && <span style={{ marginLeft: 8, color: '#ef4444', fontSize: '0.8rem' }}>⚠ Anomaly</span>}
                          </p>
                          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
                            {new Date(alert.timestamp).toLocaleString()} · {alert.device_id}
                          </p>
                        </div>
                      </div>
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: qualityColor(q), padding: '4px 10px', background: '#f8fafc', borderRadius: 8 }}>
                        {alert.water_quality}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </div>
      ) : (
        /* Stats Tab */
        <div>
          {stats ? (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '32px' }}>
                {[
                  { label: 'Total Readings (24H)', val: stats.count, unit: '', color: '#3b82f6' },
                  { label: 'Anomalies Detected',  val: stats.anomalies_detected, unit: '', color: stats.anomalies_detected > 0 ? '#ef4444' : '#10b981' },
                  { label: 'Avg pH',              val: fmt(stats.ph?.avg, 2), unit: 'pH', color: '#8b5cf6' },
                  { label: 'Avg TDS',             val: fmt(stats.tds?.avg, 0), unit: 'ppm', color: '#f97316' },
                ].map(({ label, val, unit, color }) => (
                  <Card key={label} variant="white" style={{ padding: '24px' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</span>
                    <div style={{ fontSize: '2rem', fontWeight: 800, color, marginTop: 8 }}>{val} <span style={{ fontSize: '1rem', color: '#94a3b8' }}>{unit}</span></div>
                  </Card>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px' }}>
                {[
                  { label: 'pH',          data: stats.ph,          unit: 'pH',  color: '#8b5cf6' },
                  { label: 'TDS',         data: stats.tds,         unit: 'ppm', color: '#f97316' },
                  { label: 'Turbidity',   data: stats.turbidity,   unit: 'NTU', color: '#10b981' },
                  { label: 'Temperature', data: stats.temperature, unit: '°C',  color: '#ef4444' },
                ].map(({ label, data, unit, color }) => (
                  <Card key={label} variant="white" style={{ padding: '24px' }}>
                    <h4 style={{ margin: '0 0 16px 0', color: '#1e293b', fontWeight: 700 }}>{label}</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                      {[
                        { k: 'Min', v: data?.min },
                        { k: 'Avg', v: data?.avg },
                        { k: 'Max', v: data?.max },
                      ].map(({ k, v }) => (
                        <div key={k} style={{ textAlign: 'center', padding: '12px', background: '#f8fafc', borderRadius: 8 }}>
                          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#94a3b8' }}>{k}</div>
                          <div style={{ fontSize: '1.2rem', fontWeight: 800, color, marginTop: 4 }}>{fmt(v)} {unit}</div>
                        </div>
                      ))}
                    </div>
                  </Card>
                ))}
              </div>
            </>
          ) : (
            <Card variant="white" style={{ padding: '48px', textAlign: 'center' }}>
              <AlertTriangle size={48} color="#f59e0b" style={{ margin: '0 auto 16px' }} />
              <h3 style={{ color: '#1e293b' }}>Statistics unavailable</h3>
              <p style={{ color: '#94a3b8' }}>Backend server may be offline. Start it with <code>npm start</code> in the backend directory.</p>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};

export default Alerts;
