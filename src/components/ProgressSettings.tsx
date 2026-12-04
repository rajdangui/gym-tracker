"use client";

import React, { useRef, useState } from "react";
import {
  Download,
  RotateCcw,
  Scale,
  Settings,
  Target,
  Upload,
} from "lucide-react";
import type { TrackerState, UserGoals, WeightUnit } from "@/types/tracker";
import { formatShortDate } from "@/lib/date";

interface ProgressSettingsProps {
  state: TrackerState;
  selectedDate: string;
  currentBodyWeight?: number | null;
  onSaveBodyWeight: (weight: number | null) => void;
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
  onSaveBodyWeight,
  onUpdateGoals,
  onImportState,
  onResetAll,
}: ProgressSettingsProps) {
  const [weightInput, setWeightInput] = useState(
    typeof currentBodyWeight === "number" && currentBodyWeight > 0
      ? String(currentBodyWeight)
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
  }, [currentBodyWeight, selectedDate]);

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
      weightUnit: goalForm.weightUnit,
    });
    setSavedNotice("Targets saved!");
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
  const points = weightEntries
    .map((entry, idx) => {
      const x =
        weightEntries.length === 1
          ? svgWidth / 2
          : (idx / (weightEntries.length - 1)) * (svgWidth - 32) + 16;
      const y =
        svgHeight -
        16 -
        ((entry.bodyWeight - minW) / wRange) * (svgHeight - 32);
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <div className="space-y-6">
      {savedNotice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-300">
          {savedNotice}
        </div>
      )}

      {/* Body Weight Tracker */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-5 lg:col-span-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-400">
            <Scale className="h-4 w-4" />
            <span>Body Weight Log</span>
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Record your weigh-in for {formatShortDate(selectedDate)}.
          </p>

          <form onSubmit={handleWeightSubmit} className="mt-4 flex gap-2">
            <div className="relative flex-1">
              <input
                type="number"
                step="0.1"
                min={20}
                max={300}
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                placeholder={`Enter weight (${state.goals.weightUnit})`}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm font-medium text-white outline-none focus:border-violet-500"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-500">
                {state.goals.weightUnit}
              </span>
            </div>
            <button
              type="submit"
              className="rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-400"
            >
              Save
            </button>
          </form>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-zinc-950/70 p-3">
              <p className="text-[11px] text-zinc-500">Latest Weigh-In</p>
              <p className="mt-0.5 text-lg font-bold text-white">
                {weightEntries.length > 0
                  ? `${weightEntries[weightEntries.length - 1].bodyWeight} ${
                      state.goals.weightUnit
                    }`
                  : "—"}
              </p>
            </div>
            <div className="rounded-xl bg-zinc-950/70 p-3">
              <p className="text-[11px] text-zinc-500">Target Weight</p>
              <p className="mt-0.5 text-lg font-bold text-violet-400">
                {targetW !== null
                  ? `${targetW} ${state.goals.weightUnit}`
                  : "—"}
              </p>
            </div>
          </div>
        </div>

        {/* Weight Trend Chart */}
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              Body Weight Trend
            </h3>
            <span className="text-xs text-zinc-400">
              {weightEntries.length > 0
                ? `${weightEntries.length} weigh-in${
                    weightEntries.length === 1 ? "" : "s"
                  }`
                : "No entries yet"}
            </span>
          </div>

          {weightEntries.length < 2 ? (
            <div className="flex h-40 items-center justify-center text-xs text-zinc-500">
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
                <polyline
                  fill="none"
                  stroke="#a78bfa"
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={points}
                />
                {weightEntries.map((entry, idx) => {
                  const x =
                    (idx / (weightEntries.length - 1)) * (svgWidth - 32) + 16;
                  const y =
                    svgHeight -
                    16 -
                    ((entry.bodyWeight - minW) / wRange) * (svgHeight - 32);
                  return (
                    <circle
                      key={entry.date}
                      cx={x}
                      cy={y}
                      r={4}
                      fill="#c4b5fd"
                      stroke="#18181b"
                      strokeWidth={2}
                    />
                  );
                })}
              </svg>
              <div className="mt-1 flex justify-between text-[11px] text-zinc-500">
                <span>{formatShortDate(weightEntries[0].date)}</span>
                <span>
                  {formatShortDate(weightEntries[weightEntries.length - 1].date)}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Daily Goals Form */}
      <form
        onSubmit={handleGoalSubmit}
        className="rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-emerald-400" />
              <h3 className="text-sm font-semibold text-white">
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
            className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
          >
            Save Targets
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">
              Calories (kcal)
            </label>
            <input
              type="number"
              min={1}
              value={goalForm.calories}
              placeholder="Not set (e.g. 2200)"
              onChange={(e) =>
                setGoalForm({ ...goalForm, calories: e.target.value })
              }
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">
              Protein (g)
            </label>
            <input
              type="number"
              min={1}
              value={goalForm.protein}
              placeholder="Not set (e.g. 160)"
              onChange={(e) =>
                setGoalForm({ ...goalForm, protein: e.target.value })
              }
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">
              Carbs (g)
            </label>
            <input
              type="number"
              min={1}
              value={goalForm.carbs}
              placeholder="Not set (e.g. 240)"
              onChange={(e) =>
                setGoalForm({ ...goalForm, carbs: e.target.value })
              }
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">
              Fat (g)
            </label>
            <input
              type="number"
              min={1}
              value={goalForm.fat}
              placeholder="Not set (e.g. 70)"
              onChange={(e) =>
                setGoalForm({ ...goalForm, fat: e.target.value })
              }
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">
              Water Goal (ml)
            </label>
            <input
              type="number"
              step={100}
              min={100}
              value={goalForm.waterMl}
              placeholder="Not set (e.g. 3000)"
              onChange={(e) =>
                setGoalForm({ ...goalForm, waterMl: e.target.value })
              }
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-cyan-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">
              Weekly Workouts
            </label>
            <input
              type="number"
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
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">
              Target Weight
            </label>
            <input
              type="number"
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
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-violet-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">
              Weight Unit
            </label>
            <select
              value={goalForm.weightUnit}
              onChange={(e) =>
                setGoalForm({
                  ...goalForm,
                  weightUnit: e.target.value as WeightUnit,
                })
              }
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
            >
              <option value="kg">Kilograms (kg)</option>
              <option value="lb">Pounds (lb)</option>
            </select>
          </div>
        </div>
      </form>

      {/* Data Backup & Reset */}
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-5">
        <div className="flex items-center gap-2">
          <Settings className="h-4 w-4 text-zinc-400" />
          <h3 className="text-sm font-semibold text-white">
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
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-800 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-zinc-700"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-800 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-zinc-700"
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
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear All Data &amp; Targets
          </button>
        </div>
      </div>
    </div>
  );
}
