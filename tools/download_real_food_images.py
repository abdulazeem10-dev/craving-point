#!/usr/bin/env python3
"""
Download REAL food photos for Al-Farooq menu
Uses TheMealDB (free, no API key) + Pixabay fallback
Files named by dish name: fried_rice.jpg, hakka_noodles.jpg, etc.
"""

import requests
import os
import time
import json

os.makedirs("real-menu-images", exist_ok=True)

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36"
}

def search_mealdb(query):
    """Search TheMealDB for a meal image (free, no API key)"""
    try:
        url = f"https://www.themealdb.com/api/json/v1/1/search.php?s={requests.utils.quote(query)}"
        r = requests.get(url, headers=HEADERS, timeout=15)
        data = r.json()
        if data.get("meals"):
            return data["meals"][0]["strMealThumb"]
    except:
        pass
    return None

def search_mealdb_category(category):
    """Get a random meal image from a category"""
    try:
        url = f"https://www.themealdb.com/api/json/v1/1/filter.php?c={requests.utils.quote(category)}"
        r = requests.get(url, headers=HEADERS, timeout=15)
        data = r.json()
        if data.get("meals"):
            # Get the first meal's full details for the image
            meal_id = data["meals"][0]["idMeal"]
            url2 = f"https://www.themealdb.com/api/json/v1/1/lookup.php?i={meal_id}"
            r2 = requests.get(url2, headers=HEADERS, timeout=15)
            data2 = r2.json()
            if data2.get("meals"):
                return data2["meals"][0]["strMealThumb"]
    except:
        pass
    return None

def download_from_url(image_url, filepath):
    """Download image from a direct URL"""
    try:
        r = requests.get(image_url, headers=HEADERS, timeout=30, stream=True)
        if r.status_code == 200:
            with open(filepath, 'wb') as f:
                for chunk in r.iter_content(8192):
                    f.write(chunk)
            size_kb = os.path.getsize(filepath) // 1024
            if size_kb > 5:
                return size_kb
            os.remove(filepath)
    except:
        pass
    return 0

def get_image(filename, mealdb_queries, category_fallback=None):
    """Try multiple search queries to find a real food image"""
    filepath = f"real-menu-images/{filename}.jpg"

    # Try each search query on TheMealDB
    for query in mealdb_queries:
        img_url = search_mealdb(query)
        if img_url:
            size = download_from_url(img_url, filepath)
            if size > 0:
                print(f"  ✅ {filename}.jpg ({size} KB) ← '{query}'")
                return True
        time.sleep(0.3)

    # Try category search as fallback
    if category_fallback:
        img_url = search_mealdb_category(category_fallback)
        if img_url:
            size = download_from_url(img_url, filepath)
            if size > 0:
                print(f"  ✅ {filename}.jpg ({size} KB) ← category '{category_fallback}'")
                return True

    print(f"  ❌ {filename} - not found")
    return False


print("=" * 60)
print("🍽️  Downloading REAL food photos (TheMealDB)")
print("=" * 60)
print()

results = []

# ── RICE ──────────────────────────────────────────────────────
print("🍚 RICE DISHES:")
results += [
    get_image("fried_rice",              ["fried rice","egg fried rice"], "Chinese"),
    get_image("schezwan_fried_rice",     ["schezwan rice","spicy fried rice"], "Chinese"),
    get_image("singapore_fried_rice",    ["singapore rice","rice noodles"], "Chinese"),
    get_image("hong_kong_fried_rice",    ["hong kong","dim sum"], "Chinese"),
    get_image("white_fried_rice",        ["steamed rice","white rice"], "Chinese"),
    get_image("combo_rice",              ["chicken rice","pork rice"], "Chinese"),
    get_image("manchurian_rice",         ["fried rice","oyster sauce"], "Chinese"),
    get_image("triple_schezwan_rice",    ["kung pao","szechuan"], "Chinese"),
    get_image("burnt_garlic_fried_rice", ["garlic rice","garlic fried rice"], "Chinese"),
]

# ── NOODLES ───────────────────────────────────────────────────
print("\n🍜 NOODLES:")
results += [
    get_image("hakka_noodles",           ["hakka noodles","chow mein"], "Chinese"),
    get_image("schezwan_noodles",        ["szechuan noodles","spicy noodles"], "Chinese"),
    get_image("singapore_noodles",       ["singapore noodles","rice noodles"], "Chinese"),
    get_image("hong_kong_noodles",       ["wonton noodles","hong kong noodles"], "Chinese"),
    get_image("white_noodles",           ["noodles","chow mein plain"], "Chinese"),
    get_image("manchurian_noodles",      ["lo mein","noodles sauce"], "Chinese"),
    get_image("triple_schezwan_noodles", ["spicy noodles","dan dan noodles"], "Chinese"),
]

