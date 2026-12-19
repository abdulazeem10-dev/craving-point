# Cloudinary Integration Guide for Al-Farooq POS

## Overview
This guide explains how to set up and use Cloudinary for image uploads in the Al-Farooq POS system. All images are now stored on Cloudinary instead of being embedded as base64 in the database.

## Benefits
- **Reduced database size** - Images are hosted externally, keeping your database lean
- **Faster loading** - Cloudinary provides optimized image delivery with CDN
- **Better performance** - No more 5MB size limits on API payloads
- **Easy management** - View, delete, and organize images in Cloudinary dashboard

## Setup Instructions

### Step 1: Create a Cloudinary Account
1. Go to [cloudinary.com](https://cloudinary.com)
2. Sign up for a free account
3. Verify your email

### Step 2: Get Your Credentials
1. Log in to Cloudinary dashboard
2. Find your **Cloud Name** (top-left of dashboard)
3. Click **Settings** → **API Keys**
4. Copy:
   - Cloud Name
   - API Key
   - API Secret (keep this secret!)

### Step 3: Configure Environment Variables

**Backend (.env file):**
```bash
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

Replace with your actual credentials from Step 2.

### Step 4: Install Dependencies

```bash
cd backend
npm install
```

The installation will add:
- `cloudinary` - Cloudinary SDK
- `multer` - File upload handling

## Usage

### Backend API Endpoint

**POST /api/upload**

Uploads an image file to Cloudinary.

**Authentication:** Required (Bearer token in header)

**Request:**
```javascript
// Using FormData
const formData = new FormData();
formData.append('image', fileInput.files[0]);

const response = await fetch('/api/upload', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
  },
  body: formData,
});
```

**Response (Success):**
```json
{
  "url": "https://res.cloudinary.com/.../image.jpg",
  "publicId": "al-farooq/restaurant123/image",
  "width": 1920,
  "height": 1080
}
```

**Response (Error):**
```json
{
  "error": "No image file provided"
}
```

### Frontend Usage

#### Method 1: Using the Helper Function

Include the helper in your HTML:
```html
<script src="/cloudinary-upload.js"></script>
```

Then use it:
```javascript
// When user selects an image
const fileInput = document.getElementById('imageInput');
fileInput.addEventListener('change', async (e) => {
  try {
    const result = await uploadImageToCloudinary(e.target.files[0]);
    console.log('Image uploaded:', result.url);
    
    // Store the URL in your database
    menuItem.image = result.url;
  } catch (error) {
    alert('Upload failed: ' + error.message);
  }
});
```

#### Method 2: Manual Upload in HTML Form

```html
<form id="menuForm">
  <input type="file" id="imageInput" accept="image/*" required />
  <img id="preview" style="max-width: 200px;" />
  <button type="button" onclick="uploadMenuImage()">Upload Image</button>
</form>

