"use client";

import React, { useRef, useState } from "react";
import {
  Download,
  Footprints,
  RotateCcw,
  Scale,
  Settings,
  Target,
  Upload,
} from "lucide-react";
import type { TrackerState, UserGoals, WeightUnit } from "@/types/tracker";
import { formatShortDate } from "@/lib/date";
import WeightUnitToggle from "./WeightUnitToggle";

interface ProgressSettingsProps {
  state: TrackerState;
  selectedDate: string;
  currentBodyWeight?: number | null;
  currentSteps?: number | null;
  currentSleepHours?: number | null;
  currentRestingHr?: number | null;
  onSaveBodyWeight: (weight: number | null) => void;
  onSaveWellnessMetrics: (patch: {
    steps: number | null;
    sleepHours: number | null;
    restingHr: number | null;
  }) => void;
  onChangeWeightUnit: (unit: WeightUnit) => void;
  onUpdateGoals: (goals: UserGoals) => void;
  onImportState: (next: TrackerState) => void;
  onResetAll: () => void;
}

interface GoalDraft {
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
  waterMl: string;
  weeklyWorkouts: string;
  targetWeight: string;
  dailySteps: string;
  weightUnit: WeightUnit;
}

function goalsToDraft(goals: UserGoals): GoalDraft {
  return {
    calories: goals.calories !== null ? String(goals.calories) : "",
    protein: goals.protein !== null ? String(goals.protein) : "",
    carbs: goals.carbs !== null ? String(goals.carbs) : "",
    fat: goals.fat !== null ? String(goals.fat) : "",
    waterMl: goals.waterMl !== null ? String(goals.waterMl) : "",
    weeklyWorkouts:
      goals.weeklyWorkouts !== null ? String(goals.weeklyWorkouts) : "",
    targetWeight:
      goals.targetWeight !== null ? String(goals.targetWeight) : "",
    dailySteps:
      goals.dailySteps !== undefined && goals.dailySteps !== null
        ? String(goals.dailySteps)
        : "",
    weightUnit: goals.weightUnit,
  };
}

function parseOptionalPositive(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  if (Number.isNaN(n) || n <= 0) return null;
  return n;
}

