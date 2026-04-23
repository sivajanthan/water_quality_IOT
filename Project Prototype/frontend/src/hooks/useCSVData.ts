import { useState, useEffect } from 'react';

export interface CSVDataPoint {
  time: string; // Formatting to a short time e.g., '14:00'
  fullTimestamp: string;
  pH: number;
  TDS: number;
  Turbidity: number;
  Temperature: number;
}

export const useCSVData = () => {
  const [data, setData] = useState<CSVDataPoint[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCSV = async () => {
      try {
        setLoading(true);
        const response = await fetch('/data/water_quality_data.csv');
        if (!response.ok) {
          throw new Error(`Failed to fetch CSV: ${response.statusText}`);
        }
        const text = await response.text();
        
        // Simple CSV parser
        const lines = text.split('\n');
        const parsedData: CSVDataPoint[] = [];
        
        // Skip header line (index 0)
        for (let i = 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue; // Skip empty lines
          
          const parts = line.split(',');
          // CSV format: timestamp,device_id,ph,tds,turbidity,temperature,water_quality
          if (parts.length >= 6) {
            const timestampStr = parts[0];
            const ph = parseFloat(parts[2]);
            const tds = parseFloat(parts[3]);
            const turbidity = parseFloat(parts[4]);
            const temperature = parseFloat(parts[5]);
            
            // Format time for X-axis (e.g. HH:mm or MM-DD HH:mm)
            const dateObj = new Date(timestampStr);
            const timeStr = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

            parsedData.push({
              time: timeStr,
              fullTimestamp: timestampStr,
              pH: isNaN(ph) ? 0 : ph,
              TDS: isNaN(tds) ? 0 : tds,
              Turbidity: isNaN(turbidity) ? 0 : turbidity,
              Temperature: isNaN(temperature) ? 0 : temperature,
            });
          }
        }
        
        // Downsample data for better chart performance if it's very large
        // If there are > 500 points, take roughly 500 points
        const targetPoints = 150;
        const downsampledData = [];
        const step = Math.max(1, Math.floor(parsedData.length / targetPoints));
        
        for (let i = 0; i < parsedData.length; i += step) {
          downsampledData.push(parsedData[i]);
        }
        
        // Ensure the last point is always included to show the most recent trend
        if (downsampledData[downsampledData.length - 1] !== parsedData[parsedData.length - 1]) {
           downsampledData.push(parsedData[parsedData.length - 1]);
        }

        setData(downsampledData);
        setLoading(false);
      } catch (err: any) {
        setError(err.message);
        setLoading(false);
      }
    };

    fetchCSV();
  }, []);

  return { data, loading, error };
};
