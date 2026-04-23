#ifndef CONFIG_H
#define CONFIG_H

// ============================================================================
// SMART WATER QUALITY MONITORING SYSTEM - CONFIGURATION
// ============================================================================
// Project: Water Quality Monitoring & Safety Alert System
// Team: IT4021 Group Assignment
// Sensors: pH, TDS, Turbidity, DS18B20 Temperature
// ============================================================================

// FIRMWARE VERSION
#define FIRMWARE_VERSION "1.0.0"

// ============================================================================
// DEBUG SETTINGS
// ============================================================================
#define DEBUG_MODE 1
#define SERIAL_BAUD_RATE 115200

#if DEBUG_MODE
  #define DEBUG_PRINT(x) Serial.print(x)
  #define DEBUG_PRINTLN(x) Serial.println(x)
  #define DEBUG_PRINTF(...) Serial.printf(__VA_ARGS__)
#else
  #define DEBUG_PRINT(x)
  #define DEBUG_PRINTLN(x)
  #define DEBUG_PRINTF(...)
#endif

// ============================================================================
// GPIO PIN ASSIGNMENTS
// ============================================================================
// Analog Sensors (ADC1 pins for WiFi compatibility)
#define PH_SENSOR_PIN 33        // GPIO33 (ADC1_CH5)
#define TDS_SENSOR_PIN 35       // GPIO35 (ADC1_CH7)
#define TURBIDITY_SENSOR_PIN 32 // GPIO32 (ADC1_CH4)

// Digital Sensors
#define DS18B20_PIN 16          // GPIO16 (1-Wire for temperature sensor)

// ============================================================================
// ADC CONFIGURATION
// ============================================================================
#define ADC_RESOLUTION 12       // ESP32 ADC resolution (12-bit = 0-4095)
#define ADC_MAX_VALUE 4095      // Maximum ADC reading
#define ADC_VREF 3.3            // ESP32 reference voltage

// ============================================================================
// pH SENSOR CALIBRATION (MD0415)
// ============================================================================
// Specifications:
// - Detection Range: 0-14 pH
// - Output: Analog voltage (5V power)
// - Response Time: ≤5s, Stability: ≤60s
// - Temperature Range: 0-80°C (sensor), 0-60°C (probe)

// Calibration points (measure these with buffer solutions)
#define PH_NEUTRAL_VOLTAGE 2.5  // Voltage at pH 7.0 (calibrate with buffer)
#define PH_ACID_VOLTAGE 3.0     // Voltage at pH 4.0 (calibrate with buffer)

// Safe pH range for drinking water
#define PH_MIN_SAFE 6.5
#define PH_MAX_SAFE 8.5

// Alert thresholds
#define PH_CRITICAL_LOW 6.0
#define PH_CRITICAL_HIGH 9.0

// ============================================================================
// TDS SENSOR CALIBRATION (Analog TDS Sensor)
// ============================================================================
// Specifications:
// - Measurement Range: 0-1000 ppm
// - Output: 0-2.3V analog signal
// - Accuracy: ±10% F.S. at 25°C
// - Max Temperature: 55°C
// - Working Current: 3-6mA

// Calibration coefficient (measure with known TDS solution)
// Updated: Was 0.5 (giving 8 ppm), increased to 7.5 for tap water range (100-300 ppm)
#define TDS_CALIBRATION_FACTOR 7.5  // Adjust based on calibration with known TDS solution

// Safe TDS range for drinking water (WHO guidelines)
#define TDS_MIN_SAFE 50       // ppm
#define TDS_MAX_SAFE 300      // ppm (up to 600 acceptable)

// Alert thresholds
#define TDS_CRITICAL_LOW 30   // Too pure (no minerals)
#define TDS_CRITICAL_HIGH 500 // Too high (contamination risk)

// ============================================================================
// TURBIDITY SENSOR CALIBRATION (MD0591)
// ============================================================================
// Specifications:
// - Output: 0-4.5V analog
// - Response Time: <500ms
// - Operating Current: 30mA max
// - Operating Temp: -30 to 80°C

