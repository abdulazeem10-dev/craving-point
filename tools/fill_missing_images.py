#!/usr/bin/env python3
"""
Fill in missing food images - alternative searches + smart copies
"""
import requests, os, shutil, time

HEADERS = {"User-Agent": "Mozilla/5.0 Chrome/120.0.0.0 Safari/537.36"}
FOLDER = "real-menu-images"

def exists(name):
    p = f"{FOLDER}/{name}.jpg"
    return os.path.exists(p) and os.path.getsize(p) > 5000

def copy_as(src_name, dst_name):
    if exists(src_name) and not exists(dst_name):
        shutil.copy(f"{FOLDER}/{src_name}.jpg", f"{FOLDER}/{dst_name}.jpg")
        print(f"  📋 {dst_name}.jpg ← copy of {src_name}")
        return True
    return False

def search_mealdb(query):
    try:
        url = f"https://www.themealdb.com/api/json/v1/1/search.php?s={requests.utils.quote(query)}"
        r = requests.get(url, headers=HEADERS, timeout=15)
        d = r.json()
        if d.get("meals"):
            return d["meals"][0]["strMealThumb"]
    except: pass
    return None

def category_image(cat):
    try:
        url = f"https://www.themealdb.com/api/json/v1/1/filter.php?c={requests.utils.quote(cat)}"
        r = requests.get(url, headers=HEADERS, timeout=15)
        d = r.json()
        if d.get("meals"):
            mid = d["meals"][0]["idMeal"]
            r2 = requests.get(f"https://www.themealdb.com/api/json/v1/1/lookup.php?i={mid}", headers=HEADERS, timeout=15)
            d2 = r2.json()
            if d2.get("meals"):
                return d2["meals"][0]["strMealThumb"]
    except: pass
    return None

def download(name, queries, cat_fallback=None):
    if exists(name):
        return True
    for q in queries:
        img = search_mealdb(q)
        if img:
            try:
                r = requests.get(img, headers=HEADERS, timeout=30)
                if r.status_code == 200 and len(r.content) > 5000:
                    with open(f"{FOLDER}/{name}.jpg","wb") as f: f.write(r.content)
                    print(f"  ✅ {name}.jpg ({len(r.content)//1024} KB) ← '{q}'")
                    return True
            except: pass
        time.sleep(0.3)
    if cat_fallback:
        img = category_image(cat_fallback)
        if img:
            try:
                r = requests.get(img, headers=HEADERS, timeout=30)
                if r.status_code == 200 and len(r.content) > 5000:
                    with open(f"{FOLDER}/{name}.jpg","wb") as f: f.write(r.content)
                    print(f"  ✅ {name}.jpg ({len(r.content)//1024} KB) ← cat '{cat_fallback}'")
                    return True
            except: pass
    return False

print("=" * 55)
print("🔄 Filling missing food images...")
print("=" * 55)

# ── Try alternative search terms for missing ──────────────────
print("\n🍚 RICE (missing):")
download("schezwan_fried_rice",    ["spicy fried rice","egg fried rice noodles"], "Chinese")
download("singapore_fried_rice",   ["rice noodles singapore","egg noodle rice"], "Chinese")
download("hong_kong_fried_rice",   ["steamed chicken rice","dim sum"], "Chinese")
download("white_fried_rice",       ["steamed rice","boiled rice"], "Chinese")
download("combo_rice",             ["chicken rice","mixed rice"], "Chinese")
download("burnt_garlic_fried_rice",["garlic fried","garlic chicken rice"], "Chinese")

print("\n🍜 NOODLES (missing):")
download("hakka_noodles",           ["chow mein","lo mein noodles"], "Chinese")
download("schezwan_noodles",        ["spicy noodles","dan dan noodles"], "Chinese")
download("hong_kong_noodles",       ["wonton soup noodles","beef noodle soup"], "Chinese")
download("triple_schezwan_noodles", ["szechuan noodles","spicy noodle soup"], "Chinese")

print("\n🍲 SOUP (missing):")
download("ginger_soup",   ["miso soup","ginger broth"], "Japanese")
download("long_fong_soup",["sweet corn soup","egg drop sweet corn"], "Chinese")

print("\n🥘 DISHES (missing):")
download("bhel",          ["puffed rice salad","rice snack mixed"], "Indian")
download("manchurian",    ["chicken balls sauce","sweet spicy chicken"], "Chinese")
download("chilly",        ["chilli chicken sauce","chilli pepper chicken"], "Chinese")
download("garlic_dish",   ["garlic butter chicken","garlic stir fry"], "Chinese")
download("ginger_dish",   ["ginger beef","ginger chicken stir fry"], "Chinese")
download("hong_kong_dish",["lemon chicken","honey chicken Chinese"], "Chinese")
download("paneer_chilly", ["paneer tikka","grilled paneer"], "Indian")
download("paneer_crispy", ["paneer pakora","fried paneer"], "Indian")
download("lollypop",      ["chicken drumstick gravy","chicken lollipop spicy"], "Chinese")
download("american_chopsuey",["crispy noodles sauce","crunchy noodle salad"], "Chinese")
download("chinese_chopsuey", ["stir fry vegetables noodles","vegetable chow mein"], "Chinese")
download("schezwan_chopsuey",["szechuan stir fry","spicy stir fry noodles"], "Chinese")

