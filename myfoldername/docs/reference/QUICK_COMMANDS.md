# Smart Water Quality Monitoring System - Quick Commands

## Project Information
**Project:** Water Quality Monitoring & Safety Alert System  
**Sensors:** pH, TDS, Turbidity, DS18B20 Temperature  
**Platform:** ESP32  
**Framework:** Arduino

---

## Individual Sensor Tests

### Test pH Sensor (MD0415)
```bash
pio run -e test_ph -t upload && pio device monitor
```
**What it tests:** Analog pH readings (0-14 pH range)  
**Pin:** GPIO34  
**Calibration needed:** YES (pH 4.0, 7.0, 10.0 buffers)

### Test TDS Sensor (Total Dissolved Solids)
```bash
pio run -e test_tds -t upload && pio device monitor
```
**What it tests:** Water conductivity (0-1000 ppm)  
**Pin:** GPIO35  
**Calibration needed:** Recommended (342 ppm standard solution)

### Test Turbidity Sensor (MD0591)
```bash
pio run -e test_turbidity -t upload && pio device monitor
```
**What it tests:** Water clarity (0-4.5V analog, NTU units)  
**Pin:** GPIO32  
**Calibration needed:** Optional (test with clear vs turbid water)

### Test DS18B20 Temperature Sensor
```bash
pio run -e test_ds18b20 -t upload && pio device monitor
```
**What it tests:** Digital temperature (-55°C to +125°C)  
**Pin:** GPIO4 (requires 4.7kΩ pull-up resistor)  
**Calibration needed:** NO (factory calibrated)

---

## Main Integrated System

### Build and Upload Main Program
```bash
pio run -t upload && pio device monitor
```

### Build Only (No Upload)
```bash
pio run
```

### Monitor Serial Output
```bash
pio device monitor
```

---

## Common Commands

### Clean Build
```bash
pio run -t clean
```

### List All Environments
```bash
pio project config
```

### Update Libraries
```bash
pio pkg update
```

### Check Dependencies
```bash
pio pkg list
```

### Exit Serial Monitor
```
Ctrl + C
```

---

## Testing Workflow (Recommended Order)

### Phase 1: Individual Sensor Tests
1. **Test DS18B20 first** (easiest - digital sensor)
   ```bash
   pio run -e test_ds18b20 -t upload && pio device monitor
   ```
   - Verify 4.7kΩ pull-up resistor is installed
   - Check sensor is detected on 1-Wire bus

2. **Test TDS Sensor** (simplest analog - 0-2.3V output)
   ```bash
   pio run -e test_tds -t upload && pio device monitor
   ```
   - Safe voltage range for ESP32 ADC

3. **Test Turbidity Sensor**
   ```bash
   pio run -e test_turbidity -t upload && pio device monitor
   ```
   - Note: Outputs 0-4.5V, readings above 3.3V will max out

4. **Test pH Sensor last** (requires calibration)
   ```bash
   pio run -e test_ph -t upload && pio device monitor
   ```
   - MUST calibrate with buffer solutions

### Phase 2: Calibration
- Record calibration values from test outputs
- Update `include/config.h` with actual calibration data
- Re-run tests to verify accuracy

### Phase 3: Integration
- Build main system with all sensors
- Test MQTT data transmission
- Verify alert thresholds

---

## Pin Summary

| Sensor | Pin | ESP32 GPIO | Voltage |
|--------|-----|------------|---------|
| pH Sensor | AOUT | GPIO34 | 0-5V* |
| TDS Sensor | AOUT | GPIO35 | 0-2.3V |
| Turbidity | AOUT | GPIO32 | 0-4.5V* |
| DS18B20 | DATA | GPIO4 | Digital (1-Wire) |

*Note: ESP32 ADC max is 3.3V - higher voltages will max out readings

**All sensors need VCC (power) and GND (ground)!**

---

## Troubleshooting

### Sensor Not Detected
```bash
# Check pin configuration
cat include/config.h | grep PIN

# Verify wiring
cat docs/reference/WIRING_DIAGRAM.md
```

### Compilation Errors
```bash
# Clean and rebuild
pio run -t clean
pio run
```

### Upload Failed
```bash
# Check connected port
pio device list

# Try holding BOOT button while uploading
```

### DS18B20 Not Found
- Check 4.7kΩ pull-up resistor between DATA and VCC
- Verify GPIO4 connection
- Test with multimeter: DATA pin should read ~3.3V

### ADC Readings Maxed Out (4095)
- Sensor voltage exceeds 3.3V
- Use voltage divider circuit (see WIRING_DIAGRAM.md)
- Or accept limited measurement range

---

## Configuration Files

### Main Configuration
```bash
nano include/config.h
```

### PlatformIO Settings
```bash
nano platformio.ini
```

### Wiring Reference
```bash
cat docs/reference/WIRING_DIAGRAM.md
```

---

## WiFi & MQTT Configuration

### Update WiFi Credentials
Edit `include/config.h`:
```cpp
#define WIFI_SSID "YourWiFiName"
#define WIFI_PASSWORD "YourPassword"
```

### MQTT Broker (HiveMQ Public)
```cpp
#define MQTT_BROKER "broker.hivemq.com"
#define MQTT_PORT 1883
```

### MQTT Topics
- `waterquality/sensors` - All sensor data (time-series)
- `waterquality/alerts` - Safety alerts (pH, TDS, turbidity, temp)
- `waterquality/status` - Device online/offline

---

## Serial Monitor Settings
- **Baud Rate:** 115200
- **Line Ending:** Both NL & CR
- **Filter:** None

---

## Next Steps After Testing

1. ✓ Test each sensor individually
2. ✓ Record calibration values
3. Update config.h with calibration data
4. Test all sensors together (main program)
5. Add WiFi/MQTT connectivity
6. Implement alert system
7. Create data visualization dashboard

---

## Team Members
- Ajanthan S (IT22316172)
- Kabisek S (IT22026620)
- Ekanayake S D S (IT22026484)
- Navashanthan T (IT22274984)
