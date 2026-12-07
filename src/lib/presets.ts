import type {
  ActivityLevel,
  FitnessGoalType,
  FoodPreset,
  MuscleGroup,
  UserGoals,
  UserProfile,
  WeeklyPlanDay,
  WorkoutTemplate,
} from "@/types/tracker";

const emptySets = (count = 3) =>
  Array.from({ length: count }, () => ({ weight: 0, reps: 0 }));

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
        defaultSets: emptySets(3),
      },
    ],
  },
  {
    id: "upper",
    name: "Upper Body",
    focus: "Chest, Back, Shoulders & Arms",
    estimatedMinutes: 60,
    exercises: [
      { name: "Barbell Bench Press", muscleGroup: "Chest", defaultSets: emptySets(3) },
      { name: "Lat Pulldown", muscleGroup: "Back", defaultSets: emptySets(3) },
      { name: "Overhead Shoulder Press", muscleGroup: "Shoulders", defaultSets: emptySets(3) },
      { name: "Seated Cable Row", muscleGroup: "Back", defaultSets: emptySets(3) },
      { name: "Dumbbell Lateral Raises", muscleGroup: "Shoulders", defaultSets: emptySets(3) },
      { name: "Barbell Bicep Curl", muscleGroup: "Arms", defaultSets: emptySets(2) },
    ],
  },
  {
    id: "lower",
    name: "Lower Body",
    focus: "Quads, Hamstrings, Glutes & Calves",
    estimatedMinutes: 55,
    exercises: [
      { name: "Barbell Back Squat", muscleGroup: "Legs", defaultSets: emptySets(4) },
      { name: "Romanian Deadlift", muscleGroup: "Legs", defaultSets: emptySets(3) },
      { name: "Leg Press", muscleGroup: "Legs", defaultSets: emptySets(3) },
      { name: "Lying Leg Curl", muscleGroup: "Legs", defaultSets: emptySets(3) },
      { name: "Standing Calf Raises", muscleGroup: "Legs", defaultSets: emptySets(3) },
    ],
  },
  {
    id: "chest_triceps",
    name: "Chest & Triceps",
    focus: "Chest Thickness & Tricep Lockout",
    estimatedMinutes: 55,
    exercises: [
      { name: "Barbell Bench Press", muscleGroup: "Chest", defaultSets: emptySets(4) },
      { name: "Incline Dumbbell Press", muscleGroup: "Chest", defaultSets: emptySets(3) },
      { name: "Cable Chest Fly", muscleGroup: "Chest", defaultSets: emptySets(3) },
      { name: "Overhead Tricep Extension", muscleGroup: "Arms", defaultSets: emptySets(3) },
      { name: "Cable Tricep Pushdowns", muscleGroup: "Arms", defaultSets: emptySets(3) },
    ],
  },
  {
    id: "back_biceps",
    name: "Back & Biceps",
    focus: "Lats, Mid-Back & Bicep Peak",
    estimatedMinutes: 55,
    exercises: [
      { name: "Pull-Ups / Lat Pulldown", muscleGroup: "Back", defaultSets: emptySets(4) },
      { name: "Barbell Bent-Over Row", muscleGroup: "Back", defaultSets: emptySets(3) },
      { name: "Seated Cable Row", muscleGroup: "Back", defaultSets: emptySets(3) },
      { name: "Barbell Bicep Curl", muscleGroup: "Arms", defaultSets: emptySets(3) },
      { name: "Incline Dumbbell Curl", muscleGroup: "Arms", defaultSets: emptySets(3) },
    ],
  },
  {
    id: "shoulders_arms",
    name: "Shoulders & Arms",
    focus: "Delts, Biceps & Triceps",
    estimatedMinutes: 50,
    exercises: [
      { name: "Overhead Shoulder Press", muscleGroup: "Shoulders", defaultSets: emptySets(4) },
      { name: "Dumbbell Lateral Raises", muscleGroup: "Shoulders", defaultSets: emptySets(4) },
      { name: "Face Pulls", muscleGroup: "Shoulders", defaultSets: emptySets(3) },
      { name: "Hammer Curls", muscleGroup: "Arms", defaultSets: emptySets(3) },
      { name: "Cable Tricep Pushdowns", muscleGroup: "Arms", defaultSets: emptySets(3) },
    ],
  },
  {
    id: "chest_back",
    name: "Chest & Back (Arnold)",
    focus: "Antagonist Superset Upper",
    estimatedMinutes: 65,
    exercises: [
      { name: "Barbell Bench Press", muscleGroup: "Chest", defaultSets: emptySets(4) },
      { name: "Pull-Ups / Lat Pulldown", muscleGroup: "Back", defaultSets: emptySets(4) },
      { name: "Incline Dumbbell Press", muscleGroup: "Chest", defaultSets: emptySets(3) },
      { name: "Barbell Bent-Over Row", muscleGroup: "Back", defaultSets: emptySets(3) },
      { name: "Cable Chest Fly", muscleGroup: "Chest", defaultSets: emptySets(3) },
    ],
  },
  {
    id: "strength_5x5",
    name: "Strength 5×5 Compounds",
    focus: "Heavy Squat, Bench & Deadlift",
    estimatedMinutes: 60,
    exercises: [
      { name: "Barbell Back Squat", muscleGroup: "Legs", defaultSets: emptySets(5) },
      { name: "Barbell Bench Press", muscleGroup: "Chest", defaultSets: emptySets(5) },
      { name: "Barbell Bent-Over Row", muscleGroup: "Back", defaultSets: emptySets(5) },
    ],
  },
  {
    id: "hiit_fatloss",
    name: "HIIT & Conditioning",
    focus: "Metabolic Burn & Core",
    estimatedMinutes: 40,
    exercises: [
      { name: "Kettlebell Swings", muscleGroup: "Cardio", defaultSets: emptySets(4) },
      { name: "Goblet Squats", muscleGroup: "Legs", defaultSets: emptySets(4) },
      { name: "Push-Ups", muscleGroup: "Chest", defaultSets: emptySets(4) },
      { name: "Treadmill HIIT Sprints", muscleGroup: "Cardio", defaultSets: emptySets(5) },
      { name: "Plank Hold", muscleGroup: "Core", defaultSets: emptySets(3) },
    ],
  },
];

