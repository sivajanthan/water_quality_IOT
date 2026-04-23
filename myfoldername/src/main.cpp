// ============================================================================
// SMART WATER QUALITY MONITORING SYSTEM - MAIN PROGRAM
// ============================================================================
// Project: Water Quality Monitoring & Safety Alert System
// Team: IT4021 Group Assignment - Ajanthan S, Kabisek S, Ekanayake S D S, Navashanthan T
// Sensors: pH (MD0415), TDS (Analog), Turbidity (MD0591), DS18B20 Temperature
// Communication: MQTT via HiveMQ Public Broker
// ============================================================================

#include <Arduino.h>
#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <time.h>
#include "config.h"

// ============================================================================
// GLOBAL OBJECTS
// ============================================================================
WiFiClient wifiClient;
PubSubClient mqttClient(wifiClient);

// DS18B20 Temperature Sensor Setup
OneWire oneWire(DS18B20_PIN);
DallasTemperature tempSensor(&oneWire);

// ============================================================================
// SENSOR DATA STRUCTURE
// ============================================================================
struct SensorData {
    float ph;
    float tds;
    float turbidity;
    float temperature;
    unsigned long timestamp;
    bool phValid;
    bool tdsValid;
    bool turbidityValid;
    bool tempValid;
};

// Current sensor readings
SensorData currentReading;

// Data buffering
#if ENABLE_DATA_BUFFERING
SensorData dataBuffer[SENSOR_BUFFER_SIZE];
int bufferIndex = 0;
#endif

// ============================================================================
// TIMING VARIABLES
// ============================================================================
unsigned long lastPhReading = 0;
unsigned long lastTdsReading = 0;
unsigned long lastTurbidityReading = 0;
unsigned long lastTempReading = 0;
unsigned long lastMqttPublish = 0;
unsigned long lastWifiCheck = 0;

// ============================================================================
// ALERT FLAGS
// ============================================================================
bool phAlert = false;
bool tdsAlert = false;
bool turbidityAlert = false;
bool tempAlert = false;

// ============================================================================
// FUNCTION DECLARATIONS
// ============================================================================
void setupWiFi();
void setupMQTT();
void reconnectWiFi();
void reconnectMQTT();
void setupNTP();
void setupSensors();

float readPH();
float readTDS(float temperature);
float readTurbidity();
float readTemperature();

void publishSensorData();
void publishAlert(const char* sensor, const char* message, float value);
void checkAlerts();

String getTimestamp();
float getAverageADC(int pin, int samples);

// ============================================================================
// SETUP
// ============================================================================
void setup() {
    Serial.begin(SERIAL_BAUD_RATE);
    delay(1000);
    
    DEBUG_PRINTLN("\n\n================================================");
    DEBUG_PRINTLN("SMART WATER QUALITY MONITORING SYSTEM");
    DEBUG_PRINTLN("================================================");
    DEBUG_PRINTF("Firmware Version: %s\n", FIRMWARE_VERSION);
    DEBUG_PRINTLN("Team: Ajanthan S, Kabisek S, Ekanayake S D S, Navashanthan T");
    DEBUG_PRINTLN("================================================\n");

    // Initialize sensors
    DEBUG_PRINTLN("[SETUP] Initializing sensors...");
    setupSensors();
    
    // Connect to WiFi
    DEBUG_PRINTLN("[SETUP] Connecting to WiFi...");
    setupWiFi();
    
    // Setup NTP time synchronization
    DEBUG_PRINTLN("[SETUP] Synchronizing time...");
    setupNTP();
    
    // Connect to MQTT broker
    DEBUG_PRINTLN("[SETUP] Connecting to MQTT broker...");
    setupMQTT();
    
    DEBUG_PRINTLN("\n[SETUP] System ready!");
    DEBUG_PRINTLN("================================================\n");
    
    // Initialize sensor readings
    currentReading.phValid = false;
    currentReading.tdsValid = false;
    currentReading.turbidityValid = false;
    currentReading.tempValid = false;
}

