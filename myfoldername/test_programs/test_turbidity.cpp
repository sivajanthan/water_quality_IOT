#include <Arduino.h>
#include "../include/config.h"

// Global variables
unsigned long lastReadTime = 0;
int sampleCount = 0;

void setup() {
  Serial.begin(SERIAL_BAUD_RATE);
  delay(1000);
  
  Serial.println("\n================================");
  Serial.println("TURBIDITY SENSOR TEST PROGRAM");
  Serial.println("================================");
  Serial.println("Sensor: MD0591 Turbidity Sensor");
  Serial.println("Output: 0-4.5V analog (HIGH=clear, LOW=turbid)");
  Serial.println("Response: <500ms");
  Serial.println("Pin: GPIO32 (ADC1_CH4)");
  Serial.println("================================\n");
  
  pinMode(TURBIDITY_SENSOR_PIN, INPUT);
  
  Serial.println("HOW TURBIDITY SENSOR WORKS:");
  Serial.println("- Uses LED light + photodetector");
  Serial.println("- Clear water = HIGH voltage (more light passes)");
  Serial.println("- Turbid water = LOW voltage (light scattered)\n");
  Serial.println("CALIBRATION STEPS:");
  Serial.println("1. Test with distilled/clean water");
  Serial.println("2. Record voltage (should be ~4.2V)");
  Serial.println("3. Add turbidity (milk, soil, etc.)");
  Serial.println("4. Record voltage at different turbidity levels");
  Serial.println("5. Update voltage thresholds in config.h\n");
  Serial.println("WARNING: ESP32 ADC max is 3.3V");
  Serial.println("         Sensor outputs 0-4.5V");
  Serial.println("         Clear water readings will max out at 3.3V\n");
  Serial.println("Starting readings in 3 seconds...\n");
  delay(3000);
}

void loop() {
  if (millis() - lastReadTime >= TURBIDITY_READING_INTERVAL) {
    lastReadTime = millis();
    sampleCount++;
    
    // Read raw ADC value with averaging
    long adcSum = 0;
    for (int i = 0; i < ADC_SAMPLES; i++) {
      adcSum += analogRead(TURBIDITY_SENSOR_PIN);
      delay(ADC_SAMPLE_DELAY);
    }
    int avgADC = adcSum / ADC_SAMPLES;
    
    // Convert ADC to voltage
    float voltage = (avgADC / (float)ADC_MAX_VALUE) * ADC_VREF;
    
    // Estimate NTU (Nephelometric Turbidity Units)
    // This is a simplified linear mapping - calibrate for accuracy
    // Formula: NTU = (V_clear - V_measured) / sensitivity
    // Assuming: 4.2V = 0 NTU (clear), 2.0V = ~20 NTU (turbid)
    float ntu;
    if (avgADC >= ADC_MAX_VALUE - 10) {
      // ADC maxed out - actual voltage > 3.3V (very clear water)
      ntu = 0.0;
    } else {
      // Map voltage to NTU (inverse relationship)
      ntu = (TURBIDITY_CLEAR_VOLTAGE - voltage) * 9.0;  // Approximate scaling
      if (ntu < 0) ntu = 0;  // Clamp to zero
    }
    
    // Determine water quality status
    String status;
    String quality;
    if (ntu <= 1.0) {
      status = "EXCELLENT";
      quality = "Crystal clear";
    } else if (ntu <= TURBIDITY_MAX_SAFE) {
      status = "SAFE";
      quality = "Clear, drinkable";
    } else if (ntu <= TURBIDITY_CRITICAL) {
      status = "CAUTION";
      quality = "Slightly turbid";
    } else {
      status = "UNSAFE";
      quality = "Highly turbid";
    }
    
    // Display results
    Serial.println("─────────────────────────────────");
    Serial.printf("Sample #%d\n", sampleCount);
    Serial.println("─────────────────────────────────");
    Serial.printf("Raw ADC:        %d / %d\n", avgADC, ADC_MAX_VALUE);
    Serial.printf("Voltage:        %.3f V\n", voltage);
    Serial.printf("Turbidity:      %.2f NTU\n", ntu);
    Serial.printf("Status:         %s\n", status.c_str());
    Serial.printf("Quality:        %s\n", quality.c_str());
    
    if (avgADC >= ADC_MAX_VALUE - 10) {
      Serial.println("\nℹ️  Note: ADC maxed out (clear water)");
      Serial.println("   Actual voltage > 3.3V");
      Serial.println("   Water is very clear (0 NTU estimated)");
    }
    
    Serial.println("─────────────────────────────────");
    Serial.println("WHO Standard: < 5 NTU for drinking water");
    Serial.printf("Current: %s\n", 
                  (ntu <= TURBIDITY_MAX_SAFE) ? "✓ SAFE" : "✗ EXCEEDS LIMIT");
    Serial.println("─────────────────────────────────");
    Serial.println("Turbidity Reference (NTU):");
    Serial.println("  0-1:    Excellent, crystal clear");
    Serial.println("  1-5:    Good, safe for drinking");
    Serial.println("  5-10:   Fair, treatment needed");
    Serial.println("  10-25:  Poor, visible cloudiness");
    Serial.println("  >25:    Very poor, opaque");
    Serial.println("─────────────────────────────────\n");
  }
}
