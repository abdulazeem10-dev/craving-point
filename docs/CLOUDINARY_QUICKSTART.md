# Cloudinary Setup - Quick Start Checklist ⚡

Print this or keep open while setting up!

---

## **5-Minute Setup**

### **☐ 1. Create Cloudinary Account (2 min)**
- [ ] Go to https://cloudinary.com
- [ ] Click "Sign Up"
- [ ] Enter email and password
- [ ] Verify email (check inbox)
- [ ] ✅ Dashboard appears

### **☐ 2. Get Your Credentials (1 min)**

**Cloud Name:**
- [ ] Log into Cloudinary
- [ ] Look at **top-left** of dashboard
- [ ] Find: `Cloud Name: ___________`
- [ ] Write it down: `___________________`

**API Key:**
- [ ] Click Settings ⚙️ (top-right)
- [ ] Click "API Keys" (left menu)
- [ ] Copy the **API Key** field
- [ ] Write it down: `___________________`

**API Secret:**
- [ ] On same API Keys page
- [ ] Click the **👁️ eye icon** to show
- [ ] Copy the **API Secret** field
- [ ] Write it down: `___________________`

### **☐ 3. Add to Backend `.env` (1 min)**

```bash
# Navigate to backend folder
cd backend

# Open (or create) .env file
# Add these three lines:

CLOUDINARY_CLOUD_NAME=your-cloud-name-here
CLOUDINARY_API_KEY=your-api-key-here
CLOUDINARY_API_SECRET=your-api-secret-here

# Save the file
```

**Example filled in:**
```env
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret
```

### **☐ 4. Install & Test (1 min)**

```bash
# In backend folder
npm install

# Start server
npm start

# Should see: "Cloudinary initialized"
```

### **☐ 5. Done! ✅**
Your Cloudinary integration is ready!

---

## **What You Got:**

✅ Cloudinary account with 25GB free storage
✅ Image upload to cloud (not local server)
✅ Fast CDN delivery
✅ Automatic image optimization
✅ Easy image management dashboard

---

## **Quick Links**

| Task | Link |
|------|------|
| Cloudinary Login | https://cloudinary.com/console |
| API Keys | https://cloudinary.com/console/settings/api_keys |
| Media Library | https://cloudinary.com/console/media_library |
| View Settings | https://cloudinary.com/console/settings |

---

## **Testing Image Upload**

**Step 1: Create test file**
```html
<!-- Save as frontend/test-upload.html -->
<input type="file" id="file" accept="image/*" />
<button onclick="upload()">Upload</button>
<img id="preview" style="max-width:300px;margin-top:20px" />

<script src="cloudinary-upload.js"></script>
<script>
async function upload() {
  const file = document.getElementById('file').files[0];
  const result = await uploadImageToCloudinary(file);
  document.getElementById('preview').src = result.url;
  console.log('✅ Uploaded:', result.url);
}
</script>
```

**Step 2: Open in browser**
- Open `test-upload.html` in your web browser
- Select an image
- Click "Upload"
- See image preview + URL in console

**Step 3: Verify**
- Go to Cloudinary dashboard
- Check "Media Library"
- See your image in `/al-farooq/` folder

---

## **Troubleshooting**

| Error | Fix |
|-------|-----|
| "Image upload is not configured" | Check `.env` has CLOUDINARY_CLOUD_NAME |
| "No file provided" | Check file input name is `image` |
| "Failed to upload" | Verify API credentials in `.env` |
| File too large | Use image < 5MB |
| Wrong format | Use JPEG, PNG, WebP, or GIF |

---

## **Common Questions**

**Q: Where do I find my Cloud Name?**
A: Cloudinary dashboard top-left corner (next to logo)

**Q: How do I get API Key and Secret?**
A: Settings ⚙️ → API Keys (left menu)

**Q: Is API Secret safe to share?**
A: NO! Keep it secret like a password. Never commit to GitHub.

**Q: Where does .env go?**
A: `backend/` folder (same as server-v2.js and package.json)

**Q: What if I lose my API Secret?**
A: Regenerate it: Settings → API Keys → "Regenerate API Secret"

**Q: Is Cloudinary free?**
A: Yes! Free tier gives 25GB storage (plenty for restaurants)

**Q: Can I move images between restaurants?**
A: Yes, they're organized by restaurantId in `/al-farooq/` folder

---

## **What Happens Next**

After setup, when you add an image to menu:

1. **Menu Admin** uploads image
2. **Frontend** sends to `/api/upload` endpoint
3. **Backend** uploads to Cloudinary
4. **Cloudinary** returns secure URL
5. **Database** stores tiny URL (not the image!)
6. **Customer** sees image from Cloudinary CDN

---

## **Files to Reference**

| File | Purpose |
|------|---------|
| `CLOUDINARY_ACCOUNT_SETUP.md` | Detailed setup guide |
| `CLOUDINARY_SETUP.md` | Integration guide |
| `frontend/cloudinary-upload.js` | Upload helper code |
| `backend/.env.example` | Example environment file |

---

## **Need More Details?**

📖 Read: `CLOUDINARY_ACCOUNT_SETUP.md` (step-by-step with examples)
📚 Read: `CLOUDINARY_SETUP.md` (technical documentation)
💻 Read: `frontend/cloudinary-upload.js` (code examples)

---

**Setup Time: 5-10 minutes**
**Difficulty: Easy** ⭐

Good luck! 🚀

---

**Al-Farooq POS v2.0**
