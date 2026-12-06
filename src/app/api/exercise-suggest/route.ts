import { NextRequest, NextResponse } from "next/server";
import type { MuscleGroup } from "@/types/tracker";
import {
  type ExerciseSuggestion,
  searchLocalExercises,
  searchLocalWorkoutTitles,
} from "@/lib/exercise-db";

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
  mode: "exercise" | "workout"
): Promise<ExerciseSuggestion[] | string[] | null> {
  const mistralKey = process.env.MISTRAL_API_KEY;
  if (!mistralKey) return null;

  try {
    const prompt =
      mode === "workout"
        ? `Suggest 5 clean, standardized gym workout split/session names matching "${query}". Return ONLY JSON: {"titles": ["..."]}.`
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

    if (!res.ok) return null;
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== "string") return null;
    const parsed = JSON.parse(content);

    if (mode === "workout" && Array.isArray(parsed?.titles)) {
      return parsed.titles
        .filter((t: unknown): t is string => typeof t === "string" && t.trim().length > 0)
        .slice(0, 5);
    }

    if (mode === "exercise" && Array.isArray(parsed?.exercises)) {
      return parsed.exercises
        .map((e: { name?: unknown; muscleGroup?: unknown }) => {
          const nm = typeof e?.name === "string" ? e.name.trim() : "";
          if (!nm) return null;
          const mg = MUSCLE_GROUPS.includes(e?.muscleGroup as MuscleGroup)
            ? (e.muscleGroup as MuscleGroup)
            : "Chest";
          return { name: nm, muscleGroup: mg, source: "mistral" as const };
        })
        .filter((x: ExerciseSuggestion | null): x is ExerciseSuggestion => x !== null)
        .slice(0, 5);
    }
  } catch {
    return null;
  }
  return null;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";
  const mode = searchParams.get("mode") === "workout" ? "workout" : "exercise";

  if (mode === "workout") {
    const localTitles = searchLocalWorkoutTitles(query);
    const mistralTitles =
      query.length >= 2
        ? ((await fetchMistralSuggestions(query, "workout")) as string[] | null)
        : null;

    const merged = Array.from(
      new Set([...(mistralTitles ?? []), ...localTitles])
    ).slice(0, 6);

    return NextResponse.json({ titles: merged });
  }

  if (query.length < 1) {
    return NextResponse.json({ exercises: [] });
  }

  const localExercises = searchLocalExercises(query);

  // Query Mistral (if MISTRAL_API_KEY is set) and free Wger Exercise API in parallel
  const [mistralResults, wgerResults] = await Promise.all([
    query.length >= 2
      ? (fetchMistralSuggestions(query, "exercise") as Promise<
          ExerciseSuggestion[] | null
        >)
      : Promise.resolve(null),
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

  // Deduplicate by lowercase name, prioritizing Mistral -> Curated -> Wger
  const seen = new Set<string>();
  const combined: ExerciseSuggestion[] = [];
  for (const item of [
    ...(mistralResults ?? []),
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