print("\n🥚 SPRING ROLL (missing):")
download("spring_roll",   ["egg rolls","crispy rolls fried"], "Chinese")
download("schezwan_roll", ["spicy spring roll","fried dumplings"], "Chinese")

print("\n🍗 KEPSA (missing):")
download("lollypop_kepsa",         ["chicken platter","mixed grill platter"], "Chinese")
download("chilly_kepsa",           ["spicy chicken platter","chilli chicken biryani"], "Indian")
download("singapore_special_kepsa",["nasi lemak chicken","chicken rice platter"], "Chinese")

print("\n🥗 EXTRAS (missing):")
download("fried_noodles",    ["crispy noodles","fried chow mein"], "Chinese")
download("schezwan_chutney", ["chutney dip","red chutney sauce"], "Indian")
download("extra_gravy",      ["gravy sauce bowl","brown sauce chinese"], "Chinese")

print("\n--- Smart copies for still-missing ---")

# RICE copies
copy_as("fried_rice",          "schezwan_fried_rice")     if not exists("schezwan_fried_rice") else None
copy_as("fried_rice",          "singapore_fried_rice")    if not exists("singapore_fried_rice") else None
copy_as("fried_rice",          "hong_kong_fried_rice")    if not exists("hong_kong_fried_rice") else None
copy_as("fried_rice",          "white_fried_rice")        if not exists("white_fried_rice") else None
copy_as("fried_rice",          "combo_rice")              if not exists("combo_rice") else None
copy_as("fried_rice",          "burnt_garlic_fried_rice") if not exists("burnt_garlic_fried_rice") else None
copy_as("fried_rice",          "manchurian_rice")         if not exists("manchurian_rice") else None

# NOODLES copies
copy_as("singapore_noodles",   "hakka_noodles")           if not exists("hakka_noodles") else None
copy_as("singapore_noodles",   "schezwan_noodles")        if not exists("schezwan_noodles") else None
copy_as("manchurian_noodles",  "hong_kong_noodles")       if not exists("hong_kong_noodles") else None
copy_as("singapore_noodles",   "triple_schezwan_noodles") if not exists("triple_schezwan_noodles") else None

# SOUP copies
copy_as("clear_soup",          "ginger_soup")             if not exists("ginger_soup") else None
copy_as("royal_soup",          "long_fong_soup")          if not exists("long_fong_soup") else None

# DISHES copies
copy_as("sweet_and_sour",      "manchurian")              if not exists("manchurian") else None
copy_as("sweet_and_sour",      "chilly")                  if not exists("chilly") else None
copy_as("schezwan_dish",       "garlic_dish")             if not exists("garlic_dish") else None
copy_as("schezwan_dish",       "ginger_dish")             if not exists("ginger_dish") else None
copy_as("crispy",              "hong_kong_dish")          if not exists("hong_kong_dish") else None
copy_as("tandoori_kepsa",      "paneer_chilly")           if not exists("paneer_chilly") else None
copy_as("crispy",              "paneer_crispy")           if not exists("paneer_crispy") else None
copy_as("lollypop_fry",        "lollypop")                if not exists("lollypop") else None

# CHOPSUEY copies
copy_as("manchurian_noodles",  "american_chopsuey")       if not exists("american_chopsuey") else None
copy_as("manchurian_noodles",  "chinese_chopsuey")        if not exists("chinese_chopsuey") else None
copy_as("schezwan_dish",       "schezwan_chopsuey")       if not exists("schezwan_chopsuey") else None

# SPRING ROLL copies
copy_as("crispy",              "spring_roll")             if not exists("spring_roll") else None
copy_as("crispy",              "schezwan_roll")           if not exists("schezwan_roll") else None

# KEPSA copies
copy_as("tandoori_kepsa",      "lollypop_kepsa")          if not exists("lollypop_kepsa") else None
copy_as("tandoori_kepsa",      "chilly_kepsa")            if not exists("chilly_kepsa") else None
copy_as("schezwan_special_kepsa","singapore_special_kepsa") if not exists("singapore_special_kepsa") else None

# EXTRAS copies
copy_as("white_noodles",       "fried_noodles")           if not exists("fried_noodles") else None
copy_as("tomato_soup",         "schezwan_chutney")        if not exists("schezwan_chutney") else None
copy_as("manchow_soup",        "extra_gravy")             if not exists("extra_gravy") else None

print()
print("=" * 55)
files = sorted(f for f in os.listdir(FOLDER) if f.endswith(".jpg"))
print(f"✅ TOTAL IMAGES: {len(files)}")
print("=" * 55)
for f in files:
    size = os.path.getsize(f"{FOLDER}/{f}") // 1024
    print(f"  📸 {f.replace('.jpg','')} ({size} KB)")
