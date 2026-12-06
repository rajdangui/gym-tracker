import type { DayLog, TrackerState, UserGoals, UserProfile } from "@/types/tracker";
import { getTodayKey, shiftDateKey } from "./date";

// v2 key ensures any previously auto-seeded demo data is ignored and starts completely empty
export const STORAGE_KEY = "ironpulse_gym_tracker_v2";

export const EMPTY_PROFILE: UserProfile = {
  name: null,
  age: null,
  sex: null,
  heightCm: null,
  activityLevel: null,
  fitnessGoal: null,
  neckCm: null,
  waistCm: null,
  hipCm: null,
  region: null,
  climate: null,
};

export const EMPTY_GOALS: UserGoals = {
  calories: null,
  protein: null,
  carbs: null,
  fat: null,
  waterMl: null,
  weeklyWorkouts: null,
  targetWeight: null,
  dailySteps: null,
  weightUnit: "kg",
  lengthUnit: "cm",
};

export function createEmptyDay(date: string): DayLog {
  return {
    date,
    workout: null,
    waterEntries: [],
    foodEntries: [],
    bodyWeight: null,
    steps: null,
    sleepHours: null,
    restingHr: null,
    takenSupplements: [],
  };
}

export function createEmptyState(): TrackerState {
  return {
    goals: { ...EMPTY_GOALS },
    days: {},
    waterPlan: null,
    profile: { ...EMPTY_PROFILE },
    supplements: [],
  };
}

export function loadTrackerState(): TrackerState {
  if (typeof window === "undefined") {
    return createEmptyState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createEmptyState();
    }
    const parsed = JSON.parse(raw) as Partial<TrackerState>;
    return {
      goals: { ...EMPTY_GOALS, ...(parsed.goals ?? {}) },
      days: parsed.days ?? {},
      waterPlan: parsed.waterPlan ?? null,
      profile: { ...EMPTY_PROFILE, ...(parsed.profile ?? {}) },
      supplements: Array.isArray(parsed.supplements) ? parsed.supplements : [],
    };
  } catch {
    return createEmptyState();
  }
}

