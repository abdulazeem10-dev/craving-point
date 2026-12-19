# Thermal Printer Quick Start Guide

## 🚀 5-Minute Setup

### Step 1: Get Your Printer's IP Address
1. Turn on your thermal printer
2. Press **MENU** on the printer
3. Navigate to **NETWORK** or **SETTINGS**
4. Find **IPv4 Address** (looks like `192.168.1.100`)
5. Write it down!

### Step 2: Configure Backend
Edit `backend/print-service.js` line 11:

```javascript
this.printers = {
  'thermal-80': { 
    host: '192.168.1.100',  // ← PUT YOUR PRINTER IP HERE
    port: 9100,
    name: 'Thermal 80mm' 
  },
  // ... rest of printers
};
```

### Step 3: Test Connection
```bash
cd backend
node test-printer.js thermal-80
```

You should see:
```
✅ Connection Successful!
✅ Print Successful!
```

### Step 4: Add Backend Routes
Add these lines to your `backend/server.js`:

```javascript
const ThermalPrinterService = require('./print-service.js');
const printerService = new ThermalPrinterService();

// Add these endpoints BEFORE app.listen():

app.post('/api/print/bill', async (req, res) => {
  try {
    const { printerId, billData } = req.body;
    const buffer = printerService.formatBill(billData);
    const result = await printerService.print(printerId, buffer);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/print/printers', (req, res) => {
  res.json(Object.entries(printerService.printers).map(([id, config]) => ({
    id, name: config.name
  })));
});
```

### Step 5: Done! 🎉
Just click **Print** on any bill in your POS app:
1. Select printer from dialog
2. Click Print
3. Bill prints immediately!

---

## ✅ Check It Works

1. Open your POS app
2. Create an order and go to bill page
3. Click **Print**
4. Select **Thermal 80mm** (or your printer)
5. Bill should print on your physical printer!

---

## 📋 Printer Models Tested

| Printer | Port | Status |
|---------|------|--------|
| Zebra ZD230 | 9100 | ✅ Works |
| Star Micronics | 9100 | ✅ Works |
| Epson TM-M30 | 9100 | ✅ Works |
| Bixolon SRP | 9100 | ✅ Works |

---

## 🔧 If It Doesn't Work

### Nothing Prints?
- Check IP address is correct
- Verify printer is on (`ping 192.168.1.100`)
- Ensure printer has paper

### "Connection Timeout"?
- Check printer is on same network as computer
- Run `node backend/test-printer.js` to test
- Verify port 9100 is open (Windows Firewall)

### "Invalid Command"?
- Ensure printer supports ESC/POS format
- Check paper width (58mm or 80mm)
- Try test with manufacturer's software first

---

## 📚 More Info

- Full setup guide: `THERMAL_PRINTER_SETUP.md`
- Frontend details: `frontend/PRINTER_INTEGRATION.md`
- API docs: Endpoints listed above

---

## 💡 Tips

✅ Save printer choice (remembers your selection)  
✅ Test on slow sales day first  
✅ Keep backup paper nearby  
✅ Check printer toner/ribbon regularly  

---

Done! Happy printing! 🖨️
