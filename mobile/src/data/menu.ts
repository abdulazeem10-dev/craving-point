export type MenuVariant = {
  key: string;
  label: string;
  diet: 'Veg' | 'Egg' | 'Non-Veg';
  half?: number;
  full?: number;
  price?: number;
};

export type MenuItem = {
  id: string;
  name: string;
  price: number;
  category: string;
  description?: string;
  variants?: MenuVariant[];
  diet?: 'Veg' | 'Non-Veg' | 'Egg';
  hideVariantSelector?: boolean;
  /** Offers a Dry / Gravy choice (same price). */
  styles?: boolean;
};

export type MenuCategory = {
  id: string;
  name: string;
  emoji: string;
};

export const categories: MenuCategory[] = [
  { id: 'all', name: 'All', emoji: '🍽️' },
  { id: 'rice', name: 'Rice', emoji: '🍚' },
  { id: 'noodles', name: 'Noodles', emoji: '🍜' },
  { id: 'soup', name: 'Soup', emoji: '🥣' },
  { id: 'dishes', name: 'Dishes', emoji: '🍲' },
  { id: 'chopsuey', name: 'Chopsuey', emoji: '🥘' },
  { id: 'springroll', name: 'Spring Roll', emoji: '🌯' },
  { id: 'kepsa', name: 'Kepsa', emoji: '🍗' },
  { id: 'drinks', name: 'Cold Drinks', emoji: '🥤' },
  { id: 'water', name: 'Water', emoji: '💧' },
];