// ============================================================================
// MAIN LOOP
// ============================================================================
void loop() {
    unsigned long currentMillis = millis();
    
    // Maintain WiFi connection
    if (WiFi.status() != WL_CONNECTED) {
        reconnectWiFi();
    }
    
    // Maintain MQTT connection
    if (!mqttClient.connected()) {
        reconnectMQTT();
    }
    mqttClient.loop();
    
    // Read Temperature (needed for TDS compensation)
    if (currentMillis - lastTempReading >= TEMP_READING_INTERVAL) {
        lastTempReading = currentMillis;
        currentReading.temperature = readTemperature();
        currentReading.tempValid = !isnan(currentReading.temperature);
    }
    
    // Read pH
    if (currentMillis - lastPhReading >= PH_READING_INTERVAL) {
        lastPhReading = currentMillis;
        currentReading.ph = readPH();
        currentReading.phValid = !isnan(currentReading.ph);
    }
    
    // Read TDS (with temperature compensation)
    if (currentMillis - lastTdsReading >= TDS_READING_INTERVAL) {
        lastTdsReading = currentMillis;
        float tempForTDS = currentReading.tempValid ? currentReading.temperature : 25.0;
        currentReading.tds = readTDS(tempForTDS);
        currentReading.tdsValid = !isnan(currentReading.tds);
    }
    
    // Read Turbidity
    if (currentMillis - lastTurbidityReading >= TURBIDITY_READING_INTERVAL) {
        lastTurbidityReading = currentMillis;
        currentReading.turbidity = readTurbidity();
        currentReading.turbidityValid = !isnan(currentReading.turbidity);
    }
    
    // Check for alerts
    checkAlerts();
    
    // Publish data to MQTT
    if (currentMillis - lastMqttPublish >= MQTT_PUBLISH_INTERVAL) {
        lastMqttPublish = currentMillis;
        currentReading.timestamp = millis();
        
        #if ENABLE_DATA_BUFFERING
        // Store in buffer
        dataBuffer[bufferIndex] = currentReading;
        bufferIndex = (bufferIndex + 1) % SENSOR_BUFFER_SIZE;
        #endif
        
        publishSensorData();
    }
}

// ============================================================================
// SENSOR SETUP
// ============================================================================
void setupSensors() {
    // Configure ADC
    analogReadResolution(ADC_RESOLUTION);
    analogSetAttenuation(ADC_11db);  // 0-3.3V range
    
    // Initialize DS18B20
    tempSensor.begin();
    int deviceCount = tempSensor.getDeviceCount();
    DEBUG_PRINTF("[SENSORS] DS18B20 devices found: %d\n", deviceCount);
    
    if (deviceCount > 0) {
        tempSensor.setResolution(TEMP_SENSOR_RESOLUTION);
        DEBUG_PRINTLN("[SENSORS] DS18B20 initialized successfully");
    } else {
        DEBUG_PRINTLN("[ERROR] DS18B20 not found on GPIO16!");
    }
    
    DEBUG_PRINTLN("[SENSORS] Analog sensors ready (pH, TDS, Turbidity)");
}

// ============================================================================
// WIFI SETUP & CONNECTION
// ============================================================================
void setupWiFi() {
    WiFi.mode(WIFI_STA);
    WiFi.setSleep(false); // Often fixes connection issues with iPhone hotspots
    
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    
    DEBUG_PRINTF("[WIFI] Connecting to %s", WIFI_SSID);
    
    unsigned long startAttemptTime = millis();
    while (WiFi.status() != WL_CONNECTED && 
           millis() - startAttemptTime < WIFI_CONNECT_TIMEOUT) {
        delay(500);
        DEBUG_PRINT(".");
    }
    
    if (WiFi.status() == WL_CONNECTED) {
        DEBUG_PRINTLN("\n[WIFI] Connected!");
        DEBUG_PRINTF("[WIFI] IP Address: %s\n", WiFi.localIP().toString().c_str());
        DEBUG_PRINTF("[WIFI] Signal Strength: %d dBm\n", WiFi.RSSI());
    } else {
        DEBUG_PRINTLN("\n[ERROR] WiFi connection failed!");
        DEBUG_PRINTLN("[ERROR] Check SSID/Password in config.h");
    }
}

