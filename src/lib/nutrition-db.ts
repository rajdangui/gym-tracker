import { scoreSearchMatch } from "@/lib/search-seo";

export interface FoodLookupItem {
  id: string;
  name: string;
  brand?: string;
  servingLabel: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  source: "curated" | "openfoodfacts";
}

export interface EstimatedMealItem {
  name: string;
  portion: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface MealEstimateResult {
  title: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  items: EstimatedMealItem[];
  provider: "ai-gateway" | "smart-estimator";
}

interface CuratedFood {
  id: string;
  name: string;
  keywords: string[];
  servingLabel: string;
  defaultGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

const CURATED_FOODS: CuratedFood[] = [
  {
    id: "chicken-breast",
    name: "Grilled Chicken Breast",
    keywords: ["chicken breast", "chicken", "grilled chicken"],
    servingLabel: "150g cooked",
    defaultGrams: 150,
    calories: 248,
    protein: 46,
    carbs: 0,
    fat: 5,
  },
  {
    id: "whole-egg",
    name: "Boiled / Whole Egg",
    keywords: ["egg", "eggs", "boiled egg", "omelette", "scrambled egg"],
    servingLabel: "1 large egg (50g)",
    defaultGrams: 50,
    calories: 72,
    protein: 6,
    carbs: 1,
    fat: 5,
  },
  {
    id: "egg-white",
    name: "Egg Whites",
    keywords: ["egg white", "egg whites"],
    servingLabel: "1 egg white (33g)",
    defaultGrams: 33,
    calories: 17,
    protein: 4,
    carbs: 0,
    fat: 0,
  },
  {
    id: "whey-scoop",
    name: "Whey Protein Isolate",
    keywords: ["whey", "protein shake", "whey protein", "scoop whey", "isolate"],
    servingLabel: "1 scoop (30g)",
    defaultGrams: 30,
    calories: 120,
    protein: 25,
    carbs: 2,
    fat: 1,
  },
  {
    id: "roti-chapati",
    name: "Whole Wheat Roti / Chapati",
    keywords: ["roti", "rotis", "chapati", "chapatis", "phulka"],
    servingLabel: "1 medium roti (40g)",
    defaultGrams: 40,
    calories: 120,
    protein: 4,
    carbs: 22,
    fat: 2,
  },
  {
    id: "dal-tadka",
    name: "Dal Tadka / Cooked Lentils",
    keywords: ["dal", "daal", "lentils", "dal tadka", "dal fry", "sambar"],
    servingLabel: "1 bowl (200g)",
    defaultGrams: 200,
    calories: 210,
    protein: 11,
    carbs: 30,
    fat: 5,
  },
  {
    id: "paneer",
    name: "Paneer (Indian Cottage Cheese)",
    keywords: ["paneer", "paneer bhurji", "paneer tikka", "cottage cheese"],
    servingLabel: "100g",
    defaultGrams: 100,
    calories: 265,
    protein: 18,
    carbs: 3,
    fat: 20,
  },
  {
    id: "tofu",
    name: "Firm Tofu",
    keywords: ["tofu", "soy paneer"],
    servingLabel: "150g",
    defaultGrams: 150,
    calories: 180,
    protein: 21,
    carbs: 3,
    fat: 10,
  },
  {
    id: "soya-chunks",
    name: "Soya Chunks (Dry Weight)",
    keywords: ["soya chunks", "soy chunks", "nutrela", "meal maker"],
    servingLabel: "50g dry",
    defaultGrams: 50,
    calories: 172,
    protein: 26,
    carbs: 16,
    fat: 1,
  },
  {
    id: "white-rice",
    name: "Cooked White / Jasmine Rice",
    keywords: ["rice", "white rice", "jasmine rice", "basmati rice", "steamed rice"],
    servingLabel: "1 cup cooked (160g)",
    defaultGrams: 160,
    calories: 205,
    protein: 4,
    carbs: 45,
    fat: 0,
  },
  {
    id: "brown-rice",
    name: "Cooked Brown Rice",
    keywords: ["brown rice"],
    servingLabel: "1 cup cooked (195g)",
    defaultGrams: 195,
    calories: 216,
    protein: 5,
    carbs: 45,
    fat: 2,
  },
  {
    id: "oats",
    name: "Rolled Oats",
    keywords: ["oats", "oatmeal", "porridge", "masala oats"],
    servingLabel: "50g dry",
    defaultGrams: 50,
    calories: 190,
    protein: 7,
    carbs: 33,
    fat: 3,
  },
  {
    id: "banana",
    name: "Medium Banana",
    keywords: ["banana", "bananas"],
    servingLabel: "1 medium (118g)",
    defaultGrams: 118,
    calories: 105,
    protein: 1,
    carbs: 27,
    fat: 0,
  },
  {
    id: "apple",
    name: "Medium Apple",
    keywords: ["apple", "apples"],
    servingLabel: "1 medium (180g)",
    defaultGrams: 180,
    calories: 95,
    protein: 0,
    carbs: 25,
    fat: 0,
  },
  {
    id: "greek-yogurt",
    name: "Greek Yogurt (Plain)",
    keywords: ["greek yogurt", "hung curd", "skyr"],
    servingLabel: "1 cup (170g)",
    defaultGrams: 170,
    calories: 100,
    protein: 17,
    carbs: 6,
    fat: 1,
  },
  {
    id: "curd-dahi",
    name: "Curd / Dahi",
    keywords: ["curd", "dahi", "yogurt"],
    servingLabel: "1 bowl (150g)",
    defaultGrams: 150,
    calories: 98,
    protein: 6,
    carbs: 7,
    fat: 5,
  },
  {
    id: "milk",
    name: "Toned Milk",
    keywords: ["milk", "glass of milk", "skim milk"],
    servingLabel: "1 glass (250ml)",
    defaultGrams: 250,
    calories: 150,
    protein: 8,
    carbs: 12,
    fat: 8,
  },
  {
    id: "peanut-butter",
    name: "Natural Peanut Butter",
    keywords: ["peanut butter", "pb", "almond butter"],
    servingLabel: "2 tbsp (32g)",
    defaultGrams: 32,
    calories: 190,
    protein: 8,
    carbs: 7,
    fat: 16,
  },
  {
    id: "bread-toast",
    name: "Whole Wheat Bread / Toast",
    keywords: ["bread", "toast", "slice bread", "brown bread", "sourdough"],
    servingLabel: "1 slice (35g)",
    defaultGrams: 35,
    calories: 90,
    protein: 4,
    carbs: 16,
    fat: 1,
  },
  {
    id: "idli",
    name: "Steamed Idli",
    keywords: ["idli", "idlis"],
    servingLabel: "1 piece (50g)",
    defaultGrams: 50,
    calories: 65,
    protein: 2,
    carbs: 13,
    fat: 0,
  },
  {
    id: "masala-dosa",
    name: "Masala Dosa",
    keywords: ["dosa", "masala dosa", "plain dosa"],
    servingLabel: "1 dosa (150g)",
    defaultGrams: 150,
    calories: 290,
    protein: 6,
    carbs: 44,
    fat: 10,
  },
  {
    id: "chicken-biryani",
    name: "Chicken Biryani",
    keywords: ["biryani", "chicken biryani"],
    servingLabel: "1 plate (300g)",
    defaultGrams: 300,
    calories: 490,
    protein: 28,
    carbs: 56,
    fat: 16,
  },
  {
    id: "rajma-chole",
    name: "Rajma / Chole Curry",
    keywords: ["rajma", "chole", "chickpeas", "kidney beans"],
    servingLabel: "1 bowl (200g)",
    defaultGrams: 200,
    calories: 240,
    protein: 11,
    carbs: 34,
    fat: 6,
  },
  {
    id: "poha-upma",
    name: "Poha / Upma",
    keywords: ["poha", "upma"],
    servingLabel: "1 bowl (180g)",
    defaultGrams: 180,
    calories: 250,
    protein: 5,
    carbs: 44,
    fat: 6,
  },
  {
    id: "salmon",
    name: "Baked Salmon Fillet",
    keywords: ["salmon", "fish", "grilled fish"],
    servingLabel: "150g fillet",
    defaultGrams: 150,
    calories: 310,
    protein: 34,
    carbs: 0,
    fat: 18,
  },
  {
    id: "sweet-potato",
    name: "Baked Sweet Potato",
    keywords: ["sweet potato", "shakarkandi", "potato"],
    servingLabel: "150g",
    defaultGrams: 150,
    calories: 135,
    protein: 3,
    carbs: 31,
    fat: 0,
  },
  {
    id: "avocado",
    name: "Avocado",
    keywords: ["avocado", "guacamole"],
    servingLabel: "1/2 avocado (75g)",
    defaultGrams: 75,
    calories: 120,
    protein: 2,
    carbs: 6,
    fat: 11,
  },
  {
    id: "almonds",
    name: "Roasted Almonds / Nuts",
    keywords: ["almonds", "almond", "nuts", "walnuts", "cashews"],
    servingLabel: "28g (handful)",
    defaultGrams: 28,
    calories: 164,
    protein: 6,
    carbs: 6,
    fat: 14,
  },
  {
    id: "protein-bar",
    name: "Protein Bar",
    keywords: ["protein bar", "quest bar", "max protein", "yoga bar"],
    servingLabel: "1 bar (60g)",
    defaultGrams: 60,
    calories: 215,
    protein: 20,
    carbs: 22,
    fat: 7,
  },
  // User-requested, Goan & Indian Biryani / Meal Prep / Cafes
  {
    id: "thick-to-ripped-chicken-meal",
    name: "Chicken Meal (Thick to Ripped)",
    keywords: [
      "thick to ripped",
      "chicken meal from thick to ripped",
      "t2r",
      "t2r chicken meal",
      "chicken meal",
      "ripped chicken meal",
      "meal prep chicken bowl",
      "high protein chicken meal",
    ],
    servingLabel: "1 meal bowl (350g)",
    defaultGrams: 350,
    calories: 460,
    protein: 45,
    carbs: 42,
    fat: 11,
  },
  {
    id: "chicken-cafreal",
    name: "Goan Chicken Cafreal",
    keywords: [
      "chicken cafreal",
      "cafreal",
      "goan chicken cafreal",
      "kafreal",
      "green masala chicken",
      "goan cafreal",
    ],
    servingLabel: "1 serving (200g)",
    defaultGrams: 200,
    calories: 340,
    protein: 32,
    carbs: 6,
    fat: 20,
  },
  {
    id: "ros-omelette",
    name: "Goan Ros Omelette (with Pav)",
    keywords: [
      "ros omelette",
      "ros omlet",
      "ross omelette",
      "goan ros omelette",
      "xacuti omelette",
      "omelette pav",
    ],
    servingLabel: "1 plate (omelette + gravy + 2 pav)",
    defaultGrams: 280,
    calories: 490,
    protein: 21,
    carbs: 42,
    fat: 26,
  },
  {
    id: "ros-omelette-no-pav",
    name: "Goan Ros Omelette (No Pav)",
    keywords: ["ros omelette no pav", "ros omelette without pav", "ros gravy omelette"],
    servingLabel: "1 bowl (200g)",
    defaultGrams: 200,
    calories: 320,
    protein: 16,
    carbs: 10,
    fat: 23,
  },
  {
    id: "hyderabadi-chicken-biryani",
    name: "Hyderabadi Chicken Dum Biryani",
    keywords: ["hyderabadi biryani", "dum biryani", "chicken dum biryani", "biryani"],
    servingLabel: "1 plate (350g)",
    defaultGrams: 350,
    calories: 560,
    protein: 32,
    carbs: 64,
    fat: 19,
  },
  {
    id: "egg-biryani",
    name: "Egg Biryani",
    keywords: ["egg biryani", "anda biryani", "biryani"],
    servingLabel: "1 plate (300g)",
    defaultGrams: 300,
    calories: 430,
    protein: 17,
    carbs: 56,
    fat: 15,
  },
  {
    id: "mutton-biryani",
    name: "Mutton Biryani",
    keywords: ["mutton biryani", "lamb biryani", "goat biryani", "biryani"],
    servingLabel: "1 plate (320g)",
    defaultGrams: 320,
    calories: 590,
    protein: 29,
    carbs: 56,
    fat: 27,
  },
  {
    id: "paneer-biryani",
    name: "Paneer / Veg Biryani",
    keywords: ["paneer biryani", "veg biryani", "vegetable biryani", "biryani"],
    servingLabel: "1 plate (300g)",
    defaultGrams: 300,
    calories: 450,
    protein: 16,
    carbs: 58,
    fat: 17,
  },
  {
    id: "chicken-xacuti",
    name: "Goan Chicken Xacuti",
    keywords: ["chicken xacuti", "xacuti", "shakuti", "goan xacuti"],
    servingLabel: "1 bowl (220g)",
    defaultGrams: 220,
    calories: 360,
    protein: 28,
    carbs: 10,
    fat: 23,
  },
  {
    id: "goan-fish-curry-rice",
    name: "Goan Fish Curry & Rice",
    keywords: ["goan fish curry", "fish curry rice", "sheet kodi", "xit kodi", "fish thali"],
    servingLabel: "1 plate (380g)",
    defaultGrams: 380,
    calories: 450,
    protein: 26,
    carbs: 54,
    fat: 14,
  },
  {
    id: "chicken-vindaloo",
    name: "Goan Chicken Vindaloo",
    keywords: ["chicken vindaloo", "vindaloo", "goan vindaloo"],
    servingLabel: "1 bowl (220g)",
    defaultGrams: 220,
    calories: 350,
    protein: 30,
    carbs: 11,
    fat: 20,
  },
  {
    id: "goan-prawn-curry",
    name: "Goan Prawn Curry",
    keywords: ["prawn curry", "goan prawn curry", "shrimp curry", "sungta hooman"],
    servingLabel: "1 bowl (200g)",
    defaultGrams: 200,
    calories: 290,
    protein: 24,
    carbs: 8,
    fat: 18,
  },
  {
    id: "goan-poi-pav",
    name: "Goan Poi / Pav Bread",
    keywords: ["poi", "poee", "goan poi", "pav", "pao", "ladi pav"],
    servingLabel: "1 piece (45g)",
    defaultGrams: 45,
    calories: 115,
    protein: 4,
    carbs: 22,
    fat: 1,
  },
  {
    id: "tandoori-chicken",
    name: "Tandoori Chicken (Quarter)",
    keywords: ["tandoori chicken", "tandoori", "chicken leg", "roasted chicken"],
    servingLabel: "1 leg quarter (200g)",
    defaultGrams: 200,
    calories: 295,
    protein: 38,
    carbs: 4,
    fat: 14,
  },
  {
    id: "chicken-tikka",
    name: "Chicken Tikka (Grilled)",
    keywords: ["chicken tikka", "tikka", "malai tikka", "hariyali tikka"],
    servingLabel: "150g (6 pieces)",
    defaultGrams: 150,
    calories: 245,
    protein: 36,
    carbs: 5,
    fat: 9,
  },
  {
    id: "butter-chicken",
    name: "Butter Chicken (Murgh Makhani)",
    keywords: ["butter chicken", "murgh makhani", "chicken makhani", "chicken curry"],
    servingLabel: "1 bowl (220g)",
    defaultGrams: 220,
    calories: 410,
    protein: 26,
    carbs: 14,
    fat: 28,
  },
  {
    id: "chicken-shawarma-roll",
    name: "Chicken Shawarma Roll",
    keywords: ["shawarma", "chicken shawarma", "chicken wrap", "chicken roll", "kathi roll"],
    servingLabel: "1 roll (220g)",
    defaultGrams: 220,
    calories: 420,
    protein: 29,
    carbs: 38,
    fat: 17,
  },
  {
    id: "chicken-keema",
    name: "Chicken Keema (Minced Chicken)",
    keywords: ["keema", "chicken keema", "minced chicken", "kheema"],
    servingLabel: "1 bowl (180g)",
    defaultGrams: 180,
    calories: 290,
    protein: 31,
    carbs: 7,
    fat: 15,
  },
  {
    id: "masala-omelette",
    name: "2-Egg Masala Omelette",
    keywords: ["masala omelette", "omelette", "omlet", "egg omelette", "cheese omelette"],
    servingLabel: "2 eggs (130g)",
    defaultGrams: 130,
    calories: 210,
    protein: 14,
    carbs: 3,
    fat: 16,
  },
  {
    id: "egg-bhurji",
    name: "Egg Bhurji (3 Eggs)",
    keywords: ["egg bhurji", "anda bhurji", "scrambled eggs indian"],
    servingLabel: "1 plate (180g)",
    defaultGrams: 180,
    calories: 295,
    protein: 20,
    carbs: 6,
    fat: 21,
  },
  {
    id: "paneer-bhurji",
    name: "Paneer Bhurji",
    keywords: ["paneer bhurji", "scrambled paneer"],
    servingLabel: "1 bowl (160g)",
    defaultGrams: 160,
    calories: 320,
    protein: 21,
    carbs: 8,
    fat: 23,
  },
  {
    id: "palak-paneer",
    name: "Palak Paneer",
    keywords: ["palak paneer", "spinach paneer"],
    servingLabel: "1 bowl (220g)",
    defaultGrams: 220,
    calories: 310,
    protein: 17,
    carbs: 11,
    fat: 22,
  },
  {
    id: "aloo-paratha",
    name: "Aloo Paratha",
    keywords: ["aloo paratha", "paratha", "stuffed paratha", "gobi paratha", "paneer paratha"],
    servingLabel: "1 paratha (120g)",
    defaultGrams: 120,
    calories: 290,
    protein: 6,
    carbs: 42,
    fat: 11,
  },
  {
    id: "pav-bhaji",
    name: "Pav Bhaji (with 2 Pav)",
    keywords: ["pav bhaji", "bhaji pav"],
    servingLabel: "1 plate (320g)",
    defaultGrams: 320,
    calories: 520,
    protein: 12,
    carbs: 68,
    fat: 22,
  },
  {
    id: "chole-bhature",
    name: "Chole Bhature",
    keywords: ["chole bhature", "chana bhatura"],
    servingLabel: "1 plate (2 bhature + chole)",
    defaultGrams: 320,
    calories: 640,
    protein: 16,
    carbs: 78,
    fat: 29,
  },
  {
    id: "vada-pav",
    name: "Vada Pav",
    keywords: ["vada pav", "wada pav", "batata vada"],
    servingLabel: "1 piece (140g)",
    defaultGrams: 140,
    calories: 290,
    protein: 6,
    carbs: 40,
    fat: 12,
  },
  {
    id: "samosa",
    name: "Punjabi Samosa",
    keywords: ["samosa", "aloo samosa"],
    servingLabel: "1 piece (90g)",
    defaultGrams: 90,
    calories: 250,
    protein: 4,
    carbs: 28,
    fat: 14,
  },
  {
    id: "moong-dal-chilla",
    name: "Moong Dal Chilla (2 pcs)",
    keywords: ["chilla", "moong dal chilla", "besan chilla", "cheela", "pesaattu"],
    servingLabel: "2 chillas (140g)",
    defaultGrams: 140,
    calories: 230,
    protein: 14,
    carbs: 28,
    fat: 6,
  },
  {
    id: "khichdi",
    name: "Moong Dal Khichdi",
    keywords: ["khichdi", "dal khichdi", "moong khichdi"],
    servingLabel: "1 bowl (250g)",
    defaultGrams: 250,
    calories: 280,
    protein: 11,
    carbs: 44,
    fat: 6,
  },
  {
    id: "curd-rice",
    name: "Curd Rice (Dahi Chawal)",
    keywords: ["curd rice", "dahi chawal", "thayir sadam"],
    servingLabel: "1 bowl (220g)",
    defaultGrams: 220,
    calories: 265,
    protein: 8,
    carbs: 42,
    fat: 7,
  },
  {
    id: "grilled-chicken-rice-bowl",
    name: "Grilled Chicken & Rice Meal Prep Bowl",
    keywords: ["chicken rice bowl", "chicken and rice", "gym meal", "meal prep bowl"],
    servingLabel: "1 bowl (350g)",
    defaultGrams: 350,
    calories: 455,
    protein: 48,
    carbs: 46,
    fat: 7,
  },
  {
    id: "overnight-protein-oats",
    name: "Overnight Protein Oats (Oats + Whey + Milk)",
    keywords: ["protein oats", "overnight oats", "proats", "oats whey"],
    servingLabel: "1 bowl (300g)",
    defaultGrams: 300,
    calories: 385,
    protein: 36,
    carbs: 42,
    fat: 8,
  },
  {
    id: "banana-protein-shake",
    name: "Banana Whey Protein Shake",
    keywords: ["protein smoothie", "banana shake", "mass shake", "whey shake"],
    servingLabel: "1 glass (350ml)",
    defaultGrams: 350,
    calories: 320,
    protein: 32,
    carbs: 38,
    fat: 4,
  },
  {
    id: "canned-tuna",
    name: "Tuna Chunks in Water",
    keywords: ["tuna", "canned tuna", "tuna fish"],
    servingLabel: "1 can drained (130g)",
    defaultGrams: 130,
    calories: 145,
    protein: 32,
    carbs: 0,
    fat: 1,
  },
  {
    id: "sprouts-salad",
    name: "Moong Sprouts Salad",
    keywords: ["sprouts", "sprouts salad", "moong sprouts"],
    servingLabel: "1 bowl (150g)",
    defaultGrams: 150,
    calories: 145,
    protein: 11,
    carbs: 23,
    fat: 1,
  },
  {
    id: "chaas-buttermilk",
    name: "Masala Chaas / Buttermilk",
    keywords: ["chaas", "buttermilk", "mattha", "lassi"],
    servingLabel: "1 glass (250ml)",
    defaultGrams: 250,
    calories: 65,
    protein: 4,
    carbs: 6,
    fat: 3,
  },
  {
    id: "black-coffee",
    name: "Black Coffee / Americano",
    keywords: ["coffee", "black coffee", "espresso", "americano"],
    servingLabel: "1 cup (240ml)",
    defaultGrams: 240,
    calories: 5,
    protein: 0,
    carbs: 1,
    fat: 0,
  },
];

export function searchLocalFoods(query: string): FoodLookupItem[] {
  const q = query.trim();
  if (!q) return [];

  const scored: Array<{ score: number; item: FoodLookupItem }> = [];
  for (const item of CURATED_FOODS) {
    const score = scoreSearchMatch(q, {
      name: item.name,
      aliases: item.keywords,
    });
    if (score > 0) {
      scored.push({
        score,
        item: {
          id: `curated-${item.id}`,
          name: item.name,
          servingLabel: item.servingLabel,
          calories: item.calories,
          protein: item.protein,
          carbs: item.carbs,
          fat: item.fat,
          source: "curated",
        },
      });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 12)
    .map((s) => s.item);
}

export function estimateMealLocally(description: string): MealEstimateResult {
  const rawSegments = description
    .split(/(?:,|\+|\band\b|\bwith\b|&|\n)+/i)
    .map((s) => s.trim())
    .filter(Boolean);

  const items: EstimatedMealItem[] = [];

  for (const seg of rawSegments) {
    const lower = seg.toLowerCase();

    // Check for explicit gram/ml amount like "150g chicken" or "250 ml milk"
    const gramMatch = lower.match(/(\d+(?:\.\d+)?)\s*(g|gm|grams|ml)\b/);
    const countMatch = lower.match(/^(\d+(?:\.\d+)?|\bhalf\b|\ba\b|\ban\b)/);

    // Find best matching food by longest keyword match
    let matched: CuratedFood | null = null;
    let bestLen = 0;
    for (const food of CURATED_FOODS) {
      for (const kw of food.keywords) {
        if (lower.includes(kw) && kw.length > bestLen) {
          matched = food;
          bestLen = kw.length;
        }
      }
    }

    if (matched) {
      let multiplier = 1;
      let portionLabel = matched.servingLabel;

      if (gramMatch) {
        const grams = Number(gramMatch[1]);
        multiplier = grams / matched.defaultGrams;
        portionLabel = `${grams}${gramMatch[2] === "ml" ? "ml" : "g"}`;
      } else if (countMatch) {
        const token = countMatch[1];
        if (token === "half") {
          multiplier = 0.5;
          portionLabel = `0.5 × ${matched.servingLabel}`;
        } else if (token === "a" || token === "an") {
          multiplier = 1;
        } else {
          const n = Number(token);
          if (!Number.isNaN(n) && n > 0 && n <= 20) {
            multiplier = n;
            portionLabel = `${n} × ${matched.servingLabel}`;
          }
        }
      }

      items.push({
        name: matched.name,
        portion: portionLabel,
        calories: Math.round(matched.calories * multiplier),
        protein: Math.round(matched.protein * multiplier),
        carbs: Math.round(matched.carbs * multiplier),
        fat: Math.round(matched.fat * multiplier),
      });
    } else {
      // Generic reasonable fallback for unrecognized dish segment
      items.push({
        name: seg.charAt(0).toUpperCase() + seg.slice(1),
        portion: "1 serving (estimated)",
        calories: 250,
        protein: 12,
        carbs: 28,
        fat: 9,
      });
    }
  }

  if (items.length === 0) {
    items.push({
      name: description.trim() || "Balanced Meal",
      portion: "1 serving",
      calories: 400,
      protein: 24,
      carbs: 42,
      fat: 14,
    });
  }

  const totals = items.reduce(
    (acc, it) => ({
      calories: acc.calories + it.calories,
      protein: acc.protein + it.protein,
      carbs: acc.carbs + it.carbs,
      fat: acc.fat + it.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  return {
    title:
      description.trim().length > 48
        ? `${description.trim().slice(0, 45)}...`
        : description.trim(),
    ...totals,
    items,
    provider: "smart-estimator",
  };
}
