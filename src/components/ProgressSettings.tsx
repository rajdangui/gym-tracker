"use client";

import React, { useRef, useState } from "react";
import {
  Download,
  RotateCcw,
  Scale,
  Settings,
  Sparkles,
  Target,
  Upload,
} from "lucide-react";
import type { TrackerState, UserGoals, WeightUnit } from "@/types/tracker";
import { formatShortDate } from "@/lib/date";

interface ProgressSettingsProps {
  state: TrackerState;
  selectedDate: string;
  currentBodyWeight?: number;
  onSaveBodyWeight: (weight: number | undefined) => void;
  onUpdateGoals: (goals: UserGoals) => void;
  onImportState: (next: TrackerState) => void;
  onLoadDemo: () => void;
  onResetAll: () => void;
}

export default function ProgressSettings({
  state,
  selectedDate,
  currentBodyWeight,
  onSaveBodyWeight,
  onUpdateGoals,
  onImportState,
  onLoadDemo,
  onResetAll,
}: ProgressSettingsProps) {
  const [weightInput, setWeightInput] = useState(
    currentBodyWeight !== undefined ? String(currentBodyWeight) : ""
  );
  const [goalForm, setGoalForm] = useState<UserGoals>(state.goals);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync weight input if user switches dates
  React.useEffect(() => {
    setWeightInput(
      currentBodyWeight !== undefined ? String(currentBodyWeight) : ""
    );
  }, [currentBodyWeight, selectedDate]);

  React.useEffect(() => {
    setGoalForm(state.goals);
  }, [state.goals]);

  const weightEntries = Object.values(state.days)
    .filter((d) => typeof d.bodyWeight === "number" && d.bodyWeight > 0)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14);

  const handleWeightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(weightInput);
    if (!weightInput.trim() || Number.isNaN(num) || num <= 0) {
      onSaveBodyWeight(undefined);
      return;
    }
    onSaveBodyWeight(Math.round(num * 10) / 10);
    setSavedNotice("Body weight logged!");
    window.setTimeout(() => setSavedNotice(null), 2500);
  };

  const handleGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateGoals({
      ...goalForm,
      calories: Math.max(500, Number(goalForm.calories) || 2000),
      protein: Math.max(10, Number(goalForm.protein) || 150),
      carbs: Math.max(10, Number(goalForm.carbs) || 250),
      fat: Math.max(10, Number(goalForm.fat) || 70),
      waterMl: Math.max(500, Number(goalForm.waterMl) || 3000),
      weeklyWorkouts: Math.max(1, Math.min(7, Number(goalForm.weeklyWorkouts) || 4)),
      targetWeight: Math.max(20, Number(goalForm.targetWeight) || 74),
    });
    setSavedNotice("Goals updated!");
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

  // Compute SVG polyline points for weight trend
  const minW =
    weightEntries.length > 0
      ? Math.min(...weightEntries.map((d) => d.bodyWeight ?? 0), state.goals.targetWeight) - 1
      : 60;
  const maxW =
    weightEntries.length > 0
      ? Math.max(...weightEntries.map((d) => d.bodyWeight ?? 0), state.goals.targetWeight) + 1
      : 90;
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
        (((entry.bodyWeight ?? minW) - minW) / wRange) * (svgHeight - 32);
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
            Record your morning weigh-in for {formatShortDate(selectedDate)}.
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
                placeholder={`Weight (${state.goals.weightUnit})`}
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
                  ? `${weightEntries[weightEntries.length - 1].bodyWeight} ${state.goals.weightUnit}`
                  : "—"}
              </p>
            </div>
            <div className="rounded-xl bg-zinc-950/70 p-3">
              <p className="text-[11px] text-zinc-500">Target Weight</p>
              <p className="mt-0.5 text-lg font-bold text-violet-400">
                {state.goals.targetWeight} {state.goals.weightUnit}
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
              Last {weightEntries.length} weigh-ins
            </span>
          </div>

          {weightEntries.length < 2 ? (
            <div className="flex h-40 items-center justify-center text-xs text-zinc-500">
              Log at least 2 days of body weight to visualize your trend line.
            </div>
          ) : (
            <div className="mt-4">
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                className="h-36 w-full overflow-visible"
              >
                {/* Target Weight Dashed Line */}
                <line
                  x1={0}
                  x2={svgWidth}
                  y1={
                    svgHeight -
                    16 -
                    ((state.goals.targetWeight - minW) / wRange) *
                      (svgHeight - 32)
                  }
                  y2={
                    svgHeight -
                    16 -
                    ((state.goals.targetWeight - minW) / wRange) *
                      (svgHeight - 32)
                  }
                  stroke="#8b5cf6"
                  strokeDasharray="4 4"
                  strokeOpacity={0.45}
                />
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
                    (((entry.bodyWeight ?? minW) - minW) / wRange) *
                      (svgHeight - 32);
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
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-white">
              Daily & Weekly Targets
            </h3>
          </div>
          <button
            type="submit"
            className="rounded-xl bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
          >
            Save Goals
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">
              Calories (kcal)
            </label>
            <input
              type="number"
              value={goalForm.calories}
              onChange={(e) =>
                setGoalForm({ ...goalForm, calories: Number(e.target.value) })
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
              value={goalForm.protein}
              onChange={(e) =>
                setGoalForm({ ...goalForm, protein: Number(e.target.value) })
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
              value={goalForm.carbs}
              onChange={(e) =>
                setGoalForm({ ...goalForm, carbs: Number(e.target.value) })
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
              value={goalForm.fat}
              onChange={(e) =>
                setGoalForm({ ...goalForm, fat: Number(e.target.value) })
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
              value={goalForm.waterMl}
              onChange={(e) =>
                setGoalForm({ ...goalForm, waterMl: Number(e.target.value) })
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
              onChange={(e) =>
                setGoalForm({
                  ...goalForm,
                  weeklyWorkouts: Number(e.target.value),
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
              value={goalForm.targetWeight}
              onChange={(e) =>
                setGoalForm({
                  ...goalForm,
                  targetWeight: Number(e.target.value),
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
            Data & Backup (Stored Locally in Browser)
          </h3>
        </div>
        <p className="mt-1 text-xs text-zinc-400">
          Export your workout, calorie, and hydration history as JSON anytime, or
          restore from a previous backup.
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
            onClick={onLoadDemo}
            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-500/10 px-3.5 py-2 text-xs font-semibold text-violet-300 transition hover:bg-violet-500/20"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Load 7-Day Demo Data
          </button>

          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset All Data
          </button>
        </div>
      </div>
    </div>
  );
}
