import { NextRequest, NextResponse } from "next/server";
import type { MuscleGroup, SupplementTiming } from "@/types/tracker";
import {
  type ExerciseSuggestion,
  searchLocalExercises,
  searchLocalWorkoutTitles,
} from "@/lib/exercise-db";
import {
  checkScopedRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/agent-security";

export interface SupplementSuggestion {
  name: string;
  dosage: string;
  timing: SupplementTiming;
  notes?: string;
  source: "curated" | "mistral";
}

const LOCAL_SUPPLEMENTS: SupplementSuggestion[] = [
  { name: "Creatine Monohydrate", dosage: "5g", timing: "Post-Workout", notes: "Strength, power & recovery", source: "curated" },
  { name: "Whey Protein Isolate", dosage: "1 scoop (30g)", timing: "Post-Workout", notes: "Fast-digesting protein", source: "curated" },
  { name: "Whey Protein Concentrate", dosage: "1 scoop (30g)", timing: "Post-Workout", notes: "Daily protein boost", source: "curated" },
  { name: "Casein Protein", dosage: "1 scoop (30g)", timing: "Before Bed", notes: "Slow-release overnight protein", source: "curated" },
  { name: "Omega-3 Fish Oil", dosage: "2000 mg", timing: "With Meal", notes: "Joint, heart & brain health", source: "curated" },
  { name: "Vitamin D3 + K2", dosage: "2000 IU", timing: "Morning", notes: "Bone, immune & hormone support", source: "curated" },
  { name: "Magnesium Glycinate", dosage: "400 mg", timing: "Before Bed", notes: "Sleep quality & muscle relaxation", source: "curated" },
  { name: "Pre-Workout", dosage: "1 scoop", timing: "Pre-Workout", notes: "Energy, focus & pump", source: "curated" },
  { name: "Citrulline Malate", dosage: "6g", timing: "Pre-Workout", notes: "Blood flow & endurance", source: "curated" },
  { name: "Beta-Alanine", dosage: "3.2g", timing: "Pre-Workout", notes: "Muscular endurance", source: "curated" },
  { name: "Electrolytes", dosage: "1 serving", timing: "Pre-Workout", notes: "Hydration & cramp prevention", source: "curated" },
  { name: "Zinc Picolinate", dosage: "15-30 mg", timing: "With Meal", notes: "Immune & recovery support", source: "curated" },
  { name: "Ashwagandha KSM-66", dosage: "600 mg", timing: "Before Bed", notes: "Stress & recovery", source: "curated" },
  { name: "Multivitamin", dosage: "1 serving", timing: "Morning", notes: "Daily micronutrient coverage", source: "curated" },
  { name: "Caffeine", dosage: "200 mg", timing: "Pre-Workout", notes: "Alertness & training output", source: "curated" },
  { name: "L-Theanine", dosage: "200 mg", timing: "Morning", notes: "Calm focus with caffeine", source: "curated" },
  { name: "Collagen Peptides", dosage: "10g", timing: "Morning", notes: "Joint, tendon & skin support", source: "curated" },
  { name: "Melatonin", dosage: "1-3 mg", timing: "Before Bed", notes: "Sleep onset support", source: "curated" },
];

function searchLocalSupplements(query: string): SupplementSuggestion[] {
  const q = query.trim().toLowerCase();
  if (!q) return LOCAL_SUPPLEMENTS.slice(0, 6);
  const starts = LOCAL_SUPPLEMENTS.filter((s) => s.name.toLowerCase().startsWith(q));
  const includes = LOCAL_SUPPLEMENTS.filter(
    (s) => !s.name.toLowerCase().startsWith(q) && s.name.toLowerCase().includes(q)
  );
  return [...starts, ...includes].slice(0, 6);
}

const MUSCLE_GROUPS: MuscleGroup[] = [
  "Chest",
  "Back",
  "Legs",
  "Shoulders",
  "Arms",
  "Core",
  "Cardio",
];

function mapWgerCategory(catName: string | undefined): MuscleGroup {
  const c = (catName ?? "").toLowerCase();
  if (c.includes("chest")) return "Chest";
  if (c.includes("back")) return "Back";
  if (c.includes("leg") || c.includes("calf") || c.includes("calves")) return "Legs";
  if (c.includes("shoulder")) return "Shoulders";
  if (c.includes("arm")) return "Arms";
  if (c.includes("ab")) return "Core";
  if (c.includes("cardio")) return "Cardio";
  return "Chest";
}

async function fetchMistralSuggestions(
  query: string,
  mode: "exercise" | "workout" | "supplement"
): Promise<{
  items: ExerciseSuggestion[] | string[] | SupplementSuggestion[] | null;
  rateLimited: boolean;
}> {
  const mistralKey = process.env.MISTRAL_API_KEY;
  if (!mistralKey) return { items: null, rateLimited: false };

  try {
    const prompt =
      mode === "workout"
        ? `Suggest 5 clean, standardized gym workout split/session names matching "${query}". Return ONLY JSON: {"titles": ["..."]}.`
        : mode === "supplement"
        ? `Suggest 5 standardized gym/health supplement names matching "${query}". Return ONLY JSON: {"supplements": [{"name": "...", "dosage": "...", "timing": "Morning|Pre-Workout|Post-Workout|With Meal|Before Bed", "notes": "..."}]}.`
        : `Suggest 5 proper, standardized gym exercise names matching "${query}". Return ONLY JSON: {"exercises": [{"name": "...", "muscleGroup": "Chest|Back|Legs|Shoulders|Arms|Core|Cardio"}]}.`;

    const res = await fetch("https://api.mistral.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${mistralKey}`,
      },
      body: JSON.stringify({
        model: "mistral-small-latest",
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [{ role: "user", content: prompt }],
      }),
      signal: AbortSignal.timeout(4000),
    });

    if (res.status === 429) {
      return { items: null, rateLimited: true };
    }
    if (!res.ok) return { items: null, rateLimited: false };
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== "string") return { items: null, rateLimited: false };
    const parsed = JSON.parse(content);

    if (mode === "workout" && Array.isArray(parsed?.titles)) {
      return {
        items: parsed.titles
          .filter((t: unknown): t is string => typeof t === "string" && t.trim().length > 0)
          .slice(0, 5),
        rateLimited: false,
      };
    }

    if (mode === "supplement" && Array.isArray(parsed?.supplements)) {
      const validTimings: SupplementTiming[] = [
        "Morning",
        "Pre-Workout",
        "Post-Workout",
        "With Meal",
        "Before Bed",
      ];
      return {
        items: parsed.supplements
          .map((s: { name?: unknown; dosage?: unknown; timing?: unknown; notes?: unknown }) => {
            const nm = typeof s?.name === "string" ? s.name.trim() : "";
            if (!nm) return null;
            const timing = validTimings.includes(s?.timing as SupplementTiming)
              ? (s.timing as SupplementTiming)
              : "Morning";
            return {
              name: nm,
              dosage: typeof s?.dosage === "string" ? s.dosage.trim() : "",
              timing,
              notes: typeof s?.notes === "string" ? s.notes.trim() : undefined,
              source: "mistral" as const,
            };
          })
          .filter((x: SupplementSuggestion | null): x is SupplementSuggestion => x !== null)
          .slice(0, 5),
        rateLimited: false,
      };
    }

    if (mode === "exercise" && Array.isArray(parsed?.exercises)) {
      return {
        items: parsed.exercises
          .map((e: { name?: unknown; muscleGroup?: unknown }) => {
            const nm = typeof e?.name === "string" ? e.name.trim() : "";
            if (!nm) return null;
            const mg = MUSCLE_GROUPS.includes(e?.muscleGroup as MuscleGroup)
              ? (e.muscleGroup as MuscleGroup)
              : "Chest";
            return { name: nm, muscleGroup: mg, source: "mistral" as const };
          })
          .filter((x: ExerciseSuggestion | null): x is ExerciseSuggestion => x !== null)
          .slice(0, 5),
        rateLimited: false,
      };
    }
  } catch {
    return { items: null, rateLimited: false };
  }
  return { items: null, rateLimited: false };
}

