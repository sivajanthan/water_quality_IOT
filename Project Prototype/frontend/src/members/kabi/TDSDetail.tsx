import React from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Info, ArrowRight, BarChart2, TrendingDown, TrendingUp } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useSensorData } from '../../hooks/useSensorData';
import { useCSVData } from '../../hooks/useCSVData';
import styles from './TDSDetail.module.css';

interface DetailProps {
  onClose?: () => void;
}

const TDSDetail: React.FC<DetailProps> = ({ onClose }) => {
  const navigate = useNavigate();
  const { current, history, backendStats, latestML } = useSensorData();
  const { data: csvData, loading: csvLoading } = useCSVData();

  const handleClose = () => {
    if (onClose) onClose();
    else navigate('/dashboard');
  };

  const data   = current.TDS;
  const value  = data.value;
  const status = data.status;

  const config = { max: 600, optimalRange: '50-300', warningLimit: 500, unit: 'ppm' };

  // Real stats from backend
  const avgTds = backendStats?.tds?.avg  != null ? backendStats.tds.avg.toFixed(0)  : '—';
  const minTds = backendStats?.tds?.min  != null ? backendStats.tds.min.toFixed(0)  : '—';
  const maxTds = backendStats?.tds?.max  != null ? backendStats.tds.max.toFixed(0)  : '—';

  // ML TDS trend from the regression model
  const mlPhPred = latestML?.ph_prediction;

  return (
    <div className={styles.container}>
      <button className={styles.closeBtn} onClick={handleClose}>
        <X size={20} />
      </button>

      <header className={styles.header}>
        <h1>TDS Monitoring</h1>
        <p>Smart Water Quality Management System</p>
      </header>

      <div className={styles.mainGrid}>
        <div className={styles.gaugeCard}>
          <div className={styles.statusBadge}>
            <div style={{width:8, height:8, borderRadius:'50%', background: status === 'Safe' ? '#10b981' : status === 'Warning' ? '#f59e0b' : '#ef4444'}} />
            {value < 300 ? 'Crystal Pure' : value < 500 ? 'Good Quality' : 'Poor Quality'}
          </div>

          <div className={styles.gaugeRingContainer}>
            <div className={styles.gaugeRing} />
            <div className={styles.gaugeProgress} style={{ transform: `rotate(${(value/config.max)*180}deg)` }} />
            <div className={styles.gaugeContent}>
              <span className={styles.currentValue}>{value.toFixed(0)}</span>
              <span className={styles.unit}>{config.unit}</span>
            </div>
          </div>

          {/* Drinkability Scale */}
          <div style={{ width: '100%', marginTop: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#94a3b8' }}>DRINKABILITY SCALE</span>
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: status === 'Safe' ? '#10b981' : '#f59e0b' }}>{status.toUpperCase()}</span>
            </div>
            <div style={{ height: 12, width: '100%', background: '#f1f5f9', borderRadius: 6, overflow: 'hidden', display: 'flex' }}>
              <div style={{ width: '30%', height: '100%', background: '#10b981', opacity: value < 150 ? 1 : 0.3 }} />
              <div style={{ width: '30%', height: '100%', background: '#34d399', opacity: value >= 150 && value < 300 ? 1 : 0.3 }} />
              <div style={{ width: '20%', height: '100%', background: '#fbbf24', opacity: value >= 300 && value < 500 ? 1 : 0.3 }} />
              <div style={{ width: '20%', height: '100%', background: '#f87171', opacity: value >= 500 ? 1 : 0.3 }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: '0.65rem', fontWeight: 700, color: '#64748b' }}>
              <span>EXCELLENT</span><span>GOOD</span><span>FAIR</span><span>POOR</span>
            </div>
          </div>

          <div className={styles.gaugeLimits} style={{ marginTop: 32 }}>
            <div className={styles.limitRow}>
              <span className={styles.limitLabel}>Recommended Range</span>
              <span className={`${styles.limitValue} ${styles.optimal}`}>50 - 300 ppm</span>
            </div>
            <div className={styles.limitRow}>
              <span className={styles.limitLabel}>Health Warning Boundary</span>
              <span className={styles.limitValue}>{config.warningLimit} {config.unit}</span>
            </div>
          </div>
        </div>

        <div className={styles.sideInfo}>
          <div className={styles.infoCard}>
            <h2><Info size={28} /> What is TDS?</h2>
            <p>
              Total Dissolved Solids measures the concentration of minerals, salts, and metals in your water.
              Levels below 300 ppm indicate excellent purity.
            </p>
            <button className={styles.miniGuideBtn}>
              Quality Guide <ArrowRight size={16} />
            </button>
          </div>
          
          <div className={styles.statsCard}>
            <div className={styles.statItem}>
              <BarChart2 size={20} color="#f97316" />
              <div>
                <span className={styles.statLabel}>Avg TDS (24H)</span>
                <div className={styles.statVal}>{avgTds} ppm</div>
              </div>
            </div>
            <div className={styles.statItem}>
              <TrendingDown size={20} color="#10b981" />
              <div>
                <span className={styles.statLabel}>Min Level (24H)</span>
                <div className={styles.statVal}>{minTds} ppm</div>
              </div>
            </div>
            <div className={styles.statItem}>
              <TrendingUp size={20} color="#f59e0b" />
              <div>
                <span className={styles.statLabel}>Max Level (24H)</span>
                <div className={styles.statVal}>{maxTds} ppm</div>
              </div>
            </div>
          </div>

          {/* ML pH Forecast card */}
          {mlPhPred && (
            <div style={{ marginTop: 16, padding: 16, background: '#eff6ff', borderRadius: 12, border: '1px solid #dbeafe' }}>
              <p style={{ margin: '0 0 6px 0', fontSize: '0.75rem', fontWeight: 700, color: '#1e40af', textTransform: 'uppercase' }}>ML pH Forecast</p>
              <p style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#1e293b' }}>{mlPhPred.predicted_ph.toFixed(3)} pH</p>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: '#3b82f6' }}>{mlPhPred.trend} — {mlPhPred.note}</p>
            </div>
          )}
        </div>
      </div>

      <div className={styles.trendSection}>
        <div className={styles.trendCard}>
          <div className={styles.trendHeader}>
            <div className={styles.trendTitles}>
              <h3>TDS Trend Analysis (Live)</h3>
              <p>Recent sensor readings</p>
            </div>
          </div>
          
          <div className={styles.chartContainer}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} domain={['auto', 'auto']} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }} />
                <Line type="monotone" dataKey="TDS" stroke="#f97316" strokeWidth={4} dot={{ r: 4, fill: '#f97316', strokeWidth: 2, stroke: '#fff' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className={styles.humanInsight}>
            <div className={styles.insightIcon}><Info size={18} /></div>
            <p>
              <strong>Pro Insight:</strong> Values between 50-300 ppm indicate excellent water purity.
              {value < 300 ? ' Current TDS is within safe range.' : ' Consider water treatment to reduce TDS.'}
            </p>
          </div>
        </div>

        {/* Historical Trend */}
        <div className={styles.trendCard} style={{ marginTop: '24px' }}>
          <div className={styles.trendHeader}>
            <div className={styles.trendTitles}>
              <h3>Historical Trend (CSV Data)</h3>
              <p>Long-term dataset analysis</p>
            </div>
          </div>
          
          <div className={styles.chartContainer}>
            {csvLoading ? (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                Loading historical data...
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={csvData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} domain={['auto', 'auto']} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }} />
                  <Line type="monotone" dataKey="TDS" stroke="#8b5cf6" strokeWidth={2} dot={false} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TDSDetail;
