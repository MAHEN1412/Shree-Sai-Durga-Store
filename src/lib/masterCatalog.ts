/**
 * Master catalogue from the owner's list (categories 1–24).
 * Loaded as HIDDEN draft items (price 0). The owner sets price / pack size in
 * Admin → Price list and ticks "Show" for the items the shop stocks.
 * Every line of the list is kept (an item listed in two sub-categories appears in both).
 * Add more items here any time: the loader only adds what is missing.
 */
export type MasterCategory = { name: string; icon: string; subs: { name: string; items: string[] }[] };

export const MASTER_CATALOG: MasterCategory[] = [
 {
  "name": "Milk & Dairy",
  "icon": "🥛",
  "subs": [
   {
    "name": "Milk",
    "items": [
     "Full Cream Milk",
     "Standardised Milk",
     "Toned Milk",
     "Double Toned Milk",
     "Skimmed Milk",
     "A2 Milk",
     "Cow Milk",
     "Buffalo Milk",
     "UHT Milk",
     "Flavoured Milk",
     "Chocolate Milk",
     "Kesar Badam Milk"
    ]
   },
   {
    "name": "Curd & Yogurt",
    "items": [
     "Regular Curd",
     "Low Fat Curd",
     "Set Curd",
     "Cup Curd",
     "Greek Yogurt",
     "Flavoured Yogurt",
     "Mishti Doi"
    ]
   },
   {
    "name": "Paneer & Cheese",
    "items": [
     "Fresh Paneer",
     "Malai Paneer",
     "Cheese Slices",
     "Cheese Cubes",
     "Cheese Blocks",
     "Mozzarella Cheese",
     "Processed Cheese",
     "Cheese Spread"
    ]
   },
   {
    "name": "Butter & Cream",
    "items": [
     "Salted Butter",
     "Unsalted Butter",
     "White Butter",
     "Fresh Cream",
     "Whipping Cream",
     "Cooking Cream"
    ]
   },
   {
    "name": "Traditional Dairy",
    "items": [
     "Buttermilk",
     "Chaas",
     "Lassi",
     "Ghee",
     "Danedar Ghee",
     "Khoya",
     "Shrikhand"
    ]
   }
  ]
 },
 {
  "name": "Ghee & Cooking Oils",
  "icon": "🫗",
  "subs": [
   {
    "name": "Ghee",
    "items": [
     "Cow Ghee",
     "Buffalo Ghee",
     "A2 Ghee",
     "Organic Ghee",
     "Danedar Ghee"
    ]
   },
   {
    "name": "Cooking Oils",
    "items": [
     "Sunflower Oil",
     "Groundnut Oil",
     "Mustard Oil",
     "Rice Bran Oil",
     "Soybean Oil",
     "Palmolein Oil",
     "Sesame Oil",
     "Coconut Oil",
     "Corn Oil"
    ]
   },
   {
    "name": "Cold Pressed Oils",
    "items": [
     "Cold Pressed Groundnut Oil",
     "Cold Pressed Sesame Oil",
     "Cold Pressed Coconut Oil",
     "Cold Pressed Mustard Oil"
    ]
   },
   {
    "name": "Olive Oils",
    "items": [
     "Extra Virgin Olive Oil",
     "Pure Olive Oil",
     "Extra Light Olive Oil"
    ]
   }
  ]
 },
 {
  "name": "Rice & Rice Products",
  "icon": "🍚",
  "subs": [
   {
    "name": "Regular Rice",
    "items": [
     "Sona Masoori Rice",
     "Basmati Rice",
     "Ponni Rice",
     "Kolam Rice",
     "HMT Rice",
     "Jeera Samba Rice",
     "Wada Kolam Rice",
     "Boiled Rice",
     "Raw Rice",
     "Brown Rice",
     "Broken Rice",
     "Idli Rice"
    ]
   },
   {
    "name": "Premium Rice",
    "items": [
     "Long Grain Basmati",
     "Traditional Basmati",
     "Premium Basmati",
     "Organic Rice"
    ]
   },
   {
    "name": "Rice Products",
    "items": [
     "Rice Flour",
     "Rice Rava",
     "Rice Flakes",
     "Thick Poha",
     "Thin Poha",
     "Red Poha",
     "Puffed Rice",
     "Rice Papad",
     "Rice Noodles"
    ]
   }
  ]
 },
 {
  "name": "Atta, Flour & Baking Ingredients",
  "icon": "🌾",
  "subs": [
   {
    "name": "Wheat Flour",
    "items": [
     "Chakki Atta",
     "Whole Wheat Atta",
     "Multigrain Atta",
     "Lokwan Atta",
     "Sharbati Atta"
    ]
   },
   {
    "name": "Other Flours",
    "items": [
     "Maida",
     "Besan",
     "Rice Flour",
     "Ragi Flour",
     "Jowar Flour",
     "Bajra Flour",
     "Corn Flour",
     "Makki Atta",
     "Sattu",
     "Almond Flour",
     "Millet Flour",
     "Coconut Flour"
    ]
   },
   {
    "name": "Semolina",
    "items": [
     "Bombay Rava",
     "Wheat Rava",
     "Bansi Rava",
     "Idli Rava",
     "Fine Sooji"
    ]
   },
   {
    "name": "Baking Ingredients",
    "items": [
     "Baking Soda",
     "Baking Powder",
     "Dry Yeast",
     "Active Yeast",
     "Cocoa Powder",
     "Vanilla Essence",
     "Custard Powder",
     "Corn Starch",
     "Cake Mix",
     "Bread Improver"
    ]
   }
  ]
 },
 {
  "name": "Pulses, Dals & Legumes",
  "icon": "🫘",
  "subs": [
   {
    "name": "Toor Dal",
    "items": [
     "Regular Toor Dal",
     "Premium Toor Dal",
     "Unpolished Toor Dal"
    ]
   },
   {
    "name": "Moong Dal",
    "items": [
     "Yellow Moong Dal",
     "Green Moong Dal",
     "Whole Green Moong",
     "Split Green Moong"
    ]
   },
   {
    "name": "Chana Dal",
    "items": [
     "Regular Chana Dal",
     "Premium Chana Dal",
     "Roasted Chana",
     "Kala Chana",
     "Kabuli Chana"
    ]
   },
   {
    "name": "Urad Dal",
    "items": [
     "White Urad Dal",
     "Black Urad Dal",
     "Split Urad Dal",
     "Whole Urad Dal",
     "Urad Gota"
    ]
   },
   {
    "name": "Other Dals & Pulses",
    "items": [
     "Masoor Dal",
     "Whole Masoor",
     "Rajma",
     "Chitra Rajma",
     "Red Rajma",
     "Lobia",
     "Horse Gram",
     "Moth Beans",
     "Dry Green Peas",
     "White Peas",
     "Soya Chunks",
     "Soya Granules"
    ]
   }
  ]
 },
 {
  "name": "Spices & Masalas",
  "icon": "🌶️",
  "subs": [
   {
    "name": "Whole Spices",
    "items": [
     "Cumin Seeds",
     "Coriander Seeds",
     "Mustard Seeds",
     "Fenugreek Seeds",
     "Fennel Seeds",
     "Ajwain",
     "Black Pepper",
     "White Pepper",
     "Cloves",
     "Green Cardamom",
     "Black Cardamom",
     "Cinnamon",
     "Star Anise",
     "Bay Leaves",
     "Nutmeg",
     "Mace",
     "Dry Red Chilli",
     "Poppy Seeds",
     "Nigella Seeds",
     "Sesame Seeds",
     "Carom Seeds",
     "Kalpasi"
    ]
   },
   {
    "name": "Powdered Spices",
    "items": [
     "Turmeric Powder",
     "Red Chilli Powder",
     "Kashmiri Chilli Powder",
     "Coriander Powder",
     "Cumin Powder",
     "Pepper Powder",
     "Dry Ginger Powder",
     "Garlic Powder",
     "Onion Powder",
     "Amchur Powder",
     "Hing"
    ]
   },
   {
    "name": "Indian Masala Blends",
    "items": [
     "Garam Masala",
     "Kitchen King Masala",
     "Chole Masala",
     "Rajma Masala",
     "Pav Bhaji Masala",
     "Biryani Masala",
     "Pulao Masala",
     "Sambar Powder",
     "Rasam Powder",
     "Idli Podi",
     "Curry Powder",
     "Chicken Masala",
     "Mutton Masala",
     "Fish Masala",
     "Meat Masala",
     "Egg Curry Masala",
     "Chaat Masala",
     "Tandoori Masala",
     "Tikka Masala",
     "Tea Masala"
    ]
   },
   {
    "name": "Herbs & Seasonings",
    "items": [
     "Kasuri Methi",
     "Oregano",
     "Mixed Herbs",
     "Rosemary",
     "Thyme",
     "Chilli Flakes",
     "Peri Peri Seasoning"
    ]
   }
  ]
 },
 {
  "name": "Salt, Sugar & Sweeteners",
  "icon": "🧂",
  "subs": [
   {
    "name": "Salt",
    "items": [
     "Iodised Salt",
     "Table Salt",
     "Rock Salt",
     "Himalayan Pink Salt",
     "Black Salt",
     "Sea Salt",
     "Sendha Namak"
    ]
   },
   {
    "name": "Sugar",
    "items": [
     "White Sugar",
     "Brown Sugar",
     "Crystal Sugar",
     "Powdered Sugar",
     "Castor Sugar",
     "Sugar Cubes"
    ]
   },
   {
    "name": "Natural Sweeteners",
    "items": [
     "Jaggery Powder",
     "Jaggery Cubes",
     "Palm Jaggery",
     "Coconut Sugar",
     "Khandsari Sugar",
     "Mishri",
     "Honey",
     "Stevia",
     "Monk Fruit Sweetener"
    ]
   }
  ]
 },
 {
  "name": "Dry Fruits, Nuts & Seeds",
  "icon": "🥜",
  "subs": [
   {
    "name": "Nuts",
    "items": [
     "Almonds",
     "Mamra Almonds",
     "Cashews",
     "Walnuts",
     "Pistachios",
     "Pecan Nuts",
     "Hazelnuts"
    ]
   },
   {
    "name": "Raisins",
    "items": [
     "Green Raisins",
     "Black Raisins",
     "Golden Raisins"
    ]
   },
   {
    "name": "Dried Fruits",
    "items": [
     "Dates",
     "Anjeer",
     "Dried Apricots",
     "Dried Cranberries",
     "Prunes",
     "Dry Figs"
    ]
   },
   {
    "name": "Seeds",
    "items": [
     "Chia Seeds",
     "Flax Seeds",
     "Pumpkin Seeds",
     "Sunflower Seeds",
     "Watermelon Seeds",
     "Sesame Seeds",
     "Melon Seeds",
     "Mixed Seeds"
    ]
   },
   {
    "name": "Combos",
    "items": [
     "Mixed Dry Fruits",
     "Trail Mix",
     "Premium Dry Fruit Gift Box"
    ]
   }
  ]
 },
 {
  "name": "Breakfast & Cereals",
  "icon": "🥣",
  "subs": [
   {
    "name": "Breakfast Cereals",
    "items": [
     "Corn Flakes",
     "Chocos",
     "Wheat Flakes",
     "Muesli",
     "Granola",
     "Oats",
     "Rolled Oats",
     "Instant Oats"
    ]
   },
   {
    "name": "Traditional Breakfast",
    "items": [
     "Poha",
     "Rava",
     "Dalia",
     "Vermicelli",
     "Upma Mix",
     "Pongal Mix"
    ]
   },
   {
    "name": "Breakfast Mixes",
    "items": [
     "Idli Mix",
     "Dosa Mix",
     "Ragi Dosa Mix",
     "Rava Idli Mix",
     "Uttapam Mix",
     "Pesarattu Mix",
     "Chilla Mix",
     "Pancake Mix",
     "Waffle Mix"
    ]
   },
   {
    "name": "Spreads",
    "items": [
     "Peanut Butter",
     "Almond Butter",
     "Chocolate Peanut Butter",
     "Chocolate Spread",
     "Fruit Jam"
    ]
   }
  ]
 },
 {
  "name": "Bakery & Bread",
  "icon": "🍞",
  "subs": [
   {
    "name": "Bread",
    "items": [
     "White Bread",
     "Brown Bread",
     "Whole Wheat Bread",
     "Multigrain Bread",
     "Milk Bread",
     "Sandwich Bread",
     "Burger Buns",
     "Pav",
     "Pizza Base",
     "Garlic Bread"
    ]
   },
   {
    "name": "Biscuits",
    "items": [
     "Glucose Biscuits",
     "Marie Biscuits",
     "Digestive Biscuits",
     "Cream Biscuits",
     "Butter Biscuits",
     "Jeera Biscuits",
     "Salt Biscuits",
     "Crackers",
     "Atta Biscuits"
    ]
   },
   {
    "name": "Cookies",
    "items": [
     "Chocolate Cookies",
     "Choco Chip Cookies",
     "Cashew Cookies",
     "Almond Cookies",
     "Oats Cookies",
     "Coconut Cookies"
    ]
   },
   {
    "name": "Bakery Specials",
    "items": [
     "Rusk",
     "Toast",
     "Khari",
     "Cake",
     "Muffins",
     "Brownies",
     "Cupcakes"
    ]
   }
  ]
 },
 {
  "name": "Snacks & Namkeen",
  "icon": "🍿",
  "subs": [
   {
    "name": "Chips",
    "items": [
     "Potato Chips",
     "Banana Chips",
     "Tapioca Chips",
     "Nachos",
     "Corn Chips",
     "Potato Sticks"
    ]
   },
   {
    "name": "Traditional Snacks",
    "items": [
     "Murukku",
     "Chakli",
     "Ribbon Pakoda",
     "Mixture",
     "Aloo Bhujia",
     "Sev",
     "Boondi",
     "Khakra",
     "Masala Peanuts",
     "Roasted Chana",
     "Dry Bhel",
     "Murmura"
    ]
   },
   {
    "name": "Healthy Snacks",
    "items": [
     "Roasted Makhana",
     "Roasted Seeds",
     "Trail Mix",
     "Roasted Nuts"
    ]
   },
   {
    "name": "Savoury Snacks",
    "items": [
     "Popcorn",
     "Nachos",
     "Crackers",
     "Pretzels",
     "Rice Cakes"
    ]
   }
  ]
 },
 {
  "name": "Chocolates & Confectionery",
  "icon": "🍫",
  "subs": [
   {
    "name": "Chocolates",
    "items": [
     "Milk Chocolate",
     "Dark Chocolate",
     "White Chocolate",
     "Chocolate Bars",
     "Wafer Chocolate",
     "Nut Chocolates",
     "Assorted Chocolates"
    ]
   },
   {
    "name": "Candies",
    "items": [
     "Fruit Candy",
     "Mint Candy",
     "Toffee",
     "Eclairs",
     "Lollipops",
     "Jelly Candies"
    ]
   },
   {
    "name": "Chewing Gum",
    "items": [
     "Mint Gum",
     "Fruit Gum",
     "Sugar-Free Gum"
    ]
   },
   {
    "name": "Indian Sweets",
    "items": [
     "Peanut Chikki",
     "Sesame Chikki",
     "Dryfruit Laddu",
     "Coconut Laddu",
     "Soan Papdi",
     "Kaju Katli",
     "Besan Laddu",
     "Mysore Pak"
    ]
   }
  ]
 },
 {
  "name": "Noodles, Pasta & Ready-to-Cook",
  "icon": "🍜",
  "subs": [
   {
    "name": "Noodles",
    "items": [
     "Instant Noodles",
     "Masala Noodles",
     "Cup Noodles",
     "Hakka Noodles",
     "Rice Noodles",
     "Vermicelli Noodles"
    ]
   },
   {
    "name": "Pasta",
    "items": [
     "Penne",
     "Macaroni",
     "Fusilli",
     "Spaghetti",
     "Farfalle",
     "Pasta Shells"
    ]
   },
   {
    "name": "Ready-to-Cook",
    "items": [
     "Instant Upma",
     "Instant Poha",
     "Instant Pongal",
     "Instant Khichdi",
     "Instant Soup",
     "Instant Pasta",
     "Ready-to-Cook Meals"
    ]
   },
   {
    "name": "Papad & Fryums",
    "items": [
     "Rice Papad",
     "Urad Papad",
     "Masala Papad",
     "Fryums",
     "Appalam",
     "Sabudana Papad"
    ]
   }
  ]
 },
 {
  "name": "Pickles, Chutneys & Condiments",
  "icon": "🫙",
  "subs": [
   {
    "name": "Traditional Pickles",
    "items": [
     "Mango Avakaya",
     "Magaya",
     "Gongura Pickle",
     "Tomato Pickle",
     "Lemon Pickle",
     "Green Chilli Pickle",
     "Mixed Pickle",
     "Garlic Pickle",
     "Amla Pickle",
     "Red Chilli Pickle"
    ]
   },
   {
    "name": "Regional Specials",
    "items": [
     "Andhra Avakaya",
     "Telangana Gongura Pachadi",
     "Usirikaya Pachadi",
     "Pandu Mirchi Pachadi",
     "Allam Pachadi"
    ]
   },
   {
    "name": "Chutneys & Pastes",
    "items": [
     "Coconut Chutney",
     "Ginger Garlic Paste",
     "Tamarind Paste",
     "Curry Paste",
     "Mint Chutney",
     "Schezwan Chutney"
    ]
   },
   {
    "name": "Condiments",
    "items": [
     "Tomato Ketchup",
     "Mustard Sauce",
     "Soy Sauce",
     "Vinegar",
     "Chilli Sauce",
     "Mayonnaise",
     "Pasta Sauce",
     "Pizza Sauce",
     "Salad Dressing"
    ]
   }
  ]
 },
 {
  "name": "Beverages & Drinks",
  "icon": "🧃",
  "subs": [
   {
    "name": "Water",
    "items": [
     "Packaged Drinking Water",
     "Mineral Water",
     "Soda Water"
    ]
   },
   {
    "name": "Juices",
    "items": [
     "Packaged Fruit Juice",
     "Mixed Fruit Juice",
     "Mango Drink",
     "Coconut Water",
     "Aloe Vera Drink"
    ]
   },
   {
    "name": "Soft Drinks",
    "items": [
     "Cola",
     "Lemon Soda",
     "Orange Soft Drinks",
     "Ginger Ale",
     "Energy Drinks"
    ]
   },
   {
    "name": "Traditional Drinks",
    "items": [
     "Buttermilk",
     "Lassi",
     "Jaljeera",
     "Aam Panna",
     "Sharbat",
     "Rose Milk"
    ]
   },
   {
    "name": "Health & Malt Drinks",
    "items": [
     "Malted Drinks",
     "Chocolate Drink Mix",
     "Badam Drink Mix",
     "Horlicks-Type Malt Drinks"
    ]
   },
   {
    "name": "Syrups & Concentrates",
    "items": [
     "Rose Syrup",
     "Nannari Syrup",
     "Lemon Squash",
     "Fruit Squash"
    ]
   }
  ]
 },
 {
  "name": "Tea, Coffee & Milk Mixes",
  "icon": "☕",
  "subs": [
   {
    "name": "Tea",
    "items": [
     "Assam Tea",
     "Darjeeling Tea",
     "CTC Tea",
     "Green Tea",
     "Masala Tea",
     "Herbal Tea",
     "Lemon Tea",
     "Tea Bags"
    ]
   },
   {
    "name": "Coffee",
    "items": [
     "Instant Coffee",
     "Filter Coffee Powder",
     "Ground Coffee",
     "Coffee Beans",
     "Decaffeinated Coffee"
    ]
   },
   {
    "name": "Traditional Coffee",
    "items": [
     "South Indian Filter Coffee",
     "Chicory Coffee Blend"
    ]
   },
   {
    "name": "Drink Mixes",
    "items": [
     "Hot Chocolate Mix",
     "Badam Mix",
     "Kesar Milk Mix",
     "Drinking Chocolate",
     "Cold Coffee Mix"
    ]
   }
  ]
 },
 {
  "name": "Frozen & Refrigerated Foods",
  "icon": "🧊",
  "subs": [
   {
    "name": "Frozen Snacks",
    "items": [
     "Frozen Samosa",
     "Frozen Spring Rolls",
     "Frozen French Fries",
     "Frozen Nuggets",
     "Frozen Momos",
     "Frozen Paratha",
     "Frozen Patties"
    ]
   },
   {
    "name": "Frozen Ready Meals",
    "items": [
     "Frozen Idli",
     "Frozen Vada",
     "Frozen Cutlets",
     "Frozen Pizza"
    ]
   },
   {
    "name": "Refrigerated Products",
    "items": [
     "Fresh Paneer",
     "Tofu",
     "Cheese",
     "Butter",
     "Fresh Cream",
     "Ready-to-Cook Batter"
    ]
   }
  ]
 },
 {
  "name": "Sauces, Spreads & Cooking Essentials",
  "icon": "🍅",
  "subs": [
   {
    "name": "Sauces",
    "items": [
     "Tomato Ketchup",
     "Red Chilli Sauce",
     "Green Chilli Sauce",
     "Schezwan Sauce",
     "Soy Sauce",
     "Pizza Sauce",
     "Pasta Sauce",
     "Barbecue Sauce"
    ]
   },
   {
    "name": "Spreads",
    "items": [
     "Peanut Butter",
     "Chocolate Spread",
     "Cheese Spread",
     "Mayonnaise",
     "Fruit Jam"
    ]
   },
   {
    "name": "Cooking Essentials",
    "items": [
     "Coconut Milk",
     "Tomato Puree",
     "Ginger Garlic Paste",
     "Tamarind Paste",
     "Lemon Juice",
     "Vinegar",
     "Rose Water",
     "Kewra Water"
    ]
   }
  ]
 },
 {
  "name": "Baking & Dessert Ingredients",
  "icon": "🧁",
  "subs": [
   {
    "name": "Baking Essentials",
    "items": [
     "Baking Powder",
     "Baking Soda",
     "Yeast",
     "Cocoa Powder",
     "Vanilla Essence",
     "Cake Mix",
     "Pancake Mix",
     "Chocolate Chips",
     "Food Colours"
    ]
   },
   {
    "name": "Dessert Ingredients",
    "items": [
     "Custard Powder",
     "Jelly Mix",
     "Pudding Mix",
     "Falooda Mix",
     "Ice Cream Mix",
     "Dessert Toppings",
     "Chocolate Syrup"
    ]
   },
   {
    "name": "Decorations",
    "items": [
     "Sprinkles",
     "Cake Decorations",
     "Edible Silver Leaf",
     "Icing Sugar"
    ]
   }
  ]
 },
 {
  "name": "Sweets & Traditional Foods",
  "icon": "🍬",
  "subs": [
   {
    "name": "Indian Sweets",
    "items": [
     "Kaju Katli",
     "Soan Papdi",
     "Mysore Pak",
     "Besan Laddu",
     "Motichoor Laddu",
     "Boondi Laddu",
     "Dryfruit Laddu",
     "Peda",
     "Dharwad Peda",
     "Milk Cake"
    ]
   },
   {
    "name": "South Indian Specials",
    "items": [
     "Ariselu",
     "Pootharekulu",
     "Sunnundalu",
     "Jangri",
     "Bobbatlu",
     "Sakinalu",
     "Gavvalu"
    ]
   },
   {
    "name": "Dessert Mixes",
    "items": [
     "Gulab Jamun Mix",
     "Rasmalai Mix",
     "Payasam Mix",
     "Kheer Mix",
     "Halwa Mix"
    ]
   }
  ]
 },
 {
  "name": "Dry Grocery & Pantry Essentials",
  "icon": "🥥",
  "subs": [
   {
    "name": "Cooking Ingredients",
    "items": [
     "Tamarind",
     "Dry Coconut",
     "Desiccated Coconut",
     "Coconut Powder",
     "Dry Ginger",
     "Garlic Powder",
     "Onion Powder",
     "Tomato Powder"
    ]
   },
   {
    "name": "Special Ingredients",
    "items": [
     "Sabudana",
     "Sago",
     "Bamboo Rice",
     "Fox Nuts",
     "Citric Acid",
     "Tartaric Acid"
    ]
   },
   {
    "name": "Kitchen Staples",
    "items": [
     "Papad",
     "Appalam",
     "Fryums",
     "Cooking Vinegar",
     "Baking Ingredients"
    ]
   }
  ]
 },
 {
  "name": "Organic & Natural Foods",
  "icon": "🌱",
  "subs": [
   {
    "name": "Organic Grains",
    "items": [
     "Organic Rice",
     "Organic Wheat",
     "Organic Millets",
     "Organic Oats"
    ]
   },
   {
    "name": "Organic Pulses",
    "items": [
     "Organic Toor Dal",
     "Organic Moong Dal",
     "Organic Chana Dal",
     "Organic Urad Dal"
    ]
   },
   {
    "name": "Natural Products",
    "items": [
     "Organic Honey",
     "Organic Jaggery",
     "Organic Spices",
     "Cold Pressed Oils",
     "Natural Sweeteners"
    ]
   }
  ]
 },
 {
  "name": "Baby Food & Infant Care",
  "icon": "🍼",
  "subs": [
   {
    "name": "Baby Food",
    "items": [
     "Infant Cereal",
     "Baby Porridge",
     "Baby Food Purees",
     "Baby Food Snacks"
    ]
   },
   {
    "name": "Baby Essentials",
    "items": [
     "Baby Biscuits",
     "Baby Formula",
     "Baby Cereal Mix"
    ]
   },
   {
    "name": "Baby Care",
    "items": [
     "Baby Wipes",
     "Baby Diapers",
     "Baby Shampoo",
     "Baby Soap",
     "Baby Lotion",
     "Baby Powder"
    ]
   }
  ]
 },
 {
  "name": "Personal Care & Hygiene",
  "icon": "🧴",
  "subs": [
   {
    "name": "Bath & Body",
    "items": [
     "Bath Soap",
     "Body Wash",
     "Body Lotion",
     "Talcum Powder",
     "Hand Wash"
    ]
   },
   {
    "name": "Hair Care",
    "items": [
     "Shampoo",
     "Conditioner",
     "Hair Oil"
    ]
   }
  ]
 }
];
