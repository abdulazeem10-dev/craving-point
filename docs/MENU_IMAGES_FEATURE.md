# Menu Item Image Upload Feature

## Overview
This feature allows restaurant admins to upload and manage images for menu items in the Al-Farooq POS system. Images are stored securely in Cloudinary cloud storage.

## Features

✅ **Easy Image Upload**
- Drag & drop interface for quick uploads
- Support for JPEG, PNG, WebP, and GIF formats
- Up to 5MB per image

✅ **Variant Images**
- Upload separate images for each variant (Veg, Chicken, Egg, etc.)
- Display variant-specific images in the POS

✅ **Cloud Storage**
- All images stored securely in Cloudinary
- Automatic CDN delivery for fast loading
- Organized folder structure per restaurant

✅ **User-Friendly Interface**
- Simple admin dashboard
- Real-time preview before upload
- Status notifications for success/failure

## Setup

### Backend Endpoints

#### Upload Menu Item Image
**POST** `/api/menu-items/{itemId}/image`

**Headers:**
```
Authorization: Bearer {token}
Content-Type: multipart/form-data
```

**Form Data:**
- `image` (file) - Image file to upload
- `variant` (optional) - Variant key (e.g., "veg", "chicken")

**Response:**
```json
{
  "url": "https://cloudinary.com/...",
  "publicId": "al-farooq/restaurant-id/menu-items/AF001",
  "width": 800,
  "height": 600,
  "itemId": "AF001",
  "variant": null
}
```

#### Get Menu Item Images
**GET** `/api/menu-items/{itemId}/images`

**Headers:**
```
Authorization: Bearer {token}
```

**Response:**
```json
{
  "itemId": "AF001",
  "name": "Fried Rice",
  "image": "https://cloudinary.com/...",
  "variantImages": {
    "veg": "https://cloudinary.com/...",
    "chicken": "https://cloudinary.com/..."
  }
}
```

### Frontend Usage

#### Using the Image Upload Manager

```javascript
// HTML
<div id="imageUploadManager"></div>

// JavaScript
<script src="menu-image-upload.js"></script>
<script>
  new MenuImageUploadManager('imageUploadManager', {
    apiUrl: 'https://your-api.com',
    token: 'your-auth-token'
  });
</script>
```

#### Access the Admin Dashboard
Navigate to: `/admin-menu-images.html`

## Menu Item Data Structure

After uploading images, menu items now include:

```javascript
{
  id: "AF001",
  name: "Fried Rice",
  category: "Rice",
  price: 100,
  image: "https://cloudinary.com/.../AF001.jpg",        // Main item image
  variantImages: {
    veg: "https://cloudinary.com/.../AF001-veg.jpg",
    chicken: "https://cloudinary.com/.../AF001-chicken.jpg"
  },
  variants: [
    { key: 'veg', label: 'Veg', ... },
    { key: 'chicken', label: 'Chicken', ... }
  ]
}
```

## Display Images in POS

### In Menu List
```html
<div class="menu-item">
  <img src="${item.image}" alt="${item.name}" style="width: 100%; border-radius: 12px;">
  <h3>${item.name}</h3>
</div>
```

### For Variants
```html
<div class="variant-image">
  <img src="${item.variantImages[selectedVariant]}" alt="${variantLabel}">
</div>
```

## Environment Variables

Required in `.env`:
```
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

## Security

- **Authentication Required**: Only logged-in admins can upload images
- **File Validation**: Only image files allowed (5MB max)
- **Cloudinary Security**: Images stored in private folders per restaurant
- **CDN Delivery**: Secure HTTPS URLs for all images

## File Structure

```
frontend/
├── admin-menu-images.html          # Admin dashboard
├── menu-image-upload.js            # Upload manager class
└── cloudinary-upload.js            # Base upload utility

backend/
└── server-v2.js                    # API endpoints
    ├── POST /api/menu-items/{id}/image
    └── GET /api/menu-items/{id}/images
```

## Browser Compatibility

- Chrome/Edge 60+
- Firefox 55+
- Safari 11+
- Mobile browsers (iOS Safari, Chrome Mobile)

## Troubleshooting

### Upload Failed
- Check image file size (max 5MB)
- Verify image format (JPEG, PNG, WebP, GIF)
- Check internet connection
- Ensure authentication token is valid

### Images Not Displaying
- Verify Cloudinary URL is correct
- Check image CORS settings
- Clear browser cache
- Verify restaurant ID matches in folder path

### Cloudinary Not Configured
- Add environment variables to `.env`
- Restart backend server
- Check Cloudinary API credentials

## Future Enhancements

- Batch upload multiple images
- Image cropping/optimization
- Image deletion
- Image gallery for each item
- AI-powered menu suggestions based on images

## API Rate Limits

- 300 uploads per hour per restaurant
- 5MB per image
- File validation on client and server

## Support

For issues or feature requests, please contact:
- Backend: Check `server-v2.js` logs
- Frontend: Check browser console
- Cloudinary: Visit https://cloudinary.com/console