export type SplitStyle = "Balanced" | "Hypertrophy" | "Strength" | "Fat Loss / HIIT";

export interface WeeklySplitProgram {
  id: string;
  name: string;
  style: SplitStyle;
  daysPerWeek: number;
  tagline: string;
  bestForGoals: FitnessGoalType[];
  bestForActivity: ActivityLevel[];
  days: WeeklyPlanDay[];
}

export const WEEKLY_SPLIT_PROGRAMS: WeeklySplitProgram[] = [
  {
    id: "fullbody_3",
    name: "Full Body 3-Day",
    style: "Balanced",
    daysPerWeek: 3,
    tagline: "3 total-body sessions/week — ideal for fat loss, beginners, or busy schedules",
    bestForGoals: ["lose", "maintain"],
    bestForActivity: ["sedentary", "light"],
    days: [
      {
        day: "mon",
        title: "Full Body A",
        isRest: false,
        exercises: [
          { name: "Barbell Back Squat", muscleGroup: "Legs", sets: 3, targetReps: "6-8" },
          { name: "Barbell Bench Press", muscleGroup: "Chest", sets: 3, targetReps: "8-10" },
          { name: "Lat Pulldown", muscleGroup: "Back", sets: 3, targetReps: "10-12" },
          { name: "Dumbbell Lateral Raises", muscleGroup: "Shoulders", sets: 3, targetReps: "12-15" },
        ],
      },
      { day: "tue", title: "Rest / 8k Steps", isRest: true, exercises: [] },
      {
        day: "wed",
        title: "Full Body B",
        isRest: false,
        exercises: [
          { name: "Romanian Deadlift", muscleGroup: "Legs", sets: 3, targetReps: "8-10" },
          { name: "Overhead Shoulder Press", muscleGroup: "Shoulders", sets: 3, targetReps: "8-10" },
          { name: "Seated Cable Row", muscleGroup: "Back", sets: 3, targetReps: "10-12" },
          { name: "Plank Hold", muscleGroup: "Core", sets: 3, targetReps: "45s" },
        ],
      },
      { day: "thu", title: "Rest / Mobility", isRest: true, exercises: [] },
      {
        day: "fri",
        title: "Full Body C",
        isRest: false,
        exercises: [
          { name: "Leg Press", muscleGroup: "Legs", sets: 3, targetReps: "10-12" },
          { name: "Incline Dumbbell Press", muscleGroup: "Chest", sets: 3, targetReps: "10-12" },
          { name: "Pull-Ups / Lat Pulldown", muscleGroup: "Back", sets: 3, targetReps: "8-12" },
          { name: "Barbell Bicep Curl", muscleGroup: "Arms", sets: 2, targetReps: "12" },
        ],
      },
      { day: "sat", title: "Active Recovery Walk", isRest: true, exercises: [] },
      { day: "sun", title: "Rest & Recovery", isRest: true, exercises: [] },
    ],
  },
  {
    id: "upper_lower_4",
    name: "Upper / Lower 4-Day",
    style: "Balanced",
    daysPerWeek: 4,
    tagline: "Hits every muscle 2×/week with 3 full recovery days",
    bestForGoals: ["gain", "maintain", "lose"],
    bestForActivity: ["light", "moderate"],
    days: [
      {
        day: "mon",
        title: "Upper Body (Strength)",
        isRest: false,
        exercises: [
          { name: "Barbell Bench Press", muscleGroup: "Chest", sets: 4, targetReps: "6-8" },
          { name: "Barbell Bent-Over Row", muscleGroup: "Back", sets: 4, targetReps: "6-8" },
          { name: "Overhead Shoulder Press", muscleGroup: "Shoulders", sets: 3, targetReps: "8-10" },
          { name: "Cable Tricep Pushdowns", muscleGroup: "Arms", sets: 3, targetReps: "10-12" },
        ],
      },
      {
        day: "tue",
        title: "Lower Body (Strength)",
        isRest: false,
        exercises: [
          { name: "Barbell Back Squat", muscleGroup: "Legs", sets: 4, targetReps: "6-8" },
          { name: "Romanian Deadlift", muscleGroup: "Legs", sets: 3, targetReps: "8-10" },
          { name: "Lying Leg Curl", muscleGroup: "Legs", sets: 3, targetReps: "10-12" },
          { name: "Standing Calf Raises", muscleGroup: "Legs", sets: 3, targetReps: "12-15" },
        ],
      },
      { day: "wed", title: "Rest / Active Walk", isRest: true, exercises: [] },
      {
        day: "thu",
        title: "Upper Body (Hypertrophy)",
        isRest: false,
        exercises: [
          { name: "Incline Dumbbell Press", muscleGroup: "Chest", sets: 3, targetReps: "10-12" },
          { name: "Lat Pulldown", muscleGroup: "Back", sets: 3, targetReps: "10-12" },
          { name: "Dumbbell Lateral Raises", muscleGroup: "Shoulders", sets: 4, targetReps: "12-15" },
          { name: "Barbell Bicep Curl", muscleGroup: "Arms", sets: 3, targetReps: "10-12" },
        ],
      },
      {
        day: "fri",
        title: "Lower Body (Hypertrophy)",
        isRest: false,
        exercises: [
          { name: "Leg Press", muscleGroup: "Legs", sets: 4, targetReps: "10-12" },
          { name: "Bulgarian Split Squats", muscleGroup: "Legs", sets: 3, targetReps: "10" },
          { name: "Leg Extension", muscleGroup: "Legs", sets: 3, targetReps: "12-15" },
          { name: "Hanging Leg Raises", muscleGroup: "Core", sets: 3, targetReps: "12-15" },
        ],
      },
      { day: "sat", title: "Rest & Recovery", isRest: true, exercises: [] },
      { day: "sun", title: "Rest & Recovery", isRest: true, exercises: [] },
    ],
  },
  {
    id: "hiit_conditioning_4",
    name: "HIIT & Fat Loss 4-Day",
    style: "Fat Loss / HIIT",
    daysPerWeek: 4,
    tagline: "High calorie-burn circuits + strength retention for cutting",
    bestForGoals: ["lose"],
    bestForActivity: ["light", "moderate"],
    days: [
      {
        day: "mon",
        title: "Upper Strength + Finisher",
        isRest: false,
        exercises: [
          { name: "Incline Dumbbell Press", muscleGroup: "Chest", sets: 3, targetReps: "10-12" },
          { name: "Lat Pulldown", muscleGroup: "Back", sets: 3, targetReps: "10-12" },
          { name: "Overhead Shoulder Press", muscleGroup: "Shoulders", sets: 3, targetReps: "10" },
          { name: "Kettlebell Swings", muscleGroup: "Cardio", sets: 4, targetReps: "15" },
        ],
      },
      {
        day: "tue",
        title: "HIIT & Core Burn",
        isRest: false,
        exercises: [
          { name: "Treadmill HIIT Sprints", muscleGroup: "Cardio", sets: 6, targetReps: "30s/60s" },
          { name: "Hanging Leg Raises", muscleGroup: "Core", sets: 3, targetReps: "12-15" },
          { name: "Plank Hold", muscleGroup: "Core", sets: 3, targetReps: "45s" },
        ],
      },
      { day: "wed", title: "Rest / 10k Steps", isRest: true, exercises: [] },
      {
        day: "thu",
        title: "Lower Strength + Conditioning",
        isRest: false,
        exercises: [
          { name: "Goblet Squats", muscleGroup: "Legs", sets: 4, targetReps: "12" },
          { name: "Romanian Deadlift", muscleGroup: "Legs", sets: 3, targetReps: "10" },
          { name: "Walking Lunges", muscleGroup: "Legs", sets: 3, targetReps: "12/leg" },
          { name: "Rowing Machine Intervals", muscleGroup: "Cardio", sets: 4, targetReps: "250m" },
        ],
      },
      {
        day: "fri",
        title: "Full Body Metabolic Circuit",
        isRest: false,
        exercises: [
          { name: "Push-Ups", muscleGroup: "Chest", sets: 4, targetReps: "15" },
          { name: "Seated Cable Row", muscleGroup: "Back", sets: 4, targetReps: "12" },
          { name: "Dumbbell Thrusters", muscleGroup: "Shoulders", sets: 3, targetReps: "12" },
          { name: "Incline Brisk Walk", muscleGroup: "Cardio", sets: 1, targetReps: "20m" },
        ],
      },
      { day: "sat", title: "Rest / Light Walk", isRest: true, exercises: [] },
      { day: "sun", title: "Rest & Recovery", isRest: true, exercises: [] },
    ],
  },
  {
    id: "strength_4",
    name: "Powerlifting / Strength 4-Day",
    style: "Strength",
    daysPerWeek: 4,
    tagline: "Focused on Squat, Bench, Deadlift & OHP strength numbers",
    bestForGoals: ["gain", "maintain"],
    bestForActivity: ["moderate", "active"],
    days: [
      {
        day: "mon",
        title: "Squat Focus",
        isRest: false,
        exercises: [
          { name: "Barbell Back Squat", muscleGroup: "Legs", sets: 5, targetReps: "5" },
          { name: "Leg Press", muscleGroup: "Legs", sets: 3, targetReps: "8-10" },
          { name: "Hanging Leg Raises", muscleGroup: "Core", sets: 3, targetReps: "12" },
        ],
      },
      {
        day: "tue",
        title: "Bench Focus",
        isRest: false,
        exercises: [
          { name: "Barbell Bench Press", muscleGroup: "Chest", sets: 5, targetReps: "5" },
          { name: "Incline Dumbbell Press", muscleGroup: "Chest", sets: 3, targetReps: "8-10" },
          { name: "Cable Tricep Pushdowns", muscleGroup: "Arms", sets: 3, targetReps: "10-12" },
        ],
      },
      { day: "wed", title: "Rest & Recovery", isRest: true, exercises: [] },
      {
        day: "thu",
        title: "Deadlift Focus",
        isRest: false,
        exercises: [
          { name: "Conventional Deadlift", muscleGroup: "Back", sets: 4, targetReps: "4-5" },
          { name: "Barbell Bent-Over Row", muscleGroup: "Back", sets: 3, targetReps: "8" },
          { name: "Lying Leg Curl", muscleGroup: "Legs", sets: 3, targetReps: "10" },
        ],
      },
      {
        day: "fri",
        title: "OHP & Upper Accessories",
        isRest: false,
        exercises: [
          { name: "Overhead Shoulder Press", muscleGroup: "Shoulders", sets: 5, targetReps: "5" },
          { name: "Pull-Ups / Lat Pulldown", muscleGroup: "Back", sets: 4, targetReps: "8-10" },
          { name: "Face Pulls", muscleGroup: "Shoulders", sets: 3, targetReps: "15" },
        ],
      },
      { day: "sat", title: "Rest & Recovery", isRest: true, exercises: [] },
      { day: "sun", title: "Rest & Recovery", isRest: true, exercises: [] },
    ],
  },
  {
    id: "bro_split_5",
    name: "5-Day Body-Part (Bro) Split",
    style: "Hypertrophy",
    daysPerWeek: 5,
    tagline: "Dedicated Chest, Back, Shoulders, Arms & Legs days",
    bestForGoals: ["gain", "maintain"],
    bestForActivity: ["moderate", "active"],
    days: [
      {
        day: "mon",
        title: "Chest Day",
        isRest: false,
        exercises: [
          { name: "Barbell Bench Press", muscleGroup: "Chest", sets: 4, targetReps: "8-10" },
          { name: "Incline Dumbbell Press", muscleGroup: "Chest", sets: 4, targetReps: "10-12" },
          { name: "Cable Chest Fly", muscleGroup: "Chest", sets: 3, targetReps: "12-15" },
        ],
      },
      {
        day: "tue",
        title: "Back Day",
        isRest: false,
        exercises: [
          { name: "Pull-Ups / Lat Pulldown", muscleGroup: "Back", sets: 4, targetReps: "8-12" },
          { name: "Barbell Bent-Over Row", muscleGroup: "Back", sets: 4, targetReps: "8-10" },
          { name: "Seated Cable Row", muscleGroup: "Back", sets: 3, targetReps: "12" },
        ],
      },
      {
        day: "wed",
        title: "Shoulders Day",
        isRest: false,
        exercises: [
          { name: "Overhead Shoulder Press", muscleGroup: "Shoulders", sets: 4, targetReps: "8-10" },
          { name: "Dumbbell Lateral Raises", muscleGroup: "Shoulders", sets: 4, targetReps: "12-15" },
          { name: "Face Pulls", muscleGroup: "Shoulders", sets: 3, targetReps: "15" },
        ],
      },
      {
        day: "thu",
        title: "Leg Day",
        isRest: false,
        exercises: [
          { name: "Barbell Back Squat", muscleGroup: "Legs", sets: 4, targetReps: "8-10" },
          { name: "Romanian Deadlift", muscleGroup: "Legs", sets: 3, targetReps: "10" },
          { name: "Leg Press", muscleGroup: "Legs", sets: 3, targetReps: "12" },
          { name: "Standing Calf Raises", muscleGroup: "Legs", sets: 4, targetReps: "15" },
        ],
      },
      {
        day: "fri",
        title: "Arms Day",
        isRest: false,
        exercises: [
          { name: "Barbell Bicep Curl", muscleGroup: "Arms", sets: 4, targetReps: "10-12" },
          { name: "Hammer Curls", muscleGroup: "Arms", sets: 3, targetReps: "12" },
          { name: "Cable Tricep Pushdowns", muscleGroup: "Arms", sets: 4, targetReps: "12" },
          { name: "Overhead Tricep Extension", muscleGroup: "Arms", sets: 3, targetReps: "12" },
        ],
      },
      { day: "sat", title: "Rest / Light Cardio", isRest: true, exercises: [] },
      { day: "sun", title: "Rest & Recovery", isRest: true, exercises: [] },
    ],
  },
  {
    id: "ppl_6",
    name: "Push / Pull / Legs 6-Day",
    style: "Hypertrophy",
    daysPerWeek: 6,
    tagline: "High-frequency 6-day muscle-building split",
    bestForGoals: ["gain"],
    bestForActivity: ["active", "very_active"],
    days: [
      {
        day: "mon",
        title: "Push A",
        isRest: false,
        exercises: [
          { name: "Barbell Bench Press", muscleGroup: "Chest", sets: 4, targetReps: "6-8" },
          { name: "Overhead Shoulder Press", muscleGroup: "Shoulders", sets: 3, targetReps: "8-10" },
          { name: "Incline Dumbbell Press", muscleGroup: "Chest", sets: 3, targetReps: "10-12" },
          { name: "Cable Tricep Pushdowns", muscleGroup: "Arms", sets: 3, targetReps: "12" },
        ],
      },
      {
        day: "tue",
        title: "Pull A",
        isRest: false,
        exercises: [
          { name: "Pull-Ups / Lat Pulldown", muscleGroup: "Back", sets: 4, targetReps: "8-10" },
          { name: "Barbell Bent-Over Row", muscleGroup: "Back", sets: 4, targetReps: "8-10" },
          { name: "Face Pulls", muscleGroup: "Shoulders", sets: 3, targetReps: "15" },
          { name: "Barbell Bicep Curl", muscleGroup: "Arms", sets: 3, targetReps: "10-12" },
        ],
      },
      {
        day: "wed",
        title: "Legs A",
        isRest: false,
        exercises: [
          { name: "Barbell Back Squat", muscleGroup: "Legs", sets: 4, targetReps: "6-8" },
          { name: "Romanian Deadlift", muscleGroup: "Legs", sets: 3, targetReps: "8-10" },
          { name: "Leg Press", muscleGroup: "Legs", sets: 3, targetReps: "10-12" },
          { name: "Standing Calf Raises", muscleGroup: "Legs", sets: 4, targetReps: "15" },
        ],
      },
      {
        day: "thu",
        title: "Push B",
        isRest: false,
        exercises: [
          { name: "Incline Dumbbell Press", muscleGroup: "Chest", sets: 4, targetReps: "8-12" },
          { name: "Dumbbell Lateral Raises", muscleGroup: "Shoulders", sets: 4, targetReps: "12-15" },
          { name: "Cable Chest Fly", muscleGroup: "Chest", sets: 3, targetReps: "12-15" },
          { name: "Overhead Tricep Extension", muscleGroup: "Arms", sets: 3, targetReps: "12" },
        ],
      },
      {
        day: "fri",
        title: "Pull B",
        isRest: false,
        exercises: [
          { name: "Seated Cable Row", muscleGroup: "Back", sets: 4, targetReps: "10-12" },
          { name: "Lat Pulldown", muscleGroup: "Back", sets: 3, targetReps: "10-12" },
          { name: "Hammer Curls", muscleGroup: "Arms", sets: 3, targetReps: "12" },
          { name: "Face Pulls", muscleGroup: "Shoulders", sets: 3, targetReps: "15" },
        ],
      },
      {
        day: "sat",
        title: "Legs B",
        isRest: false,
        exercises: [
          { name: "Leg Press", muscleGroup: "Legs", sets: 4, targetReps: "10-12" },
          { name: "Lying Leg Curl", muscleGroup: "Legs", sets: 3, targetReps: "10-12" },
          { name: "Walking Lunges", muscleGroup: "Legs", sets: 3, targetReps: "12/leg" },
          { name: "Hanging Leg Raises", muscleGroup: "Core", sets: 3, targetReps: "15" },
        ],
      },
      { day: "sun", title: "Rest & Recovery", isRest: true, exercises: [] },
    ],
  },
  {
    id: "arnold_6",
    name: "Arnold Split 6-Day",
    style: "Hypertrophy",
    daysPerWeek: 6,
    tagline: "Chest & Back, Shoulders & Arms, Legs — classic high-volume split",
    bestForGoals: ["gain"],
    bestForActivity: ["active", "very_active"],
    days: [
      {
        day: "mon",
        title: "Chest & Back",
        isRest: false,
        exercises: [
          { name: "Barbell Bench Press", muscleGroup: "Chest", sets: 4, targetReps: "8-10" },
          { name: "Pull-Ups / Lat Pulldown", muscleGroup: "Back", sets: 4, targetReps: "8-12" },
          { name: "Incline Dumbbell Press", muscleGroup: "Chest", sets: 3, targetReps: "10-12" },
          { name: "Barbell Bent-Over Row", muscleGroup: "Back", sets: 3, targetReps: "8-10" },
        ],
      },
      {
        day: "tue",
        title: "Shoulders & Arms",
        isRest: false,
        exercises: [
          { name: "Overhead Shoulder Press", muscleGroup: "Shoulders", sets: 4, targetReps: "8-10" },
          { name: "Dumbbell Lateral Raises", muscleGroup: "Shoulders", sets: 4, targetReps: "12-15" },
          { name: "Barbell Bicep Curl", muscleGroup: "Arms", sets: 3, targetReps: "10-12" },
          { name: "Cable Tricep Pushdowns", muscleGroup: "Arms", sets: 3, targetReps: "12" },
        ],
      },
      {
        day: "wed",
        title: "Legs",
        isRest: false,
        exercises: [
          { name: "Barbell Back Squat", muscleGroup: "Legs", sets: 4, targetReps: "8-10" },
          { name: "Romanian Deadlift", muscleGroup: "Legs", sets: 3, targetReps: "10" },
          { name: "Leg Press", muscleGroup: "Legs", sets: 3, targetReps: "12" },
          { name: "Standing Calf Raises", muscleGroup: "Legs", sets: 4, targetReps: "15" },
        ],
      },
      {
        day: "thu",
        title: "Chest & Back B",
        isRest: false,
        exercises: [
          { name: "Incline Dumbbell Press", muscleGroup: "Chest", sets: 4, targetReps: "10-12" },
          { name: "Seated Cable Row", muscleGroup: "Back", sets: 4, targetReps: "10-12" },
          { name: "Cable Chest Fly", muscleGroup: "Chest", sets: 3, targetReps: "12-15" },
          { name: "Lat Pulldown", muscleGroup: "Back", sets: 3, targetReps: "12" },
        ],
      },
      {
        day: "fri",
        title: "Shoulders & Arms B",
        isRest: false,
        exercises: [
          { name: "Arnold Press", muscleGroup: "Shoulders", sets: 4, targetReps: "10" },
          { name: "Face Pulls", muscleGroup: "Shoulders", sets: 3, targetReps: "15" },
          { name: "Hammer Curls", muscleGroup: "Arms", sets: 3, targetReps: "12" },
          { name: "Overhead Tricep Extension", muscleGroup: "Arms", sets: 3, targetReps: "12" },
        ],
      },
      {
        day: "sat",
        title: "Legs B",
        isRest: false,
        exercises: [
          { name: "Leg Press", muscleGroup: "Legs", sets: 4, targetReps: "10-12" },
          { name: "Lying Leg Curl", muscleGroup: "Legs", sets: 3, targetReps: "12" },
          { name: "Bulgarian Split Squats", muscleGroup: "Legs", sets: 3, targetReps: "10" },
          { name: "Hanging Leg Raises", muscleGroup: "Core", sets: 3, targetReps: "15" },
        ],
      },
      { day: "sun", title: "Rest & Recovery", isRest: true, exercises: [] },
    ],
  },
];