void reconnectWiFi() {
    if (millis() - lastWifiCheck < 5000) return;  // Check every 5 seconds
    lastWifiCheck = millis();
    
    DEBUG_PRINTLN("[WIFI] Connection lost. Reconnecting...");
    WiFi.disconnect();
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    delay(5000);
}

// ============================================================================
// MQTT SETUP & CONNECTION
// ============================================================================
void setupMQTT() {
    mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
    mqttClient.setBufferSize(MQTT_BUFFER_SIZE);
    mqttClient.setKeepAlive(MQTT_KEEPALIVE_INTERVAL);
    
    reconnectMQTT();
}

void reconnectMQTT() {
    int retries = 0;
    while (!mqttClient.connected() && retries < 3) {
        DEBUG_PRINTF("[MQTT] Connecting to %s:%d...\n", MQTT_BROKER, MQTT_PORT);
        
        if (mqttClient.connect(MQTT_CLIENT_ID, MQTT_USERNAME, MQTT_PASSWORD)) {
            DEBUG_PRINTLN("[MQTT] Connected!");
            
            // Publish online status
            StaticJsonDocument<256> statusDoc;
            statusDoc["device"] = MQTT_CLIENT_ID;
            statusDoc["status"] = "online";
            statusDoc["firmware"] = FIRMWARE_VERSION;
            statusDoc["timestamp"] = getTimestamp();
            
            char statusBuffer[256];
            serializeJson(statusDoc, statusBuffer);
            mqttClient.publish(MQTT_TOPIC_STATUS, statusBuffer, MQTT_RETAIN);
            
        } else {
            DEBUG_PRINTF("[ERROR] MQTT connection failed, rc=%d\n", mqttClient.state());
            DEBUG_PRINTLN("[ERROR] Retrying in 5 seconds...");
            delay(5000);
            retries++;
        }
    }
}

// ============================================================================
// NTP TIME SYNCHRONIZATION
// ============================================================================
void setupNTP() {
    configTime(GMT_OFFSET_SEC, DAYLIGHT_OFFSET_SEC, NTP_SERVER, NTP_SERVER_BACKUP);
    
    DEBUG_PRINT("[NTP] Waiting for time sync");
    int retries = 0;
    while (time(nullptr) < 100000 && retries < 20) {
        delay(500);
        DEBUG_PRINT(".");
        retries++;
    }
    
    if (time(nullptr) > 100000) {
        DEBUG_PRINTLN("\n[NTP] Time synchronized!");
        DEBUG_PRINTF("[NTP] Current time: %s", getTimestamp().c_str());
    } else {
        DEBUG_PRINTLN("\n[ERROR] Failed to sync time");
    }
}

String getTimestamp() {
    time_t now = time(nullptr);
    struct tm timeinfo;
    localtime_r(&now, &timeinfo);
    
    char buffer[30];
    strftime(buffer, sizeof(buffer), "%Y-%m-%d %H:%M:%S", &timeinfo);
    return String(buffer);
}

// ============================================================================
// SENSOR READING FUNCTIONS
// ============================================================================

float readPH() {
    float voltage = getAverageADC(PH_SENSOR_PIN, ADC_SAMPLES) * (ADC_VREF / ADC_MAX_VALUE);
    
    // Account for voltage divider (10k/20k = 1/3 divider, so actual voltage is 3x)
    // But we keep it as-is since calibration points are measured after divider
    
    // Linear interpolation between calibration points
    // pH 7.0 @ 2.5V, pH 4.0 @ 3.0V (slope = -3/0.5 = -6)
    float ph = 7.0 - ((voltage - PH_NEUTRAL_VOLTAGE) / (PH_ACID_VOLTAGE - PH_NEUTRAL_VOLTAGE)) * 3.0;
    
    DEBUG_PRINTF("[pH] Voltage: %.3fV, pH: %.2f\n", voltage, ph);
    return ph;
}

