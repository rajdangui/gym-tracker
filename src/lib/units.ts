import type { TrackerState, WeightUnit } from "@/types/tracker";

// Exact international avoirdupois pound: 1 lb = 0.45359237 kg
export const LB_PER_KG = 1 / 0.45359237; // ~2.20462262185
export const KG_PER_LB = 0.45359237;

export function convertWeight(
  value: number,
  from: WeightUnit,
  to: WeightUnit,
  decimals = 1
): number {
  if (from === to) return value;
  const raw = from === "kg" ? value * LB_PER_KG : value * KG_PER_LB;
  const factor = Math.pow(10, decimals);
  return Math.round(raw * factor) / factor;
}

export function toKg(value: number, unit: WeightUnit): number {
  return unit === "kg" ? value : value * KG_PER_LB;
}

export function fromKg(kg: number, unit: WeightUnit, decimals = 1): number {
  const raw = unit === "kg" ? kg : kg * LB_PER_KG;
  const factor = Math.pow(10, decimals);
  return Math.round(raw * factor) / factor;
}

/**
 * Converts all stored weights across goals, daily weigh-ins, and workout sets
 * when the user switches between kg and lb.
 */
export function convertTrackerWeights(
  state: TrackerState,
  nextUnit: WeightUnit
): TrackerState {
  const prevUnit = state.goals.weightUnit;
  if (prevUnit === nextUnit) return state;

  const nextDays: TrackerState["days"] = {};
  for (const [dateKey, day] of Object.entries(state.days)) {
    nextDays[dateKey] = {
      ...day,
      bodyWeight:
        typeof day.bodyWeight === "number" && day.bodyWeight > 0
          ? convertWeight(day.bodyWeight, prevUnit, nextUnit, 1)
          : day.bodyWeight,
      workout: day.workout
        ? {
            ...day.workout,
            exercises: day.workout.exercises.map((ex) => ({
              ...ex,
              sets: ex.sets.map((s) => ({
                ...s,
                weight:
                  s.weight > 0
                    ? convertWeight(s.weight, prevUnit, nextUnit, 1)
                    : 0,
              })),
            })),
          }
        : null,
    };
  }

  return {
    ...state,
    goals: {
      ...state.goals,
      weightUnit: nextUnit,
      targetWeight:
        state.goals.targetWeight !== null && state.goals.targetWeight > 0
          ? convertWeight(state.goals.targetWeight, prevUnit, nextUnit, 1)
          : state.goals.targetWeight,
    },
    days: nextDays,
  };
}
