#!/usr/bin/env python3
"""
Create realistic dish images for Al-Farooq menu items
"""

from PIL import Image, ImageDraw, ImageFont
import random
import os

os.makedirs("sample-menu-images", exist_ok=True)

def create_rice_dish(filename, rice_color, toppings_color, name):
    """Create a plate of fried rice"""
    img = Image.new('RGB', (500, 400), color='#FFFFFF')
    draw = ImageDraw.Draw(img, 'RGBA')

    # Plate shadow
    draw.ellipse([20, 300, 480, 380], fill=(200, 200, 200, 100))

    # Plate
    draw.ellipse([40, 280, 460, 360], fill='#F5F5DC', outline='#D4AF37', width=3)

    # Rice pile
    draw.ellipse([80, 160, 420, 320], fill=rice_color, outline='#8B7355', width=2)

    # Add texture - rice grains
    for i in range(30):
        x = random.randint(100, 400)
        y = random.randint(180, 300)
        draw.rectangle([x, y, x+3, y+3], fill='#FFFACD')

    # Toppings (vegetables)
    if toppings_color:
        # Green vegetables
        for i in range(15):
            x = random.randint(100, 400)
            y = random.randint(180, 300)
            draw.ellipse([x, y, x+8, y+8], fill=toppings_color)

    # Garnish - red chili or pepper
    draw.polygon([(250, 100), (270, 150), (230, 150)], fill='#DC143C')
    draw.polygon([(300, 110), (320, 160), (280, 160)], fill='#FF6347')

    # Title
    try:
        draw.text((250, 350), name, fill='#000000', anchor='mm', font=None)
    except:
        draw.text((250, 350), name, fill='#000000')

    img.save(f"sample-menu-images/{filename}", 'JPEG', quality=90)
    print(f"✅ {filename} - {name}")

def create_noodle_dish(filename, noodle_color, sauce_color, name):
    """Create a bowl of noodles"""
    img = Image.new('RGB', (500, 400), color='#FFFFFF')
    draw = ImageDraw.Draw(img, 'RGBA')

    # Bowl shadow
    draw.ellipse([50, 200, 450, 380], fill=(200, 200, 200, 100))

    # Bowl
    draw.ellipse([70, 180, 430, 360], fill='#FFF8DC', outline='#8B4513', width=3)

    # Noodles (wavy lines)
    for i in range(20):
        y = 200 + i * 6
        points = [(100, y), (150, y+5), (200, y), (250, y+5), (300, y), (350, y+5), (400, y)]
        draw.line(points, fill=noodle_color, width=3)

    # Sauce
    draw.ellipse([100, 250, 400, 320], fill=sauce_color, outline='#8B4513', width=1)

    # Toppings
    draw.rectangle([150, 160, 170, 190], fill='#FFD700')  # Yellow topping
    draw.rectangle([330, 165, 350, 195], fill='#90EE90')  # Green topping
    draw.circle((250, 150), 15, fill='#FF6B6B')  # Red topping

    # Title
    try:
        draw.text((250, 350), name, fill='#000000', anchor='mm', font=None)
    except:
        draw.text((250, 350), name, fill='#000000')

    img.save(f"sample-menu-images/{filename}", 'JPEG', quality=90)
    print(f"✅ {filename} - {name}")

def create_soup(filename, soup_color, garnish_color, name):
    """Create a bowl of soup"""
    img = Image.new('RGB', (500, 400), color='#FFFFFF')
    draw = ImageDraw.Draw(img, 'RGBA')

    # Bowl shadow
    draw.ellipse([50, 180, 450, 360], fill=(200, 200, 200, 100))

    # Bowl
    draw.ellipse([70, 160, 430, 340], fill='#FFF8DC', outline='#A0522D', width=3)

    # Soup liquid
    draw.ellipse([90, 180, 410, 320], fill=soup_color, outline='#8B4513', width=1)

    # Steam wisps
    for i in range(5):
        x = 150 + i * 50
        draw.arc([x-20, 100, x+20, 180], 0, 180, fill='#D3D3D3', width=3)

    # Ingredients floating
    for i in range(8):
        x = random.randint(120, 380)
        y = random.randint(220, 300)
        draw.ellipse([x, y, x+8, y+8], fill=garnish_color)

    # Garnish on top
    draw.polygon([(200, 140), (210, 160), (190, 160)], fill=garnish_color)
    draw.polygon([(300, 135), (315, 160), (285, 160)], fill=garnish_color)

    # Title
    try:
        draw.text((250, 350), name, fill='#000000', anchor='mm', font=None)
    except:
        draw.text((250, 350), name, fill='#000000')

    img.save(f"sample-menu-images/{filename}", 'JPEG', quality=90)
    print(f"✅ {filename} - {name}")