float readTDS(float temperature) {
    float voltage = getAverageADC(TDS_SENSOR_PIN, ADC_SAMPLES) * (ADC_VREF / ADC_MAX_VALUE);
    
    // Temperature compensation (standard factor: 2%/°C)
    float compensationCoefficient = 1.0 + 0.02 * (temperature - 25.0);
    float compensatedVoltage = voltage / compensationCoefficient;
    
    // TDS calculation (from datasheet formula)
    float tdsValue = (compensatedVoltage * TDS_CALIBRATION_FACTOR * 1000.0) / 2.0;
    
    DEBUG_PRINTF("[TDS] Voltage: %.3fV (%.3fV compensated), Temp: %.1f°C, TDS: %.0f ppm\n", 
                 voltage, compensatedVoltage, temperature, tdsValue);
    return tdsValue;
}

float readTurbidity() {
    float voltage = getAverageADC(TURBIDITY_SENSOR_PIN, ADC_SAMPLES) * (ADC_VREF / ADC_MAX_VALUE);
    
    // Convert voltage to NTU (higher voltage = clearer water)
    // Linear mapping: CLEAR_VOLTAGE -> 0 NTU, TURBID_VOLTAGE -> 100 NTU
    float ntu = 0.0;
    if (voltage >= TURBIDITY_CLEAR_VOLTAGE) {
        ntu = 0.0;
    } else if (voltage <= TURBIDITY_TURBID_VOLTAGE) {
        ntu = 100.0;
    } else {
        ntu = 100.0 * (TURBIDITY_CLEAR_VOLTAGE - voltage) / 
              (TURBIDITY_CLEAR_VOLTAGE - TURBIDITY_TURBID_VOLTAGE);
    }
    
    DEBUG_PRINTF("[TURBIDITY] Voltage: %.3fV, NTU: %.2f\n", voltage, ntu);
    return ntu;
}

float readTemperature() {
    tempSensor.requestTemperatures();
    float temp = tempSensor.getTempCByIndex(0);
    
    if (temp == DEVICE_DISCONNECTED_C) {
        DEBUG_PRINTLN("[ERROR] DS18B20 read failed!");
        return NAN;
    }
    
    DEBUG_PRINTF("[TEMP] Temperature: %.2f°C\n", temp);
    return temp;
}

float getAverageADC(int pin, int samples) {
    long sum = 0;
    for (int i = 0; i < samples; i++) {
        sum += analogRead(pin);
        delay(ADC_SAMPLE_DELAY);
    }
    return (float)sum / samples;
}

// ============================================================================
// ALERT CHECKING
// ============================================================================
void checkAlerts() {
    // pH alerts
    if (currentReading.phValid) {
        bool newPhAlert = (currentReading.ph < PH_CRITICAL_LOW || 
                          currentReading.ph > PH_CRITICAL_HIGH);
        if (newPhAlert && !phAlert) {
            publishAlert("pH", "Critical pH level detected", currentReading.ph);
        }
        phAlert = newPhAlert;
    }
    
    // TDS alerts
    if (currentReading.tdsValid) {
        bool newTdsAlert = (currentReading.tds < TDS_CRITICAL_LOW || 
                           currentReading.tds > TDS_CRITICAL_HIGH);
        if (newTdsAlert && !tdsAlert) {
            publishAlert("TDS", "Critical TDS level detected", currentReading.tds);
        }
        tdsAlert = newTdsAlert;
    }
    
    // Turbidity alerts
    if (currentReading.turbidityValid) {
        bool newTurbidityAlert = (currentReading.turbidity > TURBIDITY_CRITICAL);
        if (newTurbidityAlert && !turbidityAlert) {
            publishAlert("Turbidity", "High turbidity detected", currentReading.turbidity);
        }
        turbidityAlert = newTurbidityAlert;
    }
    
    // Temperature alerts
    if (currentReading.tempValid) {
        bool newTempAlert = (currentReading.temperature < TEMP_CRITICAL_LOW || 
                            currentReading.temperature > TEMP_CRITICAL_HIGH);
        if (newTempAlert && !tempAlert) {
            publishAlert("Temperature", "Critical temperature detected", currentReading.temperature);
        }
        tempAlert = newTempAlert;
    }
}

