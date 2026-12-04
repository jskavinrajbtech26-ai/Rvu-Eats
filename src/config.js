/* Campus config, menu catalogue, slots and holidays. Owner: Person 3 */
// Storage safety: never crash if the browser blocks storage or it is full (falls back to memory).
['localStorage', 'sessionStorage'].forEach((name) => {
  const mem = new Map();
  let real = null;
  try { real = window[name]; real.setItem('__rvu_t', '1'); real.removeItem('__rvu_t'); } catch { real = null; }
  const safe = {
    getItem: (k) => { if (mem.has(k)) return mem.get(k); try { return real ? real.getItem(k) : null; } catch { return null; } },
    setItem: (k, v) => { try { if (!real) throw 0; real.setItem(k, v); mem.delete(k); } catch { mem.set(k, String(v)); } },
    removeItem: (k) => { mem.delete(k); try { if (real) real.removeItem(k); } catch { /* ignore */ } },
    clear: () => { mem.clear(); try { if (real) real.clear(); } catch { /* ignore */ } }
  };
  try { Object.defineProperty(window, name, { value: safe, configurable: true }); } catch { /* keep original */ }
});

const { useState, useEffect, useMemo, useReducer, useContext, createContext, useRef, useCallback, memo } = React;
const { Utensils, Clock, ShoppingBag, Search, Sparkles, CheckCircle2, AlertCircle, ChefHat, Sun, Moon, LogOut, User, ArrowLeft, X, Plus, Minus, RefreshCw, SlidersHorizontal, Ticket, Lock, ScanLine, ExternalLink, RotateCcw, HardDrive, Award, KeyRound, Volume2, VolumeX, Maximize2, Trash2, ChevronLeft, ChevronRight, BarChart3 } = window.RVU_ICONS;

/**
 * ============================================================================
 * SECTION 2: VALIDATION CONFIG, IST ENGINE, QR GENERATOR & MENU CATALOG
 * ============================================================================
 */
const STORAGE_KEYS = {
  MENU: 'rvu_eats_multi_menu_v1',
  ORDERS: 'rvu_eats_multi_orders_v1',
  CART: 'rvu_eats_multi_cart_v1',
  PREFS: 'rvu_eats_multi_prefs_v1',
  SEQ: 'rvu_eats_multi_seq_v1',
  SESSION: 'rvu_eats_multi_session_v1',
  THEME: 'rvu_eats_multi_theme_v1',
  VENDOR_SOUND: 'rvu_eats_multi_sound_v1',
  DEMO_CLOCK: 'rvu_eats_demo_clock_v1',
  PIN_LOCK: 'rvu_eats_pin_lock_v1'
};

const SYNC_CHANNEL_NAME = 'rvu_eats_sync';

/**
 * Campus settings & feature flags — edit these here instead of deep in the code.
 */
// Flat delivery fee (in ₹) when a student picks "Deliver to my class / location".
const DELIVERY_FEE = 20;
// Kitchens stop taking orders at this IST time (minutes after midnight). 19:45 = 7:45 PM.
const KITCHEN_CLOSE_MINS = 19 * 60 + 45;
const KITCHEN_CLOSE_LABEL = '7:45 PM';
// Today's combo. Both ids must exist in DEFAULT_MENU_ITEMS and both items must be in stock.
// Campus Dining Supervisor login (all 3 canteens). Only a salted hash is stored.
const ADMIN_PIN_AUTH = { pinSalt: '1abec4a223eac16121b530ef96ee1b31', pinHash: '8588d2789cc367e44f12d103a7dc84fa3cb809908e88ad1e1ed281eebfb4ec6d' };
// Iterations for PIN hashing (PBKDF2-SHA256).
const PIN_HASH_ITERATIONS = 200000;
// Kitchen PINs are 8 random characters. After 5 wrong tries the login waits 60 seconds.
const PIN_LENGTH = 8;
const PIN_MAX_TRIES = 5;
const PIN_LOCK_MS = 60 * 1000;

const CAMPUS_COMBO_CONFIG = { sandwichId: 'hs-4', pastryId: 'mm-1', concession: 30 };

/**
 * Parameterized RVU Validation Configuration:
 * USN format: 1RVU, then the 2-digit batch year (23 to 27), then the department code, then a 3-digit roll number.
 * Email format: username, then btech, then the 2-digit batch year, then @blr.rvu.edu.in.
 */
