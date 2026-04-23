import React from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Info, ChevronRight, TrendingUp, TrendingDown, Activity, CheckCircle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useSensorData } from '../../hooks/useSensorData';
import { useCSVData } from '../../hooks/useCSVData';
import styles from './TempDetail.module.css';

interface DetailProps {
  onClose?: () => void;
}

const TempDetail: React.FC<DetailProps> = ({ onClose }) => {
  const navigate = useNavigate();
  const { current, history, backendStats } = useSensorData();
  const { data: csvData, loading: csvLoading } = useCSVData();

  const handleClose = () => {
    if (onClose) onClose();
    else navigate('/dashboard');
  };

  const data  = current.Temperature;
  const value = data.value;

  const config = { min: 0, max: 50, lowerLimit: 15, idealRange: '20-30', upperLimit: 35, unit: '°C' };
  const percentage    = Math.max(0, Math.min(100, ((value - config.min) / (config.max - config.min)) * 100));
  const pointerRotation = -90 + (percentage * 1.8);

  // Real stats from backend (24-hour)
  const avgTemp = backendStats?.temperature?.avg != null ? Number(backendStats.temperature.avg).toFixed(1) : '—';
  const minTemp = backendStats?.temperature?.min != null ? Number(backendStats.temperature.min).toFixed(1) : '—';
  const maxTemp = backendStats?.temperature?.max != null ? Number(backendStats.temperature.max).toFixed(1) : '—';

  // Summary from live session history for chart tooltip

  return (
    <div className={styles.container}>
      <button className={styles.closeBtn} onClick={handleClose}>
        <X size={24} />
      </button>

      <header className={styles.header}>
        <div className={styles.titleGroup}>
          <h1>Temperature Monitoring</h1>
          <p>Real-time thermal analysis — <span className={styles.sensorNode}>ESP32 Water Quality Node</span></p>
        </div>
      </header>

      <div className={styles.mainGrid}>
        <div className={styles.gaugeCard}>
          <div className={styles.statusBadge}>
            <CheckCircle size={18} /> {value >= 18 && value <= 24 ? 'Perfectly Refreshing' : 'Safe Levels'}
          </div>
          
          <div className={styles.gaugeContainer}>
            <div className={styles.gaugeValue}>
              <span className={styles.currentVal}>{value.toFixed(1)}°C</span>
              <span className={styles.updated}>Live reading</span>
            </div>
            
            <div className={styles.gaugeIllustration}>
              <div className={styles.gaugeRing} />
              <div className={styles.gaugePointer} style={{ transform: `rotate(${pointerRotation}deg)` }} />
            </div>

            <div className={styles.limits}>
              <div className={styles.limitBox}>
                <span className={styles.limitLabel}>Lower Limit</span>
                <span className={styles.limitVal}>{config.lowerLimit}°C</span>
              </div>
              <div className={styles.limitBox}>
                <span className={styles.limitLabel}>Ideal Range</span>
                <span className={`${styles.limitVal} ${styles.ideal}`}>{config.idealRange}°C</span>
              </div>
              <div className={styles.limitBox}>
                <span className={styles.limitLabel}>Upper Limit</span>
                <span className={styles.limitVal}>{config.upperLimit}°C</span>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.infoCard}>
          <div className={styles.infoIcon}><Info size={28} /></div>
          <h2>Why Temperature Matters?</h2>
          <p>
            Water temperature influences the chemical and biological processes in aquatic systems. 
            It affects oxygen solubility, metabolic rates of aquatic organisms, and the toxicity of 
            certain pollutants. Monitoring ensures optimal ecosystem health and prevents hazardous bacterial blooms.
          </p>
          <div className={styles.learnMore}>
            Learn more about thresholds <ChevronRight size={18} />
          </div>
        </div>
      </div>

      <div className={styles.trendCard}>
        <div className={styles.trendHeader}>
          <h3>Temperature Trends (Live Session)</h3>
        </div>

        {/* Real stats summary */}
        <div className={styles.summaryRow}>
          <div className={styles.summaryItem}>
            <Activity className={styles.summaryIcon} size={24} color="#f67c2e" />
            <span className={styles.summaryLabel}>Average Temp (24H)</span>
            <div className={styles.summaryVal}>{avgTemp}°C</div>
            <div style={{color:'#10b981', fontSize:'0.8rem', fontWeight:600, marginTop:4}}>
              {avgTemp !== '—' && Number(avgTemp) >= 10 && Number(avgTemp) <= 30 ? 'Within safe range' : 'Outside normal range'}
            </div>
          </div>
          <div className={styles.summaryItem}>
            <TrendingDown className={styles.summaryIcon} size={24} color="#3b82f6" />
            <span className={styles.summaryLabel}>Min Temp (24H)</span>
            <div className={styles.summaryVal}>{minTemp}°C</div>
            <div style={{color:'#a0aec0', fontSize:'0.8rem', marginTop:4}}>Lowest recorded today</div>
          </div>
          <div className={styles.summaryItem}>
            <TrendingUp className={styles.summaryIcon} size={24} color="#ef4444" />
            <span className={styles.summaryLabel}>Max Temp (24H)</span>
            <div className={styles.summaryVal}>{maxTemp}°C</div>
            <div style={{color:'#a0aec0', fontSize:'0.8rem', marginTop:4}}>Peak recorded today</div>
          </div>
        </div>

        <div style={{ height: 420, width: '100%' }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={history}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
              <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} domain={['auto', 'auto']} />
              <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }} />
              <Line type="monotone" dataKey="Temperature" stroke="#f67c2e" strokeWidth={4} dot={false} activeDot={{ r: 6, strokeWidth: 0 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div style={{ marginTop: '24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div style={{ padding: '16px', background: '#fef2f2', borderRadius: '12px', border: '1px solid #fee2e2' }}>
            <h4 style={{ margin: '0 0 8px 0', color: '#991b1b', fontSize: '0.85rem' }}>Domestic Use</h4>
            <p style={{ margin: 0, fontSize: '0.8rem', color: '#b91c1c' }}>
              {value < 35 ? `Suitable for bathing and cleaning at current ${value.toFixed(1)}°C.` : `Temperature at ${value.toFixed(1)}°C is too warm for comfort.`}
            </p>
          </div>
          <div style={{ padding: '16px', background: '#eff6ff', borderRadius: '12px', border: '1px solid #dbeafe' }}>
            <h4 style={{ margin: '0 0 8px 0', color: '#1e40af', fontSize: '0.85rem' }}>Drinking Tip</h4>
            <p style={{ margin: 0, fontSize: '0.8rem', color: '#1d4ed8' }}>
              Best served chilled below 15°C for maximum refreshment. Current: {value.toFixed(1)}°C.
            </p>
          </div>
        </div>
      </div>

      {/* Historical Trend */}
      <div className={styles.trendCard} style={{ marginTop: '24px' }}>
        <div className={styles.trendHeader}>
          <h3>Historical Trend (CSV Data)</h3>
        </div>
        <div style={{ height: 420, width: '100%', marginTop: '16px' }}>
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
                <Line type="monotone" dataKey="Temperature" stroke="#ef4444" strokeWidth={2} dot={false} activeDot={{ r: 6, strokeWidth: 0 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
};

export default TempDetail;
