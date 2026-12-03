import type {
  DayLog,
  FoodPreset,
  MuscleGroup,
  TrackerState,
  WorkoutTemplate,
} from "@/types/tracker";
import { generateId, getTodayKey, shiftDateKey } from "./date";

export const MUSCLE_GROUPS: MuscleGroup[] = [
  "Chest",
  "Back",
  "Legs",
  "Shoulders",
  "Arms",
  "Core",
  "Cardio",
];

export const WATER_QUICK_AMOUNTS = [
  { label: "Glass", amountMl: 250 },
  { label: "Bottle", amountMl: 500 },
  { label: "Shaker", amountMl: 750 },
  { label: "Jug", amountMl: 1000 },
];

export const WORKOUT_TEMPLATES: WorkoutTemplate[] = [
  {
    id: "push",
    name: "Push Day",
    focus: "Chest, Shoulders & Triceps",
    estimatedMinutes: 60,
    exercises: [
      {
        name: "Barbell Bench Press",
        muscleGroup: "Chest",
        defaultSets: [
          { weight: 60, reps: 10 },
          { weight: 70, reps: 8 },
          { weight: 75, reps: 6 },
        ],
      },
      {
        name: "Incline Dumbbell Press",
        muscleGroup: "Chest",
        defaultSets: [
          { weight: 24, reps: 10 },
          { weight: 26, reps: 10 },
          { weight: 26, reps: 8 },
        ],
      },
      {
        name: "Overhead Shoulder Press",
        muscleGroup: "Shoulders",
        defaultSets: [
          { weight: 40, reps: 10 },
          { weight: 45, reps: 8 },
          { weight: 45, reps: 8 },
        ],
      },
      {
        name: "Cable Tricep Pushdowns",
        muscleGroup: "Arms",
        defaultSets: [
          { weight: 25, reps: 12 },
          { weight: 27.5, reps: 12 },
          { weight: 30, reps: 10 },
        ],
      },
    ],
  },
  {
    id: "pull",
    name: "Pull Day",
    focus: "Back, Rear Delts & Biceps",
    estimatedMinutes: 55,
    exercises: [
      {
        name: "Pull-Ups / Lat Pulldown",
        muscleGroup: "Back",
        defaultSets: [
          { weight: 55, reps: 10 },
          { weight: 60, reps: 10 },
          { weight: 65, reps: 8 },
        ],
      },
      {
        name: "Barbell Bent-Over Row",
        muscleGroup: "Back",
        defaultSets: [
          { weight: 60, reps: 10 },
          { weight: 65, reps: 8 },
          { weight: 70, reps: 8 },
        ],
      },
      {
        name: "Face Pulls",
        muscleGroup: "Shoulders",
        defaultSets: [
          { weight: 20, reps: 15 },
          { weight: 22.5, reps: 15 },
          { weight: 22.5, reps: 12 },
        ],
      },
      {
        name: "Dumbbell Hammer Curls",
        muscleGroup: "Arms",
        defaultSets: [
          { weight: 14, reps: 12 },
          { weight: 16, reps: 10 },
          { weight: 16, reps: 10 },
        ],
      },
    ],
  },
  {
    id: "legs",
    name: "Leg Day",
    focus: "Quads, Hamstrings, Glutes & Calves",
    estimatedMinutes: 65,
    exercises: [
      {
        name: "Barbell Back Squat",
        muscleGroup: "Legs",
        defaultSets: [
          { weight: 80, reps: 8 },
          { weight: 90, reps: 8 },
          { weight: 100, reps: 6 },
        ],
      },
      {
        name: "Romanian Deadlift",
        muscleGroup: "Legs",
        defaultSets: [
          { weight: 70, reps: 10 },
          { weight: 80, reps: 8 },
          { weight: 80, reps: 8 },
        ],
      },
      {
        name: "Walking Lunges",
        muscleGroup: "Legs",
        defaultSets: [
          { weight: 20, reps: 12 },
          { weight: 20, reps: 12 },
          { weight: 24, reps: 10 },
        ],
      },
      {
        name: "Standing Calf Raises",
        muscleGroup: "Legs",
        defaultSets: [
          { weight: 60, reps: 15 },
          { weight: 65, reps: 15 },
          { weight: 65, reps: 12 },
        ],
      },
    ],
  },
  {
    id: "fullbody",
    name: "Full Body Express",
    focus: "Compound Lifts & Core",
    estimatedMinutes: 45,
    exercises: [
      {
        name: "Goblet Squat",
        muscleGroup: "Legs",
        defaultSets: [
          { weight: 24, reps: 12 },
          { weight: 28, reps: 10 },
          { weight: 28, reps: 10 },
        ],
      },
      {
        name: "Dumbbell Bench Press",
        muscleGroup: "Chest",
        defaultSets: [
          { weight: 24, reps: 10 },
          { weight: 26, reps: 10 },
          { weight: 26, reps: 8 },
        ],
      },
      {
        name: "Seated Cable Row",
        muscleGroup: "Back",
        defaultSets: [
          { weight: 50, reps: 12 },
          { weight: 55, reps: 10 },
          { weight: 55, reps: 10 },
        ],
      },
      {
        name: "Hanging Leg Raises",
        muscleGroup: "Core",
        defaultSets: [
          { weight: 0, reps: 12 },
          { weight: 0, reps: 12 },
          { weight: 0, reps: 10 },
        ],
      },
    ],
  },
];

