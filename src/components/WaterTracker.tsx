"use client";

import React, { useState } from "react";
import { CheckCircle2, Droplets, Plus, Target, Trash2 } from "lucide-react";
import type { DayLog, WaterEntry } from "@/types/tracker";
import { WATER_QUICK_AMOUNTS } from "@/lib/presets";
import { formatShortWeekday, getLastNDays } from "@/lib/date";
import { getDayTotals } from "@/lib/storage";

interface WaterTrackerProps {
  selectedDate: string;
  waterEntries: WaterEntry[];
  waterGoalMl: number | null;
  allDays: Record<string, DayLog>;
  onAddWater: (amountMl: number) => void;
  onDeleteWater: (id: string) => void;
  onNavigateToGoals: () => void;
}

export default function WaterTracker({
  selectedDate,
  waterEntries,
  waterGoalMl,
  allDays,
  onAddWater,
  onDeleteWater,
  onNavigateToGoals,
}: WaterTrackerProps) {
  const [customMl, setCustomMl] = useState("");

  const hasEntries = waterEntries.length > 0;
  const totalMl = waterEntries.reduce((s, w) => s + w.amountMl, 0);
  const pct =
    waterGoalMl && waterGoalMl > 0
      ? Math.min(100, (totalMl / waterGoalMl) * 100)
      : null;
  const remainingMl =
    waterGoalMl !== null ? Math.max(0, waterGoalMl - totalMl) : null;

  const last7Keys = getLastNDays(selectedDate, 7);
  const last7Water = last7Keys.map((key) => ({
    key,
    label: formatShortWeekday(key),
    ml: getDayTotals(allDays[key]).waterMl,
  }));
  const hasAnyHistory = last7Water.some((d) => d.ml > 0);
  const maxWater = Math.max(waterGoalMl ?? 0, ...last7Water.map((d) => d.ml), 1);

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Math.max(0, Number(customMl) || 0);
    if (val <= 0) return;
    onAddWater(val);
    setCustomMl("");
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Visual Tank & Quick Add */}
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-6 lg:col-span-7">
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            {/* Animated Hydration Tank */}
            <div className="relative flex h-52 w-36 shrink-0 flex-col items-center justify-end overflow-hidden rounded-3xl border-2 border-cyan-500/40 bg-zinc-950 shadow-inner">
              <div
                className="w-full bg-gradient-to-t from-cyan-600 via-cyan-500 to-sky-400 transition-all duration-500"
                style={{
                  height:
                    pct !== null
                      ? `${pct}%`
                      : hasEntries
                      ? `${Math.min(100, (totalMl / 3000) * 100)}%`
                      : "0%",
                }}
              />
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-zinc-950/20 text-center">
                <Droplets className="mb-1 h-6 w-6 text-white drop-shadow" />
                <span className="text-2xl font-extrabold text-white drop-shadow">
                  {pct !== null ? `${Math.round(pct)}%` : "—"}
                </span>
                <span className="text-xs font-medium text-cyan-100 drop-shadow">
                  {hasEntries ? `${(totalMl / 1000).toFixed(2)} L` : "0.00 L"}
                </span>
              </div>
            </div>

            <div className="flex-1 space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
                    <Droplets className="h-4 w-4" />
                    <span>Hydration Status</span>
                  </div>
                  {waterGoalMl === null && (
                    <button
                      type="button"
                      onClick={onNavigateToGoals}
                      className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-300 transition hover:bg-cyan-500/20"
                    >
                      <Target className="h-3 w-3" />
                      Set Water Goal
                    </button>
                  )}
                </div>

                <h2 className="mt-1 text-3xl font-bold text-white">
                  {hasEntries ? `${totalMl.toLocaleString()} ml` : "—"}
                  {waterGoalMl !== null && (
                    <span className="text-base font-normal text-zinc-400">
                      {" "}
                      / {waterGoalMl.toLocaleString()} ml
                    </span>
                  )}
                </h2>

                <p className="mt-1 text-xs text-zinc-400">
                  {remainingMl !== null ? (
                    remainingMl === 0 ? (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Daily hydration goal achieved!
                      </span>
                    ) : (
                      `${remainingMl.toLocaleString()} ml left to reach your target`
                    )
                  ) : hasEntries ? (
                    "Set a daily hydration target in Progress to see goal percentage"
                  ) : (
                    "Welcome! Tap a quick-add button below to log your first drink."
                  )}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {WATER_QUICK_AMOUNTS.map((item) => (
                  <button
                    key={item.amountMl}
                    type="button"
                    onClick={() => onAddWater(item.amountMl)}
                    className="flex items-center justify-between rounded-xl border border-cyan-500/25 bg-cyan-500/10 px-3.5 py-2.5 text-left transition hover:bg-cyan-500/20 active:scale-95"
                  >
                    <div>
                      <p className="text-xs font-semibold text-white">
                        +{item.amountMl} ml
                      </p>
                      <p className="text-[11px] text-cyan-300/80">{item.label}</p>
                    </div>
                    <Plus className="h-4 w-4 text-cyan-400" />
                  </button>
                ))}
              </div>

              <form onSubmit={handleCustomSubmit} className="flex gap-2">
                <input
                  type="number"
                  min={50}
                  max={5000}
                  step={50}
                  value={customMl}
                  onChange={(e) => setCustomMl(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-white outline-none focus:border-cyan-500"
                  placeholder="Custom amount (e.g. 300 ml)"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-cyan-400"
                >
                  Add ml
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Today's Hydration Log */}
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-5 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
            <h3 className="text-sm font-semibold text-white">Today&apos;s Log</h3>
            <span className="text-xs text-zinc-400">
              {waterEntries.length > 0 ? `${waterEntries.length} entries` : "—"}
            </span>
          </div>

          {waterEntries.length === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-500">
              No water logged yet. Tap a quick-add button to start tracking!
            </div>
          ) : (
            <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
              {[...waterEntries].reverse().map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center justify-between rounded-xl bg-zinc-950/60 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400">
                      <Droplets className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">
                        +{entry.amountMl} ml
                      </p>
                      <p className="text-[11px] text-zinc-500">{entry.timestamp}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteWater(entry.id)}
                    aria-label="Remove water entry"
                    className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-800 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* 7-Day Hydration History */}
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">
              7-Day Hydration History
            </h3>
            <p className="text-xs text-zinc-400">
              {waterGoalMl !== null
                ? `Goal: ${(waterGoalMl / 1000).toFixed(1)}L per day`
                : "No daily hydration goal set yet"}
            </p>
          </div>
          {waterGoalMl !== null && hasAnyHistory && (
            <span className="text-xs font-medium text-cyan-400">
              {last7Water.filter((d) => d.ml >= waterGoalMl).length} / 7 goals hit
            </span>
          )}
        </div>

        {!hasAnyHistory ? (
          <div className="mt-5 flex h-36 items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-zinc-950/40 text-xs text-zinc-500">
            No hydration history yet. Log water to see your 7-day chart.
          </div>
        ) : (
          <div className="mt-5 grid h-40 grid-cols-7 items-end gap-2 sm:gap-4">
            {last7Water.map((d) => {
              const hPct =
                d.ml > 0 ? Math.max(6, Math.round((d.ml / maxWater) * 100)) : 0;
              const hit = waterGoalMl !== null && d.ml >= waterGoalMl;
              return (
                <div
                  key={d.key}
                  className="flex h-full flex-col items-center justify-end gap-1.5"
                >
                  <span className="text-[10px] font-medium text-zinc-400">
                    {d.ml > 0 ? `${(d.ml / 1000).toFixed(1)}L` : "—"}
                  </span>
                  <div className="flex h-28 w-full items-end rounded-xl bg-zinc-950/70 p-1">
                    {d.ml > 0 && (
                      <div
                        className={`w-full rounded-lg transition-all duration-500 ${
                          hit
                            ? "bg-gradient-to-t from-cyan-500 to-emerald-400"
                            : "bg-gradient-to-t from-cyan-800 to-cyan-500"
                        }`}
                        style={{ height: `${hPct}%` }}
                      />
                    )}
                  </div>
                  <span
                    className={`text-xs font-medium ${
                      d.key === selectedDate ? "text-white" : "text-zinc-400"
                    }`}
                  >
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
