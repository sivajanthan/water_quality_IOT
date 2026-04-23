# Smart Water Quality Monitoring System - Wiring Diagram

## Complete Pin Connection Table

| Sensor/Module | Sensor Pin | ESP32 Pin | Type | Notes |
|---------------|------------|-----------|------|-------|
| **pH Sensor (MD0415)** | | | | |
| | VCC | 5V | Power | 5V DC, 5-10mA |
| | GND | GND | Ground | |
| | AOUT | GPIO34 | Analog In | ADC1_CH6, 0-5V analog |
| **TDS Sensor** | | | | |
| | VCC | 3.3V or 5V | Power | 3.3-5.5V, 3-6mA |
| | GND | GND | Ground | |
| | AOUT | GPIO35 | Analog In | ADC1_CH7, 0-2.3V output |
| **Turbidity Sensor (MD0591)** | | | | |
| | VCC | 5V | Power | 5V DC, 30mA max |
| | GND | GND | Ground | |
| | AOUT | GPIO32 | Analog In | ADC1_CH4, 0-4.5V output |
| **DS18B20 Temperature** | | | | |
| | VCC | 3.3V or 5V | Power | 3.0-5.5V |
| | GND | GND | Ground | |
| | DATA | GPIO4 | Digital (1-Wire) | Requires 4.7kΩ pull-up resistor |

---

## ESP32 Pin Map (Visual Reference)

```
                        ESP32 DevKit V1
                    ┌─────────────────────┐
                    │                     │
                    │      ┌─────┐        │
                    │      │ USB │        │
                    │      └─────┘        │
        ┌───────────┴─────────────────────┴───────────┐
        │                                              │
    3V3 │●  ← TDS / DS18B20 (3.3V option)          ●│ GND
    EN  │●                                          ●│ GPIO23
 GPIO36 │●                                          ●│ GPIO22
 GPIO39 │●                                          ●│ TX0
 GPIO34 │●  ← pH SENSOR                            ●│ RX0
 GPIO35 │●  ← TDS SENSOR                           ●│ GPIO21
 GPIO32 │●  ← TURBIDITY SENSOR                     ●│ GND
 GPIO33 │●                                          ●│ GPIO19
 GPIO25 │●                                          ●│ GPIO18
 GPIO26 │●                                          ●│ GPIO5
 GPIO27 │●                                          ●│ GPIO17
 GPIO14 │●                                          ●│ GPIO16
 GPIO12 │●                                          ●│ GPIO4   ← DS18B20
    GND │●                                          ●│ GPIO0
 GPIO13 │●                                          ●│ GPIO2
   GPIO9│●                                          ●│ GPIO15
  GPIO10│●                                          ●│ GPIO8
  GPIO11│●                                          ●│ GPIO7
     5V │●  ← pH / Turbidity (5V power)            ●│ GPIO6
        │                                              │
        └──────────────────────────────────────────────┘
```

---

## Connection Diagram (Text Format)

### pH Sensor (MD0415)
```
pH Sensor          ESP32
┌─────────┐      ┌──────┐
│   VCC   │─────→│  5V  │
│   GND   │─────→│ GND  │
│   AOUT  │─────→│ GP34 │ (Analog)
└─────────┘      └──────┘

Note: pH sensor outputs 0-5V analog signal
      ESP32 ADC max is 3.3V - readings above 3.3V will max out
      Consider voltage divider if accuracy needed above pH ~9
```

### TDS Sensor (Analog TDS Conductivity)
```
TDS Sensor        ESP32
┌─────────┐     ┌──────┐
│   VCC   │────→│ 3.3V │ (or 5V)
│   GND   │────→│ GND  │
│   AOUT  │────→│ GP35 │ (Analog, 0-2.3V output)
└─────────┘     └──────┘

Note: TDS sensor outputs 0-2.3V (compatible with ESP32)
      Safe for direct connection to ADC
```

### Turbidity Sensor (MD0591)
```
Turbidity Sensor  ESP32
┌─────────┐     ┌──────┐
│   VCC   │────→│  5V  │
│   GND   │────→│ GND  │
│   AOUT  │────→│ GP32 │ (Analog, 0-4.5V output)
└─────────┘     └──────┘

Note: Turbidity sensor outputs 0-4.5V
      Readings above 3.3V will max out on ESP32 ADC
      Consider voltage divider for full range accuracy
```

### DS18B20 Waterproof Temperature Sensor
```
DS18B20           ESP32
┌─────────┐     ┌──────┐
│ VCC(Red)│────→│ 3.3V │ (or 5V)
│ GND(Blk)│────→│ GND  │
│DATA(Yel)│────→│ GP4  │ (1-Wire digital)
└─────────┘     └──────┘
                   │
                   └──[4.7kΩ]──→ 3.3V (Pull-up resistor REQUIRED)

Note: 1-Wire protocol requires 4.7kΩ pull-up resistor
      Data line connects to both ESP32 GPIO4 and VCC via resistor
```

---

## DS18B20 Pull-up Resistor Configuration

The DS18B20 temperature sensor REQUIRES a pull-up resistor between DATA and VCC:

```
        ESP32 3.3V
             │
             ├──────────┐
             │          │
          4.7kΩ      VCC (DS18B20)
             │          │
             │          │
         GPIO4 ─────DATA (DS18B20)
                        │
             ┌──────────┤
             │         GND (DS18B20)
            GND
```

---

## Power Distribution

**Important Power Notes:**
1. ESP32 can supply limited current from 3.3V pin (~200mA)
2. 5V pin passes through USB voltage (500mA limit)
3. All sensors combined draw minimal current - safe for USB power

