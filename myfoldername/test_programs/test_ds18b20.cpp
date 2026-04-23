#include <Arduino.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include "../include/config.h"

// Setup OneWire and DallasTemperature
OneWire oneWire(DS18B20_PIN);
DallasTemperature sensors(&oneWire);

// Global variables
unsigned long lastReadTime = 0;
int sampleCount = 0;
DeviceAddress sensorAddress;

void setup() {
  Serial.begin(SERIAL_BAUD_RATE);
  delay(1000);
  
  Serial.println("\n================================");
  Serial.println("DS18B20 TEMPERATURE SENSOR TEST");
  Serial.println("================================");
  Serial.println("Sensor: DS18B20 Waterproof Temperature");
  Serial.println("Range: -55°C to +125°C");
  Serial.println("Accuracy: ±0.5°C (-10°C to +85°C)");
  Serial.println("Protocol: 1-Wire digital");
  Serial.println("Pin: GPIO4");
  Serial.println("================================\n");
  
  Serial.println("WIRING CHECK:");
  Serial.println("  Red (VCC)    → 3.3V or 5V");
  Serial.println("  Black (GND)  → GND");
  Serial.println("  Yellow (DATA)→ GPIO4");
  Serial.println("  Pull-up: 4.7kΩ between DATA and VCC");
  Serial.println("================================\n");
  
  // Initialize sensor
  Serial.println("Initializing DS18B20 sensor...");
  sensors.begin();
  
  // Check if sensor is detected
  int deviceCount = sensors.getDeviceCount();
  Serial.printf("Found %d device(s) on 1-Wire bus\n\n", deviceCount);
  
  if (deviceCount == 0) {
    Serial.println("❌ ERROR: No DS18B20 sensors detected!");
    Serial.println("\nTroubleshooting:");
    Serial.println("1. Check wiring connections");
    Serial.println("2. Verify 4.7kΩ pull-up resistor is installed");
    Serial.println("3. Check sensor is not damaged");
    Serial.println("4. Try different GPIO pin");
    Serial.println("5. Measure voltage on DATA pin (should be ~3.3V)");
    Serial.println("\nProgram halted. Fix wiring and reset ESP32.\n");
    while (1) {
      delay(1000);  // Halt
    }
  }
  
  // Get sensor address
  if (sensors.getAddress(sensorAddress, 0)) {
    Serial.print("Sensor Address: ");
    for (uint8_t i = 0; i < 8; i++) {
      if (sensorAddress[i] < 16) Serial.print("0");
      Serial.print(sensorAddress[i], HEX);
      if (i < 7) Serial.print(":");
    }
    Serial.println();
  }
  
  // Set resolution (9, 10, 11, or 12 bits)
  sensors.setResolution(sensorAddress, TEMP_SENSOR_RESOLUTION);
  Serial.printf("Resolution set to %d-bit\n", TEMP_SENSOR_RESOLUTION);
  
  // Check if sensor is parasite powered
  if (sensors.isParasitePowerMode()) {
    Serial.println("Power Mode: Parasite");
  } else {
    Serial.println("Power Mode: External");
  }
  
  Serial.println("\n✓ Sensor initialized successfully!");
  Serial.println("\nStarting temperature readings in 3 seconds...\n");
  delay(3000);
}

void loop() {
  if (millis() - lastReadTime >= TEMP_READING_INTERVAL) {
    lastReadTime = millis();
    sampleCount++;
    
    // Request temperature reading
    sensors.requestTemperatures();
    
    // Read temperature in Celsius
    float tempC = sensors.getTempC(sensorAddress);
    
    // Check if reading is valid
    if (tempC == DEVICE_DISCONNECTED_C) {
      Serial.println("❌ ERROR: Sensor disconnected or reading failed!");
      return;
    }
    
    // Convert to Fahrenheit
    float tempF = tempC * 9.0 / 5.0 + 32.0;
    
    // Determine status
    String status;
    if (tempC < TEMP_CRITICAL_LOW) {
      status = "CRITICAL LOW";
    } else if (tempC < TEMP_MIN_SAFE) {
      status = "LOW";
    } else if (tempC <= TEMP_MAX_SAFE) {
      status = "SAFE";
    } else if (tempC <= TEMP_CRITICAL_HIGH) {
      status = "HIGH";
    } else {
      status = "CRITICAL HIGH";
    }
    
    // Display results
    Serial.println("─────────────────────────────────");
    Serial.printf("Sample #%d\n", sampleCount);
    Serial.println("─────────────────────────────────");
    Serial.printf("Temperature:    %.2f °C\n", tempC);
    Serial.printf("                %.2f °F\n", tempF);
    Serial.printf("Status:         %s\n", status.c_str());
    Serial.println("─────────────────────────────────");
    Serial.println("Safe Range: 10-30°C (50-86°F)");
    Serial.printf("Current: %s\n", 
                  (tempC >= TEMP_MIN_SAFE && tempC <= TEMP_MAX_SAFE) ? "✓ SAFE" : "✗ OUT OF RANGE");
    Serial.println("─────────────────────────────────");
    Serial.println("Temperature Reference:");
    Serial.println("  <5°C:    Near freezing, very cold");
    Serial.println("  5-10°C:  Cold water");
    Serial.println("  10-20°C: Cool, comfortable");
    Serial.println("  20-30°C: Warm, ideal for drinking");
    Serial.println("  30-40°C: Hot water");
    Serial.println("  >40°C:   Very hot, unsafe");
    Serial.println("─────────────────────────────────\n");
  }
}
