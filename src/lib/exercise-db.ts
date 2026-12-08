import type { MuscleGroup } from "@/types/tracker";
import { scoreSearchMatch } from "@/lib/search-seo";

export interface ExerciseSuggestion {
  name: string;
  muscleGroup: MuscleGroup;
  source: "curated" | "wger" | "mistral";
}

interface CuratedExercise {
  name: string;
  muscleGroup: MuscleGroup;
  aliases?: string[];
}

export const CURATED_EXERCISES: CuratedExercise[] = [
  // Chest
  { name: "Barbell Bench Press", muscleGroup: "Chest", aliases: ["bench", "flat bench", "bp"] },
  { name: "Incline Barbell Bench Press", muscleGroup: "Chest", aliases: ["incline bench"] },
  { name: "Incline Dumbbell Press", muscleGroup: "Chest", aliases: ["incline db", "incline press"] },
  { name: "Flat Dumbbell Bench Press", muscleGroup: "Chest", aliases: ["db bench", "dumbbell press"] },
  { name: "Cable Chest Fly", muscleGroup: "Chest", aliases: ["cable fly", "chest fly", "pec fly"] },
  { name: "Pec Deck Machine Fly", muscleGroup: "Chest", aliases: ["pec deck", "butterfly"] },
  { name: "Chest Dips (Weighted)", muscleGroup: "Chest", aliases: ["dips", "weighted dips"] },
  { name: "Push-Ups", muscleGroup: "Chest", aliases: ["pushup", "push ups"] },
  { name: "Decline Barbell Bench Press", muscleGroup: "Chest", aliases: ["decline bench"] },

  // Back
  { name: "Pull-Ups", muscleGroup: "Back", aliases: ["pullup", "pull ups", "chin up"] },
  { name: "Lat Pulldown (Wide Grip)", muscleGroup: "Back", aliases: ["lat pulldown", "pulldown", "lats"] },
  { name: "Barbell Bent-Over Row", muscleGroup: "Back", aliases: ["barbell row", "bent over row", "row"] },
  { name: "Seated Cable Row", muscleGroup: "Back", aliases: ["cable row", "seated row"] },
  { name: "Single-Arm Dumbbell Row", muscleGroup: "Back", aliases: ["db row", "one arm row"] },
  { name: "Conventional Deadlift", muscleGroup: "Back", aliases: ["deadlift", "dl"] },
  { name: "T-Bar Row", muscleGroup: "Back", aliases: ["tbar", "t bar"] },
  { name: "Straight-Arm Cable Pulldown", muscleGroup: "Back", aliases: ["straight arm pulldown"] },
  { name: "Chest-Supported Machine Row", muscleGroup: "Back", aliases: ["machine row"] },

  // Legs
  { name: "Barbell Back Squat", muscleGroup: "Legs", aliases: ["squat", "squats", "back squat"] },
  { name: "Barbell Front Squat", muscleGroup: "Legs", aliases: ["front squat"] },
  { name: "Romanian Deadlift (RDL)", muscleGroup: "Legs", aliases: ["rdl", "romanian deadlift", "hamstring"] },
  { name: "Leg Press (45-Degree)", muscleGroup: "Legs", aliases: ["leg press"] },
  { name: "Bulgarian Split Squat", muscleGroup: "Legs", aliases: ["split squat", "bss", "bulgarian"] },
  { name: "Walking Dumbbell Lunges", muscleGroup: "Legs", aliases: ["lunges", "walking lunges"] },
  { name: "Leg Extension Machine", muscleGroup: "Legs", aliases: ["leg extension", "quad extension"] },
  { name: "Seated Leg Curl", muscleGroup: "Legs", aliases: ["leg curl", "hamstring curl"] },
  { name: "Lying Leg Curl", muscleGroup: "Legs", aliases: ["lying curl"] },
  { name: "Barbell Hip Thrust", muscleGroup: "Legs", aliases: ["hip thrust", "glutes"] },
  { name: "Goblet Squat", muscleGroup: "Legs", aliases: ["goblet"] },
  { name: "Standing Calf Raises", muscleGroup: "Legs", aliases: ["calf raise", "calves"] },
  { name: "Seated Calf Raises", muscleGroup: "Legs", aliases: ["seated calf"] },
  { name: "Hack Squat Machine", muscleGroup: "Legs", aliases: ["hack squat"] },

  // Shoulders
  { name: "Overhead Barbell Press (OHP)", muscleGroup: "Shoulders", aliases: ["ohp", "overhead press", "military press"] },
  { name: "Seated Dumbbell Shoulder Press", muscleGroup: "Shoulders", aliases: ["shoulder press", "db shoulder"] },
  { name: "Dumbbell Lateral Raises", muscleGroup: "Shoulders", aliases: ["lateral raise", "side raise", "lat raise"] },
  { name: "Standing Lateral Raise Machine", muscleGroup: "Shoulders", aliases: ["lateral raise machine", "standing lateral raise", "shoulder lateral machine", "machine side raise"] },
  { name: "Cable Lateral Raises", muscleGroup: "Shoulders", aliases: ["cable lateral"] },
  { name: "Cable Face Pulls", muscleGroup: "Shoulders", aliases: ["face pull", "rear delt"] },
  { name: "Reverse Pec Deck (Rear Delt Fly)", muscleGroup: "Shoulders", aliases: ["rear delt fly", "reverse fly"] },
  { name: "Arnold Dumbbell Press", muscleGroup: "Shoulders", aliases: ["arnold press"] },
  { name: "Barbell Upright Row", muscleGroup: "Shoulders", aliases: ["upright row"] },
  { name: "Barbell Shrugs", muscleGroup: "Shoulders", aliases: ["shrugs", "traps"] },

  // Arms
  { name: "Barbell Bicep Curl", muscleGroup: "Arms", aliases: ["bicep curl", "barbell curl", "curl"] },
  { name: "Incline Dumbbell Curl", muscleGroup: "Arms", aliases: ["incline curl"] },
  { name: "Dumbbell Hammer Curl", muscleGroup: "Arms", aliases: ["hammer curl", "hammer"] },
  { name: "EZ-Bar Preacher Curl", muscleGroup: "Arms", aliases: ["preacher curl", "ez bar"] },
  { name: "Cable Rope Tricep Pushdown", muscleGroup: "Arms", aliases: ["tricep pushdown", "pushdown", "rope pushdown"] },
  { name: "Overhead Cable Tricep Extension", muscleGroup: "Arms", aliases: ["tricep extension", "overhead tricep"] },
  { name: "EZ-Bar Skull Crushers", muscleGroup: "Arms", aliases: ["skull crusher", "skullcrusher"] },
  { name: "Close-Grip Barbell Bench Press", muscleGroup: "Arms", aliases: ["close grip bench"] },
  { name: "Concentration Dumbbell Curl", muscleGroup: "Arms", aliases: ["concentration curl"] },

  // Core
  { name: "Hanging Leg Raises", muscleGroup: "Core", aliases: ["leg raise", "hanging leg", "abs"] },
  { name: "Cable Woodchoppers", muscleGroup: "Core", aliases: ["woodchopper", "obliques"] },
  { name: "Weighted Cable Crunch", muscleGroup: "Core", aliases: ["cable crunch", "crunch"] },
  { name: "Ab Wheel Rollouts", muscleGroup: "Core", aliases: ["ab wheel", "rollout"] },
  { name: "Plank Hold", muscleGroup: "Core", aliases: ["plank"] },
  { name: "Russian Twists", muscleGroup: "Core", aliases: ["russian twist"] },

  // Cardio
  { name: "Incline Treadmill Walk", muscleGroup: "Cardio", aliases: ["treadmill", "incline walk", "walk"] },
  { name: "StairMaster / StepMill", muscleGroup: "Cardio", aliases: ["stairmaster", "stairs"] },
  { name: "Rowing Machine (Ergometer)", muscleGroup: "Cardio", aliases: ["rowing machine", "erg"] },
  { name: "Stationary Cycling / Spin", muscleGroup: "Cardio", aliases: ["cycling", "bike", "spin"] },
  { name: "Jump Rope / Skipping", muscleGroup: "Cardio", aliases: ["jump rope", "skipping"] },
  { name: "HIIT Treadmill Sprints", muscleGroup: "Cardio", aliases: ["hiit", "sprints", "running"] },
];