# ── SOUP ──────────────────────────────────────────────────────
print("\n🍲 SOUP:")
results += [
    get_image("manchow_soup",   ["manchow soup","hot and sour soup"], "Chinese"),
    get_image("talumain_soup",  ["egg drop soup","talumein soup"], "Chinese"),
    get_image("noodle_soup",    ["noodle soup","ramen"], "Chinese"),
    get_image("tomato_soup",    ["tomato soup","tomato"], "Vegetarian"),
    get_image("clear_soup",     ["clear soup","broth"], "Chinese"),
    get_image("royal_soup",     ["chicken soup","consomme"], "Chinese"),
    get_image("ginger_soup",    ["ginger soup","miso soup"], "Chinese"),
    get_image("long_fong_soup", ["sweet corn soup","chicken corn soup"], "Chinese"),
]

# ── DISHES ────────────────────────────────────────────────────
print("\n🥘 DISHES:")
results += [
    get_image("bhel",          ["bhel puri","puffed rice snack"], "Indian"),
    get_image("manchurian",    ["chicken manchurian","veg manchurian"], "Chinese"),
    get_image("chilly",        ["chilli chicken","chilli paneer"], "Chinese"),
    get_image("schezwan_dish", ["kung pao chicken","szechuan chicken"], "Chinese"),
    get_image("garlic_dish",   ["garlic chicken","garlic stir fry"], "Chinese"),
    get_image("ginger_dish",   ["ginger chicken","ginger stir fry"], "Chinese"),
    get_image("hong_kong_dish",["honey chicken","lemon chicken"], "Chinese"),
    get_image("sweet_and_sour",["sweet and sour chicken","sweet sour pork"], "Chinese"),
    get_image("crispy",        ["crispy chicken","crispy wontons"], "Chinese"),
    get_image("paneer_chilly", ["paneer tikka","chilli paneer"], "Indian"),
    get_image("paneer_crispy", ["crispy paneer","paneer pakora"], "Indian"),
    get_image("lollypop_fry",  ["chicken lollipop","chicken wings fried"], "Chinese"),
    get_image("lollypop",      ["chicken lollipop gravy","chicken gravy"], "Chinese"),
    get_image("lollypop_crispy",["crispy chicken wings","crispy lollipop"], "Chinese"),
]

# ── CHOPSUEY ──────────────────────────────────────────────────
print("\n🍝 CHOPSUEY:")
results += [
    get_image("american_chopsuey", ["american chop suey","crispy noodles"], "Chinese"),
    get_image("chinese_chopsuey",  ["chop suey","vegetable stir fry"], "Chinese"),
    get_image("schezwan_chopsuey", ["szechuan chop suey","spicy noodles"], "Chinese"),
]

# ── SPRING ROLL ───────────────────────────────────────────────
print("\n🥚 SPRING ROLL:")
results += [
    get_image("spring_roll",    ["spring rolls","fried spring roll"], "Chinese"),
    get_image("schezwan_roll",  ["spring roll spicy","fried roll"], "Chinese"),
]

# ── KEPSA ─────────────────────────────────────────────────────
print("\n🍗 KEPSA (Chicken Platter):")
results += [
    get_image("tandoori_kepsa",        ["tandoori chicken","chicken tikka"], "Indian"),
    get_image("lollypop_kepsa",        ["chicken lollipop platter","chicken platter"], "Chinese"),
    get_image("chilly_kepsa",          ["chilli chicken platter","chicken gravy platter"], "Chinese"),
    get_image("singapore_special_kepsa",["chicken rice singapore","singapore chicken"], "Chinese"),
    get_image("schezwan_special_kepsa", ["szechuan chicken platter","kung pao chicken"], "Chinese"),
]

# ── EXTRAS ────────────────────────────────────────────────────
print("\n🥗 EXTRAS:")
results += [
    get_image("fried_noodles",    ["crispy noodles","fried rice noodles"], "Chinese"),
    get_image("schezwan_chutney", ["chutney sauce","spicy sauce"], "Indian"),
    get_image("boiled_egg",       ["boiled eggs","egg plate"], "Miscellaneous"),
    get_image("single_omelette",  ["omelette","egg omelette"], "Miscellaneous"),
    get_image("double_omelette",  ["french omelette","breakfast omelette"], "Miscellaneous"),
    get_image("extra_gravy",      ["brown gravy","sauce gravy"], "Chinese"),
]

# ── DRINKS ────────────────────────────────────────────────────
print("\n🥤 DRINKS:")
results += [
    get_image("cold_drink",    ["lemonade","cold drink"], "Miscellaneous"),
    get_image("water_bottle",  ["water glass","mineral water"], "Miscellaneous"),
]

total = len(results)
success = sum(1 for r in results if r)
print()
print("=" * 60)
print(f"🎉 Done! {success}/{total} real food photos downloaded")
print(f"📂 Saved in: real-menu-images/")
print("=" * 60)

# List what was downloaded
downloaded = [f for f in os.listdir("real-menu-images") if f.endswith(".jpg")]
print(f"\n📸 Files created ({len(downloaded)}):")
for f in sorted(downloaded):
    size = os.path.getsize(f"real-menu-images/{f}") // 1024
    print(f"   {f} ({size} KB)")
