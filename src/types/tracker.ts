export type WeightUnit = "kg" | "lb";
export type LengthUnit = "cm" | "in";

export type MuscleGroup =
  | "Chest"
  | "Back"
  | "Legs"
  | "Shoulders"
  | "Arms"
  | "Core"
  | "Cardio";

export type MealCategory = "Breakfast" | "Lunch" | "Dinner" | "Snacks";

export type NavTab =
  | "overview"
  | "workout"
  | "calories"
  | "water"
  | "supplements"
  | "progress"
  | "profile"
  | "settings";

export type SupplementTiming =
  | "Morning"
  | "Pre-Workout"
  | "Post-Workout"
  | "With Meal"
  | "Before Bed";

export interface SupplementItem {
  id: string;
  name: string;
  dosage: string;
  timing: SupplementTiming;
  notes?: string;
}

export type BiologicalSex = "male" | "female";

export type ActivityLevel =
  | "sedentary"
  | "light"
  | "moderate"
  | "active"
  | "very_active";

export type FitnessGoalType = "lose" | "maintain" | "gain";

export type UserRegion =
  | "south_asian"
  | "north_america"
  | "europe"
  | "east_asia"
  | "other";

export type ClimateType = "hot_humid" | "temperate" | "cold_dry";

export interface UserProfile {
  name: string | null;
  age: number | null;
  sex: BiologicalSex | null;
  heightCm: number | null;
  activityLevel: ActivityLevel | null;
  fitnessGoal: FitnessGoalType | null;
  neckCm: number | null;
  waistCm: number | null;
  hipCm: number | null;
  region?: UserRegion | null;
  climate?: ClimateType | null;
}

export interface ExerciseSet {
  id: string;
  weight: number;
  reps: number;
  completed: boolean;
}

export interface ExerciseEntry {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  sets: ExerciseSet[];
}

export interface WorkoutLog {
  title: string;
  notes: string;
  durationMinutes: number;
  exercises: ExerciseEntry[];
}

export interface WaterEntry {
  id: string;
  amountMl: number;
  timestamp: string;
  slotId?: string;
}

export interface WaterSlot {
  id: string;
  time: string; // HH:MM (24h)
  amountMl: number;
}

export interface WaterPlan {
  slots: WaterSlot[];
  remindersEnabled: boolean;
}

export interface FoodEntry {
  id: string;
  name: string;
  meal: MealCategory;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  sugar?: number;
  fiber?: number;
  sodiumMg?: number;
  grams?: number;
  timestamp: string;
}

export interface DayLog {
  date: string; // YYYY-MM-DD
  workout: WorkoutLog | null;
  waterEntries: WaterEntry[];
  foodEntries: FoodEntry[];
  bodyWeight?: number | null;
  steps?: number | null;
  sleepHours?: number | null;
  restingHr?: number | null;
  takenSupplements?: string[];
}

export interface UserGoals {
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  waterMl: number | null;
  weeklyWorkouts: number | null;
  targetWeight: number | null;
  dailySteps?: number | null;
  weightUnit: WeightUnit;
  lengthUnit?: LengthUnit;
}

export type WeekdayKey = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export interface WeeklyPlanExercise {
  name: string;
  muscleGroup: MuscleGroup;
  sets: number;
  targetReps?: string;
  targetWeight?: number;
  restSeconds?: number;
  rpe?: string;
  notes?: string;
}

export interface WeeklyPlanDay {
  day: WeekdayKey;
  title: string;
  isRest: boolean;
  notes?: string;
  exercises: WeeklyPlanExercise[];
}

export interface ReminderPreferences {
  workoutEnabled: boolean;
  workoutTime: string; // HH:MM (24h)
  supplementsEnabled: boolean;
  soundEnabled: boolean;
}

export interface TrackerState {
  goals: UserGoals;
  days: Record<string, DayLog>;
  waterPlan?: WaterPlan | null;
  profile?: UserProfile;
  supplements?: SupplementItem[];
  weeklyPlan?: WeeklyPlanDay[];
  customSplits?: WorkoutTemplate[];
  savedMeals?: FoodPreset[];
  reminderPrefs?: ReminderPreferences;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  focus: string;
  estimatedMinutes: number;
  exercises: Array<{
    name: string;
    muscleGroup: MuscleGroup;
    defaultSets: Array<{ weight: number; reps: number }>;
  }>;
}

export interface FoodPreset {
  id: string;
  name: string;
  meal: MealCategory;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}
