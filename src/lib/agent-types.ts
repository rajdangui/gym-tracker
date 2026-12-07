import type {
  LengthUnit,
  MealCategory,
  MuscleGroup,
  NavTab,
  SupplementTiming,
  WeekdayKey,
  WeeklyPlanDay,
  WeightUnit,
} from "@/types/tracker";
import { buildWaterPlan, formatSlotTime } from "./water-plan";

export interface GoalPatch {
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  waterMl?: number;
  weeklyWorkouts?: number;
  targetWeight?: number;
}

export type AgentAction =
  | { type: "set_goals"; goals: GoalPatch }
  | { type: "log_water"; amountMl: number }
  | {
      type: "setup_water_plan";
      dailyGoalMl: number;
      startHour: number;
      endHour: number;
    }
  | { type: "clear_water_plan" }
  | {
      type: "log_food";
      name: string;
      meal: MealCategory;
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
    }
  | { type: "log_body_weight"; weight: number }
  | {
      type: "log_wellness";
      steps?: number;
      sleepHours?: number;
      restingHr?: number;
    }
  | {
      type: "set_units";
      weightUnit?: WeightUnit;
      lengthUnit?: LengthUnit;
    }
  | {
      type: "start_workout";
      templateId?: string;
      title?: string;
      exercises?: Array<{ name: string; muscleGroup?: string }>;
    }
  | {
      type: "add_exercise";
      name: string;
      muscleGroup?: MuscleGroup;
      sets?: number;
      day?: WeekdayKey;
    }
  | {
      type: "add_supplement";
      name: string;
      dosage: string;
      timing: SupplementTiming;
    }
  | {
      type: "setup_weekly_plan";
      days: WeeklyPlanDay[];
    }
  | { type: "navigate"; tab: NavTab };

