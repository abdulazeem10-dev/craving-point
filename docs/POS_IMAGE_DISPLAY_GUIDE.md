# POS Menu Image Display Enhancement

## 📸 Overview

This enhancement enables the Al-Farooq POS system to display menu item images uploaded to Cloudinary. Images are automatically shown in the menu display, replacing placeholder SVG illustrations when available.

## ✨ Features

✅ **Automatic Image Display**
- Menu items display uploaded images in the menu list
- Falls back to category SVG if no image available
- Supports all image formats (JPEG, PNG, WebP, GIF)

✅ **Variant Images**
- Display different images for each variant (Veg/Chicken/Egg)
- Shows in dish detail modal for easy selection
- Helps customers choose their preferred variant

✅ **Image Manager API**
- `PosMenuImageManager` class for programmatic access
- Sync images from backend API
- Batch update capabilities
- Debug utilities

✅ **Seamless Integration**
- No changes needed to existing POS UI code
- Images automatically recognized and displayed
- Responsive design works on all devices

## 🚀 How It Works

### Display Flow

```
Menu Item → Check if image exists → Display image
              ↓ No
           → Display placeholder SVG
```

### Image Storage

```
Menu Item Data Structure:
{
  id: "AF001",
  name: "Fried Rice",
  image: "https://cloudinary.com/.../AF001.jpg",        ← Main image
  variantImages: {
    veg: "https://cloudinary.com/.../AF001-veg.jpg",
    chicken: "https://cloudinary.com/.../AF001-chicken.jpg",
    egg: "https://cloudinary.com/.../AF001-egg.jpg"
  }
}
```

## 🎯 Usage

### 1. Upload Images via Admin Dashboard

**URL:** `admin-menu-images.html`

Steps:
- Login as restaurant admin
- Select menu item
- Upload main image for item
- (Optional) Upload variant images
- Images auto-save to Cloudinary

### 2. Using Menu Image Manager

```javascript
// Initialize the manager
const imageManager = new PosMenuImageManager(posContext);

// Update a menu item with image
imageManager.updateMenuItemImage('AF001', 'https://cloudinary.com/.../AF001.jpg');

// Update variant image
imageManager.updateMenuItemImage('AF001', 'https://cloudinary.com/.../AF001-veg.jpg', 'veg');

// Batch update multiple items
imageManager.batchUpdateMenuImages({
  'AF001': 'https://cloudinary.com/.../AF001.jpg',
  'AF002': 'https://cloudinary.com/.../AF002.jpg',
  'AF003': 'https://cloudinary.com/.../AF003.jpg'
});

// Sync images from API
await imageManager.syncMenuImageFromAPI('AF001', token, apiUrl);

// Sync all menu images
const results = await imageManager.syncAllMenuImagesFromAPI(token, apiUrl);
console.log(`Synced: ${results.synced}, Failed: ${results.failed}`);

// Get images for an item
const images = imageManager.getMenuItemImages('AF001');
console.log(images);
// Output: {
//   itemId: 'AF001',
//   name: 'Fried Rice',
//   mainImage: 'https://...',
//   variantImages: { veg: 'https://...', chicken: 'https://...' }
// }

// Debug menu images
imageManager.debugMenuImages();
```

### 3. Display in POS (Already Built-In)

**File:** `pos-app.js` (line 1406)

The menu card already checks for images:
```javascript
${m.image ? `<img src="${esc(m.image)}" alt="">` : DATA.plateArtSvg(m.category)}
```

This automatically displays:
- Menu item image if available
- Placeholder SVG if no image

### 4. Render Variant Images in Dish Modal

```javascript
// In dish detail modal
const variantImagesHTML = imageManager.renderVariantImageSelector(item);
// Displays variant images for selection
```

## 🔄 Integration Steps

### Step 1: Include Image Manager Script

```html
<script src="menu-image-manager.js"></script>
```

### Step 2: Initialize on POS Load

```javascript
const imageManager = new PosMenuImageManager(ctx);

// Optionally sync images from API on startup
imageManager.syncAllMenuImagesFromAPI(token, API_URL);
```

### Step 3: Update Menu Items

Option A - Admin Dashboard:
- Navigate to `admin-menu-images.html`
- Upload images

Option B - Programmatically:
```javascript
// Load menu with images
await fetch('/api/state').then(r => r.json()).then(state => {
  // Menu items now include image URLs
  renderMenu(state.menu);
});
```

## 📁 File Structure

```
frontend/
├── pos-app.js                      # Main POS app (image display built-in)
├── menu-image-upload.js            # Admin upload form
├── menu-image-manager.js           # (NEW) Image management API
├── admin-menu-images.html          # Admin dashboard
├── cloudinary-upload.js            # Base upload utility
└── pos-ui.css                      # Styles

backend/
├── server-v2.js                    # API endpoints
│   ├── POST /api/menu-items/{id}/image
│   └── GET /api/menu-items/{id}/images
```

## 🎨 Display Examples

