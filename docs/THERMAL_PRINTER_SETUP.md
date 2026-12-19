# Thermal Printer Setup Guide

## Overview
This guide explains how to set up direct thermal printer (ESC/POS) support for your POS system.

## What You Need

### Hardware
- **Thermal Printer** (80mm or 58mm)
  - Zebra, Star, Epson, or similar brands
- **Connection**
  - USB to Network Converter (recommended)
  - Or direct USB connection to computer
  - Or Network Printer (WiFi/Ethernet)

### Software
- Node.js running on your computer
- Thermal printer drivers installed

---

## Setup Steps

### Step 1: Install Printer Drivers

#### Windows
1. Download drivers from your printer manufacturer's website
2. Connect printer via USB
3. Run the installer
4. Test print from Windows Settings > Devices > Printers & Scanners

#### Mac
1. System Preferences > Printers & Scanners
2. Click "+" and add your printer
3. Select from the list or add via IP address

---

### Step 2: Setup Network Bridge (Recommended)

For the POS system to access your printer, you need a network interface:

#### Option A: USB to Network Converter
Most modern thermal printers support this:
1. Get the printer's IP address from its settings menu
2. Connect printer to your network via USB-to-Ethernet adapter
3. Find its IP (usually 192.168.x.x)
4. Update config in next step

#### Option B: Direct USB (Windows only)
1. Install **RawPrinter** or similar USB-to-network bridge
2. It creates a local network interface on port 9100

#### Option C: Shared Network Printer
1. If printer is already on your network:
   - Find its IP address
   - Use that IP in config

---

### Step 3: Configure Print Service

Edit the printer configuration in `backend/print-service.js`:

```javascript
this.printers = {
  'thermal-80': {
    host: '192.168.1.100',  // Your printer's IP address
    port: 9100,              // Standard ESC/POS port
    name: 'Thermal 80mm'
  },
  'thermal-58': {
    host: '192.168.1.101',
    port: 9100,
    name: 'Thermal 58mm'
  },
  'pos-1': {
    host: 'localhost',
    port: 9102,
    name: 'POS Printer 1'
  },
};
```

### Step 4: Test Connection

```bash
# In Node.js console:
const ThermalPrinterService = require('./backend/print-service.js');
const printer = new ThermalPrinterService();

// Test your printer
printer.testPrinter('thermal-80')
  .then(result => console.log('✓ Connected:', result))
  .catch(err => console.error('✗ Failed:', err.message));
```

---

### Step 5: Enable Print API in Backend

Add these routes to your backend server:

```javascript
const ThermalPrinterService = require('./print-service.js');
const printerService = new ThermalPrinterService();

// Test printer connection
app.post('/api/print/test/:printerId', auth, async (req, res) => {
  try {
    const result = await printerService.testPrinter(req.params.printerId);
    res.json(result);
  } catch (err) {
    res.status(503).json({ error: err.message });
  }
});

// Print bill
app.post('/api/print/bill', auth, async (req, res) => {
  try {
    const { printerId, billData } = req.body;
    const buffer = printerService.formatBill(billData);
    const result = await printerService.print(printerId, buffer);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get available printers
app.get('/api/print/printers', auth, (req, res) => {
  res.json(Object.entries(printerService.printers).map(([id, config]) => ({
    id,
    name: config.name,
    host: config.host,
    port: config.port
  })));
});
```

---

## Frontend Integration

The print dialog already supports server-side printing. When printing:

1. Opens printer selection dialog
2. Sends print request to backend API
3. Backend connects to thermal printer
4. Bill prints directly on printer

---

## Troubleshooting

### "Connection Failed"
- **Check IP Address**: Verify printer IP with `ping 192.168.1.x`
- **Check Port**: ESC/POS typically uses port **9100**
- **Firewall**: Allow connections on port 9100

### "Nothing Prints"
- Verify printer has paper
- Check printer is powered on
- Test with manufacturer's print utility first

### "Garbage Characters"
- Ensure printer supports ESC/POS format
- Check baud rate if using serial connection

### "Can't Find Printer"
- Use printer's web interface to find IP address
- Check printer is on same network as computer
- Try `arp -a` to list all network devices

---

## Finding Your Printer's IP

### Method 1: Printer Display
Most printers show IP on their menu screen:
1. Press Menu on printer
2. Navigate to Network Settings
3. Find IPv4 Address

### Method 2: Router Admin Panel
1. Open router settings (192.168.1.1)
2. Find Connected Devices
3. Look for your printer

### Method 3: Network Scanner
Use free tools like:
- **Advanced IP Scanner** (Windows)
- **Nmap** (all platforms)

---

## Common Printer Models

| Manufacturer | Port | Protocol |
|---|---|---|
| Star Micronics | 9100 | ESC/POS |
| Zebra | 9100 | ESC/POS |
| Epson TM | 9100 | ESC/POS |
| Bixolon | 9100 | ESC/POS |

---

## Tips

✅ **Keep paper stocked** in printer  
✅ **Test with small bills first** before busy service  
✅ **Have a backup printer** for reliability  
✅ **Place printer on UPS** for power stability  

---

## Support

If you encounter issues:
1. Check this guide's troubleshooting section
2. Review printer manufacturer's documentation
3. Test with printer's native print utility first