<script>
async function uploadMenuImage() {
  const file = document.getElementById('imageInput').files[0];
  const token = sessionStorage.getItem('al-farooq-token-v2');
  
  const formData = new FormData();
  formData.append('image', file);
  
  try {
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: formData,
    });
    
    if (!res.ok) throw new Error('Upload failed');
    
    const { url } = await res.json();
    document.getElementById('preview').src = url;
    
    // Save to database
    // menuItem.image = url;
  } catch (error) {
    alert('Error: ' + error.message);
  }
}
</script>
```

### Integration with Menu Items

When saving menu items, store the Cloudinary URL:

**Before (Base64):**
```javascript
{
  id: 'AF001',
  name: 'Fried Rice',
  image: 'data:image/jpeg;base64,/9j/4AAQSkZJRg...' // 1-5MB!
}
```

**After (Cloudinary):**
```javascript
{
  id: 'AF001',
  name: 'Fried Rice',
  image: 'https://res.cloudinary.com/your-cloud/image/upload/v1234567890/al-farooq/AF001.jpg'
}
```

## File Specifications

| Specification | Limit |
|--------------|-------|
| **Max File Size** | 5 MB |
| **Allowed Formats** | JPEG, PNG, WebP, GIF |
| **Folder Structure** | `/al-farooq/{restaurantId}/` |
| **Transformation** | Auto-optimized by Cloudinary |

## Example: Complete Menu Item Upload Flow

```javascript
async function saveMenuItemWithImage(menuItem, imageFile) {
  // 1. Upload image to Cloudinary
  let imageUrl = menuItem.image; // Keep existing URL if no new image
  
  if (imageFile) {
    try {
      const uploadResult = await uploadImageToCloudinary(imageFile);
      imageUrl = uploadResult.url;
    } catch (error) {
      console.error('Image upload failed:', error);
      throw error;
    }
  }
  
  // 2. Save menu item with Cloudinary URL
  const itemToSave = {
    ...menuItem,
    image: imageUrl,
  };
  
  // 3. Send to backend API
  const response = await fetch('/api/state', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({
      menu: [itemToSave],
      inventory: [],
      orders: [],
    }),
  });
  
  return await response.json();
}
```

## Troubleshooting

### "Image upload is not configured"
- **Cause:** Cloudinary environment variables are missing
- **Solution:** Add `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` to `.env`

### "Failed to upload image"
- **Cause:** File too large or invalid format
- **Solution:** 
  - File must be < 5MB
  - Use JPEG, PNG, WebP, or GIF
  - Check file integrity

### "No image file provided"
- **Cause:** FormData doesn't have 'image' field
- **Solution:** Ensure form field name is exactly `image`:
  ```javascript
  formData.append('image', file); // ✓ Correct
  formData.append('file', file);  // ✗ Wrong
  ```

### Image URL not loading
- **Cause:** Network error or deleted from Cloudinary
- **Solution:** 
  - Check browser console for CORS errors
  - Verify URL is correct in database
  - Re-upload image to Cloudinary

## Database Migration (Optional)

To migrate existing base64 images to Cloudinary:

```javascript
// Script to convert base64 images to Cloudinary URLs
async function migrateImagesToCloudinary(menu) {
  const updatedMenu = await Promise.all(
    menu.map(async (item) => {
      if (!item.image || !item.image.startsWith('data:')) {
        return item; // Already a URL or no image
      }
      
      // Convert base64 to blob
      const blob = await (await fetch(item.image)).blob();
      const file = new File([blob], `${item.id}.jpg`, { type: 'image/jpeg' });
      
      // Upload to Cloudinary
      try {
        const result = await uploadImageToCloudinary(file);
        return { ...item, image: result.url };
      } catch (error) {
        console.error(`Failed to migrate ${item.id}:`, error);
        return item; // Keep original if migration fails
      }
    })
  );
  
  return updatedMenu;
}
```

## Performance Tips

1. **Optimize Before Upload:**
   ```javascript
   // Resize images before uploading
   async function resizeImage(file, maxWidth = 1200, maxHeight = 1200) {
     return new Promise((resolve) => {
       const img = new Image();
       img.src = URL.createObjectURL(file);
       img.onload = () => {
         const canvas = document.createElement('canvas');
         const ratio = Math.min(maxWidth / img.width, maxHeight / img.height);
         canvas.width = img.width * ratio;
         canvas.height = img.height * ratio;
         canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
         canvas.toBlob(resolve, 'image/jpeg', 0.9);
       };
     });
   }
   ```

2. **Use Cloudinary Transformations:**
   ```javascript
   // Add transformations to Cloudinary URL
   const optimizedUrl = cloudinaryUrl
     .replace('/upload/', '/upload/w_300,h_300,c_fill,f_auto/');
   
   // For thumbnails: w_200,h_200,c_fill
   // For full: w_1200,h_1200,c_fill,f_auto
   ```

## Support & Resources

- **Cloudinary Dashboard:** https://cloudinary.com/console
- **API Documentation:** https://cloudinary.com/documentation/image_upload_api_reference
- **Image Transformations:** https://cloudinary.com/documentation/image_transformation_reference

## Security Notes

1. **API Secret:** Never expose `CLOUDINARY_API_SECRET` in frontend code
2. **Authentication:** Upload endpoint requires valid JWT token
3. **Folder Organization:** Images are stored per restaurant for isolation
4. **Rate Limiting:** Upload endpoint respects tenant rate limits

---

**Last Updated:** December 2024
**Al-Farooq POS v2.0**
