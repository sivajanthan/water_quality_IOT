#include <Arduino.h>
#include "../include/config.h"

// Global variables
unsigned long lastReadTime = 0;
int sampleCount = 0;

void setup() {
  Serial.begin(SERIAL_BAUD_RATE);
  delay(1000);
  
  Serial.println("\n================================");
  Serial.println("pH SENSOR TEST PROGRAM");
  Serial.println("================================");
  Serial.println("Sensor: MD0415 pH Sensor with BNC Probe");
  Serial.println("Range: 0-14 pH");
  Serial.println("Output: Analog voltage (0-5V)");
  Serial.println("Pin: GPIO34 (ADC1_CH6)");
  Serial.println("================================\n");
  
  pinMode(PH_SENSOR_PIN, INPUT);
  
  Serial.println("IMPORTANT CALIBRATION STEPS:");
  Serial.println("1. Rinse pH probe with distilled water");
  Serial.println("2. Test with pH 7.0 buffer (neutral)");
  Serial.println("3. Record voltage at pH 7.0");
  Serial.println("4. Test with pH 4.0 buffer (acidic)");
  Serial.println("5. Record voltage at pH 4.0");
  Serial.println("6. Update calibration values in config.h\n");
  Serial.println("WARNING: ESP32 ADC max is 3.3V");
  Serial.println("         Sensor outputs 0-5V");
  Serial.println("         Readings above 3.3V will max out\n");
  Serial.println("Starting readings in 3 seconds...\n");
  delay(3000);
}

void loop() {
  if (millis() - lastReadTime >= PH_READING_INTERVAL) {
    lastReadTime = millis();
    sampleCount++;
    
    // Read raw ADC value
    int rawADC = analogRead(PH_SENSOR_PIN);
    
    // Calculate average over multiple samples for stability
    long adcSum = 0;
    for (int i = 0; i < ADC_SAMPLES; i++) {
      adcSum += analogRead(PH_SENSOR_PIN);
      delay(ADC_SAMPLE_DELAY);
    }
    int avgADC = adcSum / ADC_SAMPLES;
    
    // Convert ADC to voltage
    float voltage = (avgADC / (float)ADC_MAX_VALUE) * ADC_VREF;
    
    // Calculate pH value (linear approximation - REQUIRES CALIBRATION)
    // This is a placeholder formula - update after calibration
    float phValue = 7.0 + ((PH_NEUTRAL_VOLTAGE - voltage) / 0.18);
    
    // Determine status
    String status;
    if (phValue < PH_CRITICAL_LOW) {
      status = "CRITICAL LOW";
    } else if (phValue < PH_MIN_SAFE) {
      status = "LOW";
    } else if (phValue <= PH_MAX_SAFE) {
      status = "SAFE";
    } else if (phValue <= PH_CRITICAL_HIGH) {
      status = "HIGH";
    } else {
      status = "CRITICAL HIGH";
    }
    
    // Display results
    Serial.println("─────────────────────────────────");
    Serial.printf("Sample #%d\n", sampleCount);
    Serial.println("─────────────────────────────────");
    Serial.printf("Raw ADC:        %d / %d\n", avgADC, ADC_MAX_VALUE);
    Serial.printf("Voltage:        %.3f V\n", voltage);
    Serial.printf("pH Value:       %.2f\n", phValue);
    Serial.printf("Status:         %s\n", status.c_str());
    
    if (avgADC >= ADC_MAX_VALUE - 10) {
      Serial.println("\n⚠️  WARNING: ADC maxed out!");
      Serial.println("    Sensor voltage exceeds 3.3V");
      Serial.println("    Consider voltage divider");
    }
    
    Serial.println("─────────────────────────────────");
    Serial.println("Safe Range: pH 6.5 - 8.5");
    Serial.printf("Current: %s\n", 
                  (phValue >= PH_MIN_SAFE && phValue <= PH_MAX_SAFE) ? "✓ SAFE" : "✗ OUT OF RANGE");
    Serial.println("─────────────────────────────────\n");
  }
}