export const WORKOUT_TITLE_SUGGESTIONS: string[] = [
  "Push Day (Chest, Shoulders & Triceps)",
  "Pull Day (Back, Rear Delts & Biceps)",
  "Leg Day (Quads, Hamstrings & Calves)",
  "Upper Body Strength & Hypertrophy",
  "Lower Body Power & Glutes",
  "Full Body Express",
  "Chest & Triceps",
  "Back & Biceps",
  "Shoulders & Arms",
  "Core & Conditioning",
  "HIIT Cardio & Abs",
];

export function searchLocalExercises(
  query: string,
  preferredMuscle?: MuscleGroup
): ExerciseSuggestion[] {
  const q = query.trim();
  if (!q) {
    const pool = preferredMuscle
      ? CURATED_EXERCISES.filter((ex) => ex.muscleGroup === preferredMuscle)
      : CURATED_EXERCISES;
    return (pool.length > 0 ? pool : CURATED_EXERCISES)
      .slice(0, 8)
      .map((ex) => ({
        name: ex.name,
        muscleGroup: ex.muscleGroup,
        source: "curated",
      }));
  }

  const scored: Array<{ score: number; item: ExerciseSuggestion }> = [];
  for (const ex of CURATED_EXERCISES) {
    const score = scoreSearchMatch(q, {
      name: ex.name,
      aliases: ex.aliases,
      extraText: ex.muscleGroup,
    });

    if (score > 0) {
      scored.push({
        score,
        item: { name: ex.name, muscleGroup: ex.muscleGroup, source: "curated" },
      });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map((s) => s.item);
}

export function searchLocalWorkoutTitles(query: string): string[] {
  const q = query.trim();
  if (!q) return WORKOUT_TITLE_SUGGESTIONS.slice(0, 6);
  return WORKOUT_TITLE_SUGGESTIONS.map((t) => ({
    title: t,
    score: scoreSearchMatch(q, { name: t }),
  }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((x) => x.title);
}