export function saveTrackerState(state: TrackerState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function hasAnyGoalsSet(goals: UserGoals): boolean {
  return (
    goals.calories !== null ||
    goals.protein !== null ||
    goals.carbs !== null ||
    goals.fat !== null ||
    goals.waterMl !== null ||
    goals.weeklyWorkouts !== null ||
    goals.targetWeight !== null ||
    (goals.dailySteps !== undefined && goals.dailySteps !== null)
  );
}

export function hasAnyLoggedActivity(days: Record<string, DayLog>): boolean {
  return Object.values(days).some(
    (day) =>
      day.workout !== null ||
      day.waterEntries.length > 0 ||
      day.foodEntries.length > 0 ||
      (typeof day.bodyWeight === "number" && day.bodyWeight > 0) ||
      (typeof day.steps === "number" && day.steps > 0) ||
      (typeof day.sleepHours === "number" && day.sleepHours > 0) ||
      (typeof day.restingHr === "number" && day.restingHr > 0) ||
      (Array.isArray(day.takenSupplements) && day.takenSupplements.length > 0)
  );
}

export function hasAnyProfileSet(profile: UserProfile | undefined): boolean {
  if (!profile) return false;
  return (
    profile.name !== null ||
    profile.age !== null ||
    profile.sex !== null ||
    profile.heightCm !== null ||
    profile.activityLevel !== null ||
    profile.fitnessGoal !== null
  );
}

export function hasAnyTrackerData(state: TrackerState): boolean {
  return (
    hasAnyGoalsSet(state.goals) ||
    hasAnyLoggedActivity(state.days) ||
    Boolean(state.waterPlan) ||
    hasAnyProfileSet(state.profile) ||
    Boolean(state.supplements && state.supplements.length > 0)
  );
}

export function getDayTotals(day: DayLog | undefined) {
  const waterMl = (day?.waterEntries ?? []).reduce(
    (sum, item) => sum + item.amountMl,
    0
  );
  const calories = (day?.foodEntries ?? []).reduce(
    (sum, item) => sum + item.calories,
    0
  );
  const protein = (day?.foodEntries ?? []).reduce(
    (sum, item) => sum + item.protein,
    0
  );
  const carbs = (day?.foodEntries ?? []).reduce(
    (sum, item) => sum + item.carbs,
    0
  );
  const fat = (day?.foodEntries ?? []).reduce((sum, item) => sum + item.fat, 0);

  let completedSets = 0;
  let totalSets = 0;
  let totalVolume = 0;
  const exerciseCount = day?.workout?.exercises.length ?? 0;

  if (day?.workout) {
    for (const ex of day.workout.exercises) {
      for (const s of ex.sets) {
        totalSets += 1;
        if (s.completed) {
          completedSets += 1;
          totalVolume += s.weight * s.reps;
        }
      }
    }
  }

  return {
    waterMl,
    calories,
    protein,
    carbs,
    fat,
    exerciseCount,
    completedSets,
    totalSets,
    totalVolume: Math.round(totalVolume),
    hasWorkout: day?.workout !== null && day?.workout !== undefined,
  };
}

export function computeActiveStreak(days: Record<string, DayLog>): number {
  let streak = 0;
  let cursor = getTodayKey();

  for (let i = 0; i < 365; i++) {
    const day = days[cursor];
    const totals = getDayTotals(day);
    const hasActivity =
      totals.hasWorkout ||
      totals.waterMl > 0 ||
      totals.calories > 0 ||
      (typeof day?.bodyWeight === "number" && day.bodyWeight > 0);
    if (hasActivity) {
      streak += 1;
      cursor = shiftDateKey(cursor, -1);
    } else if (i === 0) {
      cursor = shiftDateKey(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

export function computePersonalRecords(
  days: Record<string, DayLog>
): Array<{ exercise: string; maxWeight: number; reps: number; date: string }> {
  const bestByExercise = new Map<
    string,
    { exercise: string; maxWeight: number; reps: number; date: string }
  >();

  for (const [date, day] of Object.entries(days)) {
    if (!day.workout) continue;
    for (const ex of day.workout.exercises) {
      const key = ex.name.trim().toLowerCase();
      if (!key) continue;
      for (const s of ex.sets) {
        if (!s.completed || s.weight <= 0) continue;
        const current = bestByExercise.get(key);
        if (
          !current ||
          s.weight > current.maxWeight ||
          (s.weight === current.maxWeight && s.reps > current.reps)
        ) {
          bestByExercise.set(key, {
            exercise: ex.name.trim(),
            maxWeight: s.weight,
            reps: s.reps,
            date,
          });
        }
      }
    }
  }

  return Array.from(bestByExercise.values())
    .sort((a, b) => b.maxWeight - a.maxWeight)
    .slice(0, 6);
}

export interface WeeklyMetricsSummary {
  avgCalories: number | null;
  avgProtein: number | null;
  avgWaterMl: number | null;
  avgSleepHours: number | null;
  avgSteps: number | null;
  totalVolume: number;
  totalSets: number;
  totalMinutes: number;
  workoutsCompleted: number;
  muscleSets: Array<{ muscleGroup: string; sets: number }>;
}

export function computeWeeklyMetrics(
  days: Record<string, DayLog>,
  endDateKey: string
): WeeklyMetricsSummary {
  let calSum = 0;
  let calDays = 0;
  let protSum = 0;
  let waterSum = 0;
  let waterDays = 0;
  let sleepSum = 0;
  let sleepDays = 0;
  let stepsSum = 0;
  let stepsDays = 0;
  let totalVolume = 0;
  let totalSets = 0;
  let totalMinutes = 0;
  let workoutsCompleted = 0;
  const muscleMap = new Map<string, number>();

  for (let i = 0; i < 7; i++) {
    const key = shiftDateKey(endDateKey, -i);
    const day = days[key];
    if (!day) continue;

    const t = getDayTotals(day);
    if (day.foodEntries.length > 0) {
      calSum += t.calories;
      protSum += t.protein;
      calDays += 1;
    }
    if (day.waterEntries.length > 0) {
      waterSum += t.waterMl;
      waterDays += 1;
    }
    if (typeof day.sleepHours === "number" && day.sleepHours > 0) {
      sleepSum += day.sleepHours;
      sleepDays += 1;
    }
    if (typeof day.steps === "number" && day.steps > 0) {
      stepsSum += day.steps;
      stepsDays += 1;
    }
    if (day.workout) {
      workoutsCompleted += 1;
      totalVolume += t.totalVolume;
      totalSets += t.completedSets;
      totalMinutes += day.workout.durationMinutes || 0;

      for (const ex of day.workout.exercises) {
        const done = ex.sets.filter((s) => s.completed).length;
        if (done > 0) {
          muscleMap.set(
            ex.muscleGroup,
            (muscleMap.get(ex.muscleGroup) ?? 0) + done
          );
        }
      }
    }
  }

  const muscleSets = Array.from(muscleMap.entries())
    .map(([muscleGroup, sets]) => ({ muscleGroup, sets }))
    .sort((a, b) => b.sets - a.sets);

  return {
    avgCalories: calDays > 0 ? Math.round(calSum / calDays) : null,
    avgProtein: calDays > 0 ? Math.round(protSum / calDays) : null,
    avgWaterMl: waterDays > 0 ? Math.round(waterSum / waterDays) : null,
    avgSleepHours:
      sleepDays > 0 ? Math.round((sleepSum / sleepDays) * 10) / 10 : null,
    avgSteps: stepsDays > 0 ? Math.round(stepsSum / stepsDays) : null,
    totalVolume: Math.round(totalVolume),
    totalSets,
    totalMinutes,
    workoutsCompleted,
    muscleSets,
  };
}
