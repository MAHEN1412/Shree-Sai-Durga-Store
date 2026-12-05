/**
 * Starter catalog: common kirana items with typical prices (checked December 2026
 * against BigBasket / Instamart Hyderabad listings and Hyderabad market news).
 * MRP = printed price on the pack. price = what the shop sells for.
 * The owner should check each against the pack in hand — MRPs change with new stock.
 */
export type CatalogItem = { name: string; cat: string; sub: string; unit: string; mrp: number | null; price: number };

/** Shop sections that are not in the master list yet (owner's categories 25–30 will go here). */
export const EXTRA_CATEGORIES = [{ name: "Cleaning & Household", icon: "🧼" }];

/** Where products in the first-setup categories move to. */
export const OLD_CATEGORY_MOVES: Record<string, (productName: string) => string> = {
  "Atta, Rice & Dal": (n) => (/rice|poha/i.test(n) ? "Rice & Rice Products" : /dal|chana|rajma/i.test(n) ? "Pulses, Dals & Legumes" : "Atta, Flour & Baking Ingredients"),
  "Oil & Ghee": () => "Ghee & Cooking Oils",
  "Dairy & Bread": (n) => (/bread|bun|pav/i.test(n) ? "Bakery & Bread" : "Milk & Dairy"),
  "Snacks & Biscuits": (n) => (/biscuit|cookie|rusk/i.test(n) ? "Bakery & Bread" : "Snacks & Namkeen"),
  "Masala & Spices": (n) => (/salt/i.test(n) ? "Salt, Sugar & Sweeteners" : "Spices & Masalas"),
  "Tea & Coffee": () => "Tea, Coffee & Milk Mixes",
  "Personal Care": () => "Personal Care & Hygiene",
};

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