const RVU_VALIDATION_CONFIG = {
  usnRegex: /^1RVU(2[3-7])(CSE|ECE|AIML|ISE|BBA|BDES)\d{3}$/,
  emailRegex: /^[a-z0-9._-]+btech2[3-7]@blr\.rvu\.edu\.in$/i,
  nameAllowedRegex: /^[A-Za-z][A-Za-z .'-]{1,49}$/,
  validateFullName(rawValue) {
    if (typeof rawValue !== 'string') return 'Full name is required.';
    const trimmed = rawValue.trim();
    if (trimmed.length === 0) return 'Full name is required and cannot be whitespace only.';
    if (trimmed.length < 2 || trimmed.length > 50) {
      return 'Full name must be between 2 and 50 characters.';
    }
    if (!/^[A-Za-z]/.test(trimmed)) {
      return 'Full name must start with an alphabetic letter (A-Z).';
    }
    if (!this.nameAllowedRegex.test(trimmed)) {
      return "Only letters (A-Z), spaces, periods (.), apostrophes ('), and hyphens (-) are allowed.";
    }
    const letterCount = (trimmed.match(/[A-Za-z]/g) || []).length;
    if (letterCount < 2) return 'Full name must contain at least 2 alphabetic letters.';
    return '';
  },
  validateUsn(rawValue) {
    const cleaned = (rawValue || '').trim().toUpperCase();
    if (!cleaned) return 'RVU USN is required.';
    if (!this.usnRegex.test(cleaned)) {
      return 'Invalid RVU USN. Use the format 1RVU XX DEPT NNN: XX is the batch year (23 to 27), DEPT is the department code (CSE, ECE, AIML, ISE, BBA or BDES), and NNN is the roll number.';
    }
    return '';
  },
  validateEmail(rawValue) {
    const cleaned = (rawValue || '').trim().toLowerCase();
    if (!cleaned) return 'RVU institutional email is required.';
    if (!this.emailRegex.test(cleaned)) {
      return 'Use the format username + btech + XX + @blr.rvu.edu.in, where XX is the batch year (23 to 27).';
    }
    return '';
  },
  validateDeliveryLocation(rawValue) {
    const cleaned = (rawValue || '').trim();
    if (!cleaned) return 'Delivery location is required: block and room.';
    if (cleaned.length < 3 || cleaned.length > 60) {
      return 'Delivery location must be between 3 and 60 characters.';
    }
    if (!/^[A-Za-z0-9][A-Za-z0-9 ,.\-/#()&']*$/.test(cleaned)) {
      return "Use letters, numbers, spaces and , . - / # ( ) & ' only.";
    }
    return '';
  }
};

const CANTEEN_META = {
  'mm-foods': {
    id: 'mm-foods',
    name: 'MM Foods',
    pinSalt: '1b25dcddb632d4f8cdd31cf5ff3d1ae3',
    pinHash: 'b93aac5a5381b48429a45c03a8fc93c082624a81afea16a51b437811eeaf133a',
    windowLabel: 'MM Foods Express Window #2 (North Wing)',
    accent: '#D97706'
  },
  'big-mingos': {
    id: 'big-mingos',
    name: 'Big Mingos',
    pinSalt: '27c1efb741049613fcba179382a4c4c3',
    pinHash: '7c28c71be1e2fed7536f42129e85e03d7cf21d6484782d1d27891604ab468794',
    windowLabel: 'Big Mingos Express Window #1 (Main Food Court)',
    accent: '#064E3B'
  },
  'haris-sandwich': {
    id: 'haris-sandwich',
    name: "Hari\u2019s Super Sandwich",
    pinSalt: '65866980bcac24e12ef13c143c52700a',
    pinHash: '883315d587b41b534c212b0b344ef00bb4c20a847d6df4ec1660eb6adbaf0ae6',
    windowLabel: "Hari\u2019s Express Counter #3 (Quadrangle Side)",
    accent: '#C2410C'
  }
};

const MENU_SEED_MS = 1700000000000;
const DEFAULT_MENU_ITEMS = [
  // MM Foods
  { id: 'mm-1', orderIndex: 1, canteenId: 'mm-foods', name: 'Chocolate Pastry', category: 'Bakery and Drinks', price: 70, diet: 'veg', prepMins: 5, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/mm-1.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Warm it up', price: 0 }, { label: 'Less sugar', price: 0 }],
    desc: 'Chocolate Pastry, from the bakery board.' },
  { id: 'mm-2', orderIndex: 2, canteenId: 'mm-foods', name: 'Chocolate Brownie', category: 'Bakery and Drinks', price: 60, diet: 'veg', prepMins: 5, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/mm-2.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Warm it up', price: 0 }, { label: 'Less sugar', price: 0 }],
    desc: 'Chocolate Brownie, from the bakery board.' },
  { id: 'mm-3', orderIndex: 3, canteenId: 'mm-foods', name: 'Café Latte', category: 'Bakery and Drinks', price: 25, diet: 'veg', prepMins: 6, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/mm-3.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Warm it up', price: 0 }, { label: 'Less sugar', price: 0 }],
    desc: 'Café Latte, from the hot beverages board.' },
  { id: 'mm-4', orderIndex: 4, canteenId: 'mm-foods', name: 'Bun Samosa', category: 'Sandwiches, Buns and Rolls', price: 50, diet: 'veg', prepMins: 6, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/mm-4.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Less spicy', price: 0 }, { label: 'No onion', price: 0 }],
    desc: 'Bun samosa, from the buns board.' },
  { id: 'mm-5', orderIndex: 5, canteenId: 'mm-foods', name: 'Veg Burger', category: 'Sandwiches, Buns and Rolls', price: 60, diet: 'veg', prepMins: 8, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/mm-5.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Toasted', price: 0 }, { label: 'No onion', price: 0 }, { label: 'Less spicy', price: 0 }],
    desc: 'Veg Burger, from the buns board.' },
  { id: 'mm-6', orderIndex: 6, canteenId: 'mm-foods', name: 'Veg Roll', category: 'Sandwiches, Buns and Rolls', price: 70, diet: 'veg', prepMins: 8, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/mm-6.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Toasted', price: 0 }, { label: 'No onion', price: 0 }, { label: 'Less spicy', price: 0 }],
    desc: 'Veg Roll, from the rolls board.' },
  { id: 'mm-7', orderIndex: 7, canteenId: 'mm-foods', name: 'Hyderabadi Biriyani', category: 'Indian Meals', price: 80, diet: 'veg', prepMins: 12, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/mm-7.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Less spicy', price: 0 }, { label: 'Less oil', price: 0 }],
    desc: 'Hyderabadi Biriyani, from the lunch items board.' },
  { id: 'mm-8', orderIndex: 8, canteenId: 'mm-foods', name: 'Rajma Rice', category: 'Indian Meals', price: 80, diet: 'veg', prepMins: 10, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/mm-8.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Less spicy', price: 0 }, { label: 'Less oil', price: 0 }],
    desc: 'Rajma Rice, from the lunch items board.' },
  { id: 'mm-9', orderIndex: 9, canteenId: 'mm-foods', name: 'Tandoori Roti with Curry', category: 'Indian Meals', price: 80, diet: 'veg', prepMins: 10, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/mm-9.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Less spicy', price: 0 }, { label: 'Less oil', price: 0 }],
    desc: 'Tandoori Roti with Curry, from the tandoori board.' },
  { id: 'mm-10', orderIndex: 10, canteenId: 'mm-foods', name: 'Veg Momo', category: 'Snacks, Chinese and Pasta', price: 60, diet: 'veg', prepMins: 10, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/mm-10.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Less spicy', price: 0 }],
    desc: 'Veg Momo, from the Momos board.' },
  { id: 'mm-11', orderIndex: 11, canteenId: 'mm-foods', name: 'Chicken Manchurian', category: 'Snacks, Chinese and Pasta', price: 70, diet: 'nonveg', prepMins: 12, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/mm-11.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Less spicy', price: 0 }],
    desc: 'Chicken manchurian, from the momos and manchurian board.' },
  { id: 'mm-12', orderIndex: 12, canteenId: 'mm-foods', name: 'Pasta Creamy Alfredo', category: 'Snacks, Chinese and Pasta', price: 80, diet: 'veg', prepMins: 10, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/mm-12.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Less spicy', price: 0 }],
    desc: 'Pasta Creamy Alfredo, from the pasta board.' },
  // Hari's Super Sandwich
  { id: 'hs-1', orderIndex: 13, canteenId: 'haris-sandwich', name: 'Cold Coffee', category: 'Bakery and Drinks', price: 50, diet: 'veg', prepMins: 6, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/hs-1.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Warm it up', price: 0 }, { label: 'Less sugar', price: 0 }],
    desc: 'Cold Coffee, from the cold beverages board.' },
  { id: 'hs-2', orderIndex: 14, canteenId: 'haris-sandwich', name: 'Black Forest Pastry', category: 'Bakery and Drinks', price: 70, diet: 'veg', prepMins: 5, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/hs-2.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Warm it up', price: 0 }, { label: 'Less sugar', price: 0 }],
    desc: 'Black forest pastry, from the bakery board.' },
  { id: 'hs-3', orderIndex: 15, canteenId: 'haris-sandwich', name: 'Muffin', category: 'Bakery and Drinks', price: 50, diet: 'veg', prepMins: 5, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/hs-3.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Warm it up', price: 0 }, { label: 'Less sugar', price: 0 }],
    desc: 'Muffin, from the bakery board.' },
  { id: 'hs-4', orderIndex: 16, canteenId: 'haris-sandwich', name: 'Veg Sandwich', category: 'Sandwiches, Buns and Rolls', price: 50, diet: 'veg', prepMins: 8, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/hs-4.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Toasted', price: 0 }, { label: 'No onion', price: 0 }, { label: 'Less spicy', price: 0 }],
    desc: 'Veg Sandwich, from the sandwiches board.' },
  { id: 'hs-5', orderIndex: 17, canteenId: 'haris-sandwich', name: 'Chicken Burger', category: 'Sandwiches, Buns and Rolls', price: 70, diet: 'nonveg', prepMins: 8, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/hs-5.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Toasted', price: 0 }, { label: 'No onion', price: 0 }, { label: 'Less spicy', price: 0 }],
    desc: 'Chicken Burger, from the buns board.' },
  { id: 'hs-6', orderIndex: 18, canteenId: 'haris-sandwich', name: 'Chicken Roll', category: 'Sandwiches, Buns and Rolls', price: 100, diet: 'nonveg', prepMins: 8, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/hs-6.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Toasted', price: 0 }, { label: 'No onion', price: 0 }, { label: 'Less spicy', price: 0 }],
    desc: 'Chicken Roll, from the rolls board.' },
  { id: 'hs-7', orderIndex: 19, canteenId: 'haris-sandwich', name: 'Chole Bhature', category: 'Indian Meals', price: 80, diet: 'veg', prepMins: 11, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/hs-7.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Less spicy', price: 0 }, { label: 'Less oil', price: 0 }],
    desc: 'Chole Bhature, from the lunch items board.' },
  { id: 'hs-8', orderIndex: 20, canteenId: 'haris-sandwich', name: 'Butter Naan with Curry', category: 'Indian Meals', price: 100, diet: 'veg', prepMins: 10, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/hs-8.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Less spicy', price: 0 }, { label: 'Less oil', price: 0 }],
    desc: 'Butter Naan with Curry, from the tandoori board.' },
  { id: 'hs-9', orderIndex: 21, canteenId: 'haris-sandwich', name: 'Chicken Biryani', category: 'Indian Meals', price: 160, diet: 'nonveg', prepMins: 12, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/hs-9.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Less spicy', price: 0 }, { label: 'Less oil', price: 0 }],
    desc: 'Chicken Biryani, from the combos board.' },
  { id: 'hs-10', orderIndex: 22, canteenId: 'haris-sandwich', name: 'Maggi (Masala)', category: 'Snacks, Chinese and Pasta', price: 40, diet: 'veg', prepMins: 6, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/hs-10.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Less spicy', price: 0 }],
    desc: 'Maggi (Masala), from the Maggi board.' },
  { id: 'hs-11', orderIndex: 23, canteenId: 'haris-sandwich', name: 'Veg Puff', category: 'Snacks, Chinese and Pasta', price: 25, diet: 'veg', prepMins: 5, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/hs-11.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Less spicy', price: 0 }],
    desc: 'Veg Puff, from the snacks board.' },
  { id: 'hs-12', orderIndex: 24, canteenId: 'haris-sandwich', name: 'Peri Peri Mac n Cheese', category: 'Snacks, Chinese and Pasta', price: 100, diet: 'veg', prepMins: 10, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/hs-12.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Less spicy', price: 0 }],
    desc: 'Peri Peri Mac n Cheese, from the pasta board.' },
  // Big Mingos
  { id: 'bm-1', orderIndex: 25, canteenId: 'big-mingos', name: 'Hot Chocolate', category: 'Bakery and Drinks', price: 25, diet: 'veg', prepMins: 6, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/bm-1.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Warm it up', price: 0 }, { label: 'Less sugar', price: 0 }],
    desc: 'Hot Chocolate, from the hot beverages board.' },
  { id: 'bm-2', orderIndex: 26, canteenId: 'big-mingos', name: 'Oreo Pastry', category: 'Bakery and Drinks', price: 70, diet: 'veg', prepMins: 5, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/bm-2.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Warm it up', price: 0 }, { label: 'Less sugar', price: 0 }],
    desc: 'Oreo Pastry, from the bakery board.' },
  { id: 'bm-3', orderIndex: 27, canteenId: 'big-mingos', name: 'Cappuccino', category: 'Bakery and Drinks', price: 25, diet: 'veg', prepMins: 6, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/bm-3.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Warm it up', price: 0 }, { label: 'Less sugar', price: 0 }],
    desc: 'Cappuccino, from the hot beverages board.' },
  { id: 'bm-4', orderIndex: 28, canteenId: 'big-mingos', name: 'Paneer Sub', category: 'Sandwiches, Buns and Rolls', price: 90, diet: 'veg', prepMins: 8, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/bm-4.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Toasted', price: 0 }, { label: 'No onion', price: 0 }, { label: 'Less spicy', price: 0 }],
    desc: 'Paneer Sub, from the sandwiches board.' },
  { id: 'bm-5', orderIndex: 29, canteenId: 'big-mingos', name: 'Cheese Vada Pav', category: 'Sandwiches, Buns and Rolls', price: 50, diet: 'veg', prepMins: 6, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/bm-5.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Toasted', price: 0 }, { label: 'No onion', price: 0 }, { label: 'Less spicy', price: 0 }],
    desc: 'Cheese Vada Pav, from the buns board.' },
  { id: 'bm-6', orderIndex: 30, canteenId: 'big-mingos', name: 'Corn Cheese Sandwich', category: 'Sandwiches, Buns and Rolls', price: 60, diet: 'veg', prepMins: 8, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/bm-6.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Toasted', price: 0 }, { label: 'No onion', price: 0 }, { label: 'Less spicy', price: 0 }],
    desc: 'Corn Cheese Sandwich, from the sandwiches board.' },
  { id: 'bm-7', orderIndex: 31, canteenId: 'big-mingos', name: 'Special Paneer Tikka', category: 'Indian Meals', price: 130, diet: 'veg', prepMins: 12, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/bm-7.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Less spicy', price: 0 }, { label: 'Less oil', price: 0 }],
    desc: 'Special Paneer Tikka, from the tandoori board.' },
  { id: 'bm-8', orderIndex: 32, canteenId: 'big-mingos', name: 'Dal Rice', category: 'Indian Meals', price: 70, diet: 'veg', prepMins: 10, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/bm-8.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Less spicy', price: 0 }, { label: 'Less oil', price: 0 }],
    desc: 'Dal Rice, from the lunch items board.' },
  { id: 'bm-9', orderIndex: 33, canteenId: 'big-mingos', name: 'Butter Pav Bhaji', category: 'Indian Meals', price: 75, diet: 'veg', prepMins: 10, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/bm-9.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Less spicy', price: 0 }, { label: 'Less oil', price: 0 }],
    desc: 'Butter Pav Bhaji, from the combos board.' },
  { id: 'bm-10', orderIndex: 34, canteenId: 'big-mingos', name: 'Garlic Bread', category: 'Snacks, Chinese and Pasta', price: 50, diet: 'veg', prepMins: 6, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/bm-10.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Less spicy', price: 0 }],
    desc: 'Garlic Bread, from the snacks board.' },
  { id: 'bm-11', orderIndex: 35, canteenId: 'big-mingos', name: 'Non Veg Chinese Combo', category: 'Snacks, Chinese and Pasta', price: 150, diet: 'nonveg', prepMins: 12, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/bm-11.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Less spicy', price: 0 }],
    desc: 'Non Veg Chinese Combo, from the Chinese board.' },
  { id: 'bm-12', orderIndex: 36, canteenId: 'big-mingos', name: 'Chicken Popcorn', category: 'Snacks, Chinese and Pasta', price: 90, diet: 'nonveg', prepMins: 10, available: true, updatedAtMs: MENU_SEED_MS, tag: '', image: 'src/images/bm-12.jpg',
    allergens: ['Ask the canteen'], customizations: [{ label: 'Less spicy', price: 0 }],
    desc: 'Chicken popcorn, from the quick bites board.' }
];

const MENU_CATEGORIES = ['Bakery and Drinks', 'Sandwiches, Buns and Rolls', 'Indian Meals', 'Snacks, Chinese and Pasta'];
const DEFAULT_REFINE = { categories: [], priceBand: 'any', maxPrep: 0 };
const PRICE_BANDS = {
  any: () => true,
  under50: (p) => p < 50,
  '50to100': (p) => p >= 50 && p <= 100,
  '100to150': (p) => p > 100 && p <= 150,
  over150: (p) => p > 150,
};
// Versioned menu key: any change to DEFAULT_MENU_ITEMS above automatically invalidates every device's saved menu.
STORAGE_KEYS.MENU += '_' + [...JSON.stringify(DEFAULT_MENU_ITEMS)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 0).toString(36);

const COLLECTION_POINTS = [
  {
    id: 'quad-hub',
    name: 'Main Quadrangle Consolidated Hub',
    fee: 0,
    batchOnly: false,
    note: 'Single-stop pickup: runners consolidate items from all ordered canteens into 1 bag (₹0)'
  },
  {
    id: 'express-counter',
    name: 'Canteen Express Token Window(s)',
    fee: 0,
    batchOnly: false,
    note: 'Direct skip-the-line pickup at each ordered canteen’s dedicated Express Window (₹0)'
  },
  {
    id: 'socse-desk',
    name: 'SoCSE Block Ground Atrium Desk',
    fee: 10,
    batchOnly: true,
    note: 'Batch drop strictly for 10:45 AM & 1:15 PM break slots (+₹10)'
  },
  {
    id: 'design-lobby',
    name: 'School of Design & Liberal Arts Lobby',
    fee: 10,
    batchOnly: true,
    note: 'Batch drop strictly for 10:45 AM & 1:15 PM break slots (+₹10)'
  },
  {
    id: 'deliver',
    name: 'Deliver to my class / location',
    fee: DELIVERY_FEE,
    batchOnly: false,
    isDelivery: true,
    note: `A runner brings your order to your class or location (flat +₹${DELIVERY_FEE} fee)`
  }
];

const BREAK_SLOTS_CONFIG = [
  {
    id: 'slot-1045',
    label: '10:45 AM: Morning Break Slot',
    hour: 10,
    minute: 45,
    cutoffMins: 15,
    capacityPerCanteen: 25,
    isBatchDropSlot: true
  },
  {
    id: 'slot-1315',
    label: '1:15 PM: Main Lunch Break Slot',
    hour: 13,
    minute: 15,
    cutoffMins: 15,
    capacityPerCanteen: 30,
    isBatchDropSlot: true
  },
  {
    id: 'slot-1615',
    label: '4:15 PM: Evening Snacks Slot',
    hour: 16,
    minute: 15,
    cutoffMins: 15,
    capacityPerCanteen: 25,
    isBatchDropSlot: false
  },
  {
    id: 'slot-next',
    label: 'Next Available Prep Window (~15 mins)',
    isRolling: true,
    cutoffMins: 0,
    capacityPerCanteen: 20,
    isBatchDropSlot: false
  }
];

const RVU_HOLIDAYS_IST = [
  '2026-11-24', '2026-12-25', // Guru Nanak Jayanti, Christmas (remaining 2026)
  '2027-01-14', '2027-01-26', '2027-08-15', '2027-10-02', '2027-11-01', '2027-12-25' // 2027 (fixed-date + Makara Sankranti)
];
// Year the list above is valid through. A warning shows in the vendor terminal after this.
const HOLIDAYS_VALID_THROUGH_YEAR = 2027;

