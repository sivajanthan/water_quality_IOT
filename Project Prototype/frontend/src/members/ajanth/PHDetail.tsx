import React from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Droplets, Info, TrendingUp, ChevronRight } from 'lucide-react';
import { AreaChart, Area, Tooltip, ResponsiveContainer } from 'recharts';
import { useSensorData } from '../../hooks/useSensorData';
import { useCSVData } from '../../hooks/useCSVData';
import styles from './PHDetail.module.css';

interface DetailProps {
  onClose?: () => void;
}

const PHDetail: React.FC<DetailProps> = ({ onClose }) => {
  const navigate = useNavigate();
  const { current, history, backendStats } = useSensorData();
  const { data: csvData, loading: csvLoading } = useCSVData();


  const handleClose = () => {
    if (onClose) onClose();
    else navigate('/dashboard');
  };

  const chartData = history;

  const data = current.pH;
  const value = data.value;

  const pointerLeft = (value / 14) * 100;

  // Summary from real backend stats (24-hour)
  const avgPh  = backendStats?.ph?.avg  != null ? backendStats.ph.avg.toFixed(2)  : value.toFixed(2);
  const minPh  = backendStats?.ph?.min  != null ? backendStats.ph.min.toFixed(2)  : '—';
  const maxPh  = backendStats?.ph?.max  != null ? backendStats.ph.max.toFixed(2)  : '—';

  return (
    <div className={styles.container}>
      <div className={styles.topBar}>
        <div className={styles.header}>
          <h1>pH Level Snapshot</h1>
          <p>Real-time acidity & alkalinity analysis</p>
        </div>
        <button className={styles.closeBtn} onClick={handleClose}>
          <X size={24} color="#1e293b" />
        </button>
      </div>

      <div className={styles.mainLayout}>
        <div className={styles.phScaleCard}>
          <div className={styles.currentPh}>
            <span className={styles.phVal}>{value.toFixed(2)}</span>
            <div className={styles.phStatusContainer}>
              <span className={styles.phStatus}>
                {value >= 6.5 && value <= 8.5 ? 'Perfectly Balanced' : value < 6.5 ? 'Slightly Acidic' : 'Slightly Alkaline'}
              </span>
            </div>
          </div>

          <div className={styles.scaleVisual}>
            <div className={styles.scalePointer} style={{ left: `${pointerLeft}%` }} />
          </div>

          <div className={styles.scaleLabels}>
            <div className={styles.scaleLabel}><span className={styles.labelNum}>0</span><span className={styles.labelName}>Acidic</span></div>
            <div className={styles.scaleLabel} style={{marginLeft:'-20px'}}><span className={styles.labelNum}>7</span><span className={styles.labelName}>Neutral</span></div>
            <div className={styles.scaleLabel}><span className={styles.labelNum}>14</span><span className={styles.labelName}>Alkaline</span></div>
          </div>

          {/* Real 24-hour stats */}
          <div style={{ marginTop: 32, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
            {[
              { label: 'AVG (24H)', val: avgPh, color: '#3b82f6' },
              { label: 'MIN (24H)', val: minPh,  color: '#10b981' },
              { label: 'MAX (24H)', val: maxPh,  color: '#f59e0b' },
            ].map(({ label, val, color }) => (
              <div key={label} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 700 }}>{label}</div>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, color }}>{val}</div>
              </div>
            ))}
          </div>
        </div>

        <div className={styles.sideCol}>
          <div className={styles.infoBlock}>
            <h2><Info size={24} style={{verticalAlign:'middle', marginRight:8}} /> Why pH Matters?</h2>
            <p>
              The pH level measures how acidic or basic the water is on a scale of 0 to 14. 
              Extreme pH levels can accelerate pipe corrosion or reduce the effectiveness of 
              disinfection, making water unsafe for consumption.
              <br /><br />
              Sudden changes often indicate industrial runoff or chemical spills.
            </p>
            <div style={{display:'flex', alignItems:'center', gap:4, marginTop:16, color:'#3b82f6', fontWeight:700, cursor:'pointer'}}>
              View Safety Guidelines <ChevronRight size={16} />
            </div>
          </div>

          <div className={styles.trendMini}>
            <div className={styles.miniHeader}>
              <h3>pH Trend (Live)</h3>
            </div>
            <div style={{ height: 380, width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorPh" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#8b5cf6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }} />
                  <Area type="monotone" dataKey="pH" stroke="#8b5cf6" fillOpacity={1} fill="url(#colorPh)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div style={{display:'flex', justifyContent:'space-between', marginTop:16}}>
              <div style={{display:'flex', alignItems:'center', gap:8}}>
                <TrendingUp size={16} color="#16a34a" />
                <span style={{fontSize:'0.8rem', fontWeight:700, color:'#475569'}}>Avg: {avgPh} pH</span>
              </div>
              <div style={{display:'flex', alignItems:'center', gap:8}}>
                <Droplets size={16} color="#3b82f6" />
                <span style={{fontSize:'0.8rem', fontWeight:700, color:'#475569'}}>{data.status}</span>
              </div>
            </div>
          </div>

          {/* Historical Data Section */}
          <div className={styles.trendMini} style={{ marginTop: '24px' }}>
            <div className={styles.miniHeader}>
              <h3>Historical Trend (CSV Data)</h3>
            </div>
            {csvLoading ? (
              <div style={{ height: 380, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                Loading historical data...
              </div>
            ) : (
              <div style={{ height: 380, width: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={csvData}>
                    <defs>
                      <linearGradient id="colorPhHistory" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }} />
                    <Area type="monotone" dataKey="pH" stroke="#10b981" fillOpacity={1} fill="url(#colorPhHistory)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className={styles.infoBlock} style={{ background: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)', border: '1px solid #ddd6fe', marginTop: '24px' }}>
            <h3 style={{ color: '#5b21b6', display: 'flex', alignItems: 'center', gap: '8px', margin: '0 0 12px 0' }}>
              <Info size={20} /> Safety Guide for Families
            </h3>
            <p style={{ color: '#6d28d9', fontSize: '0.85rem', lineHeight: 1.6, margin: 0 }}>
              <strong>Safe to Drink?</strong> Yes, if the level is between 6.5 and 8.5. 
              Levels outside this range might taste bitter (high pH) or metallic (low pH) and can damage pipes over time.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PHDetail;
