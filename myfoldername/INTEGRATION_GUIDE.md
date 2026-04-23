# Water Quality Monitoring System - Integration Guide

## Quick Start

### 1. Update WiFi Credentials

Edit `include/config.h` lines 152-153:

```cpp
#define WIFI_SSID "Your_WiFi_Network"
#define WIFI_PASSWORD "Your_WiFi_Password"
```

### 2. Build and Upload

```bash
# Build the integrated system
pio run -e esp32dev

# Upload to ESP32
pio run -e esp32dev -t upload

# Monitor serial output
pio device monitor
```

### 3. Monitor MQTT Data

The system publishes to HiveMQ public broker on these topics:

- **waterquality/sensors** - All sensor readings (every 15 seconds)
- **waterquality/alerts** - Critical alerts when thresholds exceeded
- **waterquality/status** - Device status (online/offline)

**View MQTT data online:**
http://www.hivemq.com/demos/websocket-client/

Connection settings:
- Host: broker.hivemq.com
- Port: 8000 (WebSocket)
- Subscribe to: waterquality/#

---

## System Architecture

### Sensors and Pins

| Sensor | GPIO Pin | Type | Reading Interval |
|--------|----------|------|------------------|
| pH (MD0415) | GPIO33 | Analog (ADC1_CH5) | 5 seconds |
| TDS (Conductivity) | GPIO35 | Analog (ADC1_CH7) | 5 seconds |
| Turbidity (MD0591) | GPIO32 | Analog (ADC1_CH4) | 5 seconds |
| DS18B20 Temperature | GPIO16 | Digital (1-Wire) | 10 seconds |

### Data Flow

```
[Sensors] → [ESP32 ADC/1-Wire] → [Data Processing] → [WiFi] → [MQTT Broker] → [Dashboard/Apps]
                                         ↓
                                  [Alert System]
                                         ↓
                                  [Time-series Buffer]
```

---

## Features Implemented

### 1. Multi-Sensor Data Collection
- **pH Sensor**: Measures acidity/alkalinity (0-14 pH scale)
  - Safe range: 6.5-8.5 pH
  - Critical alerts: <6.0 or >9.0 pH
  
- **TDS Sensor**: Measures dissolved solids in water (ppm)
  - Safe range: 50-300 ppm
  - Critical alerts: <30 or >500 ppm
  - Temperature compensation enabled
  
- **Turbidity Sensor**: Measures water clarity (NTU)
  - Safe threshold: <5 NTU
  - Critical alert: >10 NTU
  
- **Temperature Sensor**: Monitors water temperature (°C)
  - Safe range: 10-30°C
  - Critical alerts: <5°C or >40°C

### 2. WiFi Connectivity
- Auto-connect on startup
- Auto-reconnect on connection loss
- Connection timeout: 20 seconds
- Status monitoring every 5 seconds

### 3. MQTT Publishing
- Publishes to HiveMQ public broker (broker.hivemq.com:1883)
- JSON formatted data with timestamps
- QoS 1 (At least once delivery)
- Automatic reconnection on broker disconnection
- 2KB message buffer

### 4. Time Synchronization
- NTP sync with pool.ntp.org
- Timezone: Sri Lanka UTC+5:30
- Backup NTP server: time.nist.gov
- Accurate timestamps on all sensor data

### 5. Alert System
- Real-time threshold monitoring
- Publishes critical alerts to separate MQTT topic
- Prevents duplicate alerts (only triggers on state change)
- Alert types: pH, TDS, Turbidity, Temperature

### 6. Data Buffering
- Stores last 10 sensor readings in memory
- Time-series data with timestamps
- Circular buffer (oldest data overwritten)
- Ready for offline data logging

### 7. Water Quality Assessment
- Overall water quality status: SAFE/UNSAFE
- Combines all sensor readings
- Published with every sensor data message

---

## MQTT Message Formats

### Sensor Data (waterquality/sensors)

Published every 15 seconds:

```json
{
  "device_id": "WaterQualityMonitor_ESP32",
  "timestamp": "2026-03-16 14:30:45",
  "uptime_ms": 123456,
  "sensors": {
    "ph": {
      "value": 7.2,
      "unit": "pH",
      "safe": true
    },
    "tds": {
      "value": 150,
      "unit": "ppm",
      "safe": true
    },
    "turbidity": {
      "value": 2.5,
      "unit": "NTU",
      "safe": true
    },
    "temperature": {
      "value": 25.3,
      "unit": "C",
      "safe": true
    }
  },
  "water_quality": "SAFE"
}
```

