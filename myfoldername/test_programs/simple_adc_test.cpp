#include <Arduino.h>

#define TEST_PIN 34

void setup() {
  Serial.begin(115200);
  delay(1000);
  
  Serial.println("\n================================");
  Serial.println("GPIO34 ADC VOLTAGE TEST");
  Serial.println("================================");
  Serial.println("Reading voltage on GPIO34");
  Serial.println("Connect DS18B20 DATA wire to GPIO34\n");
  
  pinMode(TEST_PIN, INPUT);
  delay(1000);
}

void loop() {
  // Read ADC
  int adc = analogRead(TEST_PIN);
  float voltage = (adc / 4095.0) * 3.3;
  
  Serial.printf("ADC: %4d  |  Voltage: %.3f V\n", adc, voltage);
  
  delay(500);
}