def create_gravy_dish(filename, protein_color, gravy_color, name):
    """Create a dish with gravy"""
    img = Image.new('RGB', (500, 400), color='#FFFFFF')
    draw = ImageDraw.Draw(img, 'RGBA')

    # Plate shadow
    draw.ellipse([20, 280, 480, 360], fill=(200, 200, 200, 100))

    # Plate
    draw.ellipse([40, 260, 460, 340], fill='#F5F5DC', outline='#D4AF37', width=3)

    # Gravy
    draw.ellipse([80, 220, 420, 320], fill=gravy_color, outline='#654321', width=2)

    # Protein pieces (floating in gravy)
    for i in range(6):
        x = random.randint(120, 380)
        y = random.randint(240, 300)
        draw.rectangle([x, y, x+15, y+15], fill=protein_color, outline='#8B4513')

    # Garnish - cilantro
    for i in range(10):
        x = random.randint(100, 400)
        y = random.randint(200, 240)
        draw.line([(x, y), (x+5, y-15)], fill='#228B22', width=2)

    # Title
    try:
        draw.text((250, 350), name, fill='#000000', anchor='mm', font=None)
    except:
        draw.text((250, 350), name, fill='#000000')

    img.save(f"sample-menu-images/{filename}", 'JPEG', quality=90)
    print(f"✅ {filename} - {name}")

print("🍚 Creating Realistic Dish Images...\n")
print("RICE DISHES:")
create_rice_dish("AF001.jpg", "#F5D76E", "#90EE90", "Fried Rice")
create_rice_dish("AF002.jpg", "#F5D76E", "#FF6347", "Schezwan Fried Rice")
create_rice_dish("AF005.jpg", "#FFD700", "#90EE90", "Singapore Fried Rice")

print("\nVARIANTS - FRIED RICE:")
create_rice_dish("AF001_veg.jpg", "#F5D76E", "#90EE90", "Fried Rice (Veg)")
create_rice_dish("AF001_chicken.jpg", "#F5D76E", "#D2691E", "Fried Rice (Chicken)")

print("\nNOODLE DISHES:")
create_noodle_dish("AF009.jpg", "#FFD700", "#F4A460", "Hakka Noodles")
create_noodle_dish("AF010.jpg", "#FFD700", "#DC143C", "Schezwan Noodles")
create_noodle_dish("AF013.jpg", "#FFD700", "#FF8C00", "Singapore Noodles")

print("\nVARIANTS - NOODLES:")
create_noodle_dish("AF009_egg.jpg", "#FFD700", "#F4A460", "Hakka Noodles (Egg)")

print("\nSOUP DISHES:")
create_soup("AF015.jpg", "#FF6347", "#90EE90", "Manchow Soup")
create_soup("AF018.jpg", "#FF6347", "#FF6347", "Tomato Soup")

print("\nGRAVY DISHES:")
create_gravy_dish("AF020.jpg", "#D2691E", "#8B4513", "Manchurian")
create_gravy_dish("AF021.jpg", "#DAA520", "#654321", "Chilly Dish")

print("\n" + "="*50)
print("🎉 All 13 REALISTIC DISH IMAGES Created!")
print("="*50)
print(f"\n📂 Location: d:\\al-farooq-pos\\sample-menu-images\\")
print(f"\n📸 Ready to upload to Cloudinary!")
print(f"\n✨ Each image shows a realistic representation of the dish!")
