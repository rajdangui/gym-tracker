import type {
  FoodPreset,
  MuscleGroup,
  WorkoutTemplate,
} from "@/types/tracker";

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
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
        ],
      },
      {
        name: "Incline Dumbbell Press",
        muscleGroup: "Chest",
        defaultSets: [
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
        ],
      },
      {
        name: "Overhead Shoulder Press",
        muscleGroup: "Shoulders",
        defaultSets: [
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
        ],
      },
      {
        name: "Cable Tricep Pushdowns",
        muscleGroup: "Arms",
        defaultSets: [
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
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
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
        ],
      },
      {
        name: "Barbell Bent-Over Row",
        muscleGroup: "Back",
        defaultSets: [
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
        ],
      },
      {
        name: "Face Pulls",
        muscleGroup: "Shoulders",
        defaultSets: [
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
        ],
      },
      {
        name: "Dumbbell Hammer Curls",
        muscleGroup: "Arms",
        defaultSets: [
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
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
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
        ],
      },
      {
        name: "Romanian Deadlift",
        muscleGroup: "Legs",
        defaultSets: [
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
        ],
      },
      {
        name: "Walking Lunges",
        muscleGroup: "Legs",
        defaultSets: [
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
        ],
      },
      {
        name: "Standing Calf Raises",
        muscleGroup: "Legs",
        defaultSets: [
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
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
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
        ],
      },
      {
        name: "Dumbbell Bench Press",
        muscleGroup: "Chest",
        defaultSets: [
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
        ],
      },
      {
        name: "Seated Cable Row",
        muscleGroup: "Back",
        defaultSets: [
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
        ],
      },
      {
        name: "Hanging Leg Raises",
        muscleGroup: "Core",
        defaultSets: [
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
          { weight: 0, reps: 0 },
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
