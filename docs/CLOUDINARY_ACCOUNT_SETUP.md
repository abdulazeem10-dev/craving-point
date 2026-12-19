# Complete Cloudinary Account Setup Guide

This guide walks you through creating a Cloudinary account and configuring it for Al-Farooq POS.

---

## **Step 1: Create a Cloudinary Account**

### **1.1 Go to Cloudinary Website**
1. Open your browser and go to: **https://cloudinary.com**
2. Click the **"Sign Up"** button (top-right corner)

### **1.2 Choose Sign-Up Method**
You can sign up using:
- **Email** (recommended for restaurant use)
- **Google Account**
- **GitHub Account**

**For Email Sign-Up:**
1. Click **"Sign up with Email"**
2. Enter your details:
   - **Full Name:** e.g., "Al-Farooq Restaurant"
   - **Email:** Your restaurant email or personal email
   - **Password:** Create a strong password (min 8 characters)
   - **Confirm Password:** Repeat the password
3. Check the box: "I agree to Cloudinary's Terms of Service"
4. Click **"Sign Up"**

### **1.3 Verify Your Email**
1. Check your email inbox (may take 1-2 minutes)
2. Look for email from **noreply@cloudinary.com**
3. Click the **"Verify Email"** link in the email
4. You'll be redirected to Cloudinary dashboard

### **1.4 Complete Your Profile**
1. **Company Name:** "Al-Farooq Restaurant" (or your restaurant name)
2. **Use Case:** Select "Food & Beverage"
3. **Click "Next"**

---

## **Step 2: Understand Your Cloudinary Dashboard**

### **2.1 Dashboard Overview**
Once logged in, you'll see the main dashboard with:

```
Cloudinary Dashboard
├── Cloud Name (top-left)      ← You'll need this!
├── Storage Info (center)       ← Shows usage
├── Recent Uploads (right)      ← Images you've uploaded
└── Settings (top-right menu)  ← Find API Keys here
```

### **2.2 Find Your Cloud Name**
1. Look at the **top-left corner** of the dashboard
2. You'll see text that says:
   ```
   Cloud Name: xyz123abc
   ```
3. **Write this down** - you'll need it for `.env`

**Example:**
```
Your Cloud Name might look like: "dh5ft7k9a" or "restaurant-abc"
```

---

## **Step 3: Get Your API Credentials**

