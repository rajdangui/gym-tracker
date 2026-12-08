"use client";

import React, { useState } from "react";
import { Bell, BellOff, Check, CheckCircle2, Clock, Droplets, Plus, Target, Trash2 } from "lucide-react";
import type { DayLog, WaterEntry, WaterPlan } from "@/types/tracker";
import { WATER_QUICK_AMOUNTS } from "@/lib/presets";
import { formatShortWeekday, getLastNDays } from "@/lib/date";
import { formatSlotTime } from "@/lib/water-plan";
import { getDayTotals } from "@/lib/storage";
import { ConfirmModal } from "./ConfirmModal";

interface WaterTrackerProps {
  selectedDate: string;
  waterEntries: WaterEntry[];
  waterGoalMl: number | null;
  waterPlan: WaterPlan | null;
  allDays: Record<string, DayLog>;
  onAddWater: (amountMl: number, slotId?: string) => void;
  onDeleteWater: (id: string) => void;
  onToggleReminders: (enabled: boolean) => void;
  onClearWaterPlan: () => void;
  onNavigateToGoals: () => void;
}

export default function WaterTracker({
  selectedDate,
  waterEntries,
  waterGoalMl,
  waterPlan,
  allDays,
  onAddWater,
  onDeleteWater,
  onToggleReminders,
  onClearWaterPlan,
  onNavigateToGoals,
}: WaterTrackerProps) {
  const [customMl, setCustomMl] = useState("");
  const [confirmClearPlan, setConfirmClearPlan] = useState(false);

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

  const tankFillPct =
    pct !== null
      ? pct
      : hasEntries
      ? Math.min(100, (totalMl / 3000) * 100)
      : 0;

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
        <div className="glass-card relative overflow-hidden rounded-3xl p-6 lg:col-span-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-cyan-500/[0.08] to-transparent"
          />
          <div className="relative flex flex-col items-center gap-6 sm:flex-row">
            {/* Sleek Glass Hydration Cylinder */}
            <div className="relative flex h-44 w-28 shrink-0 flex-col items-center justify-end overflow-hidden rounded-[26px] border border-cyan-400/35 bg-black/60 shadow-[inset_0_2px_20px_rgba(0,0,0,0.85),0_0_28px_-8px_rgba(6,182,212,0.35)] sm:h-56 sm:w-36 sm:rounded-[28px]">
              {/* Liquid fill */}
              <div
                className="relative w-full bg-gradient-to-t from-cyan-700 via-cyan-500 to-sky-400 transition-all duration-500"
                style={{ height: `${tankFillPct}%` }}
              >
                {tankFillPct > 0 && (
                  <div className="absolute inset-x-0 top-0 h-1 bg-white/60 blur-[0.5px]" />
                )}
              </div>

              {/* Glass reflection sheen */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-3 left-2.5 w-2 rounded-full bg-gradient-to-b from-white/25 via-white/5 to-transparent"
              />

              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <Droplets className="mb-1.5 h-6 w-6 text-white drop-shadow" />
                <span className="tabular-nums text-2xl font-extrabold text-white drop-shadow">
                  {pct !== null ? `${Math.round(pct)}%` : "—"}
                </span>
                <span className="tabular-nums text-xs font-semibold text-cyan-100 drop-shadow">
                  {hasEntries ? `${(totalMl / 1000).toFixed(2)} L` : "0.00 L"}
                </span>
              </div>
            </div>

            <div className="flex-1 space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400 ring-1 ring-cyan-500/25">
                      <Droplets className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-cyan-300">
                      Hydration Status
                    </span>
                  </div>
                  {waterGoalMl === null && (
                    <button
                      type="button"
                      onClick={onNavigateToGoals}
                      className="inline-flex items-center gap-1 rounded-xl border border-cyan-500/30 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-semibold text-cyan-300 transition hover:bg-cyan-500/25"
                    >
                      <Target className="h-3 w-3" />
                      Set Water Goal
                    </button>
                  )}
                </div>

                <h2 className="tabular-nums mt-2 text-3xl font-extrabold tracking-tight text-white">
                  {hasEntries ? `${totalMl.toLocaleString()} ml` : "—"}
                  {waterGoalMl !== null && (
                    <span className="text-base font-medium text-zinc-400">
                      {" "}
                      / {waterGoalMl.toLocaleString()} ml
                    </span>
                  )}
                </h2>

                <p className="mt-1 text-xs text-zinc-400">
                  {remainingMl !== null ? (
                    remainingMl === 0 ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Daily hydration goal achieved!
                      </span>
                    ) : (
                      `${remainingMl.toLocaleString()} ml left to reach your target`
                    )
                  ) : hasEntries ? (
                    "Set a daily hydration target in Progress to see goal percentage"
                  ) : (
                    "Welcome! Tap a quick-add container below to log your first drink."
                  )}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {WATER_QUICK_AMOUNTS.map((item) => (
                  <button
                    key={item.amountMl}
                    type="button"
                    onClick={() => onAddWater(item.amountMl)}
                    className="flex items-center justify-between rounded-2xl border border-cyan-500/25 bg-cyan-500/10 px-3.5 py-3 text-left transition hover:border-cyan-400/45 hover:bg-cyan-500/20 active:scale-95"
                  >
                    <div>
                      <p className="tabular-nums text-xs font-bold text-white">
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
                  inputMode="numeric"
                  min={50}
                  max={5000}
                  step={50}
                  value={customMl}
                  onChange={(e) => setCustomMl(e.target.value)}
                  className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-cyan-500"
                  placeholder="Custom amount (e.g. 300 ml)"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-xl bg-gradient-to-r from-sky-400 to-cyan-500 px-4 py-2 text-xs font-bold text-zinc-950 shadow-md shadow-cyan-500/20 transition hover:brightness-105"
                >
                  Add ml
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Today's Hydration Log */}
        <div className="glass-card rounded-3xl p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
            <h3 className="text-sm font-bold text-white">Today&apos;s Log</h3>
            <span className="tabular-nums text-xs font-medium text-zinc-400">
              {waterEntries.length > 0 ? `${waterEntries.length} entries` : "—"}
            </span>
          </div>

          {waterEntries.length === 0 ? (
            <div className="py-12 text-center text-xs text-zinc-500">
              No water logged yet. Tap a quick-add button to start tracking!
            </div>
          ) : (
            <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
              {[...waterEntries].reverse().map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center justify-between rounded-2xl border border-white/[0.05] bg-black/30 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
                      <Droplets className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="tabular-nums text-sm font-bold text-white">
                        +{entry.amountMl} ml
                      </p>
                      <p className="text-[11px] text-zinc-500">{entry.timestamp}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteWater(entry.id)}
                    aria-label="Remove water entry"
                    className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-white/[0.06] hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Scheduled Water Slots & Reminders */}
      {waterPlan && waterPlan.slots.length > 0 && (
        <div className="glass-card rounded-3xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-3.5">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                <Clock className="h-4 w-4 text-cyan-400" />
                Daily Hydration Schedule
              </h3>
              <p className="text-xs text-zinc-400">
                Tap a slot when you drink it to log automatically
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  const next = !waterPlan.remindersEnabled;
                  if (
                    next &&
                    typeof Notification !== "undefined" &&
                    Notification.permission === "default"
                  ) {
                    try {
                      await Notification.requestPermission();
                    } catch {
                      // In-app reminder banner still works
                    }
                  }
                  onToggleReminders(next);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  waterPlan.remindersEnabled
                    ? "border-cyan-500/35 bg-cyan-500/15 text-cyan-300"
                    : "border-white/10 bg-white/[0.04] text-zinc-400"
                }`}
              >
                {waterPlan.remindersEnabled ? (
                  <>
                    <Bell className="h-3.5 w-3.5" />
                    Reminders On
                  </>
                ) : (
                  <>
                    <BellOff className="h-3.5 w-3.5" />
                    Reminders Off
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearPlan(true)}
                className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
              >
                Clear Plan
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {waterPlan.slots.map((slot) => {
              const matchedEntry = waterEntries.find((w) => w.slotId === slot.id);
              const done = Boolean(matchedEntry);
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => {
                    if (matchedEntry) {
                      onDeleteWater(matchedEntry.id);
                    } else {
                      onAddWater(slot.amountMl, slot.id);
                    }
                  }}
                  className={`flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition active:scale-95 ${
                    done
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                      : "border-white/[0.08] bg-black/35 text-zinc-200 hover:border-cyan-500/35"
                  }`}
                >
                  <div>
                    <p className="tabular-nums text-xs font-bold">
                      {formatSlotTime(slot.time)}
                    </p>
                    <p className="tabular-nums text-[11px] text-zinc-400">
                      {slot.amountMl} ml
                    </p>
                  </div>
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-lg border ${
                      done
                        ? "border-emerald-400 bg-emerald-500 text-zinc-950"
                        : "border-white/15 bg-black/40 text-transparent"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 7-Day Hydration History */}
      <div className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">
              7-Day Hydration History
            </h3>
            <p className="text-xs text-zinc-400">
              {waterGoalMl !== null
                ? `Goal: ${(waterGoalMl / 1000).toFixed(1)}L per day`
                : "No daily hydration goal set yet"}
            </p>
          </div>
          {waterGoalMl !== null && hasAnyHistory && (
            <span className="tabular-nums rounded-full border border-cyan-500/25 bg-cyan-500/15 px-3 py-1 text-xs font-bold text-cyan-300">
              {last7Water.filter((d) => d.ml >= waterGoalMl).length} / 7 goals hit
            </span>
          )}
        </div>

        {!hasAnyHistory ? (
          <div className="mt-5 flex h-36 items-center justify-center rounded-2xl border border-dashed border-white/10 bg-black/25 text-xs text-zinc-500">
            No hydration history yet. Log water to see your 7-day chart.
          </div>
        ) : (
          <div className="mt-5 grid h-40 grid-cols-7 items-end gap-1 sm:gap-4">
            {last7Water.map((d) => {
              const hPct =
                d.ml > 0 ? Math.max(7, Math.round((d.ml / maxWater) * 100)) : 0;
              const hit = waterGoalMl !== null && d.ml >= waterGoalMl;
              return (
                <div
                  key={d.key}
                  className="flex h-full min-w-0 flex-col items-center justify-end gap-1.5"
                >
                  <span className="tabular-nums w-full truncate text-center text-[9px] font-medium text-zinc-400 sm:text-[10px]">
                    {d.ml > 0 ? `${(d.ml / 1000).toFixed(1)}L` : "—"}
                  </span>
                  <div className="flex h-28 w-full items-end rounded-xl border border-white/[0.04] bg-black/35 p-1">
                    {d.ml > 0 && (
                      <div
                        className={`w-full rounded-lg transition-all duration-500 ${
                          hit
                            ? "bg-gradient-to-t from-cyan-500 to-emerald-400 shadow-[0_0_14px_-3px_rgba(52,211,153,0.45)]"
                            : "bg-gradient-to-t from-cyan-800 via-cyan-600 to-sky-400"
                        }`}
                        style={{ height: `${hPct}%` }}
                      />
                    )}
                  </div>
                  <span
                    className={`text-xs font-semibold ${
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

      <ConfirmModal
        open={confirmClearPlan}
        title="Clear Water Reminder Plan?"
        description="This will remove your scheduled water reminder slots. Your logged water entries for today will not be deleted."
        confirmLabel="Clear Plan"
        onConfirm={() => {
          onClearWaterPlan();
          setConfirmClearPlan(false);
        }}
        onCancel={() => setConfirmClearPlan(false)}
      />
    </div>
  );
}