export const menuItems: MenuItem[] = [
  {
    id: 'AF001',
    name: 'Fried Rice',
    category: 'rice',
    price: 100,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 100,
        full: 200
      },
      {
        key: 'egg',
        label: 'Egg',
        diet: 'Egg',
        half: 110,
        full: 220
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 110,
        full: 220
      }
    ]
  },
  {
    id: 'AF002',
    name: 'Schezwan Fried Rice',
    category: 'rice',
    price: 120,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 120,
        full: 240
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 140,
        full: 280
      }
    ]
  },
  {
    id: 'AF005',
    name: 'Singapore Fried Rice',
    category: 'rice',
    price: 120,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 120,
        full: 240
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 140,
        full: 280
      }
    ]
  },
  {
    id: 'AF004',
    name: 'Hong Kong Fried Rice',
    category: 'rice',
    price: 120,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 120,
        full: 240
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 140,
        full: 280
      }
    ]
  },
  {
    id: 'AF057',
    name: 'White Fried Rice',
    category: 'rice',
    price: 120,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 120,
        full: 240
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 140,
        full: 280
      }
    ]
  },
  {
    id: 'AF007',
    name: 'Combo Rice',
    category: 'rice',
    price: 120,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 120,
        full: 240
      }
    ]
  },
  {
    id: 'AF008',
    name: 'Manchurian Rice',
    category: 'rice',
    price: 130,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 130,
        full: 260
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 160,
        full: 320
      }
    ]
  },
  {
    id: 'AF003',
    name: 'Triple Schezwan Rice',
    category: 'rice',
    price: 140,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 140,
        full: 280
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 170,
        full: 340
      }
    ]
  },
  {
    id: 'AF006',
    name: 'Burnt Garlic Fried Rice',
    category: 'rice',
    price: 110,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 110,
        full: 220
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 130,
        full: 260
      }
    ]
  },
  {
    id: 'AF009',
    name: 'Hakka Noodles',
    category: 'noodles',
    price: 100,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 100,
        full: 200
      },
      {
        key: 'egg',
        label: 'Egg',
        diet: 'Egg',
        half: 110,
        full: 220
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 110,
        full: 220
      }
    ]
  },
  {
    id: 'AF010',
    name: 'Schezwan Noodles',
    category: 'noodles',
    price: 120,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 120,
        full: 240
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 140,
        full: 280
      }
    ]
  },
  {
    id: 'AF013',
    name: 'Singapore Noodles',
    category: 'noodles',
    price: 120,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 120,
        full: 240
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 140,
        full: 280
      }
    ]
  },
  {
    id: 'AF012',
    name: 'Hong Kong Noodles',
    category: 'noodles',
    price: 130,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 130,
        full: 260
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 150,
        full: 300
      }
    ]
  },
  {
    id: 'AF058',
    name: 'White Noodles',
    category: 'noodles',
    price: 120,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 120,
        full: 240
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 140,
        full: 280
      }
    ]
  },
  {
    id: 'AF014',
    name: 'Manchurian Noodles',
    category: 'noodles',
    price: 160,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 160,
        full: 320
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 180,
        full: 360
      }
    ]
  },
  {
    id: 'AF011',
    name: 'Triple Schezwan Noodles',
    category: 'noodles',
    price: 140,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 140,
        full: 280
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 170,
        full: 340
      }
    ]
  },
  {
    id: 'AF015',
    name: 'Manchow Soup',
    category: 'soup',
    price: 80,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 80,
        full: 160
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 90,
        full: 180
      }
    ]
  },
  {
    id: 'AF016',
    name: 'Talumain Soup',
    category: 'soup',
    price: 80,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 80,
        full: 160
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 90,
        full: 180
      }
    ]
  },
  {
    id: 'AF017',
    name: 'Noodle Soup',
    category: 'soup',
    price: 80,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 80,
        full: 160
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 90,
        full: 180
      }
    ]
  },
  {
    id: 'AF018',
    name: 'Tomato Soup',
    category: 'soup',
    price: 80,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 80,
        full: 160
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 90,
        full: 180
      }
    ]
  },
  {
    id: 'AF019',
    name: 'Clear Soup',
    category: 'soup',
    price: 90,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 90,
        full: 180
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 100,
        full: 200
      }
    ]
  },
  {
    id: 'AF059',
    name: 'Royal Soup',
    category: 'soup',
    price: 90,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 90,
        full: 180
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 100,
        full: 200
      }
    ]
  },
  {
    id: 'AF060',
    name: 'Ginger Soup',
    category: 'soup',
    price: 90,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 90,
        full: 180
      }
    ]
  },
  {
    id: 'AF061',
    name: 'Long Fong Soup',
    category: 'soup',
    price: 90,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 90,
        full: 180
      }
    ]
  },
  {
    id: 'AF045',
    name: 'Bhel',
    category: 'dishes',
    price: 130,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 130,
        full: 260
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 150,
        full: 300
      }
    ]
  },
  {
    id: 'AF020',
    name: 'Manchurian',
    category: 'dishes',
    price: 160,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 160,
        full: 320
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 180,
        full: 360
      }
    ],
    styles: true
  },
  {
    id: 'AF021',
    name: 'Chilly',
    category: 'dishes',
    price: 160,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 160,
        full: 320
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 180,
        full: 360
      }
    ],
    styles: true
  },
  {
    id: 'AF022',
    name: 'Schezwan',
    category: 'dishes',
    price: 160,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 160,
        full: 320
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 180,
        full: 360
      }
    ],
    styles: true
  },
  {
    id: 'AF023',
    name: 'Garlic',
    category: 'dishes',
    price: 160,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 160,
        full: 320
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 180,
        full: 360
      }
    ],
    styles: true
  },
  {
    id: 'AF024',
    name: 'Ginger',
    category: 'dishes',
    price: 160,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 160,
        full: 320
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 180,
        full: 360
      }
    ],
    styles: true
  },
  {
    id: 'AF042',
    name: 'Hong Kong',
    category: 'dishes',
    price: 170,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 170,
        full: 340
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 190,
        full: 380
      }
    ],
    styles: true
  },
  {
    id: 'AF043',
    name: 'Sweet & Sour',
    category: 'dishes',
    price: 170,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 170,
        full: 340
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 190,
        full: 380
      }
    ],
    styles: true
  },
  {
    id: 'AF044',
    name: 'Crispy',
    category: 'dishes',
    price: 180,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 180,
        full: 360
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 190,
        full: 380
      }
    ],
    styles: true
  },
  {
    id: 'AF046',
    name: 'Paneer Chilly',
    category: 'dishes',
    price: 180,
    diet: 'Veg',
    variants: [
      {
        key: 'veg',
        label: 'Paneer',
        diet: 'Veg',
        half: 180,
        full: 360
      }
    ],
    styles: true
  },
  {
    id: 'AF047',
    name: 'Paneer Crispy',
    category: 'dishes',
    price: 200,
    diet: 'Veg',
    variants: [
      {
        key: 'veg',
        label: 'Paneer',
        diet: 'Veg',
        half: 200,
        full: 400
      }
    ]
  },
  {
    id: 'AF048',
    name: 'Lollypop Fry (8 pcs)',
    category: 'dishes',
    price: 170,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 170,
        full: 340
      }
    ]
  },
  {
    id: 'AF049',
    name: 'Lollypop',
    category: 'dishes',
    price: 200,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 200,
        full: 400
      }
    ],
    styles: true
  },
  {
    id: 'AF050',
    name: 'Lollypop Crispy',
    category: 'dishes',
    price: 200,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 200,
        full: 400
      }
    ]
  },
  {
    id: 'AF051',
    name: 'American Chopsuey',
    category: 'chopsuey',
    price: 150,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 150,
        full: 300
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 170,
        full: 340
      }
    ]
  },
  {
    id: 'AF052',
    name: 'Chinese Chopsuey',
    category: 'chopsuey',
    price: 150,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 150,
        full: 300
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 170,
        full: 340
      }
    ]
  },
  {
    id: 'AF053',
    name: 'Schezwan Chopsuey',
    category: 'chopsuey',
    price: 170,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        half: 170,
        full: 340
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 190,
        full: 380
      }
    ]
  },
  {
    id: 'AF054',
    name: 'Spring Roll',
    category: 'springroll',
    price: 200,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        price: 200
      },
      {
        key: 'egg',
        label: 'Egg',
        diet: 'Egg',
        price: 240
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        price: 240
      }
    ]
  },
  {
    id: 'AF055',
    name: 'Schezwan Roll',
    category: 'springroll',
    price: 200,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'veg',
        label: 'Veg',
        diet: 'Veg',
        price: 200
      },
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        price: 240
      }
    ]
  },
  {
    id: 'AF025',
    name: 'Tandoori Kepsa',
    category: 'kepsa',
    price: 800,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 800,
        full: 1600
      }
    ]
  },
  {
    id: 'AF026',
    name: 'Lollypop Kepsa',
    category: 'kepsa',
    price: 800,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 800,
        full: 1600
      }
    ]
  },
  {
    id: 'AF027',
    name: 'Chilly Kepsa',
    category: 'kepsa',
    price: 800,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 800,
        full: 1600
      }
    ]
  },
  {
    id: 'AF028',
    name: 'Singapore Special Kepsa',
    category: 'kepsa',
    price: 900,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 900,
        full: 1800
      }
    ]
  },
  {
    id: 'AF056',
    name: 'Schezwan Special Kepsa',
    category: 'kepsa',
    price: 900,
    diet: 'Non-Veg',
    variants: [
      {
        key: 'chicken',
        label: 'Chicken',
        diet: 'Non-Veg',
        half: 900,
        full: 1800
      }
    ]
  },
  {
    id: 'AF029',
    name: 'Cold Drink (₹10)',
    category: 'drinks',
    price: 10,
    diet: 'Veg',
    hideVariantSelector: true
  },
  {
    id: 'AF030',
    name: 'Cold Drink (₹20)',
    category: 'drinks',
    price: 20,
    diet: 'Veg',
    hideVariantSelector: true
  },
  {
    id: 'AF031',
    name: 'Cold Drink (₹30)',
    category: 'drinks',
    price: 30,
    diet: 'Veg',
    hideVariantSelector: true
  },
  {
    id: 'AF032',
    name: 'Cold Drink (₹40)',
    category: 'drinks',
    price: 40,
    diet: 'Veg',
    hideVariantSelector: true
  },
  {
    id: 'AF041',
    name: 'Water (₹10)',
    category: 'water',
    price: 10,
    diet: 'Veg',
    hideVariantSelector: true
  },
  {
    id: 'AF040',
    name: 'Water (₹20)',
    category: 'water',
    price: 20,
    diet: 'Veg',
    hideVariantSelector: true
  }
];