// ============================================================================
// MQTT PUBLISHING
// ============================================================================
void publishSensorData() {
    if (!mqttClient.connected()) return;
    
    // Create JSON document
    StaticJsonDocument<1024> doc;
    
    doc["device_id"] = MQTT_CLIENT_ID;
    doc["timestamp"] = getTimestamp();
    doc["uptime_ms"] = millis();
    
    // Sensor data
    JsonObject sensors = doc.createNestedObject("sensors");
    
    if (currentReading.phValid) {
        sensors["ph"]["value"] = currentReading.ph;
        sensors["ph"]["unit"] = "pH";
        sensors["ph"]["safe"] = (currentReading.ph >= PH_MIN_SAFE && 
                                currentReading.ph <= PH_MAX_SAFE);
    }
    
    if (currentReading.tdsValid) {
        sensors["tds"]["value"] = currentReading.tds;
        sensors["tds"]["unit"] = "ppm";
        sensors["tds"]["safe"] = (currentReading.tds >= TDS_MIN_SAFE && 
                                 currentReading.tds <= TDS_MAX_SAFE);
    }
    
    if (currentReading.turbidityValid) {
        sensors["turbidity"]["value"] = currentReading.turbidity;
        sensors["turbidity"]["unit"] = "NTU";
        sensors["turbidity"]["safe"] = (currentReading.turbidity <= TURBIDITY_MAX_SAFE);
    }
    
    if (currentReading.tempValid) {
        sensors["temperature"]["value"] = currentReading.temperature;
        sensors["temperature"]["unit"] = "C";
        sensors["temperature"]["safe"] = (currentReading.temperature >= TEMP_MIN_SAFE && 
                                         currentReading.temperature <= TEMP_MAX_SAFE);
    }
    
    // Overall water quality status
    bool allSafe = true;
    if (currentReading.phValid) allSafe = allSafe && sensors["ph"]["safe"].as<bool>();
    if (currentReading.tdsValid) allSafe = allSafe && sensors["tds"]["safe"].as<bool>();
    if (currentReading.turbidityValid) allSafe = allSafe && sensors["turbidity"]["safe"].as<bool>();
    if (currentReading.tempValid) allSafe = allSafe && sensors["temperature"]["safe"].as<bool>();
    
    doc["water_quality"] = allSafe ? "SAFE" : "UNSAFE";
    
    // Serialize and publish
    char buffer[1024];
    size_t len = serializeJson(doc, buffer);
    
    if (mqttClient.publish(MQTT_TOPIC_SENSORS, buffer, MQTT_RETAIN)) {
        DEBUG_PRINTLN("\n[MQTT] Published sensor data:");
        DEBUG_PRINTLN(buffer);
        DEBUG_PRINTLN();
    } else {
        DEBUG_PRINTLN("[ERROR] Failed to publish sensor data");
    }
}

void publishAlert(const char* sensor, const char* message, float value) {
    if (!mqttClient.connected()) return;
    
    StaticJsonDocument<512> doc;
    doc["device_id"] = MQTT_CLIENT_ID;
    doc["timestamp"] = getTimestamp();
    doc["alert_type"] = "CRITICAL";
    doc["sensor"] = sensor;
    doc["message"] = message;
    doc["value"] = value;
    
    char buffer[512];
    serializeJson(doc, buffer);
    
    mqttClient.publish(MQTT_TOPIC_ALERTS, buffer, MQTT_RETAIN);
    
    DEBUG_PRINTLN("\n[ALERT] Published:");
    DEBUG_PRINTLN(buffer);
    DEBUG_PRINTLN();
}