export const FOOD_PRESETS: FoodPreset[] = [
  {
    id: "oats-banana",
    name: "Protein Oats & Banana",
    meal: "Breakfast",
    calories: 430,
    protein: 32,
    carbs: 56,
    fat: 9,
  },
  {
    id: "eggs-toast",
    name: "3 Eggs & Sourdough Toast",
    meal: "Breakfast",
    calories: 390,
    protein: 24,
    carbs: 32,
    fat: 18,
  },
  {
    id: "chicken-rice",
    name: "Grilled Chicken & Jasmine Rice",
    meal: "Lunch",
    calories: 620,
    protein: 52,
    carbs: 68,
    fat: 12,
  },
  {
    id: "paneer-bowl",
    name: "Paneer & Quinoa Power Bowl",
    meal: "Lunch",
    calories: 560,
    protein: 34,
    carbs: 48,
    fat: 24,
  },
  {
    id: "salmon-veggies",
    name: "Baked Salmon, Sweet Potato & Broccoli",
    meal: "Dinner",
    calories: 580,
    protein: 44,
    carbs: 46,
    fat: 22,
  },
  {
    id: "turkey-wrap",
    name: "High-Protein Chicken Wrap",
    meal: "Dinner",
    calories: 480,
    protein: 42,
    carbs: 44,
    fat: 13,
  },
  {
    id: "whey-shake",
    name: "Whey Protein Shake (1 scoop)",
    meal: "Snacks",
    calories: 130,
    protein: 25,
    carbs: 3,
    fat: 2,
  },
  {
    id: "greek-yogurt",
    name: "Greek Yogurt & Berries",
    meal: "Snacks",
    calories: 210,
    protein: 20,
    carbs: 22,
    fat: 4,
  },
  {
    id: "almonds-apple",
    name: "Apple & Handful of Almonds",
    meal: "Snacks",
    calories: 255,
    protein: 6,
    carbs: 28,
    fat: 14,
  },
];

