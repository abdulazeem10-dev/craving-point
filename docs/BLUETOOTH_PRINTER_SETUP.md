# Bluetooth Thermal Printer Setup Guide (Mobile)

## Overview
This guide explains how to set up and use Bluetooth thermal printer support on the Al-Farooq POS mobile app.

---

## What You Need

### Hardware
- **Bluetooth Thermal Printer** (80mm or 58mm)
  - Popular models: Zebra ZebraDesktop, Star Micronics, Epson TM-P20
  - Must support ESC/POS protocol
- **Android Phone/Tablet** with Bluetooth 4.0+
  - iOS support requires additional native code

### Software
- Al-Farooq POS mobile app (v1.0.0+)
- Printer drivers installed on printer (usually pre-installed)

---

## Step 1: Pair Your Bluetooth Printer

### On Android:
1. **Open Settings** → **Bluetooth**
2. **Turn on Bluetooth**
3. Put printer in **Pairing Mode** (usually hold power button for 3-5 seconds)
4. Find printer name in available devices (e.g., "ZebraDesktop", "STAR PRINTER")
5. Tap to pair
6. Enter PIN if prompted (default is usually **0000** or **1234**)

### Printer PIN defaults by brand:
| Brand | Default PIN |
|-------|-------------|
| Zebra | 0000 |
| Star Micronics | 0000 |
| Epson | 0000 |
| Bixolon | 0000 |

---

## Step 2: Connect Printer in App

### From the Checkout Screen:
1. Tap **⚙️ Settings** button in the top-right
2. Tap **🔍 Scan** button to search for nearby Bluetooth printers
3. Your paired printer should appear in the list
4. Tap on printer to connect
5. When connected, the button will show **✓ Connected**

### From App Menu:
1. Go to **Printer Settings** (if available in main menu)
2. Same steps as above

---

## Step 3: Enable Auto-Print (Optional)

After connecting a printer:

1. **Go to Printer Settings**
2. Toggle **Auto Print** to **ON**
3. Now every receipt will automatically print after payment

---

## Step 4: Print a Receipt

### Manual Print:
1. During checkout, after selecting payment method
2. Tap the **Print** button (shows as **🖨️ Print** or **🔵 BT** if Bluetooth connected)
3. Receipt will be sent to printer
4. Check printer for output

### Auto-Print:
1. When auto-print is enabled and printer is connected
2. After tapping **Pay**, receipt prints automatically
3. No additional action needed

### Test Print:
1. Go to **Printer Settings**
2. Connect a printer
3. Tap **📄 Print Test Receipt**
4. A sample receipt will print

---

## Troubleshooting

### "No Printers Found"
- **Printer not in pairing mode**: Press and hold power button on printer
- **Bluetooth not on**: Enable Bluetooth in phone settings
- **Printer too far**: Move phone closer to printer (within 10 meters)
- **Printer not paired**: Pair printer first in Bluetooth settings

### "Connection Failed"
- **Wrong PIN**: Re-pair printer with correct PIN (usually 0000)
- **Printer in use**: Restart printer and try again
- **Phone Bluetooth issue**: Restart phone or toggle Bluetooth off/on

### "Nothing Prints"
- **Check paper**: Printer needs thermal paper (usually 80mm rolls)
- **Printer powered on**: Check LED indicator on printer
- **Printer in sleep mode**: Tap any button on printer to wake it
- **Receipt too long**: Very long receipts may not print (max ~20 items)

### "Garbage Characters" or Corrupted Print
- **Printer compatibility**: Not all printers support ESC/POS
- **Printer firmware**: Update printer firmware to latest version
- **Connection unstable**: Try reconnecting printer

### "Print Is Blurry or Faint"
- **Printer needs cleaning**: Clean printer head with alcohol wipes
- **Low battery**: Charge printer (if battery-powered)
- **Paper quality**: Use original thermal paper

---

## Receipt Format

The receipt automatically includes:
- Restaurant name: Al-Farooq Restaurant
- Order number (last 6 digits)
- Timestamp
- Itemized list of ordered items with quantities and prices
- Subtotal
- Discount (if applied)
- **Total amount**
- Payment method (Cash / Card / UPI)
- Thank you message

**Receipt width**: Formatted for 32-character thermal printers (80mm)

---

## Supported Printers

These printers are known to work well with ESC/POS:

| Manufacturer | Model | Paper Width | Notes |
|---|---|---|---|
| Zebra | ZebraDesktop | 80mm, 58mm | Reliable, quick printing |
| Star Micronics | mPOP, SM-S210i | 80mm, 58mm | Popular, fast |
| Epson | TM-P20, TM-m30 | 80mm, 58mm | Good quality prints |
| Bixolon | SRP-Q200 | 80mm, 58mm | Compact design |
| Sunmi | V2, V2 Pro | 80mm | Built-in display |

---

## Tips for Best Results

✅ **Keep paper stocked** in printer  
✅ **Test print first** before busy service  
✅ **Use quality thermal paper** (not regular paper)  
✅ **Keep printer within 10m** of phone  
✅ **Charge battery printer regularly** if battery-powered  
✅ **Have a backup printer** for reliability  
✅ **Reconnect printer** if it disconnects after extended idle time  

---

## Technical Details

### ESC/POS Protocol
- Standard thermal printer protocol
- Supported by most modern thermal printers
- Uses escape sequences for formatting (bold, alignment, paper cut)

### Bill Formatting
- **Line width**: 32 characters (80mm printer)
- **Font**: Monospace
- **Encoding**: UTF-8 (supports ₹ symbol)

### Bluetooth Connection
- Uses standard Android Bluetooth APIs
- Requires Bluetooth 4.0 or higher
- Connection range: ~10 meters (line of sight)
- Reconnects automatically after disconnection

---

## Support

If you encounter issues:
1. Check this guide's troubleshooting section
2. Review printer manufacturer's documentation
3. Try resetting both phone and printer
4. Contact support with printer model and error message

---

## Next Steps

After setup:
1. **Train staff** on how to connect and print
2. **Stock thermal paper** rolls
3. **Test with mock orders** before service
4. **Keep printer maintained** (clean head regularly)
5. **Keep phone charged** (use USB-C power bank if needed)

---

## Common Questions

**Q: Can I use with iPhone?**  
A: Currently Android only. iOS support requires additional native code.

**Q: Does it print over WiFi?**  
A: This setup is Bluetooth only. For WiFi printers, see THERMAL_PRINTER_SETUP.md

**Q: Can I print to multiple printers?**  
A: Currently one printer at a time. Swapping printers requires reconnecting in settings.

**Q: What if printer goes to sleep?**  
A: Tap any button on printer to wake it, then try printing again.

**Q: How long are receipts?**  
A: Approximately 100-150mm depending on number of items (usually fits 1-2 rolls)

---

## Privacy & Security

- Printer connection data is stored locally on device only
- Receipts are not stored in cloud
- Bluetooth pairing is encrypted
- Printer MAC address is stored in app settings

---

## Updates & Improvements

Planned features:
- [ ] iOS support
- [ ] Multi-printer management
- [ ] Custom receipt design
- [ ] Receipt reprinting
- [ ] Printer status monitoring
- [ ] WiFi printer support

---

Last updated: December 2026
