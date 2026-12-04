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
    keywords: ["protein bar"],
    servingLabel: "1 bar (60g)",
    defaultGrams: 60,
    calories: 215,
    protein: 20,
    carbs: 22,
    fat: 7,
  },
];

export function searchLocalFoods(query: string): FoodLookupItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  return CURATED_FOODS.filter(
    (item) =>
      item.name.toLowerCase().includes(q) ||
      item.keywords.some((kw) => kw.includes(q) || q.includes(kw))
  ).map((item) => ({
    id: `curated-${item.id}`,
    name: item.name,
    servingLabel: item.servingLabel,
    calories: item.calories,
    protein: item.protein,
    carbs: item.carbs,
    fat: item.fat,
    source: "curated",
  }));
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
