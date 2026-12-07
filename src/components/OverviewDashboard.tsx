"use client";

import React, { useState } from "react";
import {
  Activity,
  ArrowRight,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  HeartPulse,
  Moon,
  Pill,
  Plus,
  Target,
  Trophy,
  Utensils,
  Zap,
} from "lucide-react";
import type { DayLog, NavTab, TrackerState } from "@/types/tracker";
import {
  computePersonalRecords,
  computeWeeklyMetrics,
  getDayTotals,
  hasAnyTrackerData,
} from "@/lib/storage";
import {
  formatShortDate,
  formatShortWeekday,
  getLastNDays,
  shiftDateKey,
} from "@/lib/date";

interface OverviewDashboardProps {
  state: TrackerState;
  selectedDate: string;
  dayLog: DayLog;
  streak: number;
  userName?: string;
  onQuickAddWater: (amountMl: number) => void;
  onNavigate: (tab: NavTab) => void;
}

function ProgressRing({
  percent,
  gradientId,
  fromColor,
  toColor,
  glowColor,
  size = 80,
  strokeWidth = 7,
}: {
  percent: number | null;
  gradientId: string;
  fromColor: string;
  toColor: string;
  glowColor: string;
  size?: number;
  strokeWidth?: number;
}) {
  const clamped =
    percent === null ? 0 : Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90 overflow-visible">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={fromColor} />
            <stop offset="100%" stopColor={toColor} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth={strokeWidth}
        />
        {percent !== null && clamped > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={`url(#${gradientId})`}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{
              filter: `drop-shadow(0 0 6px ${glowColor})`,
              transition: "stroke-dashoffset 600ms cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          />
        )}
      </svg>
      <span className="tabular-nums absolute text-sm font-bold tracking-tight text-white">
        {percent === null ? "—" : `${Math.round(clamped)}%`}
      </span>
    </div>
  );
}

