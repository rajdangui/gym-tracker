import type {
  ActivityLevel,
  BiologicalSex,
  ClimateType,
  FitnessGoalType,
  UserRegion,
} from "@/types/tracker";

export const REGION_PROFILES: Record<
  UserRegion,
  {
    label: string;
    bmiStandard: string;
    useAsiaPacificBmi: boolean;
    defaultClimate: ClimateType;
    geneticsNote: string;
    nutritionNote: string;
    qolNote: string;
  }
> = {
  south_asian: {
    label: "India / South Asia",
    bmiStandard: "WHO Asia-Pacific / ICMR (Normal 18.5–22.9)",
    useAsiaPacificBmi: true,
    defaultClimate: "hot_humid",
    geneticsNote:
      "South Asian genetics tend toward higher visceral fat at lower body weight; waist-to-height ratio & resistance training matter more than scale weight alone.",
    nutritionNote:
      "Traditional carb-heavy meals (rice, roti) often need intentional protein pairing (paneer, whey, eggs, chicken, dal + soy) and B12 / Vitamin D3 checks.",
    qolNote:
      "Hot/humid weather, air quality, and commute stress increase hydration needs (+400–600 ml/day) and make indoor/morning training + sleep recovery key.",
  },
  north_america: {
    label: "USA / North America",
    bmiStandard: "WHO Global (Normal 18.5–24.9)",
    useAsiaPacificBmi: false,
    defaultClimate: "temperate",
    geneticsNote:
      "Standard WHO BMI cutoffs (18.5–24.9) apply; track waist circumference alongside BMI to distinguish lean muscle mass from fat.",
    nutritionNote:
      "Watch hidden added sugars, liquid calories, and restaurant portion sizes; prioritize whole-food fiber (25–38g/day) and omega-3 intake.",
    qolNote:
      "Car-centric routines can lower daily NEAT — aim for an 8,000–10,000 step target and supplement Vitamin D3 during low-sunlight winters.",
  },
  europe: {
    label: "Europe / UK",
    bmiStandard: "WHO Global (Normal 18.5–24.9)",
    useAsiaPacificBmi: false,
    defaultClimate: "temperate",
    geneticsNote:
      "Standard WHO BMI cutoffs (18.5–24.9) apply; combine BMI with U.S. Navy Body Fat % for athletes.",
    nutritionNote:
      "Mediterranean/whole-food patterns work well; ensure adequate protein (1.6–2.0 g/kg) when cutting.",
    qolNote:
      "Seasonal daylight drops in autumn/winter affect energy & sleep — prioritize Vitamin D3 and consistent sleep timing.",
  },
  east_asia: {
    label: "East / Southeast Asia",
    bmiStandard: "WHO Asia-Pacific (Normal 18.5–22.9)",
    useAsiaPacificBmi: true,
    defaultClimate: "hot_humid",
    geneticsNote:
      "WHO Asia-Pacific cutoffs (Normal 18.5–22.9) better reflect metabolic risk across East & Southeast Asian populations.",
    nutritionNote:
      "Balance rice/noodle staples with lean protein and watch sodium in sauces/broths.",
    qolNote:
      "High humidity in summer/tropical zones increases sweat electrolyte loss; add electrolytes around intense sessions.",
  },
  other: {
    label: "Other / Global",
    bmiStandard: "WHO Global (Normal 18.5–24.9)",
    useAsiaPacificBmi: false,
    defaultClimate: "temperate",
    geneticsNote:
      "Uses standard WHO BMI guidelines; pair with waist and body fat % for personalized tracking.",
    nutritionNote:
      "Aim for 1.6–2.2 g/kg protein for muscle retention and 25–35g daily fiber.",
    qolNote:
      "Adjust daily water intake and sleep targets based on local climate and work schedule.",
  },
};

export const CLIMATE_PROFILES: Record<
  ClimateType,
  { label: string; waterBonusMl: number; tip: string }
