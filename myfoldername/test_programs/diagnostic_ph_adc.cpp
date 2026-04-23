#include <Arduino.h>
#include "../include/config.h"

// Test configuration
#define TEST_DELAY 2000  // 2 seconds between readings

void setup() {
  Serial.begin(SERIAL_BAUD_RATE);
  delay(1000);
  
  Serial.println("\n================================");
  Serial.println("pH SENSOR DIAGNOSTIC TEST");
  Serial.println("================================");
  Serial.println("This test helps identify voltage divider issues\n");
  
  pinMode(PH_SENSOR_PIN, INPUT);
  
  Serial.println("DIAGNOSTIC CHECKLIST:");
  Serial.println("1. pH sensor VCC → ESP32 5V");
  Serial.println("2. pH sensor GND → ESP32 GND");
  Serial.println("3. pH sensor AOUT → Voltage divider input");
  Serial.println("4. Voltage divider output → GPIO34");
  Serial.println("5. Voltage divider R2 → GND (NOT VCC!)\n");
  
  Serial.println("Expected behavior:");
  Serial.println("- Without voltage divider: May show 4095 (>3.3V)");
  Serial.println("- With correct voltage divider: Should show 0-4095 range");
  Serial.println("- Constant 4095: Voltage divider issue or open circuit\n");
  
  Serial.println("Starting diagnostic readings...\n");
  delay(3000);
}

void loop() {
  // Read ADC multiple times
  Serial.println("═══════════════════════════════════════");
  
  // Single reading
  int singleRead = analogRead(PH_SENSOR_PIN);
  delay(10);
  
  // Average of 10 readings
  long sum = 0;
  int minVal = 4095;
  int maxVal = 0;
  for (int i = 0; i < 10; i++) {
    int val = analogRead(PH_SENSOR_PIN);
    sum += val;
    if (val < minVal) minVal = val;
    if (val > maxVal) maxVal = val;
    delay(10);
  }
  int avgRead = sum / 10;
  
  // Calculate voltage
  float voltage = (avgRead / (float)ADC_MAX_VALUE) * ADC_VREF;
  
  // Display results
  Serial.printf("Single Reading:  %d\n", singleRead);
  Serial.printf("Average (10x):   %d\n", avgRead);
  Serial.printf("Min Value:       %d\n", minVal);
  Serial.printf("Max Value:       %d\n", maxVal);
  Serial.printf("Range:           %d\n", maxVal - minVal);
  Serial.printf("Voltage at ADC:  %.3f V\n", voltage);
  
  // Diagnosis
  Serial.println("\n--- DIAGNOSIS ---");
  
  if (avgRead >= 4090) {
    Serial.println("❌ PROBLEM: ADC reading is maxed out (4095)");
    Serial.println("\nPossible causes:");
    Serial.println("1. Voltage divider R2 connected to VCC instead of GND");
    Serial.println("   → Fix: Connect R2 bottom to GND");
    Serial.println("2. Open circuit - no connection to sensor");
    Serial.println("   → Check AOUT wire from pH sensor");
    Serial.println("3. GPIO34 floating (not connected to divider output)");
    Serial.println("   → Verify connection to voltage divider midpoint");
    Serial.println("4. Incorrect resistor values");
    Serial.println("   → Measure with multimeter");
    
    Serial.println("\n💡 QUICK TEST:");
    Serial.println("Touch GPIO34 wire with finger - if value drops,");
    Serial.println("the ESP32 pin works but has no proper connection.");
    
  } else if (avgRead <= 10) {
    Serial.println("❌ PROBLEM: ADC reading too low (near 0)");
    Serial.println("\nPossible causes:");
    Serial.println("1. Voltage divider output shorted to GND");
    Serial.println("2. pH sensor not powered (no 5V)");
    Serial.println("3. pH sensor AOUT connected to GND");
    Serial.println("   → Check AOUT wire routing");
    
  } else if (maxVal - minVal > 100) {
    Serial.println("⚠️  WARNING: Noisy signal (high variance)");
    Serial.println("\nPossible causes:");
    Serial.println("1. Loose wire connections");
    Serial.println("2. Long wires causing interference");
    Serial.println("3. Missing 0.1µF capacitor across pH sensor VCC-GND");
    Serial.println("   → Add capacitor close to sensor");
    
  } else {
    Serial.println("✓ Signal looks normal");
    Serial.printf("Reading range: %d - %d ADC units\n", minVal, maxVal);
    
    // Estimate actual sensor voltage (before divider)
    // Using 10k/20k divider: Vin = Vout × 3
    float estimatedSensorVoltage = voltage * 3.0;
    Serial.printf("Estimated sensor voltage: %.2f V\n", estimatedSensorVoltage);
    
    if (estimatedSensorVoltage > 5.5) {
      Serial.println("⚠️  Calculated voltage > 5V (check divider values)");
    } else {
      Serial.println("✓ Voltage divider appears to be working");
    }
  }
  
  Serial.println("\n--- VOLTAGE DIVIDER CHECK ---");
  Serial.println("Verify your voltage divider:");
  Serial.println("  pH_AOUT ──[10kΩ]──┬──→ GPIO34");
  Serial.println("                    │");
  Serial.println("                 [20kΩ]");
  Serial.println("                    │");
  Serial.println("                   GND  ← Must be GND, NOT VCC!");
  Serial.println("═══════════════════════════════════════\n");
  
  delay(TEST_DELAY);
}
