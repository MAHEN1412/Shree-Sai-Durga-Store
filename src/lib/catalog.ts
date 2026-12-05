/**
 * Starter catalog: common kirana items with typical prices (checked December 2026
 * against BigBasket / Instamart Hyderabad listings and Hyderabad market news).
 * MRP = printed price on the pack. price = what the shop sells for.
 * The owner should check each against the pack in hand — MRPs change with new stock.
 */
export type CatalogItem = { name: string; cat: string; unit: string; mrp: number | null; price: number };

export const CATALOG_CATEGORIES: { name: string; icon: string }[] = [
  { name: "Atta, Rice & Dal", icon: "🌾" },
  { name: "Oil & Ghee", icon: "🫗" },
  { name: "Dairy & Bread", icon: "🥛" },
  { name: "Snacks & Biscuits", icon: "🍪" },
  { name: "Tea & Coffee", icon: "☕" },
  { name: "Masala & Spices", icon: "🌶️" },
  { name: "Cleaning & Household", icon: "🧼" },
  { name: "Personal Care", icon: "🧴" },
];

/** Demo products from the first setup — hidden when the real catalog is loaded. */
export const SAMPLE_PRODUCT_NAMES = [
  "Whole Wheat Atta",
  "Basmati Rice",
  "Toor Dal",
  "Refined Sunflower Oil",
  "Cow Ghee",
  "Toned Milk",
  "Brown Bread",
  "Glucose Biscuits",
  "Turmeric Powder",
  "Detergent Powder",
];

const A = "Atta, Rice & Dal", O = "Oil & Ghee", D = "Dairy & Bread", S = "Snacks & Biscuits";
const T = "Tea & Coffee", M = "Masala & Spices", C = "Cleaning & Household", P = "Personal Care";

