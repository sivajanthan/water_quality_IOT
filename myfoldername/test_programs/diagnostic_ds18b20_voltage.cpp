#include <Arduino.h>

// Use analog pin to measure DATA line voltage
#define DATA_PIN_DIGITAL 4      // Where DS18B20 DATA is connected
#define VOLTAGE_TEST_PIN 34     // Analog pin to test voltage

void setup() {
  Serial.begin(115200);
  delay(2000);
  
  Serial.println("\n================================");
  Serial.println("DS18B20 VOLTAGE TEST");
  Serial.println("================================");
  Serial.println("Using analog pin to measure DATA line voltage\n");
  
  Serial.println("SETUP INSTRUCTIONS:");
  Serial.println("1. Keep your DS18B20 wired as normal to GPIO4");
  Serial.println("2. TEMPORARILY connect a jumper wire:");
  Serial.println("   From: DS18B20 DATA (Yellow wire/GPIO4)");
  Serial.println("   To:   GPIO34 (analog pin)\n");
  Serial.println("This lets us measure the voltage on DATA line\n");
  
  pinMode(DATA_PIN_DIGITAL, INPUT);
  pinMode(VOLTAGE_TEST_PIN, INPUT);
  
  delay(3000);
  
  Serial.println("Starting voltage measurements...\n");
  Serial.println("Expected results:");
  Serial.println("  WITH pull-up resistor:    2.8V - 3.3V (or 4.5V - 5.0V if using 5V VCC)");
  Serial.println("  WITHOUT pull-up resistor: 0.0V - 0.5V (floating)\n");
  
  delay(2000);
}