export const CATALOG: CatalogItem[] = [
  // Atta, rice, dal, sugar
  { cat: "Atta, Flour & Baking Ingredients", sub: "Wheat Flour", name: "Aashirvaad Select MP Sharbati Atta", unit: "5 kg", mrp: 326, price: 315 },
  { cat: "Atta, Flour & Baking Ingredients", sub: "Wheat Flour", name: "Aashirvaad Multigrains Atta", unit: "5 kg", mrp: 340, price: 330 },
  { cat: "Rice & Rice Products", sub: "Regular Rice", name: "Sona Masoori Rice (loose)", unit: "1 kg", mrp: null, price: 85 },
  { cat: "Rice & Rice Products", sub: "Regular Rice", name: "Sona Masoori Rice Bag", unit: "26 kg", mrp: null, price: 1295 },
  { cat: "Rice & Rice Products", sub: "Regular Rice", name: "Daawat Super Basmati Rice", unit: "1 kg", mrp: null, price: 175 },
  { cat: "Rice & Rice Products", sub: "Regular Rice", name: "Fortune Biryani Special Basmati Rice", unit: "1 kg", mrp: 210, price: 180 },
  { cat: "Pulses, Dals & Legumes", sub: "Toor Dal", name: "Tata Sampann Toor Dal", unit: "1 kg", mrp: 199, price: 180 },
  { cat: "Pulses, Dals & Legumes", sub: "Moong Dal", name: "Tata Sampann Moong Dal", unit: "1 kg", mrp: 213, price: 185 },
  { cat: "Pulses, Dals & Legumes", sub: "Urad Dal", name: "Urad Dal (loose)", unit: "1 kg", mrp: null, price: 160 },
  { cat: "Salt, Sugar & Sweeteners", sub: "Sugar", name: "Sugar (loose)", unit: "1 kg", mrp: null, price: 52 },
  { cat: "Salt, Sugar & Sweeteners", sub: "Sugar", name: "Parry's White Label Sugar", unit: "5 kg", mrp: 350, price: 330 },
  { cat: "Atta, Flour & Baking Ingredients", sub: "Semolina", name: "Bombay Rava (Sooji)", unit: "1 kg", mrp: 79, price: 65 },
  { cat: "Rice & Rice Products", sub: "Rice Products", name: "Poha (Atukulu) Thick", unit: "500 g", mrp: 50, price: 42 },

  // Oil & ghee
  { cat: "Ghee & Cooking Oils", sub: "Cooking Oils", name: "Fortune Sunlite Sunflower Oil", unit: "1 L pouch", mrp: 200, price: 165 },
  { cat: "Ghee & Cooking Oils", sub: "Cooking Oils", name: "Fortune Sunlite Sunflower Oil", unit: "5 L can", mrp: 705, price: 660 },
  { cat: "Ghee & Cooking Oils", sub: "Cooking Oils", name: "Freedom Refined Sunflower Oil", unit: "1 L pouch", mrp: 179, price: 152 },
  { cat: "Ghee & Cooking Oils", sub: "Cooking Oils", name: "Fortune Filtered Groundnut Oil", unit: "1 L", mrp: 240, price: 215 },
  { cat: "Ghee & Cooking Oils", sub: "Ghee", name: "Amul Pure Ghee", unit: "500 g pouch", mrp: 345, price: 345 },
  { cat: "Ghee & Cooking Oils", sub: "Ghee", name: "Amul Pure Ghee", unit: "1 kg carton", mrp: 680, price: 675 },

  // Dairy
  { cat: "Milk & Dairy", sub: "Milk", name: "Heritage Toned Milk", unit: "500 ml", mrp: 32, price: 32 },
  { cat: "Milk & Dairy", sub: "Milk", name: "Vijaya Toned Milk", unit: "500 ml", mrp: 30, price: 30 },
  { cat: "Milk & Dairy", sub: "Milk", name: "Heritage Buffalo Milk", unit: "500 ml", mrp: 50, price: 46 },
  { cat: "Milk & Dairy", sub: "Curd & Yogurt", name: "Heritage Total Curd", unit: "1 L", mrp: 75, price: 70 },
  { cat: "Milk & Dairy", sub: "Butter & Cream", name: "Amul Butter", unit: "100 g", mrp: 66, price: 66 },
  { cat: "Milk & Dairy", sub: "Butter & Cream", name: "Amul Butter", unit: "500 g", mrp: 325, price: 320 },

  // Snacks & biscuits
  { cat: "Bakery & Bread", sub: "Biscuits", name: "Parle-G Biscuits", unit: "800 g", mrp: 100, price: 95 },
  { cat: "Bakery & Bread", sub: "Biscuits", name: "Parle-G Biscuits", unit: "90 g", mrp: 10, price: 10 },
  { cat: "Bakery & Bread", sub: "Cookies", name: "Britannia Good Day Cashew Cookies", unit: "250 g", mrp: 60, price: 52 },
  { cat: "Bakery & Bread", sub: "Cookies", name: "Britannia Good Day Cashew Cookies", unit: "90.5 g", mrp: 20, price: 20 },
  { cat: "Bakery & Bread", sub: "Biscuits", name: "Parle Monaco Classic Biscuits", unit: "371 g", mrp: 70, price: 67 },
  { cat: "Noodles, Pasta & Ready-to-Cook", sub: "Noodles", name: "Maggi 2-Minute Masala Noodles", unit: "420 g (6 pack)", mrp: 90, price: 82 },
  { cat: "Snacks & Namkeen", sub: "Chips", name: "Lay's India's Magic Masala Chips", unit: "2 x 82 g", mrp: 96, price: 85 },
  { cat: "Snacks & Namkeen", sub: "Traditional Snacks", name: "Haldiram's Boondi", unit: "200 g", mrp: 55, price: 55 },

  // Tea & coffee
  { cat: "Tea, Coffee & Milk Mixes", sub: "Tea", name: "Red Label Tea", unit: "1 kg", mrp: 610, price: 560 },
  { cat: "Tea, Coffee & Milk Mixes", sub: "Tea", name: "Red Label Tea", unit: "500 g", mrp: 250, price: 235 },
  { cat: "Tea, Coffee & Milk Mixes", sub: "Tea", name: "Taj Mahal Tea", unit: "1 kg", mrp: 750, price: 690 },
  { cat: "Tea, Coffee & Milk Mixes", sub: "Coffee", name: "BRU Green Label Filter Coffee", unit: "500 g", mrp: 205, price: 195 },
  { cat: "Tea, Coffee & Milk Mixes", sub: "Coffee", name: "BRU Instant Coffee", unit: "500 g", mrp: 720, price: 685 },

  // Masala, spices, salt
  { cat: "Salt, Sugar & Sweeteners", sub: "Salt", name: "Tata Salt", unit: "1 kg", mrp: 30, price: 28 },
  { cat: "Salt, Sugar & Sweeteners", sub: "Salt", name: "Aashirvaad Iodised Salt", unit: "1 kg", mrp: 30, price: 27 },
  { cat: "Spices & Masalas", sub: "Powdered Spices", name: "Everest Turmeric Powder", unit: "100 g", mrp: 46, price: 46 },
  { cat: "Spices & Masalas", sub: "Powdered Spices", name: "Everest Tikhalal Chilli Powder", unit: "100 g", mrp: 54, price: 54 },
  { cat: "Spices & Masalas", sub: "Indian Masala Blends", name: "Everest Garam Masala", unit: "100 g", mrp: 94, price: 92 },
  { cat: "Spices & Masalas", sub: "Indian Masala Blends", name: "Everest Kitchen King Masala", unit: "100 g", mrp: 86, price: 86 },
  { cat: "Spices & Masalas", sub: "Powdered Spices", name: "Everest Cumin Powder", unit: "100 g", mrp: 92, price: 92 },
  { cat: "Spices & Masalas", sub: "Powdered Spices", name: "Aashirvaad Coriander Powder", unit: "100 g", mrp: 46, price: 40 },
  { cat: "Spices & Masalas", sub: "Powdered Spices", name: "MTR Turmeric Powder", unit: "100 g", mrp: 50, price: 42 },

  // Cleaning
  { cat: "Spices & Masalas", sub: "Powdered Spices", name: "Surf Excel Easy Wash Detergent Powder", unit: "1 kg", mrp: 152, price: 148 },
  { cat: "Spices & Masalas", sub: "Powdered Spices", name: "Surf Excel Easy Wash Detergent Powder", unit: "500 g", mrp: 76, price: 76 },
  { cat: "Cleaning & Household", sub: "Laundry", name: "Surf Excel Detergent Bar", unit: "4 x 200 g", mrp: 135, price: 127 },
  { cat: "Spices & Masalas", sub: "Powdered Spices", name: "Wheel Green Detergent Powder", unit: "1 kg", mrp: 76, price: 75 },
  { cat: "Cleaning & Household", sub: "Laundry", name: "Rin Detergent Bar", unit: "130 g", mrp: 10, price: 10 },
  { cat: "Cleaning & Household", sub: "Dishwash", name: "Vim Lemon Dishwash Bar", unit: "130 g", mrp: 10, price: 10 },
  { cat: "Cleaning & Household", sub: "Dishwash", name: "Vim Dishwash Bar", unit: "250 g tub", mrp: 32, price: 32 },
  { cat: "Cleaning & Household", sub: "Dishwash", name: "Vim Dishwash Liquid Refill", unit: "225 ml", mrp: 40, price: 40 },

  // Personal care
  { cat: "Personal Care & Hygiene", sub: "Bath & Body", name: "Dettol Original Soap", unit: "5 x 125 g", mrp: 312, price: 280 },
  { cat: "Personal Care & Hygiene", sub: "Bath & Body", name: "Lux Rose Soap", unit: "3 x 150 g", mrp: 185, price: 165 },
  { cat: "Personal Care & Hygiene", sub: "Oral Care", name: "Colgate Strong Teeth Toothpaste", unit: "2 x 200 g + 100 g", mrp: 276, price: 250 },
  { cat: "Personal Care & Hygiene", sub: "Oral Care", name: "Colgate Herbal Toothpaste", unit: "100 g", mrp: 88, price: 88 },
  { cat: "Personal Care & Hygiene", sub: "Hair Care", name: "Parachute Pure Coconut Oil", unit: "330 ml", mrp: 199, price: 180 },
];