### Alert Message (waterquality/alerts)

Published when critical threshold exceeded:

```json
{
  "device_id": "WaterQualityMonitor_ESP32",
  "timestamp": "2026-03-16 14:31:12",
  "alert_type": "CRITICAL",
  "sensor": "pH",
  "message": "Critical pH level detected",
  "value": 5.8
}
```

### Status Message (waterquality/status)

Published on connect/disconnect:

```json
{
  "device": "WaterQualityMonitor_ESP32",
  "status": "online",
  "firmware": "1.0.0",
  "timestamp": "2026-03-16 14:28:00"
}
```

---

## Calibration Status

### Current Calibration Values

| Sensor | Parameter | Value | Status |
|--------|-----------|-------|--------|
| pH | Neutral voltage (pH 7.0) | 2.5V | Needs calibration |
| pH | Acid voltage (pH 4.0) | 3.0V | Needs calibration |
| TDS | Calibration factor | 7.5 | Updated (was 0.5) |
| Turbidity | Clear water voltage | 2.3V | Calibrated |
| Turbidity | Turbid water voltage | 1.5V | Estimated |
| DS18B20 | - | Factory calibrated | Working |

### Calibration Notes

1. **pH Sensor**: 
   - Probe may be dried out (stuck at 2.12V)
   - Soak in pH 4.0 buffer for 24 hours before use
   - See `docs/reference/PH_CALIBRATION_GUIDE.md`

2. **TDS Sensor**:
   - Calibration factor increased from 0.5 to 7.5
   - Should now read 100-300 ppm in tap water
   - Verify with known TDS solution

3. **Turbidity Sensor**:
   - Clear water voltage calibrated to 2.3V
   - Test with turbid water (add milk/flour) to find turbid voltage

4. **Temperature Sensor**:
   - Factory calibrated (±0.5°C accuracy)
   - No user calibration needed

---

## Troubleshooting

### WiFi Not Connecting

