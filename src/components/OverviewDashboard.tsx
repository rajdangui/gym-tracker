"use client";

import React, { useState } from "react";
import {
  Activity,
  ArrowRight,
  Droplets,
  Dumbbell,
  Flame,
  Plus,
  Trophy,
  Zap,
} from "lucide-react";
import type { DayLog, NavTab, TrackerState } from "@/types/tracker";
import {
  computePersonalRecords,
  getDayTotals,
} from "@/lib/storage";
import { formatShortDate, formatShortWeekday, getLastNDays } from "@/lib/date";

interface OverviewDashboardProps {
  state: TrackerState;
  selectedDate: string;
  dayLog: DayLog;
  streak: number;
  onQuickAddWater: (amountMl: number) => void;
  onNavigate: (tab: NavTab) => void;
}

function ProgressRing({
  percent,
  colorClass,
  size = 76,
  strokeWidth = 7,
}: {
  percent: number;
  colorClass: string;
  size?: number;
  strokeWidth?: number;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-zinc-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={`${colorClass} transition-all duration-500`}
        />
      </svg>
      <span className="absolute text-sm font-semibold text-zinc-100">
        {Math.round(clamped)}%
      </span>
    </div>
  );
}

export default function OverviewDashboard({
  state,
  selectedDate,
  dayLog,
  streak,
  onQuickAddWater,
  onNavigate,
}: OverviewDashboardProps) {
  const [chartMetric, setChartMetric] = useState<"calories" | "water" | "volume">("calories");

  const totals = getDayTotals(dayLog);
  const { goals } = state;

  const calPercent = goals.calories > 0 ? (totals.calories / goals.calories) * 100 : 0;
  const calRemaining = goals.calories - totals.calories;
  const waterPercent = goals.waterMl > 0 ? (totals.waterMl / goals.waterMl) * 100 : 0;
  const workoutPercent =
    totals.totalSets > 0 ? (totals.completedSets / totals.totalSets) * 100 : 0;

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

  const maxChartValue = Math.max(
    1,
    ...last7Data.map((d) =>
      chartMetric === "calories"
        ? Math.max(d.calories, goals.calories)
        : chartMetric === "water"
        ? Math.max(d.water, goals.waterMl)
        : d.volume
    )
  );

  return (
    <div className="space-y-6">
      {/* Top Hero Metric Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Calories Card */}
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-5 shadow-lg backdrop-blur">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-orange-400">
                <Flame className="h-4 w-4" />
                <span>Calories</span>
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-3xl font-bold tracking-tight text-white">
                  {totals.calories.toLocaleString()}
                </span>
                <span className="text-sm text-zinc-400">
                  / {goals.calories.toLocaleString()} kcal
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-400">
                {calRemaining >= 0
                  ? `${calRemaining.toLocaleString()} kcal remaining`
                  : `${Math.abs(calRemaining).toLocaleString()} kcal over goal`}
              </p>
            </div>
            <ProgressRing percent={calPercent} colorClass="text-orange-400" />
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-zinc-800/80 pt-3">
            <div>
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Protein</span>
                <span className="font-medium text-zinc-200">{totals.protein}g</span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full rounded-full bg-emerald-400 transition-all"
                  style={{
                    width: `${Math.min(100, (totals.protein / Math.max(1, goals.protein)) * 100)}%`,
                  }}
                />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Carbs</span>
                <span className="font-medium text-zinc-200">{totals.carbs}g</span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full rounded-full bg-amber-400 transition-all"
                  style={{
                    width: `${Math.min(100, (totals.carbs / Math.max(1, goals.carbs)) * 100)}%`,
                  }}
                />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Fat</span>
                <span className="font-medium text-zinc-200">{totals.fat}g</span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full rounded-full bg-rose-400 transition-all"
                  style={{
                    width: `${Math.min(100, (totals.fat / Math.max(1, goals.fat)) * 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("calories")}
            className="mt-4 flex w-full items-center justify-between rounded-xl bg-zinc-800/70 px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800"
          >
            <span>Log meals & macros</span>
            <ArrowRight className="h-3.5 w-3.5 text-orange-400" />
          </button>
        </div>

        {/* Water Intake Card */}
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-5 shadow-lg backdrop-blur">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
                <Droplets className="h-4 w-4" />
                <span>Water Intake</span>
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-3xl font-bold tracking-tight text-white">
                  {(totals.waterMl / 1000).toFixed(2)}L
                </span>
                <span className="text-sm text-zinc-400">
                  / {(goals.waterMl / 1000).toFixed(1)}L
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-400">
                {totals.waterMl >= goals.waterMl
                  ? "Hydration goal reached!"
                  : `${(goals.waterMl - totals.waterMl).toLocaleString()} ml to go`}
              </p>
            </div>
            <ProgressRing percent={waterPercent} colorClass="text-cyan-400" />
          </div>

          <div className="mt-4 border-t border-zinc-800/80 pt-3">
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              Quick Add
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[250, 500, 750].map((ml) => (
                <button
                  key={ml}
                  type="button"
                  onClick={() => onQuickAddWater(ml)}
                  className="flex items-center justify-center gap-1 rounded-xl border border-cyan-500/25 bg-cyan-500/10 py-1.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20 active:scale-95"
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
            className="mt-3 flex w-full items-center justify-between rounded-xl bg-zinc-800/70 px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800"
          >
            <span>Open hydration tracker</span>
            <ArrowRight className="h-3.5 w-3.5 text-cyan-400" />
          </button>
        </div>

        {/* Gym Workout Card */}
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-5 shadow-lg backdrop-blur">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                <Dumbbell className="h-4 w-4" />
                <span>Gym Session</span>
              </div>
              <div className="mt-2">
                <span className="text-2xl font-bold tracking-tight text-white">
                  {dayLog.workout ? dayLog.workout.title : "Rest Day"}
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-400">
                {dayLog.workout
                  ? `${totals.completedSets}/${totals.totalSets} sets done · ${totals.exerciseCount} exercises`
                  : "No workout logged for this day yet"}
              </p>
            </div>
            <ProgressRing
              percent={dayLog.workout ? workoutPercent : 0}
              colorClass="text-emerald-400"
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-zinc-800/80 pt-3">
            <div className="rounded-xl bg-zinc-950/70 px-3 py-2">
              <p className="text-[11px] text-zinc-500">Total Volume</p>
              <p className="text-sm font-semibold text-zinc-100">
                {totals.totalVolume.toLocaleString()} {goals.weightUnit}
              </p>
            </div>
            <div className="rounded-xl bg-zinc-950/70 px-3 py-2">
              <p className="text-[11px] text-zinc-500">Weekly Split</p>
              <p className="text-sm font-semibold text-zinc-100">
                {weeklyWorkoutsDone} / {goals.weeklyWorkouts} days
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("workout")}
            className="mt-4 flex w-full items-center justify-between rounded-xl bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
          >
            <span>{dayLog.workout ? "Continue workout" : "Start a workout"}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom 2-Column Analytics */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* 7-Day Activity Chart */}
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-base font-semibold text-white">
                <Activity className="h-4 w-4 text-emerald-400" />
                7-Day Activity Pulse
              </h3>
              <p className="text-xs text-zinc-400">
                Rolling 7-day trend ending {formatShortDate(selectedDate)}
              </p>
            </div>
            <div className="flex rounded-xl border border-zinc-800 bg-zinc-950 p-1 text-xs">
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
                  className={`rounded-lg px-3 py-1 font-medium transition ${
                    chartMetric === item.id
                      ? "bg-zinc-800 text-white"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid h-48 grid-cols-7 items-end gap-2 sm:gap-3">
            {last7Data.map((item) => {
              const val =
                chartMetric === "calories"
                  ? item.calories
                  : chartMetric === "water"
                  ? item.water
                  : item.volume;
              const heightPct = Math.max(4, Math.round((val / maxChartValue) * 100));
              const isSelected = item.dateKey === selectedDate;

              const barColor =
                chartMetric === "calories"
                  ? "bg-gradient-to-t from-orange-600 to-amber-400"
                  : chartMetric === "water"
                  ? "bg-gradient-to-t from-cyan-600 to-sky-400"
                  : "bg-gradient-to-t from-emerald-600 to-lime-400";

              return (
                <div
                  key={item.dateKey}
                  className="flex h-full flex-col items-center justify-end gap-1.5"
                >
                  <span className="text-[10px] font-medium text-zinc-400">
                    {chartMetric === "water"
                      ? `${(val / 1000).toFixed(1)}L`
                      : val > 0
                      ? val.toLocaleString()
                      : "—"}
                  </span>
                  <div className="flex h-32 w-full items-end justify-center rounded-xl bg-zinc-950/70 p-1">
                    <div
                      className={`w-full rounded-lg transition-all duration-500 ${
                        val > 0 ? barColor : "bg-zinc-800/60"
                      } ${isSelected ? "ring-2 ring-white/40" : "opacity-85"}`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <div className="text-center">
                    <p
                      className={`text-xs font-medium ${
                        isSelected ? "text-white" : "text-zinc-400"
                      }`}
                    >
                      {item.label}
                    </p>
                    {item.hasWorkout && (
                      <span
                        title="Workout logged"
                        className="mx-auto mt-0.5 block h-1.5 w-1.5 rounded-full bg-emerald-400"
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Streak & Personal Records */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-5 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-semibold text-white">
                <Trophy className="h-4 w-4 text-amber-400" />
                Top Lifts & Streak
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                <Zap className="h-3.5 w-3.5" />
                {streak} day streak
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {prs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-zinc-800 p-6 text-center text-xs text-zinc-400">
                  Complete weighted sets in your workouts to automatically track Personal Records.
                </div>
              ) : (
                prs.slice(0, 4).map((pr) => (
                  <div
                    key={pr.exercise}
                    className="flex items-center justify-between rounded-xl border border-zinc-800/70 bg-zinc-950/60 px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-medium text-zinc-100">{pr.exercise}</p>
                      <p className="text-[11px] text-zinc-500">
                        {formatShortDate(pr.date)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-emerald-400">
                        {pr.maxWeight} {goals.weightUnit}
                      </p>
                      <p className="text-[11px] text-zinc-400">{pr.reps} reps</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("progress")}
            className="flex w-full items-center justify-between rounded-xl bg-zinc-800/70 px-3.5 py-2.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800"
          >
            <span>Body weight & goal settings</span>
            <ArrowRight className="h-3.5 w-3.5 text-violet-400" />
          </button>
        </div>
      </div>
    </div>
  );
}