export const CATALOG: CatalogItem[] = [
  // Atta, rice, dal, sugar
  { cat: A, name: "Aashirvaad Select MP Sharbati Atta", unit: "5 kg", mrp: 326, price: 315 },
  { cat: A, name: "Aashirvaad Multigrains Atta", unit: "5 kg", mrp: 340, price: 330 },
  { cat: A, name: "Sona Masoori Rice (loose)", unit: "1 kg", mrp: null, price: 85 },
  { cat: A, name: "Sona Masoori Rice Bag", unit: "26 kg", mrp: null, price: 1295 },
  { cat: A, name: "Daawat Super Basmati Rice", unit: "1 kg", mrp: null, price: 175 },
  { cat: A, name: "Fortune Biryani Special Basmati Rice", unit: "1 kg", mrp: 210, price: 180 },
  { cat: A, name: "Tata Sampann Toor Dal", unit: "1 kg", mrp: 199, price: 180 },
  { cat: A, name: "Tata Sampann Moong Dal", unit: "1 kg", mrp: 213, price: 185 },
  { cat: A, name: "Urad Dal (loose)", unit: "1 kg", mrp: null, price: 160 },
  { cat: A, name: "Sugar (loose)", unit: "1 kg", mrp: null, price: 52 },
  { cat: A, name: "Parry's White Label Sugar", unit: "5 kg", mrp: 350, price: 330 },
  { cat: A, name: "Bombay Rava (Sooji)", unit: "1 kg", mrp: 79, price: 65 },
  { cat: A, name: "Poha (Atukulu) Thick", unit: "500 g", mrp: 50, price: 42 },

  // Oil & ghee
  { cat: O, name: "Fortune Sunlite Sunflower Oil", unit: "1 L pouch", mrp: 200, price: 165 },
  { cat: O, name: "Fortune Sunlite Sunflower Oil", unit: "5 L can", mrp: 705, price: 660 },
  { cat: O, name: "Freedom Refined Sunflower Oil", unit: "1 L pouch", mrp: 179, price: 152 },
  { cat: O, name: "Fortune Filtered Groundnut Oil", unit: "1 L", mrp: 240, price: 215 },
  { cat: O, name: "Amul Pure Ghee", unit: "500 g pouch", mrp: 345, price: 345 },
  { cat: O, name: "Amul Pure Ghee", unit: "1 kg carton", mrp: 680, price: 675 },

  // Dairy
  { cat: D, name: "Heritage Toned Milk", unit: "500 ml", mrp: 32, price: 32 },
  { cat: D, name: "Vijaya Toned Milk", unit: "500 ml", mrp: 30, price: 30 },
  { cat: D, name: "Heritage Buffalo Milk", unit: "500 ml", mrp: 50, price: 46 },
  { cat: D, name: "Heritage Total Curd", unit: "1 L", mrp: 75, price: 70 },
  { cat: D, name: "Amul Butter", unit: "100 g", mrp: 66, price: 66 },
  { cat: D, name: "Amul Butter", unit: "500 g", mrp: 325, price: 320 },

  // Snacks & biscuits
  { cat: S, name: "Parle-G Biscuits", unit: "800 g", mrp: 100, price: 95 },
  { cat: S, name: "Parle-G Biscuits", unit: "90 g", mrp: 10, price: 10 },
  { cat: S, name: "Britannia Good Day Cashew Cookies", unit: "250 g", mrp: 60, price: 52 },
  { cat: S, name: "Britannia Good Day Cashew Cookies", unit: "90.5 g", mrp: 20, price: 20 },
  { cat: S, name: "Parle Monaco Classic Biscuits", unit: "371 g", mrp: 70, price: 67 },
  { cat: S, name: "Maggi 2-Minute Masala Noodles", unit: "420 g (6 pack)", mrp: 90, price: 82 },
  { cat: S, name: "Lay's India's Magic Masala Chips", unit: "2 x 82 g", mrp: 96, price: 85 },
  { cat: S, name: "Haldiram's Boondi", unit: "200 g", mrp: 55, price: 55 },

  // Tea & coffee
  { cat: T, name: "Red Label Tea", unit: "1 kg", mrp: 610, price: 560 },
  { cat: T, name: "Red Label Tea", unit: "500 g", mrp: 250, price: 235 },
  { cat: T, name: "Taj Mahal Tea", unit: "1 kg", mrp: 750, price: 690 },
  { cat: T, name: "BRU Green Label Filter Coffee", unit: "500 g", mrp: 205, price: 195 },
  { cat: T, name: "BRU Instant Coffee", unit: "500 g", mrp: 720, price: 685 },

  // Masala, spices, salt
  { cat: M, name: "Tata Salt", unit: "1 kg", mrp: 30, price: 28 },
  { cat: M, name: "Aashirvaad Iodised Salt", unit: "1 kg", mrp: 30, price: 27 },
  { cat: M, name: "Everest Turmeric Powder", unit: "100 g", mrp: 46, price: 46 },
  { cat: M, name: "Everest Tikhalal Chilli Powder", unit: "100 g", mrp: 54, price: 54 },
  { cat: M, name: "Everest Garam Masala", unit: "100 g", mrp: 94, price: 92 },
  { cat: M, name: "Everest Kitchen King Masala", unit: "100 g", mrp: 86, price: 86 },
  { cat: M, name: "Everest Cumin Powder", unit: "100 g", mrp: 92, price: 92 },
  { cat: M, name: "Aashirvaad Coriander Powder", unit: "100 g", mrp: 46, price: 40 },
  { cat: M, name: "MTR Turmeric Powder", unit: "100 g", mrp: 50, price: 42 },

  // Cleaning
  { cat: C, name: "Surf Excel Easy Wash Detergent Powder", unit: "1 kg", mrp: 152, price: 148 },
  { cat: C, name: "Surf Excel Easy Wash Detergent Powder", unit: "500 g", mrp: 76, price: 76 },
  { cat: C, name: "Surf Excel Detergent Bar", unit: "4 x 200 g", mrp: 135, price: 127 },
  { cat: C, name: "Wheel Green Detergent Powder", unit: "1 kg", mrp: 76, price: 75 },
  { cat: C, name: "Rin Detergent Bar", unit: "130 g", mrp: 10, price: 10 },
  { cat: C, name: "Vim Lemon Dishwash Bar", unit: "130 g", mrp: 10, price: 10 },
  { cat: C, name: "Vim Dishwash Bar", unit: "250 g tub", mrp: 32, price: 32 },
  { cat: C, name: "Vim Dishwash Liquid Refill", unit: "225 ml", mrp: 40, price: 40 },

  // Personal care
  { cat: P, name: "Dettol Original Soap", unit: "5 x 125 g", mrp: 312, price: 280 },
  { cat: P, name: "Lux Rose Soap", unit: "3 x 150 g", mrp: 185, price: 165 },
  { cat: P, name: "Colgate Strong Teeth Toothpaste", unit: "2 x 200 g + 100 g", mrp: 276, price: 250 },
  { cat: P, name: "Colgate Herbal Toothpaste", unit: "100 g", mrp: 88, price: 88 },
  { cat: P, name: "Parachute Pure Coconut Oil", unit: "330 ml", mrp: 199, price: 180 },
];
