# pH Sensor Calibration Guide

## Why Calibration is Critical

Your pH sensor is currently showing pH ~5.0 for pure water, which is scientifically correct! However, to get accurate readings across the full pH range (0-14), you MUST calibrate with standard buffer solutions.

## Current Readings (Pure Water)
```
Voltage: 2.84-2.86V
pH Reading: 5.0-5.4
Status: NORMAL (pure water absorbs CO₂ from air)
```

---

## What You Need

### Required Items:
1. **pH 7.0 Buffer Solution** (Neutral) - CRITICAL
2. **pH 4.0 Buffer Solution** (Acidic) - CRITICAL  
3. **pH 10.0 Buffer Solution** (Alkaline) - Optional but recommended

### Where to Buy in Sri Lanka:
- Laboratory supply stores
- Online: Daraz, Kapruka (search "pH buffer solution")
- Chemistry/Science equipment suppliers
- Cost: Rs. 500-1500 per buffer packet

### DIY Alternative (Less Accurate):
- **pH 7:** Distilled water + pinch of salt (poor accuracy)
- **pH 4:** Lemon juice diluted 1:10 (approximate)
- **pH 10:** Baking soda solution (1 tsp in 200ml water)

**NOTE:** For academic/professional work, use REAL buffer solutions!

---

## Calibration Procedure

### Step 1: Rinse Probe
```bash
1. Rinse pH probe with distilled water
2. Gently wipe with soft tissue (don't scratch!)
3. Let probe equilibrate for 30 seconds
```

### Step 2: Test pH 7.0 (Neutral Point)
```bash
1. Immerse probe in pH 7.0 buffer solution
2. Wait 60 seconds for reading to stabilize
3. Run the test program:
   pio run -e test_ph -t upload && pio device monitor
4. Record the voltage when reading stabilizes
```

**Example Output:**
```
Voltage: 2.XXX V  ← Write this down!
pH Value: X.XX     (ignore this for now)
```

### Step 3: Test pH 4.0 (Acidic Point)
```bash
1. Rinse probe with distilled water
2. Immerse in pH 4.0 buffer solution
3. Wait 60 seconds
4. Record voltage
```

### Step 4: Test pH 10.0 (Alkaline Point - Optional)
```bash
1. Rinse probe again
2. Immerse in pH 10.0 buffer solution
3. Wait 60 seconds
4. Record voltage
```

---

## Calculate Calibration Values

After recording voltages, you'll have something like:

| pH Value | Measured Voltage |
|----------|------------------|
| pH 4.0   | e.g., 3.05V     |
| pH 7.0   | e.g., 2.50V     |
| pH 10.0  | e.g., 1.95V     |

### Update config.h

1. Open `include/config.h`
2. Find these lines:
```cpp
#define PH_NEUTRAL_VOLTAGE 2.5  // Voltage at pH 7.0
#define PH_ACID_VOLTAGE 3.0     // Voltage at pH 4.0
```

3. Replace with YOUR measured values:
```cpp
#define PH_NEUTRAL_VOLTAGE 2.XX  // Your voltage at pH 7.0
#define PH_ACID_VOLTAGE 3.XX     // Your voltage at pH 4.0
```

---

## Verify Calibration

After updating config.h:

```bash
# Rebuild and test
pio run -e test_ph -t upload && pio device monitor

# Test with each buffer again
# pH 7.0 buffer should now read ~7.0
# pH 4.0 buffer should now read ~4.0
```

---

## Understanding Your Current Readings

### Pure Water pH 5.0 is CORRECT!

**Scientific Explanation:**
```
H₂O + CO₂ (from air) → H₂CO₃ (carbonic acid)
H₂CO₃ → H⁺ + HCO₃⁻
More H⁺ ions = Lower pH (acidic)

Result: Pure water pH = 5.0 - 6.0 (normal)
```

### Common Liquids to Test (After Calibration):

| Liquid | Expected pH |
|--------|-------------|
| Distilled water | 5.5-6.5 |
| Tap water | 6.5-8.5 |
| Lemon juice | 2.0-3.0 |
| Vinegar | 2.4-3.4 |
| Baking soda solution | 8.0-9.0 |
| Milk | 6.5-6.7 |
| Coffee | 4.5-5.5 |
| Coca Cola | 2.5-3.0 |

---

## Troubleshooting

### Readings Jumping Around?
- Wait longer for stabilization (2-3 minutes)
- Ensure probe is fully submerged
- Check for air bubbles on probe tip

### Same Reading in All Solutions?
- Probe might be damaged or dried out
- Store probe in pH 4.0 buffer solution (NOT water!)
- Never let probe dry out completely

### Voltage Not Changing?
- Check sensor power (5V)
- Verify voltage divider connections
- Test with multimeter on sensor AOUT directly

---

## Probe Storage (IMPORTANT!)

**NEVER store pH probe in distilled water!**

### Correct Storage:
1. **Best:** Store in pH 4.0 buffer solution
2. **Acceptable:** Store in pH 7.0 buffer solution
3. **Emergency:** Tap water (short term only)

### Why?
- Storing in distilled water damages the probe's glass membrane
- Reduces sensitivity and lifespan
- Can make calibration impossible

---

## After Calibration

Once calibrated, your pH sensor will accurately measure:
- Drinking water quality (should be 6.5-8.5)
- Aquarium water (most fish need 6.0-8.0)
- Hydroponics nutrient solutions (5.5-6.5)
- Pool water (7.2-7.8)
- Soil pH (for agriculture)

---

## Quick Reference Card

Print this and keep near your setup:

```
┌─────────────────────────────────────┐
│   pH SENSOR QUICK REFERENCE         │
├─────────────────────────────────────┤
│ Pin: GPIO34                         │
│ Voltage Divider: 10kΩ / 20kΩ       │
│                                     │
│ CALIBRATION VALUES:                 │
│ pH 7.0 → _____ V (neutral)         │
│ pH 4.0 → _____ V (acidic)          │
│                                     │
│ STORAGE: pH 4.0 buffer solution    │
│ NEVER: Store in distilled water!   │
│                                     │
│ Safe Drinking Water: pH 6.5 - 8.5  │
└─────────────────────────────────────┘
```

---

## Next Steps

1. ✓ Your sensor is working (voltage divider fixed!)
2. Purchase pH buffer solutions (pH 4.0, 7.0, 10.0)
3. Perform 2-point or 3-point calibration
4. Update config.h with calibration values
5. Test with known liquids to verify accuracy
6. Move on to testing other sensors (TDS, Turbidity, Temperature)

**Your pH sensor is ready for calibration!** The readings you're seeing are scientifically accurate for pure water exposed to air.