export function recommendWeeklySplits(
  profile?: UserProfile,
  goals?: UserGoals
): Array<WeeklySplitProgram & { matchReason: string; score: number }> {
  const goal = profile?.fitnessGoal;
  const activity = profile?.activityLevel;
  const targetDays = goals?.weeklyWorkouts;

  return WEEKLY_SPLIT_PROGRAMS.map((prog) => {
    let score = 0;
    const reasons: string[] = [];

    if (goal && prog.bestForGoals.includes(goal)) {
      score += 3;
      const goalLabel =
        goal === "lose"
          ? "Fat Loss"
          : goal === "gain"
          ? "Muscle Gain"
          : "Maintenance";
      reasons.push(`Fits ${goalLabel}`);
    }

    if (activity && prog.bestForActivity.includes(activity)) {
      score += 2;
    }

    if (targetDays && Math.abs(prog.daysPerWeek - targetDays) === 0) {
      score += 4;
      reasons.push(`Matches ${targetDays} days/wk`);
    } else if (targetDays && Math.abs(prog.daysPerWeek - targetDays) === 1) {
      score += 1;
    }

    const matchReason =
      reasons.length > 0
        ? reasons.join(" · ")
        : `${prog.daysPerWeek} days/wk · ${prog.style}`;

    return { ...prog, matchReason, score };
  }).sort((a, b) => b.score - a.score);
}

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