export default function ProgressSettings({
  state,
  selectedDate,
  currentBodyWeight,
  currentSteps,
  currentSleepHours,
  currentRestingHr,
  onSaveBodyWeight,
  onSaveWellnessMetrics,
  onChangeWeightUnit,
  onUpdateGoals,
  onImportState,
  onResetAll,
}: ProgressSettingsProps) {
  const [weightInput, setWeightInput] = useState(
    typeof currentBodyWeight === "number" && currentBodyWeight > 0
      ? String(currentBodyWeight)
      : ""
  );
  const [stepsInput, setStepsInput] = useState(
    typeof currentSteps === "number" && currentSteps > 0
      ? String(currentSteps)
      : ""
  );
  const [sleepInput, setSleepInput] = useState(
    typeof currentSleepHours === "number" && currentSleepHours > 0
      ? String(currentSleepHours)
      : ""
  );
  const [rhrInput, setRhrInput] = useState(
    typeof currentRestingHr === "number" && currentRestingHr > 0
      ? String(currentRestingHr)
      : ""
  );
  const [goalForm, setGoalForm] = useState<GoalDraft>(() =>
    goalsToDraft(state.goals)
  );
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    setWeightInput(
      typeof currentBodyWeight === "number" && currentBodyWeight > 0
        ? String(currentBodyWeight)
        : ""
    );
    setStepsInput(
      typeof currentSteps === "number" && currentSteps > 0
        ? String(currentSteps)
        : ""
    );
    setSleepInput(
      typeof currentSleepHours === "number" && currentSleepHours > 0
        ? String(currentSleepHours)
        : ""
    );
    setRhrInput(
      typeof currentRestingHr === "number" && currentRestingHr > 0
        ? String(currentRestingHr)
        : ""
    );
  }, [
    currentBodyWeight,
    currentSteps,
    currentSleepHours,
    currentRestingHr,
    selectedDate,
  ]);

  React.useEffect(() => {
    setGoalForm(goalsToDraft(state.goals));
  }, [state.goals]);

  const weightEntries = Object.values(state.days)
    .filter(
      (d): d is typeof d & { bodyWeight: number } =>
        typeof d.bodyWeight === "number" && d.bodyWeight > 0
    )
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14);

  const handleWeightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseOptionalPositive(weightInput);
    onSaveBodyWeight(num !== null ? Math.round(num * 10) / 10 : null);
    setSavedNotice(num !== null ? "Body weight logged!" : "Body weight cleared.");
    window.setTimeout(() => setSavedNotice(null), 2500);
  };

  const handleGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const weekly = parseOptionalPositive(goalForm.weeklyWorkouts);
    onUpdateGoals({
      calories: parseOptionalPositive(goalForm.calories),
      protein: parseOptionalPositive(goalForm.protein),
      carbs: parseOptionalPositive(goalForm.carbs),
      fat: parseOptionalPositive(goalForm.fat),
      waterMl: parseOptionalPositive(goalForm.waterMl),
      weeklyWorkouts:
        weekly !== null ? Math.max(1, Math.min(7, Math.round(weekly))) : null,
      targetWeight: parseOptionalPositive(goalForm.targetWeight),
      dailySteps: parseOptionalPositive(goalForm.dailySteps),
      weightUnit: goalForm.weightUnit,
    });
    setSavedNotice("Targets saved!");
    window.setTimeout(() => setSavedNotice(null), 2500);
  };

  const handleWellnessSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const s = parseOptionalPositive(stepsInput);
    const sl = parseOptionalPositive(sleepInput);
    const r = parseOptionalPositive(rhrInput);
    onSaveWellnessMetrics({
      steps: s !== null ? Math.round(s) : null,
      sleepHours: sl !== null ? Math.round(sl * 10) / 10 : null,
      restingHr: r !== null ? Math.round(r) : null,
    });
    setSavedNotice("Daily activity & recovery metrics saved!");
    window.setTimeout(() => setSavedNotice(null), 2500);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ironpulse-backup-${selectedDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as TrackerState;
        if (parsed && parsed.goals && parsed.days) {
          onImportState(parsed);
          setSavedNotice("Backup restored successfully!");
          window.setTimeout(() => setSavedNotice(null), 2500);
        }
      } catch {
        setSavedNotice("Invalid JSON backup file.");
        window.setTimeout(() => setSavedNotice(null), 2500);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const targetW = state.goals.targetWeight;
  const allPlotValues = [
    ...weightEntries.map((d) => d.bodyWeight),
    ...(targetW !== null ? [targetW] : []),
  ];
  const minW = allPlotValues.length > 0 ? Math.min(...allPlotValues) - 1 : 60;
  const maxW = allPlotValues.length > 0 ? Math.max(...allPlotValues) + 1 : 90;
  const wRange = Math.max(1, maxW - minW);

  const svgWidth = 500;
  const svgHeight = 140;
  const coords = weightEntries.map((entry, idx) => {
    const x =
      weightEntries.length === 1
        ? svgWidth / 2
        : (idx / (weightEntries.length - 1)) * (svgWidth - 32) + 16;
    const y =
      svgHeight -
      16 -
      ((entry.bodyWeight - minW) / wRange) * (svgHeight - 32);
    return { x, y, date: entry.date };
  });
  const points = coords.map((c) => `${c.x},${c.y}`).join(" ");
  const areaPoints =
    coords.length >= 2
      ? `${coords[0].x},${svgHeight} ${points} ${coords[coords.length - 1].x},${svgHeight}`
      : "";

  return (
    <div className="space-y-6">
      {savedNotice && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-xs font-semibold text-emerald-300 shadow-lg shadow-emerald-500/10">
          {savedNotice}
        </div>
      )}

      {/* Body Weight Tracker */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="glass-card relative overflow-hidden rounded-3xl p-5 sm:p-6 lg:col-span-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-violet-500/[0.08] to-transparent"
          />
          <div className="relative">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500/15 text-violet-400 ring-1 ring-violet-500/25">
                  <Scale className="h-3.5 w-3.5" />
                </span>
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-violet-300">
                  Body Weight Log
                </span>
              </div>
              <WeightUnitToggle
                unit={state.goals.weightUnit}
                onChange={onChangeWeightUnit}
                compact
              />
            </div>
            <p className="mt-2 text-xs text-zinc-400">
              Record your weigh-in for {formatShortDate(selectedDate)}.
            </p>

            <form onSubmit={handleWeightSubmit} className="mt-4 flex gap-2">
              <div className="relative flex-1">
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min={20}
                  max={300}
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  placeholder={`Enter weight (${state.goals.weightUnit})`}
                  className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3.5 py-2.5 text-sm font-semibold text-white outline-none transition focus:border-violet-500"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-zinc-500">
                  {state.goals.weightUnit}
                </span>
              </div>
              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-violet-500/20 transition hover:brightness-110"
              >
                Save
              </button>
            </form>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl border border-white/[0.06] bg-black/35 p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  Latest Weigh-In
                </p>
                <p className="tabular-nums mt-1 text-lg font-extrabold text-white">
                  {weightEntries.length > 0
                    ? `${weightEntries[weightEntries.length - 1].bodyWeight} ${
                        state.goals.weightUnit
                      }`
                    : "—"}
                </p>
              </div>
              <div className="rounded-2xl border border-white/[0.06] bg-black/35 p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  Target Weight
                </p>
                <p className="tabular-nums mt-1 text-lg font-extrabold text-violet-400">
                  {targetW !== null
                    ? `${targetW} ${state.goals.weightUnit}`
                    : "—"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Weight Trend Chart */}
        <div className="glass-card rounded-3xl p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Body Weight Trend</h3>
            <span className="tabular-nums text-xs font-medium text-zinc-400">
              {weightEntries.length > 0
                ? `${weightEntries.length} weigh-in${
                    weightEntries.length === 1 ? "" : "s"
                  }`
                : "No entries yet"}
            </span>
          </div>

          {weightEntries.length < 2 ? (
            <div className="mt-4 flex h-40 items-center justify-center rounded-2xl border border-dashed border-white/10 bg-black/25 px-4 text-center text-xs text-zinc-500">
              {weightEntries.length === 0
                ? "No weigh-ins recorded yet. Log your weight on at least 2 days to see your trend line."
                : "Log 1 more day of body weight to draw your trend line."}
            </div>
          ) : (
            <div className="mt-4">
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                className="h-36 w-full overflow-visible"
              >
                <defs>
                  <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#a78bfa" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {targetW !== null && (
                  <line
                    x1={0}
                    x2={svgWidth}
                    y1={
                      svgHeight -
                      16 -
                      ((targetW - minW) / wRange) * (svgHeight - 32)
                    }
                    y2={
                      svgHeight -
                      16 -
                      ((targetW - minW) / wRange) * (svgHeight - 32)
                    }
                    stroke="#8b5cf6"
                    strokeDasharray="4 4"
                    strokeOpacity={0.45}
                  />
                )}
                {areaPoints && (
                  <polygon fill="url(#weightAreaGrad)" points={areaPoints} />
                )}
                <polyline
                  fill="none"
                  stroke="#a78bfa"
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ filter: "drop-shadow(0 0 8px rgba(167,139,250,0.45))" }}
                  points={points}
                />
                {coords.map((c) => (
                  <circle
                    key={c.date}
                    cx={c.x}
                    cy={c.y}
                    r={4.5}
                    fill="#ddd6fe"
                    stroke="#09090b"
                    strokeWidth={2}
                  />
                ))}
              </svg>
              <div className="mt-1 flex justify-between text-[11px] font-medium text-zinc-500">
                <span>{formatShortDate(weightEntries[0].date)}</span>
                <span>
                  {formatShortDate(weightEntries[weightEntries.length - 1].date)}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Daily Wellness Metrics (Steps, Sleep, Resting HR) */}
      <form
        onSubmit={handleWellnessSubmit}
        className="glass-card rounded-3xl p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Footprints className="h-4 w-4 text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold text-white">
                Daily Activity &amp; Recovery Metrics
              </h3>
              <p className="text-xs text-zinc-400">
                Log steps, sleep duration, and resting heart rate for{" "}
                {formatShortDate(selectedDate)}
              </p>
            </div>
          </div>
          <button
            type="submit"
            className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400"
          >
            Save Metrics
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
              Steps
            </label>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              value={stepsInput}
              onChange={(e) => setStepsInput(e.target.value)}
              placeholder="e.g. 8500"
              className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
              Sleep (hours)
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="0.5"
              min={0.5}
              max={24}
              value={sleepInput}
              onChange={(e) => setSleepInput(e.target.value)}
              placeholder="e.g. 7.5"
              className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
              Resting Heart Rate (bpm)
            </label>
            <input
              type="number"
              inputMode="numeric"
              min={30}
              max={200}
              value={rhrInput}
              onChange={(e) => setRhrInput(e.target.value)}
              placeholder="e.g. 62"
              className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-rose-500"
            />
          </div>
        </div>
      </form>

      {/* Daily Goals Form */}
      <form
        onSubmit={handleGoalSubmit}
        className="glass-card rounded-3xl p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-white">
                Personal Daily &amp; Weekly Targets
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-zinc-400">
              Leave any field blank to keep it unset. Progress rings activate
              once you set targets.
            </p>
          </div>
          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-2 text-xs font-bold text-zinc-950 shadow-md shadow-emerald-500/20 transition hover:brightness-105"
          >
            Save Targets
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
              Calories (kcal)
            </label>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              value={goalForm.calories}
              placeholder="Not set (e.g. 2200)"
              onChange={(e) =>
                setGoalForm({ ...goalForm, calories: e.target.value })
              }
              className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
              Protein (g)
            </label>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              value={goalForm.protein}
              placeholder="Not set (e.g. 160)"
              onChange={(e) =>
                setGoalForm({ ...goalForm, protein: e.target.value })
              }
              className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
              Carbs (g)
            </label>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              value={goalForm.carbs}
              placeholder="Not set (e.g. 240)"
              onChange={(e) =>
                setGoalForm({ ...goalForm, carbs: e.target.value })
              }
              className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
              Fat (g)
            </label>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              value={goalForm.fat}
              placeholder="Not set (e.g. 70)"
              onChange={(e) =>
                setGoalForm({ ...goalForm, fat: e.target.value })
              }
              className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
              Water Goal (ml)
            </label>
            <input
              type="number"
              inputMode="numeric"
              step={100}
              min={100}
              value={goalForm.waterMl}
              placeholder="Not set (e.g. 3000)"
              onChange={(e) =>
                setGoalForm({ ...goalForm, waterMl: e.target.value })
              }
              className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none transition focus:border-cyan-500"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
              Weekly Workouts
            </label>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={7}
              value={goalForm.weeklyWorkouts}
              placeholder="Not set (1–7)"
              onChange={(e) =>
                setGoalForm({
                  ...goalForm,
                  weeklyWorkouts: e.target.value,
                })
              }
              className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
              Target Weight
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="0.5"
              min={1}
              value={goalForm.targetWeight}
              placeholder={`Not set (${goalForm.weightUnit})`}
              onChange={(e) =>
                setGoalForm({
                  ...goalForm,
                  targetWeight: e.target.value,
                })
              }
              className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none transition focus:border-violet-500"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
              Daily Steps Target
            </label>
            <input
              type="number"
              inputMode="numeric"
              step={500}
              min={500}
              value={goalForm.dailySteps}
              placeholder="Not set (e.g. 10000)"
              onChange={(e) =>
                setGoalForm({ ...goalForm, dailySteps: e.target.value })
              }
              className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
              Weight Unit
            </label>
            <select
              value={goalForm.weightUnit}
              onChange={(e) => {
                const next = e.target.value as WeightUnit;
                setGoalForm({ ...goalForm, weightUnit: next });
                onChangeWeightUnit(next);
              }}
              className="w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-500"
            >
              <option value="kg" className="bg-zinc-900">
                Kilograms (kg)
              </option>
              <option value="lb" className="bg-zinc-900">
                Pounds (lb)
              </option>
            </select>
          </div>
        </div>
      </form>

      {/* Data Backup & Reset */}
      <div className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Settings className="h-4 w-4 text-zinc-400" />
          <h3 className="text-sm font-bold text-white">
            Data Backup &amp; Reset
          </h3>
        </div>
        <p className="mt-1 text-xs text-zinc-400">
          Export your history as JSON anytime, restore from a backup, or clear
          everything back to the fresh welcome screen.
        </p>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/[0.1]"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/[0.1]"
          >
            <Upload className="h-3.5 w-3.5" />
            Import JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImport}
            className="hidden"
          />

          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear All Data &amp; Targets
          </button>
        </div>
      </div>
    </div>
  );
}
