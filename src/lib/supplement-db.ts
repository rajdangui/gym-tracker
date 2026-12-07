import type { SupplementTiming } from "@/types/tracker";
import { scoreSearchMatch } from "@/lib/search-seo";

export interface SupplementSuggestion {
  name: string;
  dosage: string;
  timing: SupplementTiming;
  notes?: string;
  aliases?: string[];
  source: "curated" | "mistral";
}

export const LOCAL_SUPPLEMENTS: SupplementSuggestion[] = [
  {
    name: "Creatine Monohydrate",
    dosage: "5g",
    timing: "Post-Workout",
    notes: "Strength, power & recovery",
    aliases: ["creatine", "creatin", "micronized creatine", "creapure", "cr"],
    source: "curated",
  },
  {
    name: "Whey Protein Isolate",
    dosage: "1 scoop (30g)",
    timing: "Post-Workout",
    notes: "Fast-digesting protein",
    aliases: ["whey", "isolate", "protein powder", "iso", "protien"],
    source: "curated",
  },
  {
    name: "Whey Protein Concentrate",
    dosage: "1 scoop (30g)",
    timing: "Post-Workout",
    notes: "Daily protein boost",
    aliases: ["whey", "concentrate", "protein shake", "protein"],
    source: "curated",
  },
  {
    name: "Casein Protein",
    dosage: "1 scoop (30g)",
    timing: "Before Bed",
    notes: "Slow-release overnight protein",
    aliases: ["casein", "micellar casein", "night protein"],
    source: "curated",
  },
  {
    name: "Plant / Vegan Protein",
    dosage: "1 scoop (30g)",
    timing: "Post-Workout",
    notes: "Pea & rice dairy-free protein",
    aliases: ["vegan protein", "pea protein", "plant protein"],
    source: "curated",
  },
  {
    name: "Mass Gainer",
    dosage: "2 scoops (100g)",
    timing: "Post-Workout",
    notes: "High-calorie weight gain shake",
    aliases: ["gainer", "weight gainer", "serious mass", "bulking shake"],
    source: "curated",
  },
  {
    name: "Omega-3 Fish Oil",
    dosage: "2000 mg",
    timing: "With Meal",
    notes: "Joint, heart & brain health",
    aliases: ["fish oil", "omega 3", "epa", "dha", "cod liver oil"],
    source: "curated",
  },
  {
    name: "Vitamin D3 + K2",
    dosage: "2000 IU",
    timing: "Morning",
    notes: "Bone, immune & hormone support",
    aliases: ["vitamin d", "vit d3", "d3", "k2", "cholecalciferol"],
    source: "curated",
  },
  {
    name: "Magnesium Glycinate",
    dosage: "400 mg",
    timing: "Before Bed",
    notes: "Sleep quality & muscle relaxation",
    aliases: ["magnesium", "mag", "glycinate", "bisglycinate", "sleep"],
    source: "curated",
  },
  {
    name: "Pre-Workout",
    dosage: "1 scoop",
    timing: "Pre-Workout",
    notes: "Energy, focus & pump",
    aliases: ["pre", "pwo", "preworkout", "c4", "energy"],
    source: "curated",
  },
  {
    name: "Citrulline Malate",
    dosage: "6g",
    timing: "Pre-Workout",
    notes: "Blood flow, nitric oxide & pump",
    aliases: ["l-citrulline", "citrulline", "pump", "nitric oxide"],
    source: "curated",
  },
  {
    name: "Beta-Alanine",
    dosage: "3.2g",
    timing: "Pre-Workout",
    notes: "Muscular endurance & tingles",
    aliases: ["beta alanine", "endurance", "carnosyn"],
    source: "curated",
  },
  {
    name: "Electrolytes",
    dosage: "1 serving",
    timing: "Pre-Workout",
    notes: "Hydration & cramp prevention",
    aliases: ["ors", "hydration", "sodium", "potassium", "lmnt", "electral"],
    source: "curated",
  },
  {
    name: "Zinc Picolinate",
    dosage: "15-30 mg",
    timing: "With Meal",
    notes: "Immune & recovery support",
    aliases: ["zinc", "zn", "zma"],
    source: "curated",
  },
  {
    name: "ZMA (Zinc + Magnesium + B6)",
    dosage: "1 serving",
    timing: "Before Bed",
    notes: "Overnight recovery & sleep",
    aliases: ["zma", "zinc magnesium"],
    source: "curated",
  },
  {
    name: "Ashwagandha KSM-66",
    dosage: "600 mg",
    timing: "Before Bed",
    notes: "Stress, cortisol & recovery",
    aliases: ["ashwagandha", "ksm66", "ksm-66", "cortisol"],
    source: "curated",
  },
  {
    name: "Daily Multivitamin",
    dosage: "1 serving",
    timing: "Morning",
    notes: "Daily micronutrient coverage",
    aliases: ["multivitamin", "multi", "vitamins", "mb vite"],
    source: "curated",
  },
  {
    name: "Caffeine",
    dosage: "200 mg",
    timing: "Pre-Workout",
    notes: "Alertness & training output",
    aliases: ["caffeine pill", "coffee", "stimulant"],
    source: "curated",
  },
  {
    name: "L-Theanine",
    dosage: "200 mg",
    timing: "Morning",
    notes: "Calm focus with caffeine",
    aliases: ["theanine", "focus"],
    source: "curated",
  },
  {
    name: "Collagen Peptides",
    dosage: "10g",
    timing: "Morning",
    notes: "Joint, tendon & skin support",
    aliases: ["collagen", "tendon", "joint"],
    source: "curated",
  },
  {
    name: "L-Carnitine",
    dosage: "2000 mg",
    timing: "Pre-Workout",
    notes: "Fat metabolism & endurance",
    aliases: ["carnitine", "l carnitine", "alcar"],
    source: "curated",
  },
  {
    name: "EAA / BCAA Amino Acids",
    dosage: "1 scoop (10g)",
    timing: "Pre-Workout",
    notes: "Intra-workout amino support",
    aliases: ["eaa", "bcaa", "amino acids", "xtend"],
    source: "curated",
  },
  {
    name: "L-Glutamine",
    dosage: "5g",
    timing: "Post-Workout",
    notes: "Gut health & recovery",
    aliases: ["glutamine", "gut"],
    source: "curated",
  },
  {
    name: "Vitamin B-Complex",
    dosage: "1 tablet",
    timing: "Morning",
    notes: "Energy metabolism & nervous system",
    aliases: ["b12", "vitamin b", "b complex", "b-complex"],
    source: "curated",
  },
  {
    name: "Vitamin C",
    dosage: "500-1000 mg",
    timing: "Morning",
    notes: "Immune & antioxidant support",
    aliases: ["vit c", "ascorbic acid", "limcee"],
    source: "curated",
  },
  {
    name: "Probiotics",
    dosage: "1 capsule",
    timing: "Morning",
    notes: "Digestion & gut microbiome",
    aliases: ["probiotic", "gut health", "digestion"],
    source: "curated",
  },
  {
    name: "Melatonin",
    dosage: "1-3 mg",
    timing: "Before Bed",
    notes: "Sleep onset support",
    aliases: ["melatonin", "sleep aid"],
    source: "curated",
  },
];

export function searchLocalSupplements(query: string): SupplementSuggestion[] {
  const q = query.trim();
  if (!q) return LOCAL_SUPPLEMENTS.slice(0, 8);

  const scored: Array<{ score: number; item: SupplementSuggestion }> = [];
  for (const s of LOCAL_SUPPLEMENTS) {
    const score = scoreSearchMatch(q, {
      name: s.name,
      aliases: s.aliases,
      extraText: `${s.notes ?? ""} ${s.timing}`,
    });
    if (score > 0) {
      scored.push({ score, item: s });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map((x) => x.item);
}
