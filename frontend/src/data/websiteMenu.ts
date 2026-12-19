export interface WebsiteMenuOption { label: string; price: number; }

export interface WebsiteMenuAddOn { id: string; name: string; price: number; }

export interface WebsiteMenuEntry {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  priceVariants: WebsiteMenuOption[];
  addOns: WebsiteMenuAddOn[];
  diet: 'Veg' | 'Non-Veg';
  available: boolean;
  favorite: boolean;
  image: string;
}

export const WEBSITE_CATEGORIES = [
  {
    "id": "combos",
    "label": "Combo Offers"
  },
  {
    "id": "waffle",
    "label": "Waffle"
  },
  {
    "id": "chocolate-bowl",
    "label": "Chocolate Bowl"
  },
  {
    "id": "pan-cake",
    "label": "Pan Cake"
  },
  {
    "id": "brownie",
    "label": "Brownie"
  },
  {
    "id": "craving-special",
    "label": "Craving Special"
  },
  {
    "id": "bombolone",
    "label": "Bombolone"
  },
  {
    "id": "churro",
    "label": "Churro"
  },
  {
    "id": "cake",
    "label": "Cake"
  },
  {
    "id": "beverages",
    "label": "Beverages"
  },
  {
    "id": "burgers",
    "label": "Burgers"
  },
  {
    "id": "rolls",
    "label": "Rolls"
  },
  {
    "id": "starters",
    "label": "Starters"
  },
  {
    "id": "main-course",
    "label": "Main Course"
  },
  {
    "id": "rice",
    "label": "Rice"
  },
  {
    "id": "shawarma-bowls",
    "label": "Shawarma Bowls"
  },
  {
    "id": "momos",
    "label": "Momos"
  }
];

