// @ts-nocheck
// Ported verbatim from frontend/pos-data.js so the app and website share the same menu, tables and migration rules.
export type Variant = { key: string; label: string; diet: string; half: number|null; full: number|null; price: number|null; acHalf: number|null; acFull: number|null; acPrice: number|null };
export type MenuItem = { id: string; name: string; category: string; diet: string; price: number; acPrice: number; prices: any; variants: Variant[]; available: boolean; styles?: boolean; hideVariantSelector?: boolean; priceTitle?: boolean; image?: string; variantImages?: Record<string,string>; favorite?: boolean; shortCode?: string; menuRev?: number; [k: string]: any };
export type Table = { no: number; label: string; area: "non-ac"|"ac"; areaLabel: string };

  const posDish = (id, name, category, variants, extra = {}) => {
    const list = variants.map((v) => ({
      key: v.key,
      label: v.label,
      diet: v.diet || 'Veg',
      half: v.half ?? null,
      full: v.full ?? null,
      price: v.price ?? null,
      acHalf: v.acHalf ?? null,
      acFull: v.acFull ?? null,
      acPrice: v.acPrice ?? null,
    }));
    const allPrices = list
      .flatMap((v) => [v.half, v.full, v.price])
      .filter((x) => x != null)
      .map(Number);
    const minPrice = allPrices.length ? Math.min(...allPrices) : 0;
    const allAcPrices = list
      .flatMap((v) => [v.acHalf ?? v.half, v.acFull ?? v.full, v.acPrice ?? v.price])
      .filter((x) => x != null)
      .map(Number);
    const minAcPrice = allAcPrices.length ? Math.min(...allAcPrices) : minPrice;
    const first = list[0] || {};
    const prices =
      list.length === 1 && (first.half != null || first.full != null)
        ? { half: first.half, full: first.full }
        : null;
    return {
      id,
      name,
      category,
      diet: list.every((v) => v.diet === 'Veg') ? 'Veg' : 'Non-Veg',
      price: minPrice,
      acPrice: minAcPrice,
      prices,
      variants: list,
      available: true,
      menuRev: MENU_REV,
      ...extra,
    };
  };

  const V = (price) => ({ key: 'veg', label: 'Veg', diet: 'Veg', half: null, full: null, price, acPrice: price });
  const C = (price) => ({ key: 'chicken', label: 'Chicken', diet: 'Non-Veg', half: null, full: null, price, acPrice: price });
  // Bump when DEFAULT_MENU changes so saved menus pick up the new built-in dishes.
  const MENU_REV = 4;

  const DEFAULT_MENU = [
      ['CP001','Waffle Chocolate Classic','Waffle',45],['CP002','Waffle Dark & White Chocolate','Waffle',65],['CP003','Waffle Dark Delight','Waffle',70],
      ['CP004','Triple Chocolate Waffle','Waffle',80],['CP005','Almond Chocolate Waffle','Waffle',95],['CP006','Brownie Chocolate Waffle','Waffle',65],
      ['CP007','Ice Cream Chocolate Waffle','Waffle',85],['CP008','Vanilla Chocolate Waffle','Waffle',85],['CP009','Waffle Chocolate Sandwich','Waffle',100],
      ['CP010','Waffle Sandwich with Ice Cream','Waffle',120],['CP011','Waffle Sandwich (Triple Chocolate)','Waffle',130],['CP012','Waffle Sandwich, Ice Cream & Triple Chocolate','Waffle',150],
      ['CP013','Kit Kat Waffle','Waffle',70],['CP014','Oreo Waffle','Waffle',75],['CP015','Ferrero Rocher Waffle','Waffle',160],
      ['CP016','Biscoff Waffle','Waffle',100],['CP017','Waffle Pistachio','Waffle',85],['CP018','Waffle Cake (Overloaded)','Waffle',250],
      ['CP019','Chocolate Classic Bowl','Chocolate Bowl',90],['CP020','Dark Chocolate Bowl','Chocolate Bowl',110],['CP021','Triple Chocolate Bowl','Chocolate Bowl',120],
      ['CP022','Milkst Chocolate Bowl','Chocolate Bowl',150],['CP023','Dark Delight Bowl','Chocolate Bowl',100],['CP024','Roasted Almond Classic Bowl','Chocolate Bowl',110],
      ['CP025','KitKat Bowl','Chocolate Bowl',110],['CP026','Oreo Bowl','Chocolate Bowl',110],['CP027','Strawberry Spread Bowl','Chocolate Bowl',100],
      ['CP028','Ferrero Rocher Bowl','Chocolate Bowl',150],['CP029','Biscoff Bowl','Chocolate Bowl',150],
      ['CP030','Chocolate Brownie Bite (Bowl) Classic','Brownie',150],['CP031','Waffle Sundae','Craving Special',250],
      ['CP032','Chicken Fries & Chocolate Combo','Combo Offers',200],['CP033','10 Khubus Shawarma Combo','Combo Offers',500],
      ['CP034','KitKat Large Bowl Combo','Combo Offers',300],['CP035','Classic Chocolate & Waffle Combo','Combo Offers',180],['CP036','Five Chocolate Bowls Combo','Combo Offers',630],
      ['CP037','Veg Burger','Burgers',129],['CP038','Chicken Roll','Rolls',109],['CP039','Chilli Fries','Starters',119],
      ['CP040','Double Cheese Burger','Burgers',189],['CP041','Chicken Shawarma','Rolls',120],['CP042','LLB Chicken Shawarma Loaded','Rolls',150],['CP043','Paneer Sandwich','Starters',149],
      ['CP044','Pan Cake Classic','Pan Cake',45],['CP045','Pan Cake Dark & White','Pan Cake',65],['CP046','Pan Cake Dark Delight','Pan Cake',70],['CP047','Pan Cake Stick','Pan Cake',50],['CP048','Pan Cake Bowl','Pan Cake',95],
      ['CP049','Triple Chocolate Pan Cake','Pan Cake',100],['CP050','Roasted Almond Pan Cake','Pan Cake',110],['CP051','Biscoff Pan Cake','Pan Cake',120],['CP052','Over Load Pan Cake','Pan Cake',220],['CP053','Crepe Pan Cake','Pan Cake',120],
      ['CP054','Oreo Brownie Bite','Brownie',180],['CP055','KitKat Brownie Bite','Brownie',165],['CP056','Triple Chocolate Brownie Bite','Brownie',160],['CP057','Ferrero Rocher Bite','Brownie',200],['CP058','Brownie Bite Over Loaded','Brownie',180],['CP059','KitKat Brownie Tub','Brownie',280],
      ['CP060','Oreo Sundae','Craving Special',280],['CP061','Kit Kat Sundae','Craving Special',260],['CP062','Pan Cake Sundae','Craving Special',250],['CP063','Brownie Sundae','Craving Special',280],
      ['CP064','Bombolone (Classic Chocolate)','Bombolone',120],['CP065','Bombolone (Triple Chocolate)','Bombolone',150],['CP066','Churro (Classic Chocolate)','Churro',90],['CP067','Churro (Triple Chocolate)','Churro',150],['CP068','Churro Cake','Churro',120],
      ['CP069','Biscoff Cake','Cake',150],['CP070','Cold Coffee','Beverages',99],['CP071','Veg Noodles','Main Course',159],['CP072','Classic Thali','Main Course',259],['CP073','Chicken Bowl','Rice',179],
      ['CP074','Chicken Nachos Shawarma Bowl','Shawarma Bowls',250],['CP075','Chicken Lays Shawarma Bowl','Shawarma Bowls',250],['CP076','Chicken Kurkure Shawarma Bowl','Shawarma Bowls',250],
      ['CP077','Chicken Cheese Loaded Bowl','Shawarma Bowls',250],['CP078','Chicken Chatpatta Shawarma Bowl','Shawarma Bowls',150],['CP079','Chicken Malai Cheese Bowl','Shawarma Bowls',150],
      ['CP080','Chicken Cheese Tandoori Bowl','Shawarma Bowls',150],['CP081','Chicken Cheese BBQ Bowl','Shawarma Bowls',150],['CP082','Chicken Fries Bowl','Shawarma Bowls',110],
      ['CP083','BBQ Shawarma Bowl','Shawarma Bowls',150],['CP084','Chicken Cheese Shawarma Bowl','Shawarma Bowls',150],['CP085','Chicken Tandoori Shawarma Bowl','Shawarma Bowls',150],
      ['CP086','Chicken Steam Momo','Momos',70],['CP087','Chicken Fry Momo','Momos',80],['CP088','Chicken Boom Boom Yellow Sauce Momo','Momos',120],
      ['CP089','Chicken Steam Tandoori Sauce Momo','Momos',120],['CP090','Chicken Chatpata Steam Momo','Momos',120],['CP091','Chicken Cheese White Pasta Sauce Momo','Momos',120],
      ['CP092','Shawarma Snack Combo — Buy 5 Get 1 Free','Combo Offers',700],['CP093','Chicken Lover’s Combo','Combo Offers',370],['CP094','Classic, Biscoff & Ferrero Combo','Combo Offers',400],
      ['CP095','Chicken Fries Combo — Buy 5 Get 1 Free','Combo Offers',1000],['CP096','Shawarma, Waffle & Pancake Combo','Combo Offers',220],
    ].map(([id, name, category, price]) =>
      posDish(String(id), String(name), String(category), [
        String(category) === 'Shawarma Bowls' || String(category) === 'Momos' || ['CP032','CP033','CP038','CP040','CP041','CP042','CP073','CP092','CP093','CP095','CP096'].includes(String(id))
          ? C(Number(price)) : V(Number(price)),
      ], { hideVariantSelector: true }),
    ),
  ];

  const CATEGORY_ORDER = [
    'Combo Offers', 'Waffle', 'Chocolate Bowl', 'Pan Cake', 'Brownie', 'Craving Special', 'Bombolone', 'Churro', 'Cake', 'Beverages',
    'Burgers', 'Rolls', 'Starters', 'Main Course', 'Rice', 'Shawarma Bowls', 'Momos',
  ];

  const TABLES = [
    { no: 1, label: 'Table 1', area: 'non-ac', areaLabel: 'Non-AC' },
    { no: 2, label: 'Table 2', area: 'non-ac', areaLabel: 'Non-AC' },
    { no: 3, label: 'Table 3', area: 'non-ac', areaLabel: 'Non-AC' },
    { no: 4, label: 'Table 4', area: 'non-ac', areaLabel: 'Non-AC' },
    { no: 5, label: 'Table 5', area: 'ac', areaLabel: 'AC' },
    { no: 6, label: 'Table 6', area: 'ac', areaLabel: 'AC' },
    { no: 7, label: 'Table 7', area: 'ac', areaLabel: 'AC' },
    { no: 8, label: 'Table 8', area: 'ac', areaLabel: 'AC' },
    { no: 9, label: 'Table 9', area: 'ac', areaLabel: 'AC' },
    { no: 10, label: 'Table 10', area: 'ac', areaLabel: 'AC' },
  ];

  const MAX_ORDERS_PER_TABLE = 4;

  function phoneKey(value) {
    const digits = String(value || '').replace(/\D/g, '');
    return digits.length > 10 ? digits.slice(-10) : digits;
  }

  function formatPhone(value) {
    const key = phoneKey(value);
    if (key.length === 10) return key.slice(0, 5) + ' ' + key.slice(5);
    return String(value || '').trim();
  }

  function ensurePosMenu(menu) {
    const list = Array.isArray(menu) ? menu : [];
    const onlyLegacy = list.length > 0 && list.every((m) => /^HG\d+$/.test(String(m.id || '')));
    if (!list.length || onlyLegacy) {
      return { menu: DEFAULT_MENU.map((m) => JSON.parse(JSON.stringify(m))), migrated: true };
    }
    const isBuiltIn = (m) => /^CP\d+$/.test(String(m.id || ''));
    const isOldBuiltIn = (m) => /^AF\d+$/.test(String(m.id || ''));
    if (list.some((m) => (isBuiltIn(m) || isOldBuiltIn(m)) && m.menuRev !== MENU_REV)) {
      const saved = new Map(list.filter(isBuiltIn).map((m) => [m.id, m]));
      const fresh = DEFAULT_MENU.map((d) => {
        const old = saved.get(d.id);
        const m = JSON.parse(JSON.stringify(d));
        if (old) {
          if (old.available === false) m.available = false;
          if (old.favorite) m.favorite = true;
          if (old.shortCode) m.shortCode = old.shortCode;
          if (old.image && old.name === d.name) m.image = old.image;
        }
        return m;
      });
      return { menu: [...fresh, ...list.filter((m) => !isBuiltIn(m) && !isOldBuiltIn(m))], migrated: true };
    }
    return {
      menu: list.map((m) => {
        if (Array.isArray(m.variants) && m.variants.length) return m;
        const diet = m.diet === 'Veg' ? 'Veg' : m.diet === 'Egg' ? 'Egg' : 'Non-Veg';
        const variant = {
          key: diet === 'Veg' ? 'veg' : diet === 'Egg' ? 'egg' : 'chicken',
          label: diet === 'Veg' ? 'Veg' : diet === 'Egg' ? 'Egg' : 'Chicken',
          diet,
          half: m.prices?.half != null ? Number(m.prices.half) : null,
          full: m.prices?.full != null ? Number(m.prices.full) : null,
          price: !m.prices ? Number(m.price || 0) : null,
        };
        return { ...m, variants: [variant], hideVariantSelector: true };
      }),
      migrated: false,
    };
  }

export const RESTAURANT = {
  name: "CRAVING POINT .88",
  sub: "WAFFLES · BOWLS · SHAWARMA",
  brandName: "Craving Point .88",
  tagline: "Waffles, Bowls & Shawarma",
  footer: "Thank you, visit again!",
  billTitle: "TAX INVOICE",
  billSubtitle: "GST Invoice",
};

export { DEFAULT_MENU, CATEGORY_ORDER, TABLES, MAX_ORDERS_PER_TABLE, ensurePosMenu, phoneKey, formatPhone };