// Voltage mapping (clear water = high voltage, turbid = low voltage)
#define TURBIDITY_CLEAR_VOLTAGE 2.3   // Voltage for clear water (CALIBRATED)
#define TURBIDITY_TURBID_VOLTAGE 1.5  // Voltage for very turbid water

// Safe turbidity range (NTU - Nephelometric Turbidity Units)
#define TURBIDITY_MAX_SAFE 5.0        // NTU (WHO guideline for drinking water)

// Alert thresholds
#define TURBIDITY_CRITICAL 10.0       // NTU (highly turbid)

// ============================================================================
// DS18B20 TEMPERATURE SENSOR
// ============================================================================
// Specifications:
// - Protocol: 1-Wire digital
// - Range: -55°C to +125°C
// - Accuracy: ±0.5°C (-10°C to +85°C)
// - Resolution: 9-12 bit configurable

#define TEMP_SENSOR_RESOLUTION 12     // 12-bit resolution (0.0625°C)

// Safe temperature range for water quality monitoring
#define TEMP_MIN_SAFE 10.0    // °C
#define TEMP_MAX_SAFE 30.0    // °C

// Alert thresholds
#define TEMP_CRITICAL_LOW 5.0   // °C (near freezing)
#define TEMP_CRITICAL_HIGH 40.0 // °C (too warm)

// ============================================================================
// SENSOR READING INTERVALS (milliseconds)
// ============================================================================
#define PH_READING_INTERVAL 5000        // 5 seconds
#define TDS_READING_INTERVAL 5000       // 5 seconds
#define TURBIDITY_READING_INTERVAL 5000 // 5 seconds
#define TEMP_READING_INTERVAL 10000     // 10 seconds (1-Wire is slower)

#define MQTT_PUBLISH_INTERVAL 15000     // 15 seconds (publish all data)

// ============================================================================
// DATA BUFFERING CONFIGURATION
// ============================================================================
#define ENABLE_DATA_BUFFERING 1
#define SENSOR_BUFFER_SIZE 10           // Store 10 readings per sensor

// Data transmission mode
#define SEND_RAW_DATA 1                 // 0 = analyzed data, 1 = raw ADC values

// ============================================================================
// WIFI CONFIGURATION
// ============================================================================
#define WIFI_SSID "iPhone"
#define WIFI_PASSWORD "11111111"
#define WIFI_CONNECT_TIMEOUT 20000      // 20 seconds

// ============================================================================
// MQTT CONFIGURATION
// ============================================================================
#define MQTT_BROKER "35.156.59.252" // IP for broker.hivemq.com to bypass DNS errors
#define MQTT_PORT 1883
#define MQTT_CLIENT_ID "WaterQualityMonitor_ESP32"
#define MQTT_USERNAME ""                // Leave empty for public broker
#define MQTT_PASSWORD ""

// MQTT Topics
#define MQTT_TOPIC_SENSORS "waterquality/sensors"    // All sensor data
#define MQTT_TOPIC_ALERTS "waterquality/alerts"      // Safety alerts
#define MQTT_TOPIC_STATUS "waterquality/status"      // Device status

// MQTT Settings
#define MQTT_KEEPALIVE_INTERVAL 60      // seconds
#define MQTT_QOS 1                      // Quality of Service (0, 1, or 2)
#define MQTT_RETAIN false               // Retain messages
#define MQTT_BUFFER_SIZE 2048           // MQTT message buffer size

// ============================================================================
// NTP TIME SYNCHRONIZATION
// ============================================================================
#define NTP_SERVER "216.239.35.0"       // IP for time.google.com to bypass DNS errors
#define NTP_SERVER_BACKUP "216.239.35.4" // Backup IP for time.google.com
#define GMT_OFFSET_SEC 19800            // Sri Lanka UTC+5:30 (5.5 * 3600)
#define DAYLIGHT_OFFSET_SEC 0           // No daylight saving in Sri Lanka

// ============================================================================
// SAMPLING CONFIGURATION
// ============================================================================
#define ADC_SAMPLES 10                  // Number of samples to average
#define ADC_SAMPLE_DELAY 10             // Delay between samples (ms)

#endif // CONFIG_H