export const WEBSITE_MENU: WebsiteMenuEntry[] = [
  {
    "id": "combo-fries-chocolate",
    "name": "Chicken Fries & Chocolate Combo",
    "category": "combos",
    "description": "1 chicken fries bowl + 1 chocolate classic bowl. FREE: 200 ml Campa Cola.",
    "price": 200,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/offer4.jpeg"
  },
  {
    "id": "combo-khubus-party",
    "name": "10 Khubus Shawarma Combo",
    "category": "combos",
    "description": "10 Khubus chicken shawarmas. FREE: 1 litre Campa Cola.",
    "price": 500,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/offer18.jpeg"
  },
  {
    "id": "combo-kitkat-duo",
    "name": "KitKat Large Bowl Combo",
    "category": "combos",
    "description": "2 large KitKat chocolate bowls. FREE: 1 classic chocolate bowl.",
    "price": 300,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/offer20.jpeg"
  },
  {
    "id": "combo-classic-duo",
    "name": "Classic Chocolate & Waffle Combo",
    "category": "combos",
    "description": "2 classic chocolate bowls. FREE: 1 slice classic waffle.",
    "price": 180,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/offer20.jpeg"
  },
  {
    "id": "combo-five-bowls",
    "name": "Five Chocolate Bowls Combo",
    "category": "combos",
    "description": "5 small bowls: Oreo, KitKat, Ferrero Rocher, almond chocolate and Biscoff. FREE: 2 classic waffle slices + 6 classic chocolate pancakes.",
    "price": 630,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/offer15.jpeg"
  },
  {
    "id": "combo-shawarma-party",
    "name": "Shawarma Snack Combo — Buy 5 Get 1 Free",
    "category": "combos",
    "description": "6 complete combos for the price of 5 (₹140 each). Includes 6 chicken shawarmas + 6 small chocolate bowls + 6 Campa Colas (200 ml each). The sixth combo is FREE.",
    "price": 700,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/offer16.jpeg"
  },
  {
    "id": "combo-chicken-lovers",
    "name": "Chicken Lover’s Combo",
    "category": "combos",
    "description": "1 open shawarma bowl + 1 Romali roti chicken shawarma + 1 Khubus chicken shawarma + 1 chicken fries bowl. FREE: 2 Campa Colas (200 ml each) + 2 water bottles (500 ml each).",
    "price": 370,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/offer28.jpeg"
  },
  {
    "id": "combo-dessert-trio",
    "name": "Classic, Biscoff & Ferrero Combo",
    "category": "combos",
    "description": "3 small bowls: classic chocolate, Biscoff and Ferrero Rocher. FREE: 1 classic waffle slice + 6 classic pancakes + 200 ml Campa Cola.",
    "price": 400,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/offer27.jpeg"
  },
  {
    "id": "combo-fries-party",
    "name": "Chicken Fries Combo — Buy 5 Get 1 Free",
    "category": "combos",
    "description": "6 complete combos for the price of 5 (₹200 each). Includes 6 chicken fries bowls + 6 chocolate classic bowls + 6 Campa Colas (200 ml each). The sixth combo is FREE.",
    "price": 1000,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/offer13.jpeg"
  },
  {
    "id": "combo-shawarma-dessert",
    "name": "Shawarma, Waffle & Pancake Combo",
    "category": "combos",
    "description": "1 chicken shawarma + 1 classic waffle slice + 1 classic chocolate bowl + 6 classic pancakes + 200 ml Campa Cola. FREE: 500 ml water bottle.",
    "price": 220,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/offer9.jpeg"
  },
  {
    "id": "waffle-chocolate-classic",
    "name": "Waffle Chocolate Classic",
    "category": "waffle",
    "description": "Pressed to order, drizzled warm. A Belgian waffle slice under a heavy chocolate drizzle.",
    "price": 45,
    "priceVariants": [
      {
        "label": "Slice 1",
        "price": 45
      },
      {
        "label": "Slice 2",
        "price": 70
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": true,
    "image": "https://cravingpoint.in/images/gallery3-1152.webp"
  },
  {
    "id": "waffle-dark-white",
    "name": "Waffle Dark & White Chocolate",
    "category": "waffle",
    "description": "Swirled dark and white couverture, poured warm at the pass.",
    "price": 65,
    "priceVariants": [
      {
        "label": "Slice 1",
        "price": 65
      },
      {
        "label": "Slice 2",
        "price": 85
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/waffle-dark-white.png"
  },
  {
    "id": "waffle-dark-delight",
    "name": "Waffle Dark Delight",
    "category": "waffle",
    "description": "Dark chocolate lovers pick. Silky, bitter-sweet, poured warm.",
    "price": 70,
    "priceVariants": [
      {
        "label": "Slice 1",
        "price": 70
      },
      {
        "label": "Slice 2",
        "price": 95
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/waffle-dark-delight-1152.webp"
  },
  {
    "id": "waffle-triple-chocolate",
    "name": "Triple Chocolate Waffle",
    "category": "waffle",
    "description": "Milk, dark and white chocolate on one pressed slice.",
    "price": 80,
    "priceVariants": [
      {
        "label": "Slice 1",
        "price": 80
      },
      {
        "label": "Slice 2",
        "price": 95
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/waffle-triple-chocolate-1152.webp"
  },
  {
    "id": "waffle-almond-chocolate",
    "name": "Almond Chocolate Waffle",
    "category": "waffle",
    "description": "Roasted almond crunch over warm chocolate on a fresh waffle.",
    "price": 95,
    "priceVariants": [
      {
        "label": "Slice 1",
        "price": 95
      },
      {
        "label": "Slice 2",
        "price": 100
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/waffle-almond-chocolate-1152.webp"
  },
  {
    "id": "waffle-brownie",
    "name": "Brownie Chocolate Waffle",
    "category": "waffle",
    "description": "Fudgy brownie chunks folded into the chocolate drizzle.",
    "price": 65,
    "priceVariants": [
      {
        "label": "Slice 1",
        "price": 65
      },
      {
        "label": "Slice 2",
        "price": 120
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/waffle-brownie-1152.webp"
  },
  {
    "id": "waffle-ice-cream",
    "name": "Ice Cream Chocolate Waffle",
    "category": "waffle",
    "description": "A scoop of ice cream melting over a warm chocolate waffle.",
    "price": 85,
    "priceVariants": [
      {
        "label": "Slice 1",
        "price": 85
      },
      {
        "label": "Slice 2",
        "price": 130
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/waffle-ice-cream-1152.webp"
  },
  {
    "id": "waffle-vanilla",
    "name": "Vanilla Chocolate Waffle",
    "category": "waffle",
    "description": "Vanilla-spiked drizzle over a golden, buttery waffle.",
    "price": 85,
    "priceVariants": [
      {
        "label": "Slice 1",
        "price": 85
      },
      {
        "label": "Slice 2",
        "price": 95
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/waffle-vanilla-1152.webp"
  },
  {
    "id": "waffle-sandwich",
    "name": "Waffle Chocolate Sandwich",
    "category": "waffle",
    "description": "Two pressed slices, chocolate in the middle. Eaten like a sandwich, tastes like dessert.",
    "price": 100,
    "priceVariants": [
      {
        "label": "Slice 1",
        "price": 100
      },
      {
        "label": "Slice 2",
        "price": 120
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/waffle-sandwich-1152.webp"
  },
  {
    "id": "waffle-sandwich-icecream",
    "name": "Waffle Sandwich with Ice Cream",
    "category": "waffle",
    "description": "The sandwich, upped with a cold scoop between the slices.",
    "price": 120,
    "priceVariants": [
      {
        "label": "Slice 1",
        "price": 120
      },
      {
        "label": "Slice 2",
        "price": 150
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/waffle-sandwich-icecream-1152.webp"
  },
  {
    "id": "waffle-sandwich-triple",
    "name": "Waffle Sandwich (Triple Chocolate)",
    "category": "waffle",
    "description": "Three chocolates stacked in a pressed sandwich.",
    "price": 130,
    "priceVariants": [
      {
        "label": "Slice 1",
        "price": 130
      },
      {
        "label": "Slice 2",
        "price": 150
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/waffle-sandwich-triple-1152.webp"
  },
  {
    "id": "waffle-sandwich-full",
    "name": "Waffle Sandwich, Ice Cream & Triple Chocolate",
    "category": "waffle",
    "description": "The full stack — sandwich, ice cream, triple chocolate. Go big.",
    "price": 150,
    "priceVariants": [
      {
        "label": "Slice 1",
        "price": 150
      },
      {
        "label": "Slice 2",
        "price": 160
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/waffle-sandwich-full-1152.webp"
  },
  {
    "id": "waffle-kitkat",
    "name": "Kit Kat Waffle",
    "category": "waffle",
    "description": "Snapped Kit Kat pieces over a warm chocolate waffle.",
    "price": 70,
    "priceVariants": [
      {
        "label": "Slice 1",
        "price": 70
      },
      {
        "label": "Slice 2",
        "price": 100
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/waffle-kitkat-1152.webp"
  },
  {
    "id": "waffle-oreo",
    "name": "Oreo Waffle",
    "category": "waffle",
    "description": "Oreo chunks and crumbs dusted over chocolate.",
    "price": 75,
    "priceVariants": [
      {
        "label": "Slice 1",
        "price": 75
      },
      {
        "label": "Slice 2",
        "price": 100
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/waffle-oreo-1152.webp"
  },
  {
    "id": "waffle-ferrero",
    "name": "Ferrero Rocher Waffle",
    "category": "waffle",
    "description": "Ferrero Rocher crumble and hazelnut chocolate over the waffle.",
    "price": 160,
    "priceVariants": [
      {
        "label": "Slice 1",
        "price": 160
      },
      {
        "label": "Slice 2",
        "price": 200
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": true,
    "image": "https://cravingpoint.in/images/gallery2-1152.webp"
  },
  {
    "id": "waffle-biscoff",
    "name": "Biscoff Waffle",
    "category": "waffle",
    "description": "Caramelised biscuit spread and biscuit crumble over chocolate.",
    "price": 100,
    "priceVariants": [
      {
        "label": "Slice 1",
        "price": 100
      },
      {
        "label": "Slice 2",
        "price": 200
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/waffle-biscoff-1152.webp"
  },
  {
    "id": "waffle-pistachio",
    "name": "Waffle Pistachio",
    "category": "waffle",
    "description": "Pistachio crumble, the sleeper hit of the counter.",
    "price": 85,
    "priceVariants": [
      {
        "label": "Slice 1",
        "price": 85
      },
      {
        "label": "Slice 2",
        "price": 150
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/waffle-pistachio-1152.webp"
  },
  {
    "id": "waffle-cake-overloaded",
    "name": "Waffle Cake (Overloaded)",
    "category": "waffle",
    "description": "Everything at once. The counter favourite. Priced as printed.",
    "price": 250,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": true,
    "image": "https://cravingpoint.in/images/menu-generated/waffle-cake-overloaded-1152.webp"
  },
  {
    "id": "bowl-chocolate-classic",
    "name": "Chocolate Classic Bowl",
    "category": "chocolate-bowl",
    "description": "Kraft tub filled to the rim with chocolate chunks, wafers and sauce.",
    "price": 90,
    "priceVariants": [
      {
        "label": "Small",
        "price": 90
      },
      {
        "label": "Large",
        "price": 140
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": true,
    "image": "https://cravingpoint.in/images/gallery4-1152.webp"
  },
  {
    "id": "bowl-dark-chocolate",
    "name": "Dark Chocolate Bowl",
    "category": "chocolate-bowl",
    "description": "Dark couverture, chocolate chunks, all the way through.",
    "price": 110,
    "priceVariants": [
      {
        "label": "Small",
        "price": 110
      },
      {
        "label": "Large",
        "price": 145
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/bowl-dark-chocolate-1152.webp"
  },
  {
    "id": "bowl-triple-chocolate",
    "name": "Triple Chocolate Bowl",
    "category": "chocolate-bowl",
    "description": "Milk, dark and white layers in one loaded tub.",
    "price": 120,
    "priceVariants": [
      {
        "label": "Small",
        "price": 120
      },
      {
        "label": "Large",
        "price": 150
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/bowl-triple-chocolate-1152.webp"
  },
  {
    "id": "bowl-milkst",
    "name": "Milkst Chocolate Bowl",
    "category": "chocolate-bowl",
    "description": "Milkiest chocolate on the counter, built to the rim.",
    "price": 150,
    "priceVariants": [
      {
        "label": "Small",
        "price": 150
      },
      {
        "label": "Large",
        "price": 200
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/bowl-milkst-1152.webp"
  },
  {
    "id": "bowl-dark-delight",
    "name": "Dark Delight Bowl",
    "category": "chocolate-bowl",
    "description": "The dark-chocolate lovers bowl, loaded.",
    "price": 100,
    "priceVariants": [
      {
        "label": "Small",
        "price": 100
      },
      {
        "label": "Large",
        "price": 150
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/bowl-dark-delight-1152.webp"
  },
  {
    "id": "bowl-roasted-almond",
    "name": "Roasted Almond Classic Bowl",
    "category": "chocolate-bowl",
    "description": "Roasted almonds over chocolate in a customised tub.",
    "price": 110,
    "priceVariants": [
      {
        "label": "Small",
        "price": 110
      },
      {
        "label": "Large",
        "price": 150
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/bowl-roasted-almond-1152.webp"
  },
  {
    "id": "bowl-kitkat",
    "name": "KitKat Bowl",
    "category": "chocolate-bowl",
    "description": "KitKat pieces snapped into a filled-to-the-rim tub.",
    "price": 110,
    "priceVariants": [
      {
        "label": "Small",
        "price": 110
      },
      {
        "label": "Large",
        "price": 150
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": true,
    "image": "https://cravingpoint.in/images/menu-generated/bowl-kitkat-1152.webp"
  },
  {
    "id": "bowl-oreo",
    "name": "Oreo Bowl",
    "category": "chocolate-bowl",
    "description": "Oreo halved, crumbed and layered through chocolate.",
    "price": 110,
    "priceVariants": [
      {
        "label": "Small",
        "price": 110
      },
      {
        "label": "Large",
        "price": 160
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": true,
    "image": "https://cravingpoint.in/images/gallery1-1152.webp"
  },
  {
    "id": "bowl-strawberry",
    "name": "Strawberry Spread Bowl",
    "category": "chocolate-bowl",
    "description": "Strawberry spread swirled through a chocolate tub.",
    "price": 100,
    "priceVariants": [
      {
        "label": "Small",
        "price": 100
      },
      {
        "label": "Large",
        "price": 150
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/bowl-strawberry-1152.webp"
  },
  {
    "id": "bowl-ferrero",
    "name": "Ferrero Rocher Bowl",
    "category": "chocolate-bowl",
    "description": "Ferrero Rocher, hazelnut cream, to the rim.",
    "price": 150,
    "priceVariants": [
      {
        "label": "Small",
        "price": 150
      },
      {
        "label": "Large",
        "price": 200
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/bowl-ferrero-1152.webp"
  },
  {
    "id": "bowl-biscoff",
    "name": "Biscoff Bowl",
    "category": "chocolate-bowl",
    "description": "Caramelised biscuit spread and crumble. The big one.",
    "price": 150,
    "priceVariants": [
      {
        "label": "Small",
        "price": 150
      },
      {
        "label": "Large",
        "price": 250
      }
    ],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/bowl-biscoff-1152.webp"
  },
  {
    "id": "pancake-classic",
    "name": "Pan Cake Classic",
    "category": "pan-cake",
    "description": "Off the plate in stacks, sticks and bowls. The classic.",
    "price": 45,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/pancake-classic-1152.webp"
  },
  {
    "id": "pancake-dark-white",
    "name": "Pan Cake Dark & White",
    "category": "pan-cake",
    "description": "Dark and white chocolate over a stack.",
    "price": 65,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/pancake-dark-white-1152.webp"
  },
  {
    "id": "pancake-dark-delight",
    "name": "Pan Cake Dark Delight",
    "category": "pan-cake",
    "description": "Deep dark chocolate on a warm stack.",
    "price": 70,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/pancake-dark-delight-1152.webp"
  },
  {
    "id": "pancake-stick",
    "name": "Pan Cake Stick",
    "category": "pan-cake",
    "description": "Pan cake on a stick, for walking purposes.",
    "price": 50,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/pancake-stick-1152.webp"
  },
  {
    "id": "pancake-bowl",
    "name": "Pan Cake Bowl",
    "category": "pan-cake",
    "description": "Pan cake bites in a loaded bowl.",
    "price": 95,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/pancake-bowl-1152.webp"
  },
  {
    "id": "pancake-triple-chocolate",
    "name": "Triple Chocolate Pan Cake",
    "category": "pan-cake",
    "description": "Three chocolates over the stack.",
    "price": 100,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/pancake-triple-chocolate-1152.webp"
  },
  {
    "id": "pancake-roasted-almond",
    "name": "Roasted Almond Pan Cake",
    "category": "pan-cake",
    "description": "Almonds over chocolate pan cake.",
    "price": 110,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/pancake-roasted-almond-1152.webp"
  },
  {
    "id": "pancake-biscoff",
    "name": "Biscoff Pan Cake",
    "category": "pan-cake",
    "description": "Biscoff spread and crumble over a stack.",
    "price": 120,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/pancake-biscoff-1152.webp"
  },
  {
    "id": "pancake-overload",
    "name": "Over Load Pan Cake",
    "category": "pan-cake",
    "description": "Everything loaded. Overloaded.",
    "price": 220,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": true,
    "image": "https://cravingpoint.in/images/menu-generated/pancake-overload-1152.webp"
  },
  {
    "id": "pancake-crepe",
    "name": "Crepe Pan Cake",
    "category": "pan-cake",
    "description": "Thin, crepe-style, rolled and drizzled.",
    "price": 120,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/pancake-crepe-1152.webp"
  },
  {
    "id": "brownie-bite-classic",
    "name": "Chocolate Brownie Bite (Bowl) Classic",
    "category": "brownie",
    "description": "Brownie bites in a bowl, classic chocolate.",
    "price": 150,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": true,
    "image": "https://cravingpoint.in/images/menu-generated/brownie-bite-classic-1152.webp"
  },
  {
    "id": "brownie-oreo",
    "name": "Oreo Brownie Bite",
    "category": "brownie",
    "description": "Brownie bites loaded with Oreo.",
    "price": 180,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/brownie-oreo-1152.webp"
  },
  {
    "id": "brownie-kitkat",
    "name": "KitKat Brownie Bite",
    "category": "brownie",
    "description": "KitKat studded brownie bites.",
    "price": 165,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/brownie-kitkat-1152.webp"
  },
  {
    "id": "brownie-triple-chocolate",
    "name": "Triple Chocolate Brownie Bite",
    "category": "brownie",
    "description": "Triple chocolate, brownie bites in a bowl.",
    "price": 160,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/brownie-triple-chocolate-1152.webp"
  },
  {
    "id": "brownie-ferrero",
    "name": "Ferrero Rocher Bite",
    "category": "brownie",
    "description": "Ferrero Rocher over brownie bites.",
    "price": 200,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/brownie-ferrero-1152.webp"
  },
  {
    "id": "brownie-overloaded",
    "name": "Brownie Bite Over Loaded",
    "category": "brownie",
    "description": "Brownie bites, everything loaded.",
    "price": 180,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": true,
    "image": "https://cravingpoint.in/images/menu-generated/brownie-overloaded-1152.webp"
  },
  {
    "id": "brownie-kitkat-tub",
    "name": "KitKat Brownie Tub",
    "category": "brownie",
    "description": "A full tub of KitKat brownie.",
    "price": 280,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/brownie-kitkat-tub-1152.webp"
  },
  {
    "id": "sundae-waffle",
    "name": "Waffle Sundae",
    "category": "craving-special",
    "description": "The signature house sundae. What the counter is known for.",
    "price": 250,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": true,
    "image": "https://cravingpoint.in/images/menu-generated/sundae-waffle-1152.webp"
  },
  {
    "id": "sundae-oreo",
    "name": "Oreo Sundae",
    "category": "craving-special",
    "description": "Oreo-loaded house sundae.",
    "price": 280,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/sundae-oreo-1152.webp"
  },
  {
    "id": "sundae-kitkat",
    "name": "Kit Kat Sundae",
    "category": "craving-special",
    "description": "Kit Kat pieces over the house sundae.",
    "price": 260,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/sundae-kitkat-1152.webp"
  },
  {
    "id": "sundae-pancake",
    "name": "Pan Cake Sundae",
    "category": "craving-special",
    "description": "Pan cake pieces under the sundae.",
    "price": 250,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/sundae-pancake-1152.webp"
  },
  {
    "id": "sundae-brownie",
    "name": "Brownie Sundae",
    "category": "craving-special",
    "description": "Brownie chunks with the house sundae.",
    "price": 280,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/sundae-brownie-1152.webp"
  },
  {
    "id": "bombolone-classic",
    "name": "Bombolone (Classic Chocolate)",
    "category": "bombolone",
    "description": "Sugar-dusted, filled to order. 3 pieces.",
    "price": 120,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/bombolone-classic-1152.webp"
  },
  {
    "id": "bombolone-triple",
    "name": "Bombolone (Triple Chocolate)",
    "category": "bombolone",
    "description": "Triple chocolate filled doughnuts. 3 pieces.",
    "price": 150,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/bombolone-triple-1152.webp"
  },
  {
    "id": "churro-classic",
    "name": "Churro (Classic Chocolate)",
    "category": "churro",
    "description": "Ridged, fried to order, dipped deep. 5 pieces.",
    "price": 90,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/churro-classic-1152.webp"
  },
  {
    "id": "churro-triple",
    "name": "Churro (Triple Chocolate)",
    "category": "churro",
    "description": "Triple chocolate churros. 5 pieces.",
    "price": 150,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/churro-triple-1152.webp"
  },
  {
    "id": "cake-biscoff",
    "name": "Biscoff Cake",
    "category": "cake",
    "description": "Caramelised biscuit cake, baked off the counter.",
    "price": 150,
    "priceVariants": [],
    "addOns": [],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/cake-biscoff-1152.webp"
  },
  {
    "id": "cold-coffee",
    "name": "Cold Coffee",
    "category": "beverages",
    "description": "Creamy chilled coffee blended for a rich café finish.",
    "price": 99,
    "priceVariants": [
      {
        "label": "Regular",
        "price": 99
      },
      {
        "label": "Large",
        "price": 139
      }
    ],
    "addOns": [
      {
        "id": "addon-ice-cream",
        "name": "Ice Cream Scoop",
        "price": 40
      },
      {
        "id": "addon-extra-shot",
        "name": "Extra Shot",
        "price": 30
      }
    ],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/cold-coffee-1152.webp"
  },
  {
    "id": "veg-burger",
    "name": "Veg Burger",
    "category": "burgers",
    "description": "Crispy patty, lettuce, onion and our house burger sauce in a soft toasted bun.",
    "price": 129,
    "priceVariants": [
      {
        "label": "Single",
        "price": 129
      },
      {
        "label": "Double",
        "price": 189
      }
    ],
    "addOns": [
      {
        "id": "addon-cheese",
        "name": "Extra Cheese",
        "price": 40
      },
      {
        "id": "addon-sauce",
        "name": "Extra Sauce",
        "price": 25
      },
      {
        "id": "addon-jalapeno",
        "name": "Jalapeños",
        "price": 30
      }
    ],
    "diet": "Veg",
    "available": true,
    "favorite": true,
    "image": "https://cravingpoint.in/images/menu-generated/veg-burger-1152.webp"
  },
  {
    "id": "double-cheese-burger",
    "name": "Double Cheese Burger",
    "category": "burgers",
    "description": "Two juicy patties layered with melted cheese and grilled onions. Pure indulgence.",
    "price": 189,
    "priceVariants": [],
    "addOns": [
      {
        "id": "addon-cheese",
        "name": "Extra Cheese",
        "price": 40
      },
      {
        "id": "addon-sauce",
        "name": "Extra Sauce",
        "price": 25
      },
      {
        "id": "addon-extra-patty",
        "name": "Extra Patty",
        "price": 70
      }
    ],
    "diet": "Non-Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/double-cheese-burger-1152.webp"
  },
  {
    "id": "chicken-roll",
    "name": "Chicken Roll",
    "category": "rolls",
    "description": "Freshly prepared chicken roll with crunchy veg and signature sauce, rolled hot on the tawa.",
    "price": 109,
    "priceVariants": [
      {
        "label": "Regular",
        "price": 109
      },
      {
        "label": "Large",
        "price": 139
      }
    ],
    "addOns": [
      {
        "id": "addon-extra-chicken",
        "name": "Extra Chicken",
        "price": 70
      },
      {
        "id": "addon-extra-sauce",
        "name": "Extra Sauce",
        "price": 25
      },
      {
        "id": "addon-extra-cheese",
        "name": "Extra Cheese",
        "price": 40
      }
    ],
    "diet": "Non-Veg",
    "available": true,
    "favorite": true,
    "image": "https://cravingpoint.in/images/menu-generated/chicken-roll-1152.webp"
  },
  {
    "id": "paneer-sandwich",
    "name": "Paneer Sandwich",
    "category": "starters",
    "description": "Grilled paneer with mint mayo and crunchy greens in a buttery toasted sandwich.",
    "price": 149,
    "priceVariants": [],
    "addOns": [
      {
        "id": "addon-cheese",
        "name": "Extra Cheese",
        "price": 40
      },
      {
        "id": "addon-mint-mayo",
        "name": "Mint Mayo",
        "price": 25
      }
    ],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/paneer-sandwich-1152.webp"
  },
  {
    "id": "chilli-fries",
    "name": "Chilli Fries",
    "category": "starters",
    "description": "Loaded fries with melted cheese, peri peri dust and fresh herbs.",
    "price": 119,
    "priceVariants": [],
    "addOns": [
      {
        "id": "addon-cheese",
        "name": "Extra Cheese",
        "price": 40
      },
      {
        "id": "addon-peri-peri",
        "name": "Peri Peri Dust",
        "price": 15
      }
    ],
    "diet": "Veg",
    "available": true,
    "favorite": true,
    "image": "https://cravingpoint.in/images/menu-generated/chilli-fries-1152.webp"
  },
  {
    "id": "veg-noodles",
    "name": "Veg Noodles",
    "category": "main-course",
    "description": "Stir-fried noodles with vibrant veggies and a smoky wok sauce.",
    "price": 159,
    "priceVariants": [],
    "addOns": [
      {
        "id": "addon-extra-veg",
        "name": "Extra Veggies",
        "price": 30
      },
      {
        "id": "addon-sauce",
        "name": "Extra Sauce",
        "price": 25
      }
    ],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/veg-noodles-1152.webp"
  },
  {
    "id": "classic-thali",
    "name": "Classic Thali",
    "category": "main-course",
    "description": "A satisfying mix of main, side and dessert for one — the full Craving Point meal.",
    "price": 259,
    "priceVariants": [],
    "addOns": [
      {
        "id": "addon-extra-rice",
        "name": "Extra Rice",
        "price": 40
      },
      {
        "id": "addon-extra-gravy",
        "name": "Extra Gravy",
        "price": 30
      }
    ],
    "diet": "Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/classic-thali-1152.webp"
  },
  {
    "id": "chicken-bowl",
    "name": "Chicken Bowl",
    "category": "rice",
    "description": "Steamed rice topped with juicy chicken, herbs and our house-made gravy.",
    "price": 179,
    "priceVariants": [],
    "addOns": [
      {
        "id": "addon-extra-chicken",
        "name": "Extra Chicken",
        "price": 70
      },
      {
        "id": "addon-extra-gravy",
        "name": "Extra Gravy",
        "price": 30
      },
      {
        "id": "addon-extra-cheese",
        "name": "Extra Cheese",
        "price": 40
      }
    ],
    "diet": "Non-Veg",
    "available": true,
    "favorite": true,
    "image": "https://cravingpoint.in/images/menu-generated/chicken-bowl-1152.webp"
  },
  {
    "id": "shawarma-chicken-nachos-bowl",
    "name": "Chicken Nachos Shawarma Bowl",
    "category": "shawarma-bowls",
    "description": "Chicken shawarma, crunchy nachos and creamy house sauces.",
    "price": 250,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": true,
    "image": "https://cravingpoint.in/images/menu-generated/shawarma-chicken-nachos-bowl-1152.webp"
  },
  {
    "id": "shawarma-chicken-lays-bowl",
    "name": "Chicken Lays Shawarma Bowl",
    "category": "shawarma-bowls",
    "description": "Loaded chicken shawarma with crisp potato chips and sauces.",
    "price": 250,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/shawarma-chicken-lays-bowl-1152.webp"
  },
  {
    "id": "shawarma-chicken-kurkure-bowl",
    "name": "Chicken Kurkure Shawarma Bowl",
    "category": "shawarma-bowls",
    "description": "Spiced chicken shawarma loaded with crunchy Kurkure-style bites.",
    "price": 250,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/shawarma-chicken-kurkure-bowl-1152.webp"
  },
  {
    "id": "shawarma-chicken-cheese-loaded-bowl",
    "name": "Chicken Cheese Loaded Bowl",
    "category": "shawarma-bowls",
    "description": "Chicken shawarma and fries under a generous melted cheese sauce.",
    "price": 250,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": true,
    "image": "https://cravingpoint.in/images/menu-generated/shawarma-chicken-cheese-loaded-bowl-1152.webp"
  },
  {
    "id": "shawarma-chicken-chatpatta-bowl",
    "name": "Chicken Chatpatta Shawarma Bowl",
    "category": "shawarma-bowls",
    "description": "Tangy, spiced chicken shawarma with fresh vegetables and sauces.",
    "price": 150,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/shawarma-chicken-chatpatta-bowl-1152.webp"
  },
  {
    "id": "shawarma-chicken-malai-cheese-bowl",
    "name": "Chicken Malai Cheese Bowl",
    "category": "shawarma-bowls",
    "description": "Creamy chicken shawarma bowl finished with a smooth cheese sauce.",
    "price": 150,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/shawarma-chicken-malai-cheese-bowl-1152.webp"
  },
  {
    "id": "shawarma-chicken-cheese-tandoori-bowl",
    "name": "Chicken Cheese Tandoori Bowl",
    "category": "shawarma-bowls",
    "description": "Tandoori chicken shawarma with cheese sauce, onions and herbs.",
    "price": 150,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/shawarma-chicken-cheese-tandoori-bowl-1152.webp"
  },
  {
    "id": "shawarma-chicken-cheese-bbq-bowl",
    "name": "Chicken Cheese BBQ Bowl",
    "category": "shawarma-bowls",
    "description": "Smoky barbecue chicken shawarma with creamy cheese sauce.",
    "price": 150,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/shawarma-chicken-cheese-bbq-bowl-1152.webp"
  },
  {
    "id": "shawarma-chicken-fries-bowl",
    "name": "Chicken Fries Bowl",
    "category": "shawarma-bowls",
    "description": "Crisp fries, chicken shawarma and house mayo in one bowl.",
    "price": 110,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": true,
    "image": "https://cravingpoint.in/images/menu-generated/shawarma-chicken-fries-bowl-1152.webp"
  },
  {
    "id": "shawarma-chicken",
    "name": "Chicken Shawarma",
    "category": "rolls",
    "description": "Warm wrap with roasted chicken, salad and creamy house sauce.",
    "price": 120,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": true,
    "image": "https://cravingpoint.in/images/menu-generated/shawarma-chicken-1152.webp"
  },
  {
    "id": "shawarma-llb-chicken-loaded",
    "name": "LLB Chicken Shawarma Loaded",
    "category": "rolls",
    "description": "Extra-loaded chicken shawarma wrap with sauces and crisp vegetables.",
    "price": 150,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/shawarma-llb-chicken-loaded-1152.webp"
  },
  {
    "id": "shawarma-bbq-bowl",
    "name": "BBQ Shawarma Bowl",
    "category": "shawarma-bowls",
    "description": "Smoky barbecue chicken shawarma bowl with creamy drizzle.",
    "price": 150,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/shawarma-bbq-bowl-1152.webp"
  },
  {
    "id": "shawarma-chicken-cheese-bowl",
    "name": "Chicken Cheese Shawarma Bowl",
    "category": "shawarma-bowls",
    "description": "Chicken shawarma bowl piled with rich cheese sauce.",
    "price": 150,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/shawarma-chicken-cheese-bowl-1152.webp"
  },
  {
    "id": "shawarma-chicken-tandoori-bowl",
    "name": "Chicken Tandoori Shawarma Bowl",
    "category": "shawarma-bowls",
    "description": "Tandoori-spiced chicken shawarma with fresh salad and sauce.",
    "price": 150,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/shawarma-chicken-tandoori-bowl-1152.webp"
  },
  {
    "id": "momo-chicken-steam",
    "name": "Chicken Steam Momo",
    "category": "momos",
    "description": "Six tender steamed chicken momos served with spicy chutney.",
    "price": 70,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": true,
    "image": "https://cravingpoint.in/images/menu-generated/momo-chicken-steam-1152.webp"
  },
  {
    "id": "momo-chicken-fry",
    "name": "Chicken Fry Momo",
    "category": "momos",
    "description": "Six crisp fried chicken momos with bold dipping chutney.",
    "price": 80,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/momo-chicken-fry-1152.webp"
  },
  {
    "id": "momo-chicken-boom-boom",
    "name": "Chicken Boom Boom Yellow Sauce Momo",
    "category": "momos",
    "description": "Six chicken momos coated in creamy, spicy yellow boom boom sauce.",
    "price": 120,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": true,
    "image": "https://cravingpoint.in/images/menu-generated/momo-chicken-boom-boom-1152.webp"
  },
  {
    "id": "momo-chicken-tandoori-steam",
    "name": "Chicken Steam Tandoori Sauce Momo",
    "category": "momos",
    "description": "Six steamed chicken momos tossed in smoky tandoori sauce.",
    "price": 120,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/momo-chicken-tandoori-steam-1152.webp"
  },
  {
    "id": "momo-chicken-chatpatta-steam",
    "name": "Chicken Chatpata Steam Momo",
    "category": "momos",
    "description": "Six steamed chicken momos in tangy chatpata masala sauce.",
    "price": 120,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/momo-chicken-chatpatta-steam-1152.webp"
  },
  {
    "id": "momo-chicken-cheese-pasta",
    "name": "Chicken Cheese White Pasta Sauce Momo",
    "category": "momos",
    "description": "Six chicken momos in creamy white pasta cheese sauce.",
    "price": 120,
    "priceVariants": [],
    "addOns": [],
    "diet": "Non-Veg",
    "available": true,
    "favorite": false,
    "image": "https://cravingpoint.in/images/menu-generated/momo-chicken-cheese-pasta-1152.webp"
  }
];