1. Check SSID and password in `include/config.h`
2. Ensure 2.4GHz WiFi network (ESP32 doesn't support 5GHz)
3. Check serial monitor for error messages
4. Try increasing `WIFI_CONNECT_TIMEOUT` in config.h

### MQTT Not Publishing

1. Verify WiFi is connected (check serial output)
2. Test broker connectivity: `ping broker.hivemq.com`
3. Check MQTT buffer size if messages are large
4. Verify topics in HiveMQ WebSocket client

### Sensor Reading Errors

1. Check wiring against `docs/reference/WIRING_DIAGRAM.md`
2. Verify power supply (sensors need stable 5V)
3. Test individual sensors using test programs:
   - `pio run -e test_ph -t upload && pio device monitor`
   - `pio run -e test_tds -t upload && pio device monitor`
   - `pio run -e test_turbidity -t upload && pio device monitor`
   - `pio run -e test_ds18b20 -t upload && pio device monitor`

### Time Not Syncing

1. Ensure WiFi is connected before NTP sync
2. Check firewall allows NTP traffic (UDP port 123)
3. Try backup NTP server: time.nist.gov
4. Verify timezone offset (Sri Lanka = UTC+5:30 = 19800 seconds)

---

## Serial Monitor Output

Expected startup sequence:

```
================================================
SMART WATER QUALITY MONITORING SYSTEM
================================================
Firmware Version: 1.0.0
Team: Ajanthan S, Kabisek S, Ekanayake S D S, Navashanthan T
================================================

[SETUP] Initializing sensors...
[SENSORS] DS18B20 devices found: 1
[SENSORS] DS18B20 initialized successfully
[SENSORS] Analog sensors ready (pH, TDS, Turbidity)

[SETUP] Connecting to WiFi...
[WIFI] Connecting to YourNetwork.........
[WIFI] Connected!
[WIFI] IP Address: 192.168.1.100
[WIFI] Signal Strength: -45 dBm

[SETUP] Synchronizing time...
[NTP] Waiting for time sync.....
[NTP] Time synchronized!
[NTP] Current time: 2026-03-16 14:28:00

[SETUP] Connecting to MQTT broker...
[MQTT] Connecting to broker.hivemq.com:1883...
[MQTT] Connected!

[SETUP] System ready!
================================================

[TEMP] Temperature: 25.06°C
[pH] Voltage: 2.12V, pH: 7.24
[TDS] Voltage: 1.15V (1.14V compensated), Temp: 25.1°C, TDS: 121 ppm
[TURBIDITY] Voltage: 2.28V, NTU: 0.25

[MQTT] Published sensor data:
{"device_id":"WaterQualityMonitor_ESP32","timestamp":"2026-03-16 14:28:15",...}
```

---

## Configuration Options

All configurable parameters are in `include/config.h`:

### Reading Intervals (milliseconds)
```cpp
#define PH_READING_INTERVAL 5000        // 5 seconds
#define TDS_READING_INTERVAL 5000       // 5 seconds
#define TURBIDITY_READING_INTERVAL 5000 // 5 seconds
#define TEMP_READING_INTERVAL 10000     // 10 seconds
#define MQTT_PUBLISH_INTERVAL 15000     // 15 seconds
```

### Safety Thresholds

Adjust based on your water quality standards (WHO/local regulations):

```cpp
// pH
#define PH_MIN_SAFE 6.5
#define PH_MAX_SAFE 8.5
#define PH_CRITICAL_LOW 6.0
#define PH_CRITICAL_HIGH 9.0

// TDS
#define TDS_MIN_SAFE 50
#define TDS_MAX_SAFE 300
#define TDS_CRITICAL_LOW 30
#define TDS_CRITICAL_HIGH 500

// Turbidity
#define TURBIDITY_MAX_SAFE 5.0
#define TURBIDITY_CRITICAL 10.0

// Temperature
#define TEMP_MIN_SAFE 10.0
#define TEMP_MAX_SAFE 30.0
#define TEMP_CRITICAL_LOW 5.0
#define TEMP_CRITICAL_HIGH 40.0
```

### Debug Mode

Enable/disable debug output:

```cpp
#define DEBUG_MODE 1  // 0 = off, 1 = on
```

---

## Next Steps

### Phase 2: Data Visualization
1. Create Node-RED dashboard for MQTT data
2. Store data in InfluxDB/MongoDB
3. Create historical trend graphs

### Phase 3: Advanced Features
1. Data logging to SD card (offline backup)
2. Email/SMS alerts via cloud service
3. OTA (Over-The-Air) firmware updates
4. Web server on ESP32 for local access

### Phase 4: Calibration
1. pH sensor probe revival (soak in buffer)
2. Multi-point pH calibration with buffer solutions
3. TDS calibration with known standard (e.g., 342 ppm)
4. Turbidity calibration with Formazin standards

---

## File Structure

```
ayan_iot/
├── include/
│   └── config.h              # All configuration settings
├── src/
│   └── main.cpp              # Integrated system (THIS FILE)
├── test_programs/
│   ├── test_ph.cpp           # Individual pH sensor test
│   ├── test_tds.cpp          # Individual TDS sensor test
│   ├── test_turbidity.cpp    # Individual turbidity test
│   └── test_ds18b20.cpp      # Individual temperature test
├── docs/reference/
│   ├── WIRING_DIAGRAM.md     # Hardware connections
│   ├── QUICK_COMMANDS.md     # Test commands
│   └── PH_CALIBRATION_GUIDE.md
├── platformio.ini            # Build configuration
└── INTEGRATION_GUIDE.md      # This file
```

---

## Team Information

**Project**: Smart Water Quality Monitoring & Safety Alert System  
**Course**: IT4021 Group Assignment  
**Team Members**:
- Ajanthan S
- Kabisek S
- Ekanayake S D S
- Navashanthan T

**Hardware**:
- ESP32 Development Board
- pH Sensor (MD0415)
- TDS Sensor (Analog Conductivity)
- Turbidity Sensor (MD0591)
- DS18B20 Waterproof Temperature Sensor

**Communication**:
- Protocol: MQTT
- Broker: HiveMQ Public (broker.hivemq.com:1883)
- Data Format: JSON with timestamps

---

## Support

For issues or questions:
1. Check serial monitor output for errors
2. Review troubleshooting section above
3. Test individual sensors using test programs
4. Verify wiring against WIRING_DIAGRAM.md
5. Check calibration values in config.h

**Firmware Version**: 1.0.0  
**Last Updated**: March 16, 2026
