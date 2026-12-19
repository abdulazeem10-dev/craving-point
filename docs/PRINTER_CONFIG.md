# 🖨️ Printer Configuration - DO THIS NOW

## Step 1️⃣: Find Your Printer's IP Address

### On Your Thermal Printer:
1. **Turn ON** your thermal printer
2. Press **MENU** button
3. Navigate to: **NETWORK** or **SETTINGS**
4. Look for: **IPv4 Address** or **IP Address**
5. Write it down: `192.168.1.___`

**Example:** `192.168.1.50`

---

## Step 2️⃣: Configure Backend

### Edit this file:
```
backend/print-service.js
```

### Find this section (around line 11):
```javascript
this.printers = {
  'thermal-80': { host: 'localhost', port: 9100, name: 'Thermal 80mm' },
  'thermal-58': { host: 'localhost', port: 9101, name: 'Thermal 58mm' },
```

### Replace with YOUR printer IP:
```javascript
this.printers = {
  'thermal-80': { 
    host: '192.168.1.50',      // ← PUT YOUR PRINTER IP HERE!
    port: 9100, 
    name: 'Kitchen Printer' 
  },
  'thermal-58': { 
    host: '192.168.1.51',      // If you have a second printer
    port: 9100, 
    name: 'Counter Printer' 
  },
```

**Example if your printer IP is `192.168.1.50`:**
```javascript
this.printers = {
  'thermal-80': { host: '192.168.1.50', port: 9100, name: 'Kitchen Printer' },
};
```

---

## Step 3️⃣: Test Connection

### Run this command:
```bash
cd backend
node test-printer.js thermal-80
```

### You should see:
```
✅ Connection Successful!
   Printer: Kitchen Printer
📄 Printing test bill...
✅ Print Successful!
```

**If it fails:**
- Double-check printer IP
- Verify printer is powered ON
- Ensure printer is on WiFi
- Ping test: `ping 192.168.1.50`

---

## Step 4️⃣: Start Backend Server

```bash
cd backend
node server-v2.js
```

**You should see:**
```
✅ Server running on port 3000
✅ Connected to database
```

**Keep this running while using POS!**

---

## Step 5️⃣: Get Your Desktop IP

### Windows:
```
1. Open Command Prompt
2. Type: ipconfig
3. Find: "IPv4 Address: 192.168.x.x"
```

### Mac:
```
1. Apple Menu → System Preferences
2. Network
3. Find IPv4 Address
```

**Example:** `192.168.1.100`

---

## Step 6️⃣: Access POS

### On Desktop/Laptop:
```
http://192.168.1.100:3000
```

### On Mobile Phone (same WiFi):
```
http://192.168.1.100:3000
```

---

## ✅ Test Print

1. Create order on POS
2. Click **Payment** → Select payment method
3. Click **Confirm Payment**
4. Click **Print** button
5. Select: **Kitchen Printer**
6. Click **Print**
7. ✅ **Bill prints!**

---

## 📋 Configuration Checklist

- [ ] Found printer IP address
- [ ] Updated `backend/print-service.js` with printer IP
- [ ] Ran test: `node test-printer.js thermal-80` ✅
- [ ] Backend server running: `node server-v2.js`
- [ ] Found desktop IP: `ipconfig`
- [ ] Desktop accesses: `http://your-ip:3000`
- [ ] Mobile on same WiFi
- [ ] Test print from desktop ✅
- [ ] Test print from mobile ✅

---

## 🆘 Troubleshooting

| Problem | Solution |
|---------|----------|
| "Connection Failed" | Check printer IP in print-service.js |
| "Ping timeout" | Printer not on network or powered off |
| "Can't access on phone" | Phone must be on same WiFi |
| "Nothing prints" | Check printer has paper |

---

## 📞 Quick Help

**Can't find printer IP?**
- Check printer's display menu
- Or check your WiFi router for connected devices

**Backend won't start?**
- Verify Node.js is installed: `node --version`
- Check port 3000 isn't in use

**Still having issues?**
- Read: `THERMAL_PRINTER_SETUP.md`
- Read: `PRINTER_QUICKSTART.md`

---

**Once configured, your POS will print directly to your thermal printer!** 🎉
