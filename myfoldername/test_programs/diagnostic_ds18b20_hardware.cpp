#include <Arduino.h>

// Test GPIO pin without any library - raw hardware test
#define TEST_PIN 4

void setup() {
  Serial.begin(115200);
  delay(2000);
  
  Serial.println("\n================================");
  Serial.println("DS18B20 HARDWARE DIAGNOSTIC");
  Serial.println("================================");
  Serial.println("Testing hardware WITHOUT libraries");
  Serial.println("This checks if pull-up resistor is working\n");
  
  Serial.println("CRITICAL REQUIREMENTS:");
  Serial.println("1. DS18B20 VCC (Red) → ESP32 3.3V or 5V");
  Serial.println("2. DS18B20 GND (Black) → ESP32 GND");
  Serial.println("3. DS18B20 DATA (Yellow) → ESP32 GPIO4");
  Serial.println("4. 4.7kΩ resistor: DATA ──[4.7kΩ]── VCC");
  Serial.println("   ^^^ CRITICAL! Must connect DATA to VCC, NOT GND!\n");
  
  pinMode(TEST_PIN, INPUT);
  delay(1000);
  
  Serial.println("Testing GPIO4 hardware state...\n");
  
  // Test 1: Check if DATA line is pulled HIGH
  Serial.println("Test 1: DATA Line Voltage Check");
  Serial.println("────────────────────────────────");
  
  int highCount = 0;
  int lowCount = 0;
  
  for (int i = 0; i < 100; i++) {
    if (digitalRead(TEST_PIN) == HIGH) {
      highCount++;
    } else {
      lowCount++;
    }
    delay(10);
  }
  
  Serial.printf("HIGH readings: %d/100\n", highCount);
  Serial.printf("LOW readings:  %d/100\n", lowCount);
  
  if (highCount > 95) {
    Serial.println("✓ DATA line is HIGH (good!)");
    Serial.println("  Pull-up resistor is likely installed correctly\n");
  } else if (lowCount > 95) {
    Serial.println("✗ DATA line is LOW (bad!)");
    Serial.println("  Possible causes:");
    Serial.println("  1. Pull-up resistor missing");
    Serial.println("  2. Pull-up resistor connected to GND instead of VCC");
    Serial.println("  3. DATA wire shorted to GND");
    Serial.println("  4. DS18B20 not powered (VCC disconnected)\n");
  } else {
    Serial.println("⚠ DATA line is unstable/floating");
    Serial.println("  Pull-up resistor likely missing or loose connection\n");
  }
  
  // Test 2: Measure analog voltage on pin
  Serial.println("Test 2: Analog Voltage Measurement");
  Serial.println("────────────────────────────────");
  
  pinMode(TEST_PIN, INPUT);
  
  // Note: GPIO4 is not an ADC pin, but we can try analogRead on nearby pins
  Serial.println("Note: GPIO4 doesn't have ADC");
  Serial.println("Manually measure with multimeter:");
  Serial.println("  Red probe → GPIO4 (Yellow wire)");
  Serial.println("  Black probe → GND");
  Serial.println("  Expected: 3.3V or 5V (depending on VCC)\n");
  
  // Test 3: Check DS18B20 power
  Serial.println("Test 3: Power Supply Check");
  Serial.println("────────────────────────────────");
  Serial.println("Use multimeter to measure:");
  Serial.println("  1. DS18B20 VCC (Red wire) → Should be 3.3V or 5.0V");
  Serial.println("  2. DS18B20 GND (Black wire) → Should be 0V");
  Serial.println("  3. Between Red and Black → Should be 3.3V or 5.0V\n");
  
  // Test 4: Wiring diagram
  Serial.println("Test 4: Verify Wiring Diagram");
  Serial.println("────────────────────────────────");
  Serial.println("Your wiring should look EXACTLY like this:\n");
  Serial.println("ESP32          DS18B20        4.7kΩ Resistor");
  Serial.println("                              ");
  Serial.println("3.3V ─────────── Red ─────────┐");
  Serial.println("                              │");
  Serial.println("GPIO4 ────────── Yellow ──────┴──[4.7kΩ]");
  Serial.println("                              ");
  Serial.println("GND ──────────── Black        ");
  Serial.println("");
  Serial.println("IMPORTANT:");
  Serial.println("- Resistor connects: Yellow (DATA) to Red (VCC)");
  Serial.println("- NOT to GND!");
  Serial.println("- NOT to GPIO4 directly!\n");
  
  // Test 5: Common mistakes
  Serial.println("Test 5: Common Wiring Mistakes");
  Serial.println("────────────────────────────────");
  Serial.println("❌ WRONG: Resistor from DATA to GND");
  Serial.println("❌ WRONG: Resistor from GPIO4 to GND");
  Serial.println("❌ WRONG: No resistor at all");
  Serial.println("❌ WRONG: Wrong DS18B20 pin order (reversed)");
  Serial.println("❌ WRONG: Using VCC and GND on same rail\n");
  Serial.println("✓ CORRECT: Resistor from DATA (Yellow) to VCC (Red)");
  Serial.println("✓ CORRECT: All 3 wires connected");
  Serial.println("✓ CORRECT: DS18B20 flat side facing you, pins are GND-DATA-VCC (left to right)\n");
  
  // Test 6: DS18B20 physical check
  Serial.println("Test 6: DS18B20 Physical Inspection");
  Serial.println("────────────────────────────────");
  Serial.println("Check your DS18B20 sensor:");
  Serial.println("1. Does it have 3 wires (Red, Black, Yellow)?");
  Serial.println("   OR does it have 3 metal legs?");
  Serial.println("2. Is there any text on the sensor?");
  Serial.println("3. Can you see 'DS18B20' printed on it?");
  Serial.println("4. Are the wires soldered properly (no loose connections)?");
  Serial.println("5. Is the sensor physically damaged or bent?\n");
  
  // Test 7: Resistor value check
  Serial.println("Test 7: Resistor Value Verification");
  Serial.println("────────────────────────────────");
  Serial.println("Use multimeter to measure resistor:");
  Serial.println("  Set to Ohms (Ω) mode");
  Serial.println("  Measure across resistor");
  Serial.println("  Should read: 4.7kΩ (4700Ω)");
  Serial.println("  Acceptable range: 3.3kΩ to 10kΩ\n");
  Serial.println("Resistor color code for 4.7kΩ:");
  Serial.println("  Yellow - Violet - Red - Gold");
  Serial.println("  (or Brown-Yellow-Red-Red-Brown for 5-band)\n");
  
  Serial.println("================================");
  Serial.println("SUMMARY");
  Serial.println("================================\n");
  
  if (highCount > 95) {
    Serial.println("✓ Hardware looks good electrically");
    Serial.println("  But 1-Wire library still can't detect sensor");
    Serial.println("\nPossible issues:");
    Serial.println("1. DS18B20 sensor is damaged/faulty");
    Serial.println("   → Try a different DS18B20 sensor");
    Serial.println("2. Fake/counterfeit DS18B20");
    Serial.println("   → Some cheap sensors don't work properly");
    Serial.println("3. Wrong DS18B20 variant (parasitic power mode)");
    Serial.println("   → This tutorial assumes 3-wire mode");
    Serial.println("4. Library version mismatch");
    Serial.println("   → Verify OneWire and DallasTemperature versions");
  } else {
    Serial.println("✗ Hardware issue detected!");
    Serial.println("  DATA line not properly pulled HIGH");
    Serial.println("\nAction required:");
    Serial.println("1. Install 4.7kΩ pull-up resistor");
    Serial.println("2. Connect resistor: DATA wire to VCC (3.3V)");
    Serial.println("3. Verify DS18B20 has power (VCC = 3.3V or 5V)");
    Serial.println("4. Check all wire connections are solid");
  }
  
  Serial.println("\n\nRestarting test in 15 seconds...\n");
  delay(15000);
  ESP.restart();
}

void loop() {
  // Not used
}