export function createDemoState(baseGoals: TrackerState["goals"]): TrackerState {
  const today = getTodayKey();
  const days: Record<string, DayLog> = {};

  const sampleWeights = [76.4, 76.2, 76.1, 75.9, 76.0, 75.7, 75.5];
  const sampleWater = [2750, 3250, 2500, 3000, 3500, 2750, 2250];
  const sampleCals = [
    [430, 620, 580, 340],
    [390, 560, 480, 340],
    [430, 620, 580, 130],
    [390, 620, 580, 465],
    [430, 560, 580, 340],
    [390, 620, 480, 255],
    [430, 620, 130, 210],
  ];

  for (let i = 6; i >= 0; i--) {
    const dateKey = shiftDateKey(today, -i);
    const idx = 6 - i;
    const isToday = i === 0;

    // Assign workouts on days idx 0, 2, 3, 5, 6 (today)
    let workout: DayLog["workout"] = null;
    if (idx === 0 || idx === 6) {
      const tpl = WORKOUT_TEMPLATES[0];
      workout = {
        title: tpl.name,
        notes: isToday
          ? "Felt strong on bench press. Focus on controlled eccentric."
          : "Solid push session, progressive overload on incline press.",
        durationMinutes: 58,
        exercises: tpl.exercises.map((ex) => ({
          id: generateId(),
          name: ex.name,
          muscleGroup: ex.muscleGroup,
          sets: ex.defaultSets.map((s, sIdx) => ({
            id: generateId(),
            weight: s.weight,
            reps: s.reps,
            completed: !isToday || sIdx < 2,
          })),
        })),
      };
    } else if (idx === 2) {
      const tpl = WORKOUT_TEMPLATES[1];
      workout = {
        title: tpl.name,
        notes: "Great lat engagement and pump.",
        durationMinutes: 52,
        exercises: tpl.exercises.map((ex) => ({
          id: generateId(),
          name: ex.name,
          muscleGroup: ex.muscleGroup,
          sets: ex.defaultSets.map((s) => ({
            id: generateId(),
            weight: s.weight,
            reps: s.reps,
            completed: true,
          })),
        })),
      };
    } else if (idx === 4) {
      const tpl = WORKOUT_TEMPLATES[2];
      workout = {
        title: tpl.name,
        notes: "Hit 100kg squat for 6 clean reps!",
        durationMinutes: 64,
        exercises: tpl.exercises.map((ex) => ({
          id: generateId(),
          name: ex.name,
          muscleGroup: ex.muscleGroup,
          sets: ex.defaultSets.map((s) => ({
            id: generateId(),
            weight: s.weight,
            reps: s.reps,
            completed: true,
          })),
        })),
      };
    }

    const totalWater = sampleWater[idx];
    const chunks = Math.floor(totalWater / 500);
    const remainder = totalWater % 500;
    const waterEntries: DayLog["waterEntries"] = [];
    for (let w = 0; w < chunks; w++) {
      const hour = 8 + w * 2;
      waterEntries.push({
        id: generateId(),
        amountMl: 500,
        timestamp: `${hour > 12 ? hour - 12 : hour}:00 ${hour >= 12 ? "PM" : "AM"}`,
      });
    }
    if (remainder > 0) {
      waterEntries.push({
        id: generateId(),
        amountMl: remainder,
        timestamp: "07:30 PM",
      });
    }

    const dayCals = sampleCals[idx];
    const foodEntries: DayLog["foodEntries"] = [
      {
        id: generateId(),
        name: "Protein Oats & Banana",
        meal: "Breakfast",
        calories: dayCals[0],
        protein: 32,
        carbs: 54,
        fat: 9,
        timestamp: "08:15 AM",
      },
      {
        id: generateId(),
        name: "Grilled Chicken & Jasmine Rice",
        meal: "Lunch",
        calories: dayCals[1],
        protein: 52,
        carbs: 66,
        fat: 12,
        timestamp: "01:20 PM",
      },
      {
        id: generateId(),
        name: isToday ? "Whey Protein Shake" : "Baked Salmon & Sweet Potato",
        meal: isToday ? "Snacks" : "Dinner",
        calories: dayCals[2],
        protein: isToday ? 25 : 44,
        carbs: isToday ? 3 : 46,
        fat: isToday ? 2 : 22,
        timestamp: isToday ? "05:45 PM" : "08:00 PM",
      },
      {
        id: generateId(),
        name: "Greek Yogurt & Berries",
        meal: "Snacks",
        calories: dayCals[3],
        protein: 20,
        carbs: 22,
        fat: 4,
        timestamp: "04:10 PM",
      },
    ];

    days[dateKey] = {
      date: dateKey,
      workout,
      waterEntries,
      foodEntries,
      bodyWeight: sampleWeights[idx],
    };
  }

  return {
    goals: baseGoals,
    days,
  };
}