const TABS: NavTab[] = [
  "overview",
  "workout",
  "calories",
  "water",
  "supplements",
  "progress",
  "profile",
  "settings",
];
const SUPP_TIMINGS: SupplementTiming[] = [
  "Morning",
  "Pre-Workout",
  "Post-Workout",
  "With Meal",
  "Before Bed",
];
const MEALS: MealCategory[] = ["Breakfast", "Lunch", "Dinner", "Snacks"];
const MUSCLES = ["Chest", "Back", "Legs", "Shoulders", "Arms", "Core", "Cardio"];
const WEEKDAYS: WeekdayKey[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

function num(v: unknown, lo: number, hi: number): number | undefined {
  const n = typeof v === "string" ? Number(v) : (v as number);
  if (typeof n !== "number" || Number.isNaN(n)) return undefined;
  if (n < lo || n > hi) return undefined;
  return n;
}

/** Validates a tool call coming from the model (or any untrusted source). */
export function sanitizeToolCall(
  name: string,
  raw: unknown
): AgentAction | null {
  const a = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;

  switch (name) {
    case "set_goals": {
      const goals: GoalPatch = {};
      const calories = num(a.calories, 500, 10000);
      const protein = num(a.protein, 10, 600);
      const carbs = num(a.carbs, 10, 1000);
      const fat = num(a.fat, 10, 500);
      const waterMl = num(a.waterMl, 500, 10000);
      const weeklyWorkouts = num(a.weeklyWorkouts, 1, 7);
      const targetWeight = num(a.targetWeight, 20, 400);
      if (calories !== undefined) goals.calories = Math.round(calories);
      if (protein !== undefined) goals.protein = Math.round(protein);
      if (carbs !== undefined) goals.carbs = Math.round(carbs);
      if (fat !== undefined) goals.fat = Math.round(fat);
      if (waterMl !== undefined) goals.waterMl = Math.round(waterMl);
      if (weeklyWorkouts !== undefined)
        goals.weeklyWorkouts = Math.round(weeklyWorkouts);
      if (targetWeight !== undefined) goals.targetWeight = targetWeight;
      return Object.keys(goals).length ? { type: "set_goals", goals } : null;
    }
    case "log_water": {
      const amountMl = num(a.amountMl, 50, 5000);
      return amountMl !== undefined
        ? { type: "log_water", amountMl: Math.round(amountMl) }
        : null;
    }
    case "setup_water_plan": {
      const dailyGoalMl = num(a.dailyGoalMl, 500, 8000);
      if (dailyGoalMl === undefined) return null;
      return {
        type: "setup_water_plan",
        dailyGoalMl: Math.round(dailyGoalMl),
        startHour: num(a.startHour, 0, 22) ?? 8,
        endHour: num(a.endHour, 1, 23) ?? 21,
      };
    }
    case "clear_water_plan":
      return { type: "clear_water_plan" };
    case "log_food": {
      const calories = num(a.calories, 1, 5000);
      const title = typeof a.name === "string" ? a.name.trim() : "";
      if (calories === undefined || !title) return null;
      const meal = MEALS.includes(a.meal as MealCategory)
        ? (a.meal as MealCategory)
        : "Snacks";
      return {
        type: "log_food",
        name: title.slice(0, 80),
        meal,
        calories: Math.round(calories),
        protein: Math.round(num(a.protein, 0, 500) ?? 0),
        carbs: Math.round(num(a.carbs, 0, 800) ?? 0),
        fat: Math.round(num(a.fat, 0, 400) ?? 0),
      };
    }
    case "log_body_weight": {
      const weight = num(a.weight, 20, 400);
      return weight !== undefined ? { type: "log_body_weight", weight } : null;
    }
    case "log_wellness": {
      const steps = num(a.steps, 1, 150000);
      const sleepHours = num(a.sleepHours, 0.5, 24);
      const restingHr = num(a.restingHr, 30, 220);
      if (steps === undefined && sleepHours === undefined && restingHr === undefined) {
        return null;
      }
      return {
        type: "log_wellness",
        steps: steps !== undefined ? Math.round(steps) : undefined,
        sleepHours:
          sleepHours !== undefined ? Math.round(sleepHours * 10) / 10 : undefined,
        restingHr: restingHr !== undefined ? Math.round(restingHr) : undefined,
      };
    }
    case "set_units": {
      const weightUnit =
        a.weightUnit === "kg" || a.weightUnit === "lb" ? a.weightUnit : undefined;
      const lengthUnit =
        a.lengthUnit === "cm" || a.lengthUnit === "in" ? a.lengthUnit : undefined;
      if (!weightUnit && !lengthUnit) return null;
      return { type: "set_units", weightUnit, lengthUnit };
    }
    case "start_workout": {
      const VALID_TEMPLATES = [
        "push",
        "pull",
        "legs",
        "fullbody",
        "upper",
        "lower",
        "chest_triceps",
        "back_biceps",
        "shoulders_arms",
        "chest_back",
        "strength_5x5",
        "hiit_fatloss",
      ];
      const templateId =
        typeof a.templateId === "string" && VALID_TEMPLATES.includes(a.templateId)
          ? a.templateId
          : undefined;
      const exercises = Array.isArray(a.exercises)
        ? a.exercises
            .map((e) => {
              const ex = e as Record<string, unknown>;
              const nm = typeof ex.name === "string" ? ex.name.trim() : "";
              if (!nm) return null;
              return {
                name: nm.slice(0, 60),
                muscleGroup: MUSCLES.includes(ex.muscleGroup as string)
                  ? (ex.muscleGroup as string)
                  : undefined,
              };
            })
            .filter(
              (e): e is { name: string; muscleGroup: string | undefined } =>
                e !== null
            )
            .slice(0, 12)
        : undefined;
      const title = typeof a.title === "string" ? a.title.slice(0, 60) : undefined;
      if (!templateId && !(exercises && exercises.length) && !title) return null;
      return { type: "start_workout", templateId, title, exercises };
    }
    case "add_exercise": {
      const name = typeof a.name === "string" ? a.name.trim() : "";
      if (!name) return null;
      const mg = MUSCLES.includes(a.muscleGroup as string)
        ? (a.muscleGroup as MuscleGroup)
        : undefined;
      const sets = num(a.sets, 1, 10);
      const dayRaw = typeof a.day === "string" ? a.day.toLowerCase().slice(0, 3) : "";
      const day = WEEKDAYS.includes(dayRaw as WeekdayKey)
        ? (dayRaw as WeekdayKey)
        : undefined;
      return {
        type: "add_exercise",
        name: name.slice(0, 60),
        muscleGroup: mg,
        sets: sets ? Math.round(sets) : 3,
        day,
      };
    }
    case "add_supplement": {
      const name = typeof a.name === "string" ? a.name.trim() : "";
      if (!name) return null;
      const dosage =
        typeof a.dosage === "string" && a.dosage.trim()
          ? a.dosage.trim().slice(0, 40)
          : "1 serving";
      const timing = SUPP_TIMINGS.includes(a.timing as SupplementTiming)
        ? (a.timing as SupplementTiming)
        : "Morning";
      return { type: "add_supplement", name: name.slice(0, 60), dosage, timing };
    }
    case "setup_weekly_plan": {
      if (!Array.isArray(a.days) || a.days.length === 0) return null;
      const days: WeeklyPlanDay[] = [];
      for (const rawDay of a.days.slice(0, 7)) {
        if (!rawDay || typeof rawDay !== "object") continue;
        const d = rawDay as Record<string, unknown>;
        const dayKey =
          typeof d.day === "string" ? d.day.toLowerCase().slice(0, 3) : "";
        if (!WEEKDAYS.includes(dayKey as WeekdayKey)) continue;
        const isRest = Boolean(d.isRest);
        const title =
          typeof d.title === "string" && d.title.trim()
            ? d.title.trim().slice(0, 60)
            : isRest
            ? "Rest / Recovery"
            : "Workout";
        const notes =
          typeof d.notes === "string" && d.notes.trim()
            ? d.notes.trim().slice(0, 140)
            : undefined;
        const exercises = Array.isArray(d.exercises)
          ? d.exercises
              .map((exRaw) => {
                if (!exRaw || typeof exRaw !== "object") return null;
                const ex = exRaw as Record<string, unknown>;
                const nm = typeof ex.name === "string" ? ex.name.trim() : "";
                if (!nm) return null;
                const mg = MUSCLES.includes(ex.muscleGroup as string)
                  ? (ex.muscleGroup as MuscleGroup)
                  : "Chest";
                const sets = Math.min(
                  10,
                  Math.max(1, Math.round(Number(ex.sets) || 3))
                );
                const targetReps =
                  typeof ex.targetReps === "string" && ex.targetReps.trim()
                    ? ex.targetReps.trim().slice(0, 16)
                    : undefined;
                return {
                  name: nm.slice(0, 60),
                  muscleGroup: mg,
                  sets,
                  targetReps,
                };
              })
              .filter((x): x is NonNullable<typeof x> => x !== null)
              .slice(0, 12)
          : [];
        days.push({
          day: dayKey as WeekdayKey,
          title,
          isRest: isRest || exercises.length === 0,
          notes,
          exercises,
        });
      }
      if (days.length === 0) return null;
      return { type: "setup_weekly_plan", days };
    }
    case "navigate":
      return TABS.includes(a.tab as NavTab)
        ? { type: "navigate", tab: a.tab as NavTab }
        : null;
    default:
      return null;
  }
}

export function describeAction(a: AgentAction): string {
  switch (a.type) {
    case "set_goals": {
      const g = a.goals;
      const parts: string[] = [];
      if (g.calories) parts.push(`${g.calories} kcal`);
      if (g.protein) parts.push(`${g.protein}g protein`);
      if (g.carbs) parts.push(`${g.carbs}g carbs`);
      if (g.fat) parts.push(`${g.fat}g fat`);
      if (g.waterMl) parts.push(`${(g.waterMl / 1000).toFixed(1)}L water`);
      if (g.weeklyWorkouts) parts.push(`${g.weeklyWorkouts} workouts/week`);
      if (g.targetWeight) parts.push(`target weight ${g.targetWeight}`);
      return `Set daily targets: ${parts.join(", ")}`;
    }
    case "log_water":
      return `Log ${a.amountMl} ml of water`;
    case "setup_water_plan": {
      const plan = buildWaterPlan(a.dailyGoalMl, a.startHour, a.endHour);
      const first = plan.slots[0];
      const last = plan.slots[plan.slots.length - 1];
      return `Water plan: ${(a.dailyGoalMl / 1000).toFixed(1)}L/day in ${
        plan.slots.length
      } slots (~${first.amountMl} ml each), ${formatSlotTime(
        first.time
      )} to ${formatSlotTime(last.time)}, with reminders`;
    }
    case "clear_water_plan":
      return "Remove your water plan and reminders";
    case "log_food":
      return `Log ${a.name} (${a.calories} kcal · P${a.protein} C${a.carbs} F${a.fat}) to ${a.meal}`;
    case "log_body_weight":
      return `Log body weight: ${a.weight}`;
    case "log_wellness": {
      const parts: string[] = [];
      if (a.steps !== undefined) parts.push(`${a.steps.toLocaleString()} steps`);
      if (a.sleepHours !== undefined) parts.push(`${a.sleepHours}h sleep`);
      if (a.restingHr !== undefined) parts.push(`${a.restingHr} bpm RHR`);
      return `Log wellness: ${parts.join(", ")}`;
    }
    case "set_units": {
      const parts: string[] = [];
      if (a.weightUnit) parts.push(`weight to ${a.weightUnit}`);
      if (a.lengthUnit) parts.push(`length to ${a.lengthUnit}`);
      return `Switch units: ${parts.join(", ")}`;
    }
    case "start_workout":
      return a.templateId
        ? `Start ${a.templateId.replace(/_/g, " ")} workout`
        : `Start workout${a.title ? `: ${a.title}` : ""}${
            a.exercises?.length ? ` (${a.exercises.length} exercises)` : ""
          }`;
    case "add_exercise":
      return `Add exercise "${a.name}" (${a.sets ?? 3} sets) to ${
        a.day ? `${a.day.toUpperCase()} split` : "your current workout"
      } without replacing existing sets`;
    case "add_supplement":
      return `Add supplement: ${a.name} (${a.dosage}, ${a.timing})`;
    case "setup_weekly_plan": {
      const trainingDays = a.days.filter((d) => !d.isRest).length;
      const restDays = a.days.length - trainingDays;
      return `Save weekly workout plan (${trainingDays} training days, ${restDays} rest days)`;
    }
    case "navigate":
      return `Open ${a.tab}`;
  }
}

export const AGENT_TOOLS = [
  {
    type: "function",
    function: {
      name: "set_goals",
      description:
        "Set the user's daily/weekly targets. Only include fields the user wants set.",
      parameters: {
        type: "object",
        properties: {
          calories: { type: "number", description: "Daily kcal" },
          protein: { type: "number", description: "Daily grams" },
          carbs: { type: "number", description: "Daily grams" },
          fat: { type: "number", description: "Daily grams" },
          waterMl: { type: "number", description: "Daily water in ml" },
          weeklyWorkouts: { type: "number", description: "1-7" },
          targetWeight: { type: "number" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "log_water",
      description: "Log water the user just drank.",
      parameters: {
        type: "object",
        properties: { amountMl: { type: "number" } },
        required: ["amountMl"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "setup_water_plan",
      description:
        "Create a daily drinking schedule (evenly spaced slots with reminders) for a daily water goal. Also sets the daily water goal.",
      parameters: {
        type: "object",
        properties: {
          dailyGoalMl: { type: "number" },
          startHour: { type: "number", description: "First drink hour 0-22, default 8" },
          endHour: { type: "number", description: "Last drink hour 1-23, default 21" },
        },
        required: ["dailyGoalMl"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "clear_water_plan",
      description: "Remove the water schedule and reminders.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "log_food",
      description:
        "Log a meal or food item with estimated calories and macros.",
      parameters: {
        type: "object",
        properties: {
          name: { type: "string" },
          meal: { type: "string", enum: ["Breakfast", "Lunch", "Dinner", "Snacks"] },
          calories: { type: "number" },
          protein: { type: "number" },
          carbs: { type: "number" },
          fat: { type: "number" },
        },
        required: ["name", "meal", "calories"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "log_body_weight",
      description: "Log the user's body weight for the selected day.",
      parameters: {
        type: "object",
        properties: { weight: { type: "number" } },
        required: ["weight"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "add_exercise",
      description:
        "Safely APPEND a single exercise to the user's current active workout (or to a specific day in their saved weekly split) WITHOUT erasing existing exercises or logged sets. ALWAYS use this instead of start_workout when adding an exercise.",
      parameters: {
        type: "object",
        properties: {
          name: { type: "string" },
          muscleGroup: {
            type: "string",
            enum: ["Chest", "Back", "Legs", "Shoulders", "Arms", "Core", "Cardio"],
          },
          sets: { type: "number" },
          day: {
            type: "string",
            enum: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"],
          },
        },
        required: ["name"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "start_workout",
      description:
        "ONLY use to start a brand-new workout when no workout is logged yet. NEVER use this to add an exercise to an existing workout (use add_exercise instead).",
      parameters: {
        type: "object",
        properties: {
          templateId: {
            type: "string",
            enum: [
              "push",
              "pull",
              "legs",
              "fullbody",
              "upper",
              "lower",
              "chest_triceps",
              "back_biceps",
              "shoulders_arms",
              "chest_back",
              "strength_5x5",
              "hiit_fatloss",
            ],
          },
          title: { type: "string" },
          exercises: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                muscleGroup: {
                  type: "string",
                  enum: ["Chest", "Back", "Legs", "Shoulders", "Arms", "Core", "Cardio"],
                },
              },
              required: ["name"],
            },
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "setup_weekly_plan",
      description:
        "Save or update the user's full weekly workout schedule (Monday–Sunday) with exercises, sets, target reps, muscle groups, and rest days.",
      parameters: {
        type: "object",
        properties: {
          days: {
            type: "array",
            items: {
              type: "object",
              properties: {
                day: {
                  type: "string",
                  enum: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"],
                },
                title: { type: "string" },
                isRest: { type: "boolean" },
                notes: { type: "string" },
                exercises: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      name: { type: "string" },
                      muscleGroup: {
                        type: "string",
                        enum: [
                          "Chest",
                          "Back",
                          "Legs",
                          "Shoulders",
                          "Arms",
                          "Core",
                          "Cardio",
                        ],
                      },
                      sets: { type: "number" },
                      targetReps: { type: "string" },
                    },
                    required: ["name"],
                  },
                },
              },
              required: ["day", "title", "isRest"],
            },
          },
        },
        required: ["days"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "log_wellness",
      description: "Log daily steps, sleep hours, or resting heart rate.",
      parameters: {
        type: "object",
        properties: {
          steps: { type: "number" },
          sleepHours: { type: "number" },
          restingHr: { type: "number" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "set_units",
      description: "Switch app weight units (kg/lb) or length units (cm/in).",
      parameters: {
        type: "object",
        properties: {
          weightUnit: { type: "string", enum: ["kg", "lb"] },
          lengthUnit: { type: "string", enum: ["cm", "in"] },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "add_supplement",
      description: "Add a supplement to the user's daily stack.",
      parameters: {
        type: "object",
        properties: {
          name: { type: "string" },
          dosage: { type: "string" },
          timing: {
            type: "string",
            enum: ["Morning", "Pre-Workout", "Post-Workout", "With Meal", "Before Bed"],
          },
        },
        required: ["name"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "navigate",
      description: "Open a section of the app.",
      parameters: {
        type: "object",
        properties: {
          tab: {
            type: "string",
            enum: ["overview", "workout", "calories", "water", "supplements", "progress", "profile", "settings"],
          },
        },
        required: ["tab"],
      },
    },
  },
];
