"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Loader2,
  Pill,
  PlayCircle,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { SupplementItem, SupplementTiming } from "@/types/tracker";
import { generateId } from "@/lib/date";
import FormGuideModal from "./FormGuideModal";

interface SupplementTrackerProps {
  supplements: SupplementItem[];
  takenIds: string[];
  onAddSupplement: (item: SupplementItem) => void;
  onDeleteSupplement: (id: string) => void;
  onToggleTaken: (id: string) => void;
}

const TIMINGS: SupplementTiming[] = [
  "Morning",
  "Pre-Workout",
  "Post-Workout",
  "With Meal",
  "Before Bed",
];

const SUPPLEMENT_PRESETS: Array<{
  name: string;
  dosage: string;
  timing: SupplementTiming;
  notes: string;
}> = [
  {
    name: "Creatine Monohydrate",
    dosage: "5g",
    timing: "Post-Workout",
    notes: "Strength, power & muscle recovery",
  },
  {
    name: "Whey Protein Isolate",
    dosage: "1 scoop (30g)",
    timing: "Post-Workout",
    notes: "Fast-digesting protein",
  },
  {
    name: "Omega-3 Fish Oil",
    dosage: "2000 mg",
    timing: "With Meal",
    notes: "Joint, heart & brain health",
  },
  {
    name: "Vitamin D3 + K2",
    dosage: "2000 IU",
    timing: "Morning",
    notes: "Bone, mood & immune support",
  },
  {
    name: "Magnesium Glycinate",
    dosage: "400 mg",
    timing: "Before Bed",
    notes: "Deep sleep & muscle relaxation",
  },
  {
    name: "Electrolytes",
    dosage: "1 serving",
    timing: "Pre-Workout",
    notes: "Sodium, potassium & hydration",
  },
  {
    name: "Caffeine / Pre-Workout",
    dosage: "200 mg",
    timing: "Pre-Workout",
    notes: "Focus & training output",
  },
  {
    name: "Daily Multivitamin",
    dosage: "1 tablet",
    timing: "Morning",
    notes: "Micronutrient insurance",
  },
];

const TIMING_COLORS: Record<SupplementTiming, string> = {
  Morning: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  "Pre-Workout": "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  "Post-Workout": "border-cyan-500/30 bg-cyan-500/10 text-cyan-300",
  "With Meal": "border-orange-500/30 bg-orange-500/10 text-orange-300",
  "Before Bed": "border-violet-500/30 bg-violet-500/10 text-violet-300",
};

