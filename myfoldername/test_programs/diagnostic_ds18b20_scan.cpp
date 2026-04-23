#include <Arduino.h>
#include <OneWire.h>
#include <DallasTemperature.h>

// Test multiple GPIO pins to find working one
const int TEST_PINS[] = {4, 5, 16, 17, 21, 22};
const int NUM_PINS = 6;

void setup() {
  Serial.begin(115200);
  delay(2000);
  
  Serial.println("\n================================");
  Serial.println("DS18B20 MULTI-PIN DIAGNOSTIC");
  Serial.println("================================");
  Serial.println("Testing multiple GPIO pins to detect DS18B20");
  Serial.println("This helps identify wiring or pin issues\n");
  
  Serial.println("IMPORTANT: 4.7kΩ pull-up resistor MUST be installed!");
  Serial.println("Pull-up: DATA pin ──[4.7kΩ]── VCC\n");
  
  delay(2000);
  
  // Test each pin
  for (int i = 0; i < NUM_PINS; i++) {
    int pin = TEST_PINS[i];
    
    Serial.println("────────────────────────────────");
    Serial.printf("Testing GPIO%d...\n", pin);
    Serial.println("────────────────────────────────");
    
    OneWire oneWire(pin);
    DallasTemperature sensors(&oneWire);
    
    sensors.begin();
    delay(100);
    
    int deviceCount = sensors.getDeviceCount();
    
    if (deviceCount > 0) {
      Serial.printf("✓ SUCCESS! Found %d device(s) on GPIO%d\n", deviceCount, pin);
      
      // Get device address
      DeviceAddress addr;
      if (sensors.getAddress(addr, 0)) {
        Serial.print("Device Address: ");
        for (uint8_t j = 0; j < 8; j++) {
          if (addr[j] < 16) Serial.print("0");
          Serial.print(addr[j], HEX);
          if (j < 7) Serial.print(":");
        }
        Serial.println();
        
        // Test reading
        sensors.requestTemperatures();
        float temp = sensors.getTempCByIndex(0);
        Serial.printf("Temperature: %.2f°C\n", temp);
        
        Serial.println("\n✓✓✓ DS18B20 IS WORKING! ✓✓✓");
        Serial.printf("Use GPIO%d in your config.h\n", pin);
        Serial.println("════════════════════════════════\n");
      }
      
    } else {
      Serial.printf("✗ No devices found on GPIO%d\n", pin);
    }
    
    delay(500);
  }
  
  Serial.println("\n================================");
  Serial.println("SCAN COMPLETE");
  Serial.println("================================\n");
  
  Serial.println("If NO pins detected a sensor:");
  Serial.println("1. Check 4.7kΩ pull-up resistor is installed");
  Serial.println("2. Verify DS18B20 VCC has power (3.3V or 5V)");
  Serial.println("3. Check wire colors match pin functions");
  Serial.println("4. Try measuring voltage on DATA pin (should be ~3.3V)");
  Serial.println("5. Sensor might be damaged - try different sensor");
  Serial.println("\nIf a pin WAS detected:");
  Serial.println("Update config.h with the working GPIO pin number");
  Serial.println("\nRestarting scan in 10 seconds...\n");
  
  delay(10000);
  ESP.restart();
}

void loop() {
  // Not used
}