### Menu List
```
┌─────────────────┐
│  🖼️ [Image]    │  ← Image displays here
│  Fried Rice     │
│  Veg • ₹100     │
│        [+]      │
└─────────────────┘
```

### Without Image (Shows Placeholder)
```
┌─────────────────┐
│  🍜 [Plate SVG] │  ← Placeholder SVG
│  Fried Rice     │
│  Veg • ₹100     │
│        [+]      │
└─────────────────┘
```

### Variant Images in Dish Modal
```
┌──────────────────────────────┐
│ Fried Rice                   │
├──────────────────────────────┤
│ Variant Options:             │
│  [🥬 Veg] [🍗 Chicken] [🥚 Egg]
│                              │
│ Select portion size:         │
│ ◉ Half (₹100) ○ Full (₹200) │
│                              │
│ [Add to Cart] [Cancel]       │
└──────────────────────────────┘
```

## 🔧 Customization

### Change Image Display Size

**File:** `pos-ui.css`

```css
.pos-item-art {
  width: 78px;
  height: 62px;
  /* Adjust dimensions here */
}
```

### Add Image Hover Effects

```css
.pos-item-card:hover .pos-item-art img {
  transform: scale(1.05);
  transition: transform 150ms ease;
}
```

### Display Images in Hero Modal

```javascript
// In dish modal rendering
const heroHTML = `
  <div class="pos-dish-hero">
    ${item.image ? 
      `<img src="${item.image}" style="width: 150px; height: 106px; object-fit: cover; border-radius: 12px;">` : 
      DATA.plateArtSvg(item.category, 'hero')
    }
  </div>
`;
```

## ⚙️ API Reference

### Menu Image Manager Methods

#### `updateMenuItemImage(itemId, imageUrl, variantKey?)`
Updates a menu item with an image URL.
- **Parameters:**
  - `itemId` (string): Menu item ID
  - `imageUrl` (string): Cloudinary image URL
  - `variantKey` (string, optional): Variant key for variant-specific images
- **Returns:** boolean - success status

#### `batchUpdateMenuImages(imageMap)`
Updates multiple menu items at once.
- **Parameters:**
  - `imageMap` (object): `{ itemId: imageUrl, ... }`
- **Returns:** `{ success: number, failed: number }`

#### `getMenuItemImages(itemId)`
Retrieves current images for a menu item.
- **Returns:** `{ itemId, name, mainImage, variantImages }`

#### `syncMenuImageFromAPI(itemId, token, apiUrl?)`
Fetches images for an item from the backend API.
- **Parameters:**
  - `itemId` (string): Menu item ID
  - `token` (string): Auth token
  - `apiUrl` (string, optional): API base URL
- **Returns:** Promise<data>

#### `syncAllMenuImagesFromAPI(token, apiUrl?)`
Syncs images for all menu items from the API.
- **Returns:** Promise<{ synced: number, failed: number }>

#### `renderVariantImageSelector(item)`
Creates HTML for displaying variant images.
- **Parameters:**
  - `item` (object): Menu item object
- **Returns:** string - HTML markup

#### `debugMenuImages()`
Logs current menu state with image summary.
- **Returns:** array - Menu summary

## 🐛 Troubleshooting

### Images Not Displaying

**Problem:** Uploaded images don't appear in menu

**Solutions:**
1. Check image URL is correct (should be HTTPS)
2. Verify Cloudinary configuration
3. Clear browser cache
4. Check browser console for errors
5. Verify menu item has image in database

### Placeholder SVG Still Shows

**Problem:** Placeholder SVG shows instead of image

**Solutions:**
1. Confirm image URL is set on menu item
2. Check if `m.image` property exists
3. Verify image URL is accessible
4. Test image URL directly in browser

### Variant Images Not Working

**Problem:** Variant images don't display

**Solutions:**
1. Check `variantImages` object structure
2. Verify variant keys match exactly
3. Confirm images are uploaded for variants
4. Check `renderVariantImageSelector()` is called

### API Sync Fails

**Problem:** `syncMenuImageFromAPI()` returns null

**Solutions:**
1. Verify auth token is valid
2. Check API URL is correct
3. Confirm backend endpoints are running
4. Check network requests in browser DevTools
5. Verify CORS settings

## 📊 Performance

- Images cached by browser
- Cloudinary CDN delivers fast
- Falls back to SVG if image unavailable
- Minimal performance impact
- Lazy load support (optional enhancement)

## 🔐 Security

- Images served from Cloudinary (secure CDN)
- URLs are HTTPS only
- Per-restaurant folder isolation
- Authentication required for uploads
- No sensitive data in URLs

## 📈 Future Enhancements

- Image lazy loading for faster page load
- Image optimization/compression
- Drag-and-drop image reordering
- Image filters/effects in POS
- Menu image analytics
- Dynamic image generation from text

## 📞 Support

For issues:
1. Check browser console for errors
2. Verify Cloudinary configuration
3. Check network requests in DevTools
4. Review `POS_IMAGE_DISPLAY_GUIDE.md`
5. Run `imageManager.debugMenuImages()` to inspect state