export async function GET(request: NextRequest) {
  const rate = checkScopedRateLimit("exercise-suggest", getClientIp(request), 40, 60_000);
  if (!rate.allowed) {
    return rateLimitResponse(rate.retryAfterSec, "search suggestions");
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";
  const rawMode = searchParams.get("mode");
  const mode: "exercise" | "workout" | "supplement" =
    rawMode === "workout"
      ? "workout"
      : rawMode === "supplement"
      ? "supplement"
      : "exercise";

  if (mode === "supplement") {
    const localSups = searchLocalSupplements(query);
    if (query.length < 2) {
      return NextResponse.json({ supplements: localSups });
    }
    const ai = await fetchMistralSuggestions(query, "supplement");
    if (ai.rateLimited) {
      return rateLimitResponse(15, "AI supplement suggestions");
    }
    const aiList = (ai.items as SupplementSuggestion[] | null) ?? [];
    const seen = new Set<string>();
    const merged: SupplementSuggestion[] = [];
    for (const item of [...aiList, ...localSups]) {
      const k = item.name.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      merged.push(item);
      if (merged.length >= 6) break;
    }
    return NextResponse.json({ supplements: merged });
  }

  if (mode === "workout") {
    const localTitles = searchLocalWorkoutTitles(query);
    const ai =
      query.length >= 2
        ? await fetchMistralSuggestions(query, "workout")
        : { items: null, rateLimited: false };

    if (ai.rateLimited) {
      return rateLimitResponse(15, "AI workout title suggestions");
    }

    const mistralTitles = (ai.items as string[] | null) ?? [];
    const merged = Array.from(
      new Set([...mistralTitles, ...localTitles])
    ).slice(0, 6);

    return NextResponse.json({ titles: merged });
  }

  if (query.length < 1) {
    return NextResponse.json({ exercises: [] });
  }

  const localExercises = searchLocalExercises(query);

  // Query Mistral (if MISTRAL_API_KEY is set) and free Wger Exercise API in parallel
  const [mistralRes, wgerResults] = await Promise.all([
    query.length >= 2
      ? fetchMistralSuggestions(query, "exercise")
      : Promise.resolve({ items: null, rateLimited: false }),
    query.length >= 2
      ? (async (): Promise<ExerciseSuggestion[]> => {
          try {
            const res = await fetch(
              `https://wger.de/api/v2/exercise/search/?term=${encodeURIComponent(
                query
              )}&language=2`,
              { signal: AbortSignal.timeout(3000) }
            );
            if (!res.ok) return [];
            const data = await res.json();
            const list = Array.isArray(data?.suggestions) ? data.suggestions : [];
            return list
              .slice(0, 6)
              .map(
                (item: {
                  value?: string;
                  data?: { category?: string };
                }) => ({
                  name: (item.value ?? "").trim(),
                  muscleGroup: mapWgerCategory(item.data?.category),
                  source: "wger" as const,
                })
              )
              .filter((x: ExerciseSuggestion) => x.name.length > 0);
          } catch {
            return [];
          }
        })()
      : Promise.resolve([]),
  ]);

  if (mistralRes.rateLimited) {
    return rateLimitResponse(15, "AI exercise suggestions");
  }

  const mistralResults = (mistralRes.items as ExerciseSuggestion[] | null) ?? [];

  // Deduplicate by lowercase name, prioritizing Mistral -> Curated -> Wger
  const seen = new Set<string>();
  const combined: ExerciseSuggestion[] = [];
  for (const item of [
    ...mistralResults,
    ...localExercises,
    ...wgerResults,
  ]) {
    const key = item.name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    combined.push(item);
    if (combined.length >= 8) break;
  }

  return NextResponse.json({ exercises: combined });
}