> = {
  hot_humid: {
    label: "Hot & Humid",
    waterBonusMl: 500,
    tip: "+500 ml/day extra hydration & electrolytes recommended for sweat loss.",
  },
  temperate: {
    label: "Temperate / Mild",
    waterBonusMl: 0,
    tip: "Standard baseline hydration (~35 ml/kg body weight + workout sweat).",
  },
  cold_dry: {
    label: "Cold / Dry / AC",
    waterBonusMl: 200,
    tip: "Cold/dry air & indoor heating increase respiratory fluid loss (+200 ml/day); keep Vitamin D3 topped up.",
  },
};

export const ACTIVITY_MULTIPLIERS: Record<
  ActivityLevel,
  { label: string; factor: number; desc: string }
> = {
  sedentary: {
    label: "Sedentary",
    factor: 1.2,
    desc: "Desk job, little or no exercise",
  },
  light: {
    label: "Lightly Active",
    factor: 1.375,
    desc: "Light exercise 1–3 days/week",
  },
  moderate: {
    label: "Moderately Active",
    factor: 1.55,
    desc: "Moderate training 3–5 days/week",
  },
  active: {
    label: "Very Active",
    factor: 1.725,
    desc: "Hard training 6–7 days/week",
  },
  very_active: {
    label: "Athlete",
    factor: 1.9,
    desc: "Twice-daily training or physical job",
  },
};

/**
 * U.S. Navy Body Fat Percentage Formula (Hodgdon & Beckett, 1984)
 * Measurements in centimeters.
 */
export function calculateNavyBodyFat(params: {
  sex: BiologicalSex;
  heightCm: number;
  neckCm: number;
  waistCm: number;
  hipCm?: number;
  weightKg?: number;
}): {
  bodyFatPct: number;
  category: string;
  fatMassKg: number | null;
  leanMassKg: number | null;
} | null {
  const { sex, heightCm, neckCm, waistCm, hipCm, weightKg } = params;
  if (heightCm <= 0 || neckCm <= 0 || waistCm <= 0) return null;

  let bodyFatPct = 0;

  if (sex === "male") {
    const diff = waistCm - neckCm;
    if (diff <= 0) return null;
    bodyFatPct =
      495 /
        (1.0324 -
          0.19077 * Math.log10(diff) +
          0.15456 * Math.log10(heightCm)) -
      450;
  } else {
    if (!hipCm || hipCm <= 0) return null;
    const sum = waistCm + hipCm - neckCm;
    if (sum <= 0) return null;
    bodyFatPct =
      495 /
        (1.29579 -
          0.35004 * Math.log10(sum) +
          0.221 * Math.log10(heightCm)) -
      450;
  }

  if (!Number.isFinite(bodyFatPct) || bodyFatPct < 2 || bodyFatPct > 65) {
    return null;
  }

  const rounded = Math.round(bodyFatPct * 10) / 10;

  // American Council on Exercise (ACE) Body Fat Categories
  let category = "Average";
  if (sex === "male") {
    if (rounded < 6) category = "Essential Fat";
    else if (rounded < 14) category = "Athletes";
    else if (rounded < 18) category = "Fitness";
    else if (rounded < 25) category = "Average";
    else category = "Obese";
  } else {
    if (rounded < 14) category = "Essential Fat";
    else if (rounded < 21) category = "Athletes";
    else if (rounded < 25) category = "Fitness";
    else if (rounded < 32) category = "Average";
    else category = "Obese";
  }

  const fatMassKg =
    weightKg && weightKg > 0
      ? Math.round(weightKg * (rounded / 100) * 10) / 10
      : null;
  const leanMassKg =
    weightKg && weightKg > 0 && fatMassKg !== null
      ? Math.round((weightKg - fatMassKg) * 10) / 10
      : null;

  return { bodyFatPct: rounded, category, fatMassKg, leanMassKg };
}

/**
 * Mifflin-St Jeor Equation (1990) — Academy of Nutrition and Dietetics standard
 */
