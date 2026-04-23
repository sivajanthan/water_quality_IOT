# Smart Water Quality Monitoring System – ESP32 Firmware

## Project Overview

This PlatformIO project contains the ESP32 firmware for the **IoT Water Quality Monitoring & Safety Alert System**.

**Team:** IT4021 Group Assignment — Ajanthan S, Kabisek S, Ekanayake S D S, Navashanthan T  
**Sensors:** pH (MD0415), TDS (Analog), Turbidity (MD0591), DS18B20 Temperature  
**Communication:** MQTT over WiFi → HiveMQ public broker  

---

## Hardware Wiring

| Sensor           | ESP32 GPIO | Notes                          |
|------------------|-----------|--------------------------------|
| pH (MD0415)      | GPIO 33   | ADC1_CH5 — analog voltage      |
| TDS              | GPIO 35   | ADC1_CH7 — analog voltage      |
| Turbidity (MD0591)| GPIO 32  | ADC1_CH4 — analog voltage      |
| DS18B20 Temp     | GPIO 16   | 1-Wire digital; needs 4.7kΩ pull-up |

> **WiFi note:** Use only ADC1 pins (GPIO 32–39) when WiFi is active. ADC2 is blocked by WiFi.

---

## Configuration

Edit `include/config.h` before building:

```cpp
// WiFi credentials
#define WIFI_SSID     "YourNetworkName"
#define WIFI_PASSWORD "YourPassword"

// MQTT broker (default: public HiveMQ — no credentials needed)
#define MQTT_BROKER "broker.hivemq.com"
#define MQTT_PORT 1883

// Sensor calibration — adjust after physical calibration
#define PH_NEUTRAL_VOLTAGE 2.5  // Voltage at pH 7.0
#define PH_ACID_VOLTAGE    3.0  // Voltage at pH 4.0
#define TDS_CALIBRATION_FACTOR 7.5
```

---

## MQTT Topics Published

| Topic                    | Content                             |
|--------------------------|-------------------------------------|
| `waterquality/sensors`   | JSON with all 4 sensor readings     |
| `waterquality/alerts`    | Alert JSON when thresholds crossed  |
| `waterquality/status`    | Device online/offline status        |

**Sensor payload example:**
```json
{
  "device_id": "WaterQualityMonitor_ESP32",
  "timestamp": "2026-04-21 19:00:00",
  "sensors": {
    "ph":          { "value": 7.2, "unit": "pH",  "safe": true },
    "tds":         { "value": 145, "unit": "ppm", "safe": true },
    "turbidity":   { "value": 0.4, "unit": "NTU", "safe": true },
    "temperature": { "value": 24.5,"unit": "C",   "safe": true }
  },
  "water_quality": "SAFE"
}
```

---

## Safe Thresholds (WHO Guidelines)

| Parameter   | Safe Range      | Alert Threshold          |
|-------------|-----------------|--------------------------|
| pH          | 6.5 – 8.5       | < 6.0 or > 9.0 (critical)|
| TDS         | 50 – 300 ppm    | < 30 or > 500 ppm        |
| Turbidity   | 0 – 5 NTU       | > 10 NTU                 |
| Temperature | 10 – 30 °C      | < 5°C or > 40°C          |

---

## Build & Flash

```bash
# Install PlatformIO CLI (if not installed)
pip install platformio

# Build the firmware
pio run

# Upload to ESP32 (connect via USB first)
pio run -t upload

# Open serial monitor (115200 baud)
pio device monitor

# Build + Upload + Monitor in one step
pio run -t upload && pio device monitor
```

### Test Environments (in platformio.ini)

```bash
# Test individual sensors
pio run -e test_ph          # pH sensor only
pio run -e test_tds         # TDS sensor only
pio run -e test_turbidity   # Turbidity sensor only
pio run -e test_ds18b20     # DS18B20 temperature only

# Diagnostic tools
pio run -e diagnostic_ph_adc      # ADC voltage debug for pH
pio run -e diagnostic_ds18b20_scan # Scan all GPIO for DS18B20
```

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Upload failed | Hold BOOT button on ESP32 during upload start |
| No serial output | Check baud rate is 115200 and USB cable supports data |
| WiFi not connecting | Verify SSID/password in `config.h` |
| DS18B20 shows -127°C | Check 4.7kΩ pull-up resistor on data line |
| pH reads wrong | Re-calibrate with pH buffer solutions (4.0 and 7.0) |
| MQTT not connecting | Check internet; try `mqtt://test.mosquitto.org` as alternative |

---

## Project Structure

```
myfoldername/
├── platformio.ini      # Build environments for main + sensor tests
├── include/
│   └── config.h        # All configurable constants (WiFi, MQTT, thresholds)
├── src/
│   └── main.cpp        # Main firmware: reads sensors, publishes to MQTT
├── test_programs/      # Individual sensor test sketches
│   ├── test_ph.cpp
│   ├── test_tds.cpp
│   ├── test_turbidity.cpp
│   └── test_ds18b20.cpp
└── docs/               # Wiring diagrams and references
```

---

## Data Flow

```
ESP32 (sensors) → WiFi → MQTT Broker (HiveMQ)
                                    ↓
                          Node.js Backend (server.js)
                            ├─ MongoDB (history)
                            ├─ Python ML API (predictions)
                            └─ Socket.IO → React Frontend
```