void loop() {
  Serial.println("════════════════════════════════════════");
  
  // Test 1: Digital reading on GPIO4
  int digitalState = digitalRead(DATA_PIN_DIGITAL);
  Serial.printf("GPIO4 Digital State: %s\n", digitalState == HIGH ? "HIGH" : "LOW");
  
  // Test 2: Analog voltage measurement
  int rawADC = 0;
  int minADC = 4095;
  int maxADC = 0;
  long sumADC = 0;
  
  // Take 20 readings
  for (int i = 0; i < 20; i++) {
    int reading = analogRead(VOLTAGE_TEST_PIN);
    sumADC += reading;
    if (reading < minADC) minADC = reading;
    if (reading > maxADC) maxADC = reading;
    delay(50);
  }
  
  int avgADC = sumADC / 20;
  float voltage = (avgADC / 4095.0) * 3.3;
  
  Serial.println("\n--- VOLTAGE MEASUREMENT ---");
  Serial.printf("ADC Value (avg): %d / 4095\n", avgADC);
  Serial.printf("ADC Range:       %d - %d (variation: %d)\n", minADC, maxADC, maxADC - minADC);
  Serial.printf("Measured Voltage: %.3f V\n", voltage);
  
  // Diagnosis
  Serial.println("\n--- DIAGNOSIS ---");
  
  if (avgADC < 100) {
    Serial.println("❌ PROBLEM: Voltage near 0V");
    Serial.println("\nLikely causes:");
    Serial.println("1. NO pull-up resistor installed");
    Serial.println("   → Install 4.7kΩ resistor from DATA to VCC");
    Serial.println("2. Pull-up resistor connected to GND instead of VCC");
    Serial.println("   → Move resistor: DATA ──[4.7kΩ]── VCC (not GND!)");
    Serial.println("3. DS18B20 not powered (no VCC)");
    Serial.println("   → Check Red wire is connected to 3.3V or 5V");
    Serial.println("4. DATA wire shorted to GND");
    Serial.println("   → Check for accidental ground connection");
    
  } else if (avgADC >= 100 && avgADC < 2000) {
    Serial.println("⚠️  WARNING: Voltage too low for proper operation");
    Serial.printf("    Measured: %.2fV (should be > 2.5V)\n", voltage);
    Serial.println("\nPossible causes:");
    Serial.println("1. Wrong pull-up resistor value (too high)");
    Serial.println("   → Use 3.3kΩ to 10kΩ (4.7kΩ recommended)");
    Serial.println("2. Weak connection in pull-up resistor");
    Serial.println("   → Check resistor is firmly inserted");
    Serial.println("3. Long wires causing voltage drop");
    Serial.println("   → Keep wires short (< 1 meter)");
    Serial.println("4. Multiple DS18B20s without proper power");
    Serial.println("   → Use external power if using many sensors");
    
  } else if (avgADC >= 2000 && avgADC < 2800) {
    Serial.println("✓ GOOD: Voltage looks reasonable for 3.3V VCC");
    Serial.printf("  Measured: %.2fV\n", voltage);
    Serial.println("\nPull-up resistor appears to be installed correctly.");
    Serial.println("If 1-Wire library still can't detect sensor:");
    Serial.println("1. DS18B20 may be damaged/faulty");
    Serial.println("   → Try a different DS18B20 sensor");
    Serial.println("2. Fake/counterfeit DS18B20");
    Serial.println("   → Some cheap clones don't work with standard libraries");
    Serial.println("3. DS18B20 VCC/GND pins reversed");
    Serial.println("   → Double-check pin order (see diagram below)");
    
  } else if (avgADC >= 2800 && avgADC < 3500) {
    Serial.println("✓ EXCELLENT: Voltage is perfect for 3.3V VCC");
    Serial.printf("  Measured: %.2fV\n", voltage);
    Serial.println("\nHardware setup is electrically correct!");
    Serial.println("If 1-Wire library still can't detect sensor:");
    Serial.println("1. Try different GPIO pin (use diagnostic_ds18b20_scan)");
    Serial.println("2. DS18B20 sensor may be faulty");
    Serial.println("3. Check if sensor is genuine Dallas/Maxim part");
    Serial.println("4. Verify library versions are up to date");
    
  } else if (avgADC >= 3500) {
    Serial.println("⚠️  NOTE: Voltage very high (near max ADC)");
    Serial.printf("  Measured: %.2fV (ADC saturating)\n", voltage);
    Serial.println("\nThis could mean:");
    Serial.println("1. Using 5V VCC (actual voltage > 3.3V)");
    Serial.println("   → This is OK for DS18B20 but ESP32 ADC maxes at 3.3V");
    Serial.println("2. Pull-up resistor value too low");
    Serial.println("   → Use 4.7kΩ (not 1kΩ or lower)");
    Serial.println("\nActual voltage is likely 3.3V - 5.0V (normal range)");
  }
  
  // Noise check
  Serial.println("\n--- SIGNAL STABILITY ---");
  int variance = maxADC - minADC;
  if (variance < 50) {
    Serial.printf("✓ Signal stable (variance: %d ADC units)\n", variance);
  } else if (variance < 200) {
    Serial.printf("⚠ Signal slightly noisy (variance: %d ADC units)\n", variance);
    Serial.println("  Consider adding 0.1µF capacitor across VCC-GND");
  } else {
    Serial.printf("❌ Signal very noisy (variance: %d ADC units)\n", variance);
    Serial.println("  Possible causes:");
    Serial.println("  - Loose wire connections");
    Serial.println("  - Long wires acting as antenna");
    Serial.println("  - No decoupling capacitor on sensor");
    Serial.println("  → Add 0.1µF capacitor between sensor VCC and GND");
  }
  
  // Wiring diagram
  Serial.println("\n--- CORRECT WIRING DIAGRAM ---");
  Serial.println("ESP32          DS18B20        4.7kΩ Resistor");
  Serial.println("");
  Serial.println("3.3V ─────────── Red ─────────┐");
  Serial.println("                              │");
  Serial.println("GPIO4 ────────── Yellow ──────┴──[4.7kΩ]");
  Serial.println("                              ");
  Serial.println("GND ──────────── Black        ");
  Serial.println("");
  Serial.println("DS18B20 Pin Order (flat side facing you):");
  Serial.println("  Left:   GND (Black)");
  Serial.println("  Middle: DATA (Yellow)");
  Serial.println("  Right:  VCC (Red)");
  
  Serial.println("\n════════════════════════════════════════");
  Serial.println("Next reading in 3 seconds...\n");
  
  delay(3000);
}