export function calculateMifflinStJeor(params: {
  sex: BiologicalSex;
  weightKg: number;
  heightCm: number;
  age: number;
  activityLevel: ActivityLevel;
  goal: FitnessGoalType;
}): {
  bmr: number;
  tdee: number;
  targetCalories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  waterMl: number;
} | null {
  const { sex, weightKg, heightCm, age, activityLevel, goal } = params;
  if (weightKg <= 0 || heightCm <= 0 || age <= 0) return null;

  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  const bmr = Math.round(sex === "male" ? base + 5 : base - 161);
  const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel].factor);

  const delta = goal === "lose" ? -450 : goal === "gain" ? 300 : 0;
  const targetCalories = Math.max(1200, tdee + delta);

  // Evidence-based sports nutrition macro split:
  // Protein: 2.0g/kg (lose/gain) or 1.8g/kg (maintain)
  // Fat: 25% of target calories
  // Carbs: remaining calories
  const proteinG = Math.round(weightKg * (goal === "maintain" ? 1.8 : 2.0));
  const fatG = Math.round((targetCalories * 0.25) / 9);
  const remainingCals = Math.max(0, targetCalories - proteinG * 4 - fatG * 9);
  const carbsG = Math.round(remainingCals / 4);

  // National Academies / EFSA baseline: 35ml/kg + activity bonus
  const activityBonus =
    activityLevel === "active" || activityLevel === "very_active"
      ? 500
      : activityLevel === "moderate"
      ? 300
      : 0;
  const waterMl = Math.round((weightKg * 35 + activityBonus) / 100) * 100;

  return {
    bmr,
    tdee,
    targetCalories,
    proteinG,
    carbsG,
    fatG,
    waterMl,
  };
}

/**
 * WHO / Asia-Pacific Body Mass Index (BMI)
 */
export function calculateBMI(
  weightKg: number,
  heightCm: number,
  region?: UserRegion | null
): {
  bmi: number;
  category: string;
  healthyMinKg: number;
  healthyMaxKg: number;
  standardLabel: string;
} | null {
  if (weightKg <= 0 || heightCm <= 0) return null;
  const heightM = heightCm / 100;
  const bmi = Math.round((weightKg / (heightM * heightM)) * 10) / 10;

  const asiaPacific = region ? REGION_PROFILES[region]?.useAsiaPacificBmi : false;
  const normalMax = asiaPacific ? 23 : 25;
  const overweightMax = asiaPacific ? 25 : 30;
  const healthyMaxBmi = asiaPacific ? 22.9 : 24.9;

  let category = "Normal";
  if (bmi < 18.5) category = "Underweight";
  else if (bmi < normalMax) category = "Normal";
  else if (bmi < overweightMax) category = "Overweight";
  else category = "Obese";

  return {
    bmi,
    category,
    healthyMinKg: Math.round(18.5 * heightM * heightM * 10) / 10,
    healthyMaxKg: Math.round(healthyMaxBmi * heightM * heightM * 10) / 10,
    standardLabel: asiaPacific
      ? "WHO Asia-Pacific / ICMR (18.5–22.9)"
      : "WHO Global (18.5–24.9)",
  };
}

/**
 * 1-Rep Max (1RM) — Epley (1985) & Brzycki (1993)
 */
export function calculateOneRepMax(weight: number, reps: number): {
  epley: number;
  brzycki: number;
  average: number;
  percentages: Array<{ pct: number; weight: number }>;
} | null {
  if (weight <= 0 || reps < 1 || reps > 30) return null;
  if (reps === 1) {
    return {
      epley: weight,
      brzycki: weight,
      average: weight,
      percentages: [95, 90, 85, 80, 75, 70].map((pct) => ({
        pct,
        weight: Math.round(weight * (pct / 100) * 2) / 2,
      })),
    };
  }

  const epley = Math.round(weight * (1 + reps / 30) * 10) / 10;
  const brzycki = Math.round(weight * (36 / (37 - reps)) * 10) / 10;
  const average = Math.round(((epley + brzycki) / 2) * 10) / 10;

  return {
    epley,
    brzycki,
    average,
    percentages: [95, 90, 85, 80, 75, 70].map((pct) => ({
      pct,
      weight: Math.round(average * (pct / 100) * 2) / 2,
    })),
  };
}
