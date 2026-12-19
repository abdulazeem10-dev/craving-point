#!/usr/bin/env python3
"""
Create sample menu item images for Al-Farooq POS
"""

from PIL import Image, ImageDraw, ImageFont
import os

# Create output directory
output_dir = "sample-menu-images"
os.makedirs(output_dir, exist_ok=True)

# Menu items to create
menu_items = [
    # Rice dishes
    ("AF001", "Fried Rice", "#F5D76E", "🍚"),
    ("AF002", "Schezwan Fried Rice", "#FF6B6B", "🌶️"),
    ("AF005", "Singapore Fried Rice", "#FFD93D", "✨"),

    # Noodles
    ("AF009", "Hakka Noodles", "#FFB347", "🍜"),
    ("AF010", "Schezwan Noodles", "#FF8C42", "🌶️"),
    ("AF013", "Singapore Noodles", "#FFA500", "✨"),

    # Soups
    ("AF015", "Manchow Soup", "#E8DAEF", "🍲"),
    ("AF018", "Tomato Soup", "#F1948A", "🍅"),

    # Dishes
    ("AF020", "Manchurian", "#DAA520", "🥘"),
    ("AF021", "Chilly Dish", "#DC143C", "🌶️"),

    # Variants
    ("AF001_veg", "Fried Rice - Veg", "#90EE90", "🥬"),
    ("AF001_chicken", "Fried Rice - Chicken", "#D2691E", "🍗"),
    ("AF009_egg", "Hakka Noodles - Egg", "#FFD700", "🥚"),
]

print("🎨 Creating sample menu images...")

for item_id, item_name, color, emoji in menu_items:
    # Create image
    img = Image.new('RGB', (400, 300), color=color)
    draw = ImageDraw.Draw(img)

    # Add emoji
    emoji_text = emoji * 3
    try:
        # Try to use default font
        draw.text((50, 60), emoji_text, fill='white', font=None)
    except:
        draw.text((50, 60), emoji_text, fill='white')

    # Add text
    text = f"{item_name}\n{item_id}"
    try:
        draw.text((50, 150), text, fill='white', font=None)
    except:
        draw.text((50, 150), text, fill='white')

    # Save image
    filename = f"{output_dir}/{item_id}.jpg"
    img.save(filename, 'JPEG', quality=85)
    print(f"✅ Created: {filename}")

print(f"\n🎉 Done! {len(menu_items)} sample images created in '{output_dir}' folder")
print(f"\n📂 Location: d:\\al-farooq-pos\\{output_dir}\\")
print(f"\n📸 Ready to upload to Cloudinary!")
