import type {
  SupplementTiming,
  UserGoals,
  UserProfile,
} from "@/types/tracker";

export type SupplementTier = "S" | "A" | "B" | "C" | "D";

export type RecommendationVerdict =
  | "Recommended"
  | "Conditional"
  | "Optional"
  | "Skip / Caution";

export interface SupplementGuideEntry {
  id: string;
  name: string;
  keywords: string[];
  tier: SupplementTier;
  tierLabel: string;
  category: string;
  defaultTiming: SupplementTiming;
  defaultDosage: string;
  verdictSummary: string;
  cues: string[];
  youtubeQuery: string;
}

export const SUPPLEMENT_TIER_LIST: SupplementGuideEntry[] = [
  {
    id: "creatine",
    name: "Creatine Monohydrate",
    keywords: ["creatine"],
    tier: "S",
    tierLabel: "S-Tier · Proven Essential",
    category: "Strength & Muscle",
    defaultTiming: "Post-Workout",
    defaultDosage: "3–5 g daily",
    verdictSummary:
      "Most researched sports supplement in history. Boosts ATP strength, training volume, and lean muscle recovery.",
    cues: [
      "Take daily (even on rest days) — timing is flexible; post-workout or with a meal works great.",
      "No loading phase needed; consistent daily dosing saturates muscles in ~3–4 weeks.",
      "Drink an extra 300–500 ml of water daily since creatine draws water into muscle cells.",
    ],
    youtubeQuery: "how much creatine to take per day fitness science",
  },
  {
    id: "whey",
    name: "Whey Protein (Isolate / Concentrate)",
    keywords: ["whey", "protein", "isolate", "casein"],
    tier: "S",
    tierLabel: "S-Tier · Proven Essential",
    category: "Daily Protein",
    defaultTiming: "Post-Workout",
    defaultDosage: "1 scoop (24–30g protein)",
    verdictSummary:
      "Convenient, fast-digesting complete protein to hit your daily protein target when whole foods fall short.",
    cues: [
      "Treat it as food, not magic — use it to close the gap toward ~1.6–2.2 g/kg daily protein.",
      "Choose Whey Isolate if you are lactose-sensitive; Concentrate is great value otherwise.",
      "Mix with water for leaner calories or milk for extra calories when bulking.",
    ],
    youtubeQuery: "whey protein isolate vs concentrate how much to take",
  },
  {
    id: "vitd3",
    name: "Vitamin D3 (+ K2)",
    keywords: ["vitamin d", "d3", "k2"],
    tier: "S",
    tierLabel: "S-Tier · Health Foundation",
    category: "Hormones & Bone",
    defaultTiming: "Morning",
    defaultDosage: "1000–2000 IU",
    verdictSummary:
      "Supports bone health, immune function, mood, and normal testosterone — very commonly low in indoor & South Asian populations.",
    cues: [
      "Take with a meal containing healthy fats for proper absorption.",
      "Best confirmed via a quick blood test; avoid mega-dosing (>4000 IU/day) without a doctor.",
      "Pair with Vitamin K2 (MK-7) if taking higher maintenance doses.",
    ],
    youtubeQuery: "vitamin d3 dosage benefits gym",
  },
  {
    id: "omega3",
    name: "Omega-3 Fish Oil (EPA / DHA)",
    keywords: ["omega", "fish oil", "epa", "dha"],
    tier: "A",
    tierLabel: "A-Tier · High Value",
    category: "Joints & Heart",
    defaultTiming: "With Meal",
    defaultDosage: "1000–2000 mg EPA+DHA",
    verdictSummary:
      "Reduces exercise inflammation and supports cardiovascular & joint health, especially if you eat fatty fish <2×/week.",
    cues: [
      "Look at combined EPA + DHA on the back label, not just total 'fish oil' mg.",
      "Take with a main meal to prevent fishy burps and improve absorption.",
      "Keep bottle in a cool, dark place so oils don't oxidize.",
    ],
    youtubeQuery: "omega 3 fish oil dosage benefits fitness",
  },
  {
    id: "caffeine",
    name: "Caffeine / Pre-Workout",
    keywords: ["caffeine", "pre-workout", "preworkout", "coffee"],
    tier: "A",
    tierLabel: "A-Tier · Performance",
    category: "Energy & Focus",
    defaultTiming: "Pre-Workout",
    defaultDosage: "150–250 mg",
    verdictSummary:
      "Proven ergogenic aid that sharpens focus and reduces perceived fatigue during heavy sets.",
    cues: [
      "Take 20–40 minutes before training; avoid within 8–9 hours of bedtime to protect deep sleep.",
      "Black coffee or plain caffeine pills give the same focus at a fraction of pre-workout cost.",
      "Watch total daily caffeine from all sources (coffee, soda, energy drinks).",
    ],
    youtubeQuery: "caffeine pre workout dosage timing science",
  },
  {
    id: "magnesium",
    name: "Magnesium Glycinate",
    keywords: ["magnesium", "glycinate"],
    tier: "A",
    tierLabel: "A-Tier · Recovery & Sleep",
    category: "Sleep & Recovery",
    defaultTiming: "Before Bed",
    defaultDosage: "200–400 mg",
    verdictSummary:
      "Supports muscle relaxation, nervous system recovery, and sleep quality — especially for heavy sweaters.",
    cues: [
      "Pick Magnesium Glycinate or Citrate (avoid Magnesium Oxide, which absorbs poorly).",
      "Take 30–60 minutes before sleep for calm recovery.",
      "Check elemental magnesium mg on the label.",
    ],
    youtubeQuery: "magnesium glycinate sleep recovery dosage",
  },
  {
    id: "electrolytes",
    name: "Electrolytes (Sodium / Potassium)",
    keywords: ["electrolyte", "sodium", "hydration", "ors"],
    tier: "A",
    tierLabel: "A-Tier · Hydration",
    category: "Hydration",
    defaultTiming: "Pre-Workout",
    defaultDosage: "1 serving",
    verdictSummary:
      "Prevents cramping and performance drop during long sessions or hot/humid weather sweat loss.",
    cues: [
      "Most useful in hot/humid climates or workouts >60 minutes with heavy sweating.",
      "Watch added sugar in commercial sports drinks if you are cutting.",
    ],
    youtubeQuery: "electrolytes workout hydration benefits",
  },
  {
    id: "citrulline",
    name: "L-Citrulline / Citrulline Malate",
    keywords: ["citrulline"],
    tier: "B",
    tierLabel: "B-Tier · Conditional",
    category: "Pump & Endurance",
    defaultTiming: "Pre-Workout",
    defaultDosage: "6–8 g",
    verdictSummary:
      "Boosts nitric oxide blood flow and high-rep muscular endurance, though not essential for muscle growth.",
    cues: [
      "Take 30–45 minutes pre-workout (6g pure L-Citrulline or 8g Citrulline Malate 2:1).",
      "Great stim-free option for late-evening workouts.",
    ],
    youtubeQuery: "l citrulline dosage pre workout",
  },
  {
    id: "ashwagandha",
    name: "Ashwagandha (KSM-66)",
    keywords: ["ashwagandha", "ksm"],
    tier: "B",
    tierLabel: "B-Tier · Conditional",
    category: "Stress & Cortisol",
    defaultTiming: "Before Bed",
    defaultDosage: "300–600 mg",
    verdictSummary:
      "Can help lower perceived stress and improve sleep quality when training + life stress are high.",
    cues: [
      "Cycle 8–12 weeks on, 2–4 weeks off; stop if you notice emotional blunting or GI upset.",
      "Not recommended with thyroid medication or pregnancy without medical advice.",
    ],
    youtubeQuery: "ashwagandha gym benefits dosage side effects",
  },
  {
    id: "zinc",
    name: "Zinc",
    keywords: ["zinc"],
    tier: "B",
    tierLabel: "B-Tier · Conditional",
    category: "Immune & Recovery",
    defaultTiming: "With Meal",
    defaultDosage: "15–30 mg",
    verdictSummary:
      "Supports immune health and recovery if dietary intake (meat/shellfish/seeds) is low.",
    cues: [
      "Always take with a full meal — zinc on an empty stomach causes nausea.",
      "Do not exceed 40 mg/day long-term as excess zinc depletes copper.",
    ],
    youtubeQuery: "zinc supplement dosage fitness",
  },
  {
    id: "bcaa",
    name: "BCAAs",
    keywords: ["bcaa", "branched chain"],
    tier: "C",
    tierLabel: "C-Tier · Redundant",
    category: "Amino Acids",
    defaultTiming: "Pre-Workout",
    defaultDosage: "5–10 g",
    verdictSummary:
      "Mostly unnecessary if you already eat enough daily protein or drink whey (which naturally contains ~25% BCAAs).",
    cues: [
      "Only mildly useful if training completely fasted; otherwise save money for real food or whey.",
    ],
    youtubeQuery: "are bcaas worth it fitness science",
  },
  {
    id: "test_booster",
    name: "OTC Testosterone Boosters",
    keywords: ["test booster", "testosterone booster", "tribulus"],
    tier: "D",
    tierLabel: "D-Tier · Skip / Overhyped",
    category: "Hormone Marketing",
    defaultTiming: "Morning",
    defaultDosage: "Not recommended",
    verdictSummary:
      "Over-the-counter 'test boosters' rarely produce meaningful muscle or strength gains in healthy lifters.",
    cues: [
      "Skip proprietary blends; 7–9h sleep, resistance training, healthy fats, Vitamin D3 & Zinc (if deficient) actually support hormones.",
    ],
    youtubeQuery: "do testosterone boosters work science",
  },
  {
    id: "fat_burner",
    name: "Stimulant Fat Burners",
    keywords: ["fat burner", "thermogenic", "hydroxycut"],
    tier: "D",
    tierLabel: "D-Tier · Skip / Overhyped",
    category: "Fat Loss Marketing",
    defaultTiming: "Morning",
    defaultDosage: "Not recommended",
    verdictSummary:
      "Mostly overpriced caffeine and herbal diuretics — they burn negligible fat compared to a calorie deficit and daily steps.",
    cues: [
      "Can raise heart rate/anxiety and hurt sleep; stick to calorie tracking, high protein, and 8k–10k steps.",
    ],
    youtubeQuery: "do fat burners work fitness science",
  },
];