export default function SupplementTracker({
  supplements,
  takenIds,
  onAddSupplement,
  onDeleteSupplement,
  onToggleTaken,
}: SupplementTrackerProps) {
  const [name, setName] = useState("");
  const [dosage, setDosage] = useState("");
  const [timing, setTiming] = useState<SupplementTiming>("Morning");
  const [notes, setNotes] = useState("");
  const [showGuide, setShowGuide] = useState(false);

  // Supplement SEO auto-recommend state
  const [supSuggestions, setSupSuggestions] = useState<
    Array<{
      name: string;
      dosage: string;
      timing: SupplementTiming;
      notes?: string;
    }>
  >([]);
  const [showSupDropdown, setShowSupDropdown] = useState(false);
  const [loadingSupSuggest, setLoadingSupSuggest] = useState(false);
  const [supSuggestError, setSupSuggestError] = useState<string | null>(null);

  useEffect(() => {
    const q = name.trim();
    if (!q) {
      setSupSuggestions([]);
      setLoadingSupSuggest(false);
      setSupSuggestError(null);
      return;
    }

    const lower = q.toLowerCase();
    const localMatches = SUPPLEMENT_PRESETS.filter((p) =>
      p.name.toLowerCase().includes(lower)
    );
    setSupSuggestions(localMatches);

    if (q.length < 2 || !showSupDropdown) return;

    setLoadingSupSuggest(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/exercise-suggest?mode=supplement&q=${encodeURIComponent(q)}`
        );
        const data = await res.json();
        if (res.status === 429 || !res.ok) {
          setSupSuggestError(
            data?.error ||
              "Too many supplement searches right now. Please wait a few seconds."
          );
        } else {
          setSupSuggestError(null);
          if (Array.isArray(data?.supplements)) {
            setSupSuggestions(data.supplements);
          }
        }
      } catch {
        // Keep instant local matches
      } finally {
        setLoadingSupSuggest(false);
      }
    }, 260);

    return () => window.clearTimeout(timer);
  }, [name, showSupDropdown]);

  const total = supplements.length;
  const takenCount = supplements.filter((s) => takenIds.includes(s.id)).length;
  const pct = total > 0 ? Math.round((takenCount / total) * 100) : 0;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onAddSupplement({
      id: generateId(),
      name: trimmed,
      dosage: dosage.trim() || "1 serving",
      timing,
      notes: notes.trim() || undefined,
    });
    setName("");
    setDosage("");
    setNotes("");
  };

  return (
    <div className="space-y-6">
      {/* Daily Stack Summary Hero */}
      <div className="glass-card animate-stagger-1 relative overflow-hidden rounded-3xl p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-teal-500/[0.09] to-transparent"
        />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-500/15 text-teal-400 ring-1 ring-teal-500/25">
                <Pill className="h-3.5 w-3.5" />
              </span>
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-teal-300">
                Daily Supplement Stack
              </span>
            </div>
            <div className="tabular-nums mt-3 flex items-baseline gap-2">
              <span className="text-4xl font-extrabold tracking-tight text-white">
                {total > 0 ? `${takenCount} / ${total}` : "—"}
              </span>
              <span className="text-sm font-medium text-zinc-400">
                {total > 0 ? "taken today" : "No supplements added yet"}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowGuide(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
            >
              <PlayCircle className="h-3.5 w-3.5" />
              Supplement Guide
            </button>
            {total > 0 && (
              <div className="text-right">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Completion
                </p>
                <p
                  className={`tabular-nums mt-0.5 text-2xl font-extrabold ${
                    pct === 100 ? "text-emerald-400" : "text-teal-300"
                  }`}
                >
                  {pct === 100 ? (
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-5 w-5" />
                      100%
                    </span>
                  ) : (
                    `${pct}%`
                  )}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="relative mt-5 h-2.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
          {total > 0 && (
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 shadow-[0_0_14px_rgba(45,212,191,0.45)] transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          )}
        </div>
      </div>

      {/* Active Supplement Checklist */}
      <div className="glass-card animate-stagger-2 rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
          <h3 className="text-sm font-bold text-white">Today&apos;s Checklist</h3>
          <span className="text-xs text-zinc-400">
            Tap any supplement to mark as taken
          </span>
        </div>

        {supplements.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-white/10 bg-black/25 p-8 text-center text-xs text-zinc-400">
            Your supplement stack is empty. Add your own below or tap a preset on
            the right to build your daily routine!
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {supplements.map((item) => {
              const taken = takenIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className={`card-interactive flex items-center justify-between gap-3 rounded-2xl border p-3.5 transition ${
                    taken
                      ? "animate-pop border-emerald-500/40 bg-emerald-500/12"
                      : "border-white/[0.07] bg-black/35 hover:border-white/[0.14]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleTaken(item.id)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${
                        taken
                          ? "border-emerald-400 bg-emerald-500 text-zinc-950 shadow-[0_0_14px_rgba(52,211,153,0.45)]"
                          : "border-white/15 bg-black/40 text-transparent"
                      }`}
                    >
                      <Check className="h-4 w-4 stroke-[2.5]" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-sm font-bold ${
                          taken ? "text-emerald-200 line-through" : "text-white"
                        }`}
                      >
                        {item.name}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-medium text-zinc-400">
                          {item.dosage}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                            TIMING_COLORS[item.timing]
                          }`}
                        >
                          {item.timing}
                        </span>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteSupplement(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-white/[0.06] hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Custom + 1-Click Presets */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <form
          onSubmit={handleAdd}
          className="glass-card animate-stagger-3 space-y-3.5 rounded-3xl p-5 sm:p-6 lg:col-span-6"
        >
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            <Plus className="h-4 w-4 text-teal-400" />
            Add Custom Supplement
          </h3>

          <input
            type="text"
            required
            value={name}
            onFocus={() => setShowSupDropdown(true)}
            onBlur={() =>
              window.setTimeout(() => setShowSupDropdown(false), 180)
            }
            onChange={(e) => {
              setName(e.target.value);
              setShowSupDropdown(true);
            }}
            placeholder="Supplement name (e.g. Creatine Monohydrate)"
            className="w-full rounded-xl border border-white/[0.08] bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none focus:border-teal-500"
          />

          <div className="relative">
            {loadingSupSuggest && (
              <div className="mb-1 flex items-center gap-1.5 text-[11px] text-teal-300">
                <Loader2 className="h-3 w-3 animate-spin" />
                <span>Finding supplement recommendations...</span>
              </div>
            )}
            {showSupDropdown && supSuggestions.length > 0 && (
              <div className="mb-2 max-h-48 overflow-y-auto rounded-2xl border border-white/10 bg-[#0d0d13]/95 p-1.5 shadow-2xl backdrop-blur-xl">
                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  Recommended Supplements (tap to auto-fill)
                </p>
                {supSuggestions.map((s) => (
                  <button
                    key={s.name}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setName(s.name);
                      if (s.dosage) setDosage(s.dosage);
                      setTiming(s.timing);
                      if (s.notes) setNotes(s.notes);
                      setShowSupDropdown(false);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition hover:bg-teal-500/15"
                  >
                    <span className="truncate font-semibold text-zinc-100">
                      {s.name}
                    </span>
                    <span className="shrink-0 text-[10px] font-medium text-teal-300">
                      {s.dosage} · {s.timing}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {supSuggestError && (
              <div className="mb-2 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>{supSuggestError}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              value={dosage}
              onChange={(e) => setDosage(e.target.value)}
              placeholder="Dosage (e.g. 5g, 1 cap)"
              className="w-full rounded-xl border border-white/[0.08] bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none focus:border-teal-500"
            />
            <select
              value={timing}
              onChange={(e) => setTiming(e.target.value as SupplementTiming)}
              className="w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2.5 text-sm text-white outline-none focus:border-teal-500"
            >
              {TIMINGS.map((t) => (
                <option key={t} value={t} className="bg-zinc-900">
                  {t}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional notes (e.g. Take with food)"
            className="w-full rounded-xl border border-white/[0.08] bg-black/40 px-3.5 py-2 text-xs text-zinc-200 outline-none focus:border-teal-500"
          />

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 py-2.5 text-xs font-bold text-zinc-950 shadow-md shadow-teal-500/20 transition hover:brightness-105"
          >
            <Plus className="h-4 w-4" />
            Add to Stack
          </button>
        </form>

        <div className="glass-card animate-stagger-4 rounded-3xl p-5 sm:p-6 lg:col-span-6">
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            <Sparkles className="h-4 w-4 text-amber-400" />
            1-Click Evidence-Based Presets
          </h3>
          <div className="mt-3.5 max-h-64 space-y-2 overflow-y-auto pr-1">
            {SUPPLEMENT_PRESETS.map((preset) => {
              const alreadyAdded = supplements.some(
                (s) => s.name.toLowerCase() === preset.name.toLowerCase()
              );
              return (
                <button
                  key={preset.name}
                  type="button"
                  disabled={alreadyAdded}
                  onClick={() =>
                    onAddSupplement({
                      id: generateId(),
                      name: preset.name,
                      dosage: preset.dosage,
                      timing: preset.timing,
                      notes: preset.notes,
                    })
                  }
                  className="flex w-full items-center justify-between rounded-2xl border border-white/[0.06] bg-black/30 px-3.5 py-2.5 text-left transition hover:border-teal-500/40 hover:bg-white/[0.04] disabled:opacity-45"
                >
                  <div>
                    <p className="text-xs font-semibold text-zinc-100">
                      {preset.name}{" "}
                      <span className="font-normal text-zinc-400">
                        · {preset.dosage}
                      </span>
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      {preset.timing} · {preset.notes}
                    </p>
                  </div>
                  <span className="ml-2 shrink-0 rounded-lg border border-teal-500/25 bg-teal-500/15 px-2.5 py-1 text-xs font-bold text-teal-300">
                    {alreadyAdded ? "Added" : "+ Add"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <FormGuideModal
        topic={showGuide ? "Gym Supplements & Timing Guide" : null}
        customSearchQuery="best gym supplements creatine whey protein timing science"
        customCues={[
          "Creatine Monohydrate: 3–5g daily at any time (consistency matters most).",
          "Whey Protein: convenient way to hit your daily protein target (1.6–2.2g/kg).",
          "Caffeine / Pre-Workout: 30–45 min before training; avoid within 8h of bedtime.",
          "Magnesium & Omega-3: take with meals or before bed for recovery & sleep.",
        ]}
        onClose={() => setShowGuide(false)}
      />
    </div>
  );
}