export default function OverviewDashboard({
  state,
  selectedDate,
  dayLog,
  streak,
  userName,
  onQuickAddWater,
  onNavigate,
}: OverviewDashboardProps) {
  const [chartMetric, setChartMetric] = useState<
    "calories" | "water" | "volume"
  >("calories");

  const isBrandNew = !hasAnyTrackerData(state);
  const totals = getDayTotals(dayLog);
  const { goals } = state;

  const hasFoodToday = dayLog.foodEntries.length > 0;
  const hasWaterToday = dayLog.waterEntries.length > 0;

  const calPercent =
    goals.calories && goals.calories > 0
      ? (totals.calories / goals.calories) * 100
      : null;
  const calRemaining =
    goals.calories !== null ? goals.calories - totals.calories : null;

  const waterPercent =
    goals.waterMl && goals.waterMl > 0
      ? (totals.waterMl / goals.waterMl) * 100
      : null;

  const workoutPercent =
    dayLog.workout && totals.totalSets > 0
      ? (totals.completedSets / totals.totalSets) * 100
      : null;

  const last7Keys = getLastNDays(selectedDate, 7);
  const last7Data = last7Keys.map((dateKey) => {
    const t = getDayTotals(state.days[dateKey]);
    return {
      dateKey,
      label: formatShortWeekday(dateKey),
      shortDate: formatShortDate(dateKey),
      calories: t.calories,
      water: t.waterMl,
      volume: t.totalVolume,
      hasWorkout: t.hasWorkout,
    };
  });

  const weeklyWorkoutsDone = last7Data.filter((d) => d.hasWorkout).length;
  const prs = computePersonalRecords(state.days);
  const weekly = computeWeeklyMetrics(state.days, selectedDate);

  // Previous 7-day window for Weekly Check-In comparison
  const prev7Keys = getLastNDays(shiftDateKey(selectedDate, -7), 7);
  const summarizeWindow = (keys: string[]) => {
    let workouts = 0;
    let volume = 0;
    let calSum = 0;
    let calDays = 0;
    let protSum = 0;
    let stepsSum = 0;
    let stepsDays = 0;
    let sleepSum = 0;
    let sleepDays = 0;
    let latestWeight: number | null = null;

    for (const k of keys) {
      const d = state.days[k];
      if (!d) continue;
      const t = getDayTotals(d);
      if (t.hasWorkout) workouts += 1;
      volume += t.totalVolume;
      if (t.calories > 0) {
        calSum += t.calories;
        protSum += t.protein;
        calDays += 1;
      }
      if (typeof d.steps === "number" && d.steps > 0) {
        stepsSum += d.steps;
        stepsDays += 1;
      }
      if (typeof d.sleepHours === "number" && d.sleepHours > 0) {
        sleepSum += d.sleepHours;
        sleepDays += 1;
      }
      if (typeof d.bodyWeight === "number" && d.bodyWeight > 0) {
        latestWeight = d.bodyWeight;
      }
    }

    return {
      workouts,
      volume: Math.round(volume),
      avgCalories: calDays > 0 ? Math.round(calSum / calDays) : null,
      avgProtein: calDays > 0 ? Math.round(protSum / calDays) : null,
      avgSteps: stepsDays > 0 ? Math.round(stepsSum / stepsDays) : null,
      avgSleep: sleepDays > 0 ? Math.round((sleepSum / sleepDays) * 10) / 10 : null,
      latestWeight,
    };
  };

  const thisWeekStats = summarizeWindow(last7Keys);
  const prevWeekStats = summarizeWindow(prev7Keys);

  const hasChartData = last7Data.some((d) =>
    chartMetric === "calories"
      ? d.calories > 0
      : chartMetric === "water"
      ? d.water > 0
      : d.volume > 0
  );

  const maxChartValue = Math.max(
    1,
    ...last7Data.map((d) =>
      chartMetric === "calories"
        ? Math.max(d.calories, goals.calories ?? 0)
        : chartMetric === "water"
        ? Math.max(d.water, goals.waterMl ?? 0)
        : d.volume
    )
  );

  return (
    <div className="space-y-6">
      {/* Welcome Hero Banner (shown while no goals or logs exist yet) */}
      {isBrandNew && (
        <div className="glass-card relative overflow-hidden rounded-3xl p-5 sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gradient-to-br from-emerald-500/20 via-cyan-500/15 to-transparent blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-12 h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl"
          />

          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-300">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                <span>
                  Ready to train · Welcome
                  {userName ? `, ${userName}` : " to IronPulse"}
                </span>
              </div>

              <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Build momentum, one rep &amp; sip at a time.
              </h2>
              <p className="max-w-2xl text-xs leading-relaxed text-zinc-400 sm:text-sm">
                Everything starts fresh with zero preset data. Set your daily
                targets or log your first workout, meal, or water intake to watch
                your rings and trends come alive.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={() => onNavigate("progress")}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-3 text-xs font-bold text-zinc-950 shadow-lg shadow-emerald-500/25 transition hover:brightness-105 active:scale-95 sm:w-auto sm:py-2.5"
              >
                <Target className="h-4 w-4" />
                Set Daily Goals
              </button>
              <div className="grid grid-cols-2 gap-2.5 sm:flex">
                <button
                  type="button"
                  onClick={() => onNavigate("workout")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-xs font-semibold text-zinc-100 transition hover:bg-white/[0.1] active:scale-95 sm:py-2.5"
                >
                  <Dumbbell className="h-3.5 w-3.5 text-emerald-400" />
                  Log Workout
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("calories")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-xs font-semibold text-zinc-100 transition hover:bg-white/[0.1] active:scale-95 sm:py-2.5"
                >
                  <Utensils className="h-3.5 w-3.5 text-orange-400" />
                  Log Meal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Top Hero Metric Bento Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Calories Card */}
        <div className="glass-card glass-card-hover card-interactive animate-stagger-1 relative overflow-hidden rounded-3xl p-4 sm:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-orange-500/[0.08] to-transparent"
          />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-500/15 text-orange-400 ring-1 ring-orange-500/25">
                  <Flame className="h-3.5 w-3.5" />
                </span>
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-orange-300">
                  Calories
                </span>
              </div>
              <div className="tabular-nums mt-3 flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold tracking-tight text-white">
                  {hasFoodToday ? totals.calories.toLocaleString() : "—"}
                </span>
                <span className="text-xs font-medium text-zinc-400">
                  {goals.calories !== null
                    ? `/ ${goals.calories.toLocaleString()} kcal`
                    : hasFoodToday
                    ? "kcal"
                    : ""}
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-400">
                {calRemaining !== null
                  ? calRemaining >= 0
                    ? `${calRemaining.toLocaleString()} kcal remaining`
                    : `${Math.abs(calRemaining).toLocaleString()} kcal over goal`
                  : hasFoodToday
                  ? "Set a calorie target in Progress"
                  : "No meals logged yet"}
              </p>
            </div>
            <ProgressRing
              percent={calPercent}
              gradientId="ring-calories"
              fromColor="#fb923c"
              toColor="#f97316"
              glowColor="rgba(249,115,22,0.4)"
            />
          </div>

          <div className="relative mt-5 grid grid-cols-3 gap-2.5 border-t border-white/[0.06] pt-3.5">
            {[
              {
                label: "Protein",
                val: totals.protein,
                goal: goals.protein,
                bar: "bg-gradient-to-r from-emerald-400 to-teal-400",
              },
              {
                label: "Carbs",
                val: totals.carbs,
                goal: goals.carbs,
                bar: "bg-gradient-to-r from-amber-400 to-orange-400",
              },
              {
                label: "Fat",
                val: totals.fat,
                goal: goals.fat,
                bar: "bg-gradient-to-r from-rose-400 to-pink-500",
              },
            ].map((m) => (
              <div key={m.label}>
                <div className="flex items-center justify-between text-[11px] text-zinc-400">
                  <span>{m.label}</span>
                  <span className="tabular-nums font-semibold text-zinc-200">
                    {hasFoodToday ? `${m.val}g` : "—"}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                  {m.goal && m.goal > 0 && hasFoodToday ? (
                    <div
                      className={`h-full rounded-full ${m.bar} transition-all duration-500`}
                      style={{
                        width: `${Math.min(100, (m.val / m.goal) * 100)}%`,
                      }}
                    />
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onNavigate("calories")}
            className="group relative mt-4 flex w-full items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.04] px-3.5 py-2.5 text-xs font-semibold text-zinc-200 transition hover:bg-white/[0.08]"
          >
            <span>Log meals &amp; macros</span>
            <ArrowRight className="h-3.5 w-3.5 text-orange-400 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>

        {/* Water Intake Card */}
        <div className="glass-card glass-card-hover card-interactive animate-stagger-2 relative overflow-hidden rounded-3xl p-4 sm:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-cyan-500/[0.08] to-transparent"
          />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400 ring-1 ring-cyan-500/25">
                  <Droplets className="h-3.5 w-3.5" />
                </span>
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-cyan-300">
                  Water Intake
                </span>
              </div>
              <div className="tabular-nums mt-3 flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold tracking-tight text-white">
                  {hasWaterToday
                    ? `${(totals.waterMl / 1000).toFixed(2)}L`
                    : "—"}
                </span>
                {goals.waterMl !== null && (
                  <span className="text-xs font-medium text-zinc-400">
                    / {(goals.waterMl / 1000).toFixed(1)}L
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-zinc-400">
                {goals.waterMl !== null
                  ? totals.waterMl >= goals.waterMl
                    ? "Hydration goal reached!"
                    : `${(goals.waterMl - totals.waterMl).toLocaleString()} ml to go`
                  : hasWaterToday
                  ? `${totals.waterMl.toLocaleString()} ml logged today`
                  : "No water logged yet"}
              </p>
            </div>
            <ProgressRing
              percent={waterPercent}
              gradientId="ring-water"
              fromColor="#38bdf8"
              toColor="#06b6d4"
              glowColor="rgba(6,182,212,0.4)"
            />
          </div>

          <div className="relative mt-4 border-t border-white/[0.06] pt-3">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-500">
              Quick Add
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[250, 500, 750].map((ml) => (
                <button
                  key={ml}
                  type="button"
                  onClick={() => onQuickAddWater(ml)}
                  className="tabular-nums flex items-center justify-center gap-1 rounded-xl border border-cyan-500/25 bg-cyan-500/10 py-2.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20 active:scale-95 sm:py-1.5"
                >
                  <Plus className="h-3 w-3" />
                  {ml}ml
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("water")}
            className="group relative mt-3.5 flex w-full items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.04] px-3.5 py-2.5 text-xs font-semibold text-zinc-200 transition hover:bg-white/[0.08]"
          >
            <span>Open hydration tracker</span>
            <ArrowRight className="h-3.5 w-3.5 text-cyan-400 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>

        {/* Gym Workout Card */}
        <div className="glass-card glass-card-hover card-interactive animate-stagger-3 relative overflow-hidden rounded-3xl p-4 sm:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-emerald-500/[0.08] to-transparent"
          />
          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/25">
                  <Dumbbell className="h-3.5 w-3.5" />
                </span>
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-300">
                  Gym Session
                </span>
              </div>
              <div className="mt-3">
                <span className="block truncate text-2xl font-extrabold tracking-tight text-white">
                  {dayLog.workout
                    ? dayLog.workout.title || "Active Session"
                    : "—"}
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-400">
                {dayLog.workout
                  ? `${totals.completedSets}/${totals.totalSets} sets done · ${totals.exerciseCount} exercises`
                  : "No workout logged yet"}
              </p>
            </div>
            <ProgressRing
              percent={workoutPercent}
              gradientId="ring-workout"
              fromColor="#34d399"
              toColor="#10b981"
              glowColor="rgba(16,185,129,0.4)"
            />
          </div>

          <div className="relative mt-5 grid grid-cols-2 gap-2.5 border-t border-white/[0.06] pt-3.5">
            <div className="rounded-xl border border-white/[0.05] bg-black/30 px-3 py-2">
              <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                Total Volume
              </p>
              <p className="tabular-nums mt-0.5 text-sm font-bold text-zinc-100">
                {dayLog.workout && totals.totalVolume > 0
                  ? `${totals.totalVolume.toLocaleString()} ${goals.weightUnit}`
                  : "—"}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.05] bg-black/30 px-3 py-2">
              <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                Weekly Split
              </p>
              <p className="tabular-nums mt-0.5 text-sm font-bold text-zinc-100">
                {weeklyWorkoutsDone > 0 || goals.weeklyWorkouts !== null
                  ? goals.weeklyWorkouts !== null
                    ? `${weeklyWorkoutsDone} / ${goals.weeklyWorkouts} days`
                    : `${weeklyWorkoutsDone} days`
                  : "—"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("workout")}
            className="group relative mt-4 flex w-full items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/25"
          >
            <span>
              {dayLog.workout ? "Continue workout" : "Start a workout"}
            </span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>

      {/* Daily Activity, Recovery & Supplements Strip */}
      <div className="animate-stagger-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <button
          type="button"
          onClick={() => onNavigate("progress")}
          className="glass-card glass-card-hover flex items-center justify-between rounded-2xl p-4 text-left"
        >
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Steps Today
            </p>
            <p className="tabular-nums mt-1 text-lg font-extrabold text-white">
              {typeof dayLog.steps === "number" && dayLog.steps > 0
                ? dayLog.steps.toLocaleString()
                : "—"}
            </p>
            {goals.dailySteps ? (
              <p className="tabular-nums text-[11px] text-zinc-500">
                / {goals.dailySteps.toLocaleString()}
              </p>
            ) : null}
          </div>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <Footprints className="h-4 w-4" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("progress")}
          className="glass-card glass-card-hover flex items-center justify-between rounded-2xl p-4 text-left"
        >
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Sleep
            </p>
            <p className="tabular-nums mt-1 text-lg font-extrabold text-white">
              {typeof dayLog.sleepHours === "number" && dayLog.sleepHours > 0
                ? `${dayLog.sleepHours}h`
                : "—"}
            </p>
            {weekly.avgSleepHours !== null && (
              <p className="tabular-nums text-[11px] text-zinc-500">
                7d avg {weekly.avgSleepHours}h
              </p>
            )}
          </div>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
            <Moon className="h-4 w-4" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("progress")}
          className="glass-card glass-card-hover flex items-center justify-between rounded-2xl p-4 text-left"
        >
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Resting HR
            </p>
            <p className="tabular-nums mt-1 text-lg font-extrabold text-white">
              {typeof dayLog.restingHr === "number" && dayLog.restingHr > 0
                ? `${dayLog.restingHr} bpm`
                : "—"}
            </p>
          </div>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
            <HeartPulse className="h-4 w-4" />
          </span>
        </button>

        <div className="glass-card flex items-center justify-between rounded-2xl p-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              7d Avg Calories
            </p>
            <p className="tabular-nums mt-1 text-lg font-extrabold text-white">
              {weekly.avgCalories !== null
                ? `${weekly.avgCalories.toLocaleString()} kcal`
                : "—"}
            </p>
            {weekly.avgProtein !== null && (
              <p className="tabular-nums text-[11px] text-zinc-500">
                Avg {weekly.avgProtein}g protein
              </p>
            )}
          </div>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
            <Flame className="h-4 w-4" />
          </span>
        </div>

        <button
          type="button"
          onClick={() => onNavigate("supplements")}
          className="glass-card glass-card-hover card-interactive col-span-2 flex items-center justify-between rounded-2xl p-4 text-left lg:col-span-1"
        >
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Supplements
            </p>
            <p className="tabular-nums mt-1 text-lg font-extrabold text-white">
              {(state.supplements?.length ?? 0) > 0
                ? `${
                    (state.supplements ?? []).filter((s) =>
                      (dayLog.takenSupplements ?? []).includes(s.id)
                    ).length
                  } / ${state.supplements?.length ?? 0}`
                : "—"}
            </p>
          </div>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500/15 text-teal-400">
            <Pill className="h-4 w-4" />
          </span>
        </button>
      </div>

      {/* Bottom 2-Column Analytics */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* 7-Day Activity Chart */}
        <div className="glass-card min-w-0 rounded-3xl p-4 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold tracking-tight text-white">
                <Activity className="h-4 w-4 text-emerald-400" />
                7-Day Activity Pulse
              </h3>
              <p className="text-xs text-zinc-400">
                Rolling 7-day trend ending {formatShortDate(selectedDate)}
              </p>
            </div>
            <div className="grid w-full grid-cols-3 rounded-xl border border-white/[0.08] bg-black/40 p-1 text-xs sm:flex sm:w-auto">
              {(
                [
                  { id: "calories", label: "Calories" },
                  { id: "water", label: "Water" },
                  { id: "volume", label: "Volume" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setChartMetric(item.id)}
                  className={`rounded-lg px-3 py-1.5 font-semibold transition sm:py-1 ${
                    chartMetric === item.id
                      ? "bg-white/[0.1] text-white shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {!hasChartData ? (
            <div className="mt-6 flex h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-black/25 p-6 text-center">
              <p className="text-sm font-semibold text-zinc-300">
                No{" "}
                {chartMetric === "calories"
                  ? "meals"
                  : chartMetric === "water"
                  ? "water intake"
                  : "completed workout sets"}{" "}
                logged yet
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Add data to see your dynamic 7-day progress bars appear here.
              </p>
            </div>
          ) : (
            <div className="relative mt-6">
              {/* Subtle dashed horizontal reference lines */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-6 bottom-8 flex flex-col justify-between"
              >
                <div className="border-t border-dashed border-white/[0.06]" />
                <div className="border-t border-dashed border-white/[0.06]" />
                <div className="border-t border-dashed border-white/[0.06]" />
              </div>

              <div className="relative grid h-48 grid-cols-7 items-end gap-1 sm:gap-3">
                {last7Data.map((item) => {
                  const val =
                    chartMetric === "calories"
                      ? item.calories
                      : chartMetric === "water"
                      ? item.water
                      : item.volume;
                  const heightPct =
                    val > 0
                      ? Math.max(7, Math.round((val / maxChartValue) * 100))
                      : 0;
                  const isSelected = item.dateKey === selectedDate;

                  const barColor =
                    chartMetric === "calories"
                      ? "bg-gradient-to-t from-orange-600 via-orange-500 to-amber-400 shadow-[0_0_16px_-4px_rgba(249,115,22,0.5)]"
                      : chartMetric === "water"
                      ? "bg-gradient-to-t from-cyan-600 via-cyan-500 to-sky-400 shadow-[0_0_16px_-4px_rgba(6,182,212,0.5)]"
                      : "bg-gradient-to-t from-emerald-600 via-emerald-500 to-lime-400 shadow-[0_0_16px_-4px_rgba(16,185,129,0.5)]";

                  return (
                    <div
                      key={item.dateKey}
                      className="flex h-full min-w-0 flex-col items-center justify-end gap-1.5"
                    >
                      <span className="tabular-nums w-full truncate text-center text-[9px] font-medium text-zinc-400 sm:text-[10px]">
                        {val <= 0
                          ? "—"
                          : chartMetric === "water"
                          ? `${(val / 1000).toFixed(1)}L`
                          : val.toLocaleString()}
                      </span>
                      <div className="flex h-32 w-full items-end justify-center rounded-xl border border-white/[0.04] bg-black/35 p-1">
                        {val > 0 && (
                          <div
                            className={`w-full rounded-lg transition-all duration-500 ${barColor} ${
                              isSelected
                                ? "ring-2 ring-white/50"
                                : "opacity-85 hover:opacity-100"
                            }`}
                            style={{ height: `${heightPct}%` }}
                          />
                        )}
                      </div>
                      <div className="text-center">
                        <p
                          className={`text-xs font-semibold ${
                            isSelected ? "text-white" : "text-zinc-400"
                          }`}
                        >
                          {item.label}
                        </p>
                        {item.hasWorkout && (
                          <span
                            title="Workout logged"
                            className="mx-auto mt-0.5 block h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]"
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Streak & Personal Records */}
        <div className="glass-card flex min-w-0 flex-col justify-between gap-4 rounded-3xl p-4 sm:p-6 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-bold tracking-tight text-white">
                <Trophy className="h-4 w-4 text-amber-400" />
                Top Lifts &amp; Streak
              </h3>
              <span className="tabular-nums inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-300">
                <Zap className="h-3.5 w-3.5" />
                {streak > 0 ? `${streak} day streak` : "Welcome"}
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {prs.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/10 bg-black/25 p-7 text-center text-xs leading-relaxed text-zinc-400">
                  No lifts recorded yet. Log weighted sets in Workouts to
                  automatically track your Personal Records.
                </div>
              ) : (
                prs.slice(0, 4).map((pr, idx) => (
                  <div
                    key={pr.exercise}
                    className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-black/30 px-3.5 py-2.5 transition hover:border-white/[0.12]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/15 text-[11px] font-bold text-amber-300">
                        #{idx + 1}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-zinc-100">
                          {pr.exercise}
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          {formatShortDate(pr.date)}
                        </p>
                      </div>
                    </div>
                    <div className="tabular-nums text-right">
                      <p className="text-sm font-extrabold text-emerald-400">
                        {pr.maxWeight} {goals.weightUnit}
                      </p>
                      <p className="text-[11px] text-zinc-400">{pr.reps} reps</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {weekly.muscleSets.length > 0 && (
              <div className="mt-4 border-t border-white/[0.06] pt-3">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  7-Day Muscle Split (Completed Sets)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {weekly.muscleSets.map((m) => (
                    <span
                      key={m.muscleGroup}
                      className="tabular-nums rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300"
                    >
                      {m.muscleGroup}: {m.sets}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate("progress")}
            className="group flex w-full items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.04] px-3.5 py-2.5 text-xs font-semibold text-zinc-200 transition hover:bg-white/[0.08]"
          >
            <span>Body weight &amp; goal settings</span>
            <ArrowRight className="h-3.5 w-3.5 text-violet-400 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>

      {/* Weekly Check-In & Comparison (This Week vs Last Week) */}
      <div className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3.5">
          <div>
            <h3 className="text-sm font-bold text-white">
              Weekly Check-In (This Week vs. Last Week)
            </h3>
            <p className="text-xs text-zinc-400">
              Comparing 7 days ending {formatShortDate(selectedDate)} against the prior 7 days
            </p>
          </div>
          {thisWeekStats.latestWeight !== null &&
            prevWeekStats.latestWeight !== null && (
              <span className="tabular-nums rounded-full border border-violet-500/30 bg-violet-500/15 px-3 py-1 text-xs font-bold text-violet-200">
                Weight Δ:{" "}
                {thisWeekStats.latestWeight - prevWeekStats.latestWeight >= 0
                  ? "+"
                  : ""}
                {Math.round(
                  (thisWeekStats.latestWeight - prevWeekStats.latestWeight) * 10
                ) / 10}{" "}
                {goals.weightUnit}
              </span>
            )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            {
              label: "Workouts",
              curr: `${thisWeekStats.workouts}`,
              prev: `${prevWeekStats.workouts}`,
              delta: thisWeekStats.workouts - prevWeekStats.workouts,
              unit: "",
            },
            {
              label: "Total Volume",
              curr: thisWeekStats.volume > 0 ? thisWeekStats.volume.toLocaleString() : "—",
              prev: prevWeekStats.volume > 0 ? prevWeekStats.volume.toLocaleString() : "—",
              delta: thisWeekStats.volume - prevWeekStats.volume,
              unit: ` ${goals.weightUnit}`,
            },
            {
              label: "Avg Calories",
              curr: thisWeekStats.avgCalories !== null ? `${thisWeekStats.avgCalories}` : "—",
              prev: prevWeekStats.avgCalories !== null ? `${prevWeekStats.avgCalories}` : "—",
              delta:
                thisWeekStats.avgCalories !== null && prevWeekStats.avgCalories !== null
                  ? thisWeekStats.avgCalories - prevWeekStats.avgCalories
                  : null,
              unit: " kcal",
            },
            {
              label: "Avg Protein",
              curr: thisWeekStats.avgProtein !== null ? `${thisWeekStats.avgProtein}g` : "—",
              prev: prevWeekStats.avgProtein !== null ? `${prevWeekStats.avgProtein}g` : "—",
              delta:
                thisWeekStats.avgProtein !== null && prevWeekStats.avgProtein !== null
                  ? thisWeekStats.avgProtein - prevWeekStats.avgProtein
                  : null,
              unit: "g",
            },
            {
              label: "Avg Steps / Sleep",
              curr:
                thisWeekStats.avgSteps !== null || thisWeekStats.avgSleep !== null
                  ? `${thisWeekStats.avgSteps?.toLocaleString() ?? "—"} · ${
                      thisWeekStats.avgSleep ?? "—"
                    }h`
                  : "—",
              prev:
                prevWeekStats.avgSteps !== null || prevWeekStats.avgSleep !== null
                  ? `${prevWeekStats.avgSteps?.toLocaleString() ?? "—"} · ${
                      prevWeekStats.avgSleep ?? "—"
                    }h`
                  : "—",
              delta: null,
              unit: "",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-white/[0.06] bg-black/35 p-3.5"
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                {stat.label}
              </p>
              <p className="tabular-nums mt-1 text-lg font-extrabold text-white">
                {stat.curr}
              </p>
              <div className="mt-1 flex items-center justify-between gap-1 text-[11px] text-zinc-400 tabular-nums">
                <span>Last: {stat.prev}</span>
                {stat.delta !== null && stat.delta !== 0 && (
                  <span
                    className={
                      stat.delta > 0 ? "text-emerald-300" : "text-amber-300"
                    }
                  >
                    {stat.delta > 0 ? "▲" : "▼"} {Math.abs(stat.delta)}
                    {stat.unit}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