### **3.1 Access API Keys**
1. Click the **"Settings"** icon (gear ⚙️) in the top-right corner
2. Click **"API Keys"** from the left menu
3. You'll see:
   - ✅ **API Key** (safe to share - visible here)
   - ✅ **API Secret** (NEVER share this!)
   - ❌ Regenerate buttons (don't click unless needed)

### **3.2 Copy Your Credentials**

**Cloud Name:**
- Already noted from dashboard top-left
- Format: Usually 8-10 characters

**API Key:**
1. Click the **copy icon** next to "API Key"
2. Or manually select and copy the text
3. Example: `847364982736498`

**API Secret:**
1. Click the **eye icon** to reveal the secret
2. Click the **copy icon** to copy it
3. Example: `a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6`

> ⚠️ **IMPORTANT:** Keep your API Secret safe! Never commit it to GitHub or share it publicly.

---

## **Step 4: Add Credentials to Your Backend**

### **4.1 Locate Your `.env` File**

Navigate to your backend folder:
```bash
cd backend
```

Check if `.env` file exists:
- If it exists: **Edit it**
- If it doesn't exist: **Create it** (copy from `.env.example`)

### **4.2 Create `.env` from Example**

```bash
# Navigate to backend folder
cd backend

# Copy the example file
cp .env.example .env
```

### **4.3 Edit Your `.env` File**

Open `backend/.env` in your text editor and add/update:

```env
# Existing variables (keep these)
PORT=10000
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/al_farook
JWT_SECRET=your-long-random-secret-string
PLATFORM_ADMIN_EMAIL=admin@example.com
PLATFORM_ADMIN_PASSWORD=your-password
FRONTEND_ORIGIN=https://your-frontend.vercel.app

# Add these Cloudinary variables
CLOUDINARY_CLOUD_NAME=your-cloud-name-here
CLOUDINARY_API_KEY=your-api-key-here
CLOUDINARY_API_SECRET=your-api-secret-here
```

### **4.4 Fill in Your Values**

Replace the placeholders with your actual credentials:

**Example `.env` file:**
```env
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret
```

### **4.5 Save the File**

- If using VS Code: `Ctrl+S` (Windows) or `Cmd+S` (Mac)
- If using text editor: Save normally

---

## **Step 5: Verify Installation**

### **5.1 Install Dependencies**

```bash
# In the backend folder
cd backend

# Install npm packages (includes cloudinary and multer)
npm install
```

You should see:
```
added X packages in X seconds
```

### **5.2 Test the Setup**

**Start your backend server:**
```bash
npm start
```

You should see output like:
```
Server listening on port 10000
Cloudinary initialized
Database connected
```

If you see any errors, check:
1. `.env` file has correct values
2. No extra spaces in `CLOUDINARY_CLOUD_NAME`
3. `npm install` completed successfully

---

## **Step 6: Test Image Upload**

### **6.1 Upload a Test Image**

**Using the frontend helper (easiest):**

1. Create a simple HTML file to test:

```html
<!DOCTYPE html>
<html>
<head>
    <title>Cloudinary Test</title>
    <style>
        body { font-family: Arial; padding: 20px; }
        input { margin: 10px 0; }
        img { max-width: 300px; border: 1px solid #ccc; margin-top: 20px; }
    </style>
</head>
<body>
    <h1>Test Cloudinary Upload</h1>
    
    <input type="file" id="imageInput" accept="image/*" />
    <button onclick="testUpload()">Upload Image</button>
    
    <div id="result"></div>
    <img id="preview" style="display:none;" />
    
    <script src="cloudinary-upload.js"></script>
    <script>
        async function testUpload() {
            const file = document.getElementById('imageInput').files[0];
            if (!file) {
                alert('Please select an image');
                return;
            }
            
            try {
                console.log('Uploading...');
                const result = await uploadImageToCloudinary(file);
                console.log('Upload successful!', result);
                
                document.getElementById('result').innerHTML = `
                    <h3>✅ Upload Successful!</h3>
                    <p><strong>URL:</strong> ${result.url}</p>
                    <p><strong>Size:</strong> ${result.width}x${result.height}</p>
                `;
                
                document.getElementById('preview').src = result.url;
                document.getElementById('preview').style.display = 'block';
            } catch (error) {
                console.error('Upload failed:', error);
                alert('Upload failed: ' + error.message);
            }
        }
    </script>
</body>
</html>
```

2. Save as `test-upload.html` in your `frontend` folder
3. Open it in your browser
4. Select an image and click **"Upload Image"**
5. You should see:
   - ✅ Image preview
   - ✅ Cloudinary URL
   - ✅ Image dimensions

### **6.2 Verify in Cloudinary Dashboard**

1. Go back to **https://cloudinary.com/console**
2. Check the **"Media Library"** section
3. You should see your uploaded test image in folder: `/al-farooq/`

---

## **Step 7: Cloudinary Dashboard Overview**

### **7.1 Useful Dashboard Sections**

**Media Library** (left menu)
- View all uploaded images
- Delete images if needed
- Organize by folder

**Usage** (top-right)
- See how much storage you're using
- Free tier: 25GB storage

**Settings** (gear icon)
- **Account Settings:** Update profile
- **Security:** Manage access control
- **Upload:** Configure upload settings

### **7.2 Organize Images**

Your images are automatically organized:
```
al-farooq/
├── restaurant-123/
│   ├── AF001.jpg (Fried Rice)
│   ├── AF002.jpg (Schezwan Rice)
│   └── AF045.jpg (Bhel)
├── restaurant-456/
│   ├── AF001.jpg
│   └── AF002.jpg
```

Each restaurant has its own folder for easy management.

---

## **Step 8: Common Issues & Solutions**

### **Issue: "Image upload is not configured"**

**Cause:** Cloudinary variables missing from `.env`

**Solution:**
1. Check `.env` file exists in `backend/` folder
2. Verify these lines exist:
   ```env
   CLOUDINARY_CLOUD_NAME=your-value
   CLOUDINARY_API_KEY=your-value
   CLOUDINARY_API_SECRET=your-value
   ```
3. Restart your backend server: `npm start`

---

### **Issue: "Failed to upload image"**

**Cause:** Wrong API credentials or file too large

**Solution:**
1. Check API credentials in `.env` match Cloudinary dashboard
2. Verify file size < 5MB
3. Use JPEG, PNG, WebP, or GIF format
4. Check no extra spaces in `.env` values

```env
# ✓ Correct
CLOUDINARY_API_KEY=your-cloudinary-api-key

# ✗ Wrong (extra space)
CLOUDINARY_API_KEY= your-cloudinary-api-key
```

---

### **Issue: "No Cloud Name provided"**

**Cause:** `CLOUDINARY_CLOUD_NAME` is empty or missing

**Solution:**
```bash
# Check your .env file
cat backend/.env | grep CLOUDINARY

# Should output:
# CLOUDINARY_CLOUD_NAME=your-cloud-name
# CLOUDINARY_API_KEY=xxxxx
# CLOUDINARY_API_SECRET=xxxxx
```

---

## **Step 9: Security Best Practices**

### **9.1 Protect Your API Secret**

✅ **DO:**
- Store API Secret only in `.env` file
- Add `.env` to `.gitignore` (already done)
- Rotate API Secret regularly in Cloudinary dashboard
- Use environment variables in production

❌ **DON'T:**
- Commit `.env` to GitHub
- Share API Secret with anyone
- Use API Secret in frontend code
- Put API Secret in URLs

### **9.2 Check `.gitignore`**

Verify your `.gitignore` file has:
```
backend/.env
backend/.env.local
backend/node_modules/
```

---

## **Step 10: Production Deployment**

### **10.1 Vercel (Frontend)**

1. Go to your Vercel project: https://vercel.com
2. Click **"Settings"** → **"Environment Variables"**
3. No action needed for Cloudinary (it's on backend)

### **10.2 Render (Backend)**

1. Go to your Render service: https://dashboard.render.com
2. Click your backend service
3. Go to **"Environment"** section
4. Add these environment variables:
   ```
   CLOUDINARY_CLOUD_NAME = your-cloud-name
   CLOUDINARY_API_KEY = your-api-key
   CLOUDINARY_API_SECRET = your-api-secret
   ```
5. Click **"Deploy"** to redeploy with new variables

### **10.3 Verify Production**

1. Go to your production URL
2. Try uploading an image through menu
3. Check Cloudinary Media Library for new image
4. Verify image displays correctly in menu

---

## **Free Tier Limits**

Cloudinary's free plan includes:
- **25 GB Storage** ✅ (plenty for restaurants)
- **25 GB Bandwidth** ✅ (monthly)
- **1 Million Transformations** ✅
- **Automatic image optimization** ✅
- **CDN delivery** ✅

**When to upgrade:** Only if you exceed 25GB storage

---

## **Quick Reference**

| Step | What to Do | Where |
|------|-----------|-------|
| 1 | Create account | cloudinary.com |
| 2 | Note Cloud Name | Dashboard top-left |
| 3 | Copy API Key | Settings → API Keys |
| 4 | Copy API Secret | Settings → API Keys |
| 5 | Add to `.env` | backend/.env |
| 6 | Run `npm install` | backend folder |
| 7 | Start server | `npm start` |
| 8 | Test upload | Test HTML file |
| 9 | Verify in dashboard | Media Library |
| 10 | Deploy to production | Render/Vercel |

---

## **Still Need Help?**

### **Resources:**
- **Cloudinary Support:** https://support.cloudinary.com
- **Cloudinary Dashboard:** https://cloudinary.com/console
- **Documentation:** https://cloudinary.com/documentation

### **Common Questions:**

**Q: Is Cloudinary free?**
A: Yes! Free tier supports 25GB storage, which is more than enough.

**Q: Where are my images stored?**
A: On Cloudinary's secure cloud servers (CDN-backed for fast delivery).

**Q: Can I delete images later?**
A: Yes, through Cloudinary Media Library or API.

**Q: What if I exceed free tier?**
A: Cloudinary will notify you. You can upgrade to paid plan or delete old images.

---

**Cloudinary Account Setup Complete! 🎉**

Next: Follow `CLOUDINARY_SETUP.md` for integration testing.

---

**Last Updated:** December 2024
**Al-Farooq POS v2.0**