**Current Requirements:**
- pH Sensor: ~10mA (5V)
- TDS Sensor: ~6mA (3.3V/5V)
- Turbidity Sensor: ~30mA (5V)
- DS18B20: ~1.5mA (3.3V/5V)
- **Total: ~50mA** ✓ Safe for USB power

---

## ADC Voltage Compatibility Warning

ESP32 ADC pins can only read 0-3.3V safely. Exceeding this may damage the chip.

| Sensor | Output Range | ESP32 Compatible? | Solution |
|--------|--------------|-------------------|----------|
| pH Sensor | 0-5V | Partial (0-3.3V) | Use voltage divider OR accept limited range |
| TDS Sensor | 0-2.3V | ✓ YES | Direct connection safe |
| Turbidity | 0-4.5V | Partial (0-3.3V) | Use voltage divider OR accept limited range |
| DS18B20 | Digital | ✓ YES | Digital signal, no ADC |

**Voltage Divider (if needed):**
```
Sensor AOUT ──[R1=10kΩ]──┬──→ ESP32 ADC
                          │
                       [R2=20kΩ]
                          │
                         GND

Vout = Vin × (R2 / (R1 + R2))
Example: 5V × (20k / 30k) = 3.33V ✓ Safe
```

---

## Recommended Testing Setup

### Phase 1: Test ONE sensor at a time
Connect and test each sensor individually to verify it works.

1. Test pH sensor
2. Test TDS sensor
3. Test Turbidity sensor
4. Test DS18B20 temperature sensor

### Phase 2: Connect all sensors together
Use breadboard for organized connections:

```
Power Rails:
━━━━━━━━━━━━━━━━━━━━━━━━━━
[+5V Rail]  ← from ESP32 5V pin
- pH Sensor VCC
- Turbidity Sensor VCC

[+3.3V Rail] ← from ESP32 3.3V pin
- TDS Sensor VCC
- DS18B20 VCC
- 4.7kΩ pull-up for DS18B20

[GND Rail]  ← from ESP32 GND
- All sensor GND pins
- ESP32 GND
━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

## Breadboard Layout (Recommended)

```
┌─────────────────────────────────────────────────────┐
│                   Breadboard                         │
│                                                       │
│  [+5V]  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  Red    │
│  [+3.3V]━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  Orange │
│                                                       │
│         pH         TDS      Turbidity   DS18B20      │
│         │           │          │           │         │
│      [Pins]      [Pins]     [Pins]    [Pins+4.7k]   │
│         │           │          │           │         │
│  [GND]  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  Blue   │
│                                                       │
│  Signal wires to ESP32 GPIO pins                     │
│                                                       │
└─────────────────────────────────────────────────────┘
```

---

## Troubleshooting Hardware Issues

### Sensor not responding?
1. Check power: Use multimeter to verify 3.3V or 5V on sensor VCC
2. Check ground: Ensure common ground between ESP32 and sensor
3. Check signal: Verify GPIO pin reads changing values
4. For DS18B20: MUST have 4.7kΩ pull-up resistor on DATA line

### Unstable or incorrect readings?
1. pH sensor: Requires calibration with buffer solutions (pH 4.0, 7.0, 10.0)
2. TDS sensor: Calibrate with known TDS solution (e.g., 342 ppm)
3. Turbidity: Test with clear water vs. turbid water
4. DS18B20: Check if 1-Wire library detects the sensor address

### ESP32 ADC reading 4095 (maxed out)?
- Sensor may be outputting > 3.3V
- Use voltage divider to scale down voltage
- Or accept limited measurement range

### DS18B20 not detected?
- Missing 4.7kΩ pull-up resistor (CRITICAL)
- Wrong GPIO pin
- Sensor damaged or wrong wiring

### Interference or noise in analog readings?
- Add 0.1µF capacitor between sensor VCC and GND
- Keep wires short
- Use averaging in code (take 10 samples, average them)
- Separate power and signal wires

---

## Calibration Requirements

### pH Sensor - MUST CALIBRATE
1. Use pH buffer solutions: pH 4.0, 7.0, 10.0
2. Measure voltage at each pH point
3. Update calibration values in config.h
4. See tutorial: [Electroniclinic pH Calibration](https://www.electroniclinic.com/)

### TDS Sensor - RECOMMENDED CALIBRATE
1. Use known TDS solution (e.g., 342 ppm standard)
2. Measure output voltage
3. Calculate calibration factor: `TDS_actual / TDS_reading`
4. Update `TDS_CALIBRATION_FACTOR` in config.h

### Turbidity Sensor - TEST CALIBRATION
1. Test with distilled water (clear)
2. Test with turbid water (add milk/soil)
3. Map voltage to NTU values
4. Update voltage thresholds in config.h

### DS18B20 - NO CALIBRATION NEEDED
Digital sensor with factory calibration (±0.5°C accuracy)

---

## Safety Notes

1. Never connect 5V directly to 3.3V-only pins (will damage ESP32)
2. ESP32 GPIO/ADC pins are 3.3V maximum
3. pH probe must be stored in pH 4.0 buffer solution (not water)
4. TDS probe cannot be used above 55°C
5. Don't reverse polarity on power connections
6. Waterproof sensors: Only probe is waterproof, NOT the connector/PCB

---

## For Stage 2 Demo

**Hardware Setup Documentation Required:**
- ✓ Pin connection table (this document)
- ✓ Wiring diagram or photo of setup
- ✓ Explanation of pin choices (ADC1 for WiFi compatibility)
- ✓ Power supply calculations
- ✓ Photos of actual hardware connections
- ✓ Sensor calibration procedure and values

**Pin Choice Rationale:**
- GPIO34, 35, 32: ADC1 pins (compatible with WiFi - ADC2 conflicts with WiFi)
- GPIO4: Interrupt-capable for 1-Wire protocol
- All analog sensors on separate ADC channels to avoid crosstalk
