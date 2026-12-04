import type { WaterPlan } from "@/types/tracker";
import { generateId } from "./date";

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

export function formatSlotTime(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function slotMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/** Splits a daily goal into evenly spaced drinking slots between two hours. */
export function buildWaterPlan(
  dailyGoalMl: number,
  startHour = 8,
  endHour = 21,
  slotCount?: number
): WaterPlan {
  const goal = clamp(Math.round(dailyGoalMl), 500, 8000);
  const sh = clamp(Math.round(startHour), 0, 22);
  const eh = clamp(Math.round(endHour), sh + 1, 23);
  const count = clamp(slotCount ?? Math.round(goal / 300), 4, 14);

  const span = (eh - sh) * 60;
  const step = count > 1 ? span / (count - 1) : 0;
  const base = Math.floor(goal / count / 10) * 10;
  const amounts = Array<number>(count).fill(base);
  amounts[count - 1] += goal - base * count;

  const slots = amounts.map((amountMl, i) => {
    const minutes = sh * 60 + Math.round(step * i);
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return {
      id: generateId(),
      time: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
      amountMl,
    };
  });

  return { slots, remindersEnabled: true };
}