export interface PersonalizedSupplementAdvice {
  entry: SupplementGuideEntry;
  verdict: RecommendationVerdict;
  personalizedDosage: string;
  personalizedReason: string;
}

export function findSupplementGuide(name: string): SupplementGuideEntry {
  const lower = name.toLowerCase();
  const matched = SUPPLEMENT_TIER_LIST.find((g) =>
    g.keywords.some((kw) => lower.includes(kw))
  );
  if (matched) return matched;

  return {
    id: "custom",
    name,
    keywords: [],
    tier: "B",
    tierLabel: "Custom Supplement",
    category: "General",
    defaultTiming: "With Meal",
    defaultDosage: "Follow label serving",
    verdictSummary:
      "Check third-party testing (USP, NSF, Informed-Choice) and avoid proprietary blends with hidden dosages.",
    cues: [
      "Verify exact active ingredient mg/g on the Supplement Facts label.",
      "Introduce one new supplement at a time so you can notice how your body responds.",
      "Consult a healthcare professional if you take prescription meds or have medical conditions.",
    ],
    youtubeQuery: `${name} supplement benefits dosage`,
  };
}

export function getPersonalizedSupplementAdvice(
  name: string,
  profile?: UserProfile,
  goals?: UserGoals,
  currentWeightKg?: number | null
): PersonalizedSupplementAdvice {
  const entry = findSupplementGuide(name);
  const age = profile?.age ?? null;
  const weightKg = currentWeightKg && currentWeightKg > 0 ? currentWeightKg : null;
  const goal = profile?.fitnessGoal ?? null;
  const region = profile?.region ?? null;
  const climate = profile?.climate ?? null;

  let verdict: RecommendationVerdict =
    entry.tier === "S"
      ? "Recommended"
      : entry.tier === "A"
      ? "Recommended"
      : entry.tier === "B"
      ? "Conditional"
      : entry.tier === "C"
      ? "Optional"
      : "Skip / Caution";

  let personalizedDosage = entry.defaultDosage;
  const reasons: string[] = [];

  if (entry.id === "creatine") {
    if (weightKg) {
      // ~0.045 g/kg rounded to nearest 0.5g, clamped 3g–7g
      const calcG = Math.min(7, Math.max(3, Math.round(weightKg * 0.045 * 2) / 2));
      personalizedDosage = `${calcG}g daily (based on ${Math.round(weightKg)} kg)`;
    } else {
      personalizedDosage = "3–5g daily (5g standard)";
    }

    if (age !== null && age < 18) {
      verdict = "Conditional";
      reasons.push(
        `At age ${age} (<18), consult a parent/doctor before starting creatine even though it is well-studied.`
      );
    } else {
      reasons.push(
        goal === "gain"
          ? "Top pick for your Muscle Gain goal — boosts strength & training volume."
          : goal === "lose"
          ? "Great during Fat Loss too — helps preserve strength and muscle fullness while cutting."
          : "Safe, proven daily staple for strength, power, and muscle recovery."
      );
    }
  } else if (entry.id === "whey") {
    if (weightKg) {
      const targetG = Math.round(weightKg * (goal === "lose" ? 2.0 : 1.8));
      personalizedDosage = `1–2 scoops as needed toward ~${targetG}g/day protein`;
      reasons.push(
        `For ${Math.round(weightKg)} kg body weight, aim for ~${targetG}g total daily protein; use whey only to fill gaps.`
      );
    } else if (goals?.protein) {
      personalizedDosage = `1 scoop (~25g) toward your ${goals.protein}g/day goal`;
    }
    if (region === "south_asian") {
      reasons.push(
        "Especially practical in South Asian diets where meals can be lower in bioavailable protein."
      );
    }
  } else if (entry.id === "caffeine") {
    if (weightKg) {
      const low = Math.round(weightKg * 2);
      const high = Math.min(350, Math.round(weightKg * 4));
      personalizedDosage = `${low}–${high} mg pre-workout (max ~${Math.min(400, Math.round(weightKg * 5))} mg/day)`;
    }
    if (age !== null && age < 18) {
      verdict = "Skip / Caution";
      reasons.push(
        `At age ${age} (<18), keep caffeine minimal (<100 mg/day) to protect sleep and blood pressure.`
      );
    }
  } else if (entry.id === "vitd3") {
    if (region === "south_asian" || climate === "cold_dry") {
      verdict = "Recommended";
      reasons.push(
        region === "south_asian"
          ? "High deficiency prevalence in India/South Asia — 1000–2000 IU/day (or blood test) is strongly recommended."
          : "Low sunlight in colder/indoor climates makes Vitamin D3 high-value."
      );
    }
  } else if (entry.id === "electrolytes") {
    if (climate === "hot_humid") {
      verdict = "Recommended";
      reasons.push(
        "Hot & humid climate increases sweat sodium loss — electrolytes help prevent cramps and fatigue."
      );
    } else {
      verdict = "Conditional";
    }
  } else if (entry.id === "bcaa" && goals?.protein && goals.protein >= 100) {
    verdict = "Skip / Caution";
    reasons.push(
      `With a ${goals.protein}g/day protein target, whole protein or whey already supplies plenty of BCAAs.`
    );
  }

  const personalizedReason =
    reasons.length > 0 ? reasons.join(" ") : entry.verdictSummary;

  return {
    entry,
    verdict,
    personalizedDosage,
    personalizedReason,
  };
}
