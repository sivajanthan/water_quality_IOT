#include <Arduino.h>
#include "../include/config.h"

// Global variables
unsigned long lastReadTime = 0;
int sampleCount = 0;

// Temperature compensation (default 25°C if no temp sensor)
float compensationTemperature = 25.0;

void setup() {
  Serial.begin(SERIAL_BAUD_RATE);
  delay(1000);
  
  Serial.println("\n================================");
  Serial.println("TDS SENSOR TEST PROGRAM");
  Serial.println("================================");
  Serial.println("Sensor: Analog TDS Water Conductivity Sensor");
  Serial.println("Range: 0-1000 ppm");
  Serial.println("Output: 0-2.3V analog");
  Serial.println("Pin: GPIO35 (ADC1_CH7)");
  Serial.println("================================\n");
  
  pinMode(TDS_SENSOR_PIN, INPUT);
  
  Serial.println("CALIBRATION STEPS:");
  Serial.println("1. Prepare known TDS solution (e.g., 342 ppm)");
  Serial.println("2. Immerse TDS probe fully in solution");
  Serial.println("3. Wait for reading to stabilize");
  Serial.println("4. Calculate: TDS_CALIBRATION_FACTOR = actual_ppm / measured_ppm");
  Serial.println("5. Update factor in config.h\n");
  Serial.println("NOTES:");
  Serial.println("- Do NOT use probe above 55°C");
  Serial.println("- Keep probe away from container edges");
  Serial.println("- Only probe is waterproof, NOT connector\n");
  Serial.println("Starting readings in 3 seconds...\n");
  delay(3000);
}

void loop() {
  if (millis() - lastReadTime >= TDS_READING_INTERVAL) {
    lastReadTime = millis();
    sampleCount++;
    
    // Read raw ADC value with averaging
    long adcSum = 0;
    for (int i = 0; i < ADC_SAMPLES; i++) {
      adcSum += analogRead(TDS_SENSOR_PIN);
      delay(ADC_SAMPLE_DELAY);
    }
    int avgADC = adcSum / ADC_SAMPLES;
    
    // Convert ADC to voltage
    float voltage = (avgADC / (float)ADC_MAX_VALUE) * ADC_VREF;
    
    // Calculate TDS value (ppm)
    // Formula: TDS (ppm) = (voltage * calibration_factor) / 2.0
    // Temperature compensation: TDS_comp = TDS_25C / (1 + 0.02 * (T - 25))
    float tdsValue = (voltage * TDS_CALIBRATION_FACTOR * 1000.0) / 2.0;
    
    // Apply temperature compensation
    float temperatureCoefficient = 1.0 + 0.02 * (compensationTemperature - 25.0);
    float compensatedTDS = tdsValue / temperatureCoefficient;
    
    // Determine water quality status
    String status;
    if (compensatedTDS < TDS_CRITICAL_LOW) {
      status = "TOO PURE (no minerals)";
    } else if (compensatedTDS < TDS_MIN_SAFE) {
      status = "LOW (poor minerals)";
    } else if (compensatedTDS <= TDS_MAX_SAFE) {
      status = "SAFE (good quality)";
    } else if (compensatedTDS <= TDS_CRITICAL_HIGH) {
      status = "HIGH (acceptable)";
    } else {
      status = "CRITICAL (contaminated)";
    }
    
    // Display results
    Serial.println("─────────────────────────────────");
    Serial.printf("Sample #%d\n", sampleCount);
    Serial.println("─────────────────────────────────");
    Serial.printf("Raw ADC:        %d / %d\n", avgADC, ADC_MAX_VALUE);
    Serial.printf("Voltage:        %.3f V\n", voltage);
    Serial.printf("TDS (raw):      %.1f ppm\n", tdsValue);
    Serial.printf("TDS (comp):     %.1f ppm @ %.1f°C\n", compensatedTDS, compensationTemperature);
    Serial.printf("Status:         %s\n", status.c_str());
    Serial.println("─────────────────────────────────");
    Serial.println("Safe Range: 50-300 ppm");
    Serial.println("WHO Acceptable: up to 600 ppm");
    Serial.printf("Current: %s\n", 
                  (compensatedTDS >= TDS_MIN_SAFE && compensatedTDS <= TDS_MAX_SAFE) ? "✓ SAFE" : "✗ OUT OF RANGE");
    Serial.println("─────────────────────────────────");
    Serial.println("TDS Reference:");
    Serial.println("  0-50:   Too pure, lacks minerals");
    Serial.println("  50-300: Excellent (ideal for drinking)");
    Serial.println("  300-600: Good (acceptable)");
    Serial.println("  600-900: Fair (not ideal)");
    Serial.println("  900-1200: Poor (not recommended)");
    Serial.println("  >1200:  Unacceptable");
    Serial.println("─────────────────────────────────\n");
  }
}
