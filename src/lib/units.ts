import type { LengthUnit, TrackerState, WeightUnit } from "@/types/tracker";

// Exact international avoirdupois pound: 1 lb = 0.45359237 kg
export const LB_PER_KG = 1 / 0.45359237; // ~2.20462262185
export const KG_PER_LB = 0.45359237;

// Exact international inch: 1 in = 2.54 cm
export const CM_PER_IN = 2.54;
export const IN_PER_CM = 1 / 2.54;

export function convertLength(
  value: number,
  from: LengthUnit,
  to: LengthUnit,
  decimals = 1
): number {
  if (from === to) return value;
  const raw = from === "cm" ? value * IN_PER_CM : value * CM_PER_IN;
  const factor = Math.pow(10, decimals);
  return Math.round(raw * factor) / factor;
}

export function toCm(value: number, unit: LengthUnit): number {
  return unit === "cm" ? value : value * CM_PER_IN;
}

export function fromCm(cm: number, unit: LengthUnit, decimals = 1): number {
  const raw = unit === "cm" ? cm : cm * IN_PER_CM;
  const factor = Math.pow(10, decimals);
  return Math.round(raw * factor) / factor;
}

export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalInches = Math.round(cm * IN_PER_CM);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return { feet, inches };
}

export function feetInchesToCm(feet: number, inches: number): number {
  const totalInches = feet * 12 + inches;
  return Math.round(totalInches * CM_PER_IN * 10) / 10;
}

export function parseHeightToCm(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;
  // Support 5'10, 5' 10", 5ft 10in
  const ftInMatch = s.match(/^(\d+)\s*(?:'|ft|feet)\s*(\d+(?:\.\d+)?)?\s*(?:"|in)?$/i);
  if (ftInMatch) {
    const ft = Number(ftInMatch[1]);
    const inch = Number(ftInMatch[2] || "0");
    if (Number.isFinite(ft) && Number.isFinite(inch) && ft > 0) {
      return feetInchesToCm(ft, inch);
    }
  }
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : null;
}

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
