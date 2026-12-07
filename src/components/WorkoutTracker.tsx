"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  CalendarDays,
  Check,
  Dumbbell,
  Loader2,
  Pause,
  Pencil,
  Play,
  PlayCircle,
  Plus,
  Redo2,
  RotateCcw,
  Sparkles,
  Timer,
  Trash2,
  Undo2,
} from "lucide-react";
import type {
  ExerciseEntry,
  MuscleGroup,
  UserGoals,
  UserProfile,
  WeekdayKey,
  WeeklyPlanDay,
  WeightUnit,
  WorkoutLog,
  WorkoutTemplate,
} from "@/types/tracker";
import {
  MUSCLE_GROUPS,
  type SplitStyle,
  WORKOUT_TEMPLATES,
  recommendWeeklySplits,
} from "@/lib/presets";
import {
  type ExerciseSuggestion,
  searchLocalExercises,
  searchLocalWorkoutTitles,
} from "@/lib/exercise-db";
import { generateId, parseDateKey } from "@/lib/date";
import { playGentleChime, sendAppNotification } from "@/lib/notifications";
import WeightUnitToggle from "./WeightUnitToggle";
import FormGuideModal from "./FormGuideModal";

interface WorkoutTrackerProps {
  workout: WorkoutLog | null;
  weeklyPlan?: WeeklyPlanDay[];
  customSplits?: WorkoutTemplate[];
  selectedDate?: string;
  profile?: UserProfile;
  goals?: UserGoals;
  weightUnit: WeightUnit;
  onChangeWeightUnit: (unit: WeightUnit) => void;
  onChangeWorkout: (workout: WorkoutLog | null) => void;
  onApplyWeeklyPlan?: (days: WeeklyPlanDay[]) => void;
  onSaveCustomSplit?: (tpl: WorkoutTemplate) => void;
  onDeleteCustomSplit?: (id: string) => void;
}

const WEEKDAY_LABELS: Array<{ key: WeekdayKey; short: string }> = [
  { key: "mon", short: "Mon" },
  { key: "tue", short: "Tue" },
  { key: "wed", short: "Wed" },
  { key: "thu", short: "Thu" },
  { key: "fri", short: "Fri" },
  { key: "sat", short: "Sat" },
  { key: "sun", short: "Sun" },
];

export default function WorkoutTracker({
  workout,
  weeklyPlan = [],
  customSplits = [],
  selectedDate,
  profile,
  goals,
  weightUnit,
  onChangeWeightUnit,
  onChangeWorkout,
  onApplyWeeklyPlan,
  onSaveCustomSplit,
  onDeleteCustomSplit,
}: WorkoutTrackerProps) {
  const [splitFilter, setSplitFilter] = useState<"All" | SplitStyle>("All");
  const hasSavedSplit = weeklyPlan.length > 0 || customSplits.length > 0;
  const [showTemplates, setShowTemplates] = useState(false);
  const [editingWeeklyPlan, setEditingWeeklyPlan] = useState(false);
  const [pastPlans, setPastPlans] = useState<WeeklyPlanDay[][]>([]);
  const [futurePlans, setFuturePlans] = useState<WeeklyPlanDay[][]>([]);
  const [planExName, setPlanExName] = useState("");
  const [planExMuscle, setPlanExMuscle] = useState<MuscleGroup>("Chest");
  const [planExSets, setPlanExSets] = useState("3");
  const [planExReps, setPlanExReps] = useState("8-12");
  const [planExWeight, setPlanExWeight] = useState("");
  const [planExRest, setPlanExRest] = useState("90");
  const [planExRpe, setPlanExRpe] = useState("");
  const [planExNotes, setPlanExNotes] = useState("");
  const [savedSplitToast, setSavedSplitToast] = useState(false);

  const commitWeeklyPlan = (nextDays: WeeklyPlanDay[]) => {
    if (!onApplyWeeklyPlan) return;
    setPastPlans((prev) => [...prev.slice(-19), weeklyPlan]);
    setFuturePlans([]);
    onApplyWeeklyPlan(nextDays);
  };

  const handleUndoPlan = () => {
    if (!onApplyWeeklyPlan || pastPlans.length === 0) return;
    const previous = pastPlans[pastPlans.length - 1];
    setPastPlans((prev) => prev.slice(0, -1));
    setFuturePlans((prev) => [weeklyPlan, ...prev.slice(0, 19)]);
    onApplyWeeklyPlan(previous);
  };

  const handleRedoPlan = () => {
    if (!onApplyWeeklyPlan || futurePlans.length === 0) return;
    const next = futurePlans[0];
    setFuturePlans((prev) => prev.slice(1));
    setPastPlans((prev) => [...prev.slice(-19), weeklyPlan]);
    onApplyWeeklyPlan(next);
  };

  const handleDeleteWeeklyPlan = () => {
    commitWeeklyPlan([]);
    setEditingWeeklyPlan(false);
  };
  const recommendedSplits = recommendWeeklySplits(profile, goals);
  const filteredSplits =
    splitFilter === "All"
      ? recommendedSplits
      : recommendedSplits.filter((s) => s.style === splitFilter);
  // Rest timer state
  const [restPreset, setRestPreset] = useState(90);
  const [restSeconds, setRestSeconds] = useState(90);
  const [timerRunning, setTimerRunning] = useState(false);

  // Add exercise form + SEO auto-recommend state
  const [newExerciseName, setNewExerciseName] = useState("");
  const [newMuscleGroup, setNewMuscleGroup] = useState<MuscleGroup>("Chest");
  const [exerciseSuggestions, setExerciseSuggestions] = useState<
    ExerciseSuggestion[]
  >([]);
  const [loadingExerciseSuggest, setLoadingExerciseSuggest] = useState(false);
  const [showExerciseDropdown, setShowExerciseDropdown] = useState(false);

  // Workout title auto-recommend state
  const [titleSuggestions, setTitleSuggestions] = useState<string[]>([]);
  const [showTitleDropdown, setShowTitleDropdown] = useState(false);
  const [suggestError, setSuggestError] = useState<string | null>(null);

  // Active YouTube / 10-sec form guide modal
  const [formGuideTopic, setFormGuideTopic] = useState<string | null>(null);

  // Weekly split preview state
  const currentWeekdayKey: WeekdayKey = (() => {
    if (!selectedDate) return "mon";
    const map: WeekdayKey[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
    return map[parseDateKey(selectedDate).getDay()] ?? "mon";
  })();
  const [selectedPlanDay, setSelectedPlanDay] =
    useState<WeekdayKey>(currentWeekdayKey);

  useEffect(() => {
    setSelectedPlanDay(currentWeekdayKey);
  }, [currentWeekdayKey]);

  const loadWeeklyPlanDay = (planDay: WeeklyPlanDay) => {
    onChangeWorkout({
      title: planDay.title,
      notes: planDay.notes || "",
      durationMinutes: 0,
      exercises: planDay.exercises.map((ex) => ({
        id: generateId(),
        name: ex.name,
        muscleGroup: ex.muscleGroup,
        sets: Array.from({ length: ex.sets || 3 }, () => ({
          id: generateId(),
          weight: ex.targetWeight ?? 0,
          reps: 0,
          completed: false,
        })),
      })),
    });
  };

  useEffect(() => {
    const q = newExerciseName.trim();
    if (!q) {
      setExerciseSuggestions([]);
      setLoadingExerciseSuggest(false);
      return;
    }

    // Show instant local matches immediately
    setExerciseSuggestions(searchLocalExercises(q));

    if (q.length < 2) return;
    setLoadingExerciseSuggest(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/exercise-suggest?mode=exercise&q=${encodeURIComponent(q)}`
        );
        const data = await res.json();
        if (res.status === 429 || !res.ok) {
          setSuggestError(
            data?.error ||
              "Too many suggestion requests right now. Please wait a few seconds."
          );
        } else {
          setSuggestError(null);
          if (Array.isArray(data?.exercises)) {
            setExerciseSuggestions(data.exercises);
          }
        }
      } catch {
        // Keep instant local suggestions
      } finally {
        setLoadingExerciseSuggest(false);
      }
    }, 240);

    return () => window.clearTimeout(timer);
  }, [newExerciseName]);

  useEffect(() => {
    const q = workout?.title?.trim() ?? "";
    setTitleSuggestions(searchLocalWorkoutTitles(q));
    if (q.length < 2 || !showTitleDropdown) return;

    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/exercise-suggest?mode=workout&q=${encodeURIComponent(q)}`
        );
        const data = await res.json();
        if (res.status === 429 || !res.ok) {
          setSuggestError(
            data?.error ||
              "Too many suggestion requests right now. Please wait a few seconds."
          );
        } else {
          setSuggestError(null);
          if (Array.isArray(data?.titles)) {
            setTitleSuggestions(data.titles);
          }
        }
      } catch {
        // Keep local title suggestions
      }
    }, 260);

    return () => window.clearTimeout(timer);
  }, [workout?.title, showTitleDropdown]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setRestSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playGentleChime(true);
          void sendAppNotification({
            title: "Rest Timer Complete!",
            body: "Time for your next set.",
            tag: "ironpulse-rest-timer",
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const startTimerWith = (seconds: number) => {
    setRestPreset(seconds);
    setRestSeconds(seconds);
    setTimerRunning(true);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  const startFromTemplate = (tpl: WorkoutTemplate) => {
    const created: WorkoutLog = {
      title: tpl.name,
      notes: "",
      durationMinutes: 0,
      exercises: tpl.exercises.map((ex) => ({
        id: generateId(),
        name: ex.name,
        muscleGroup: ex.muscleGroup,
        sets: ex.defaultSets.map(() => ({
          id: generateId(),
          weight: 0,
          reps: 0,
          completed: false,
        })),
      })),
    };
    onChangeWorkout(created);
  };

  const startBlankWorkout = () => {
    onChangeWorkout({
      title: "",
      notes: "",
      durationMinutes: 0,
      exercises: [],
    });
  };

  const addExerciseWith = (name: string, muscleGroup: MuscleGroup) => {
    const trimmed = name.trim();
    if (!trimmed || !workout) return;

    const newEntry: ExerciseEntry = {
      id: generateId(),
      name: trimmed,
      muscleGroup,
      sets: [{ id: generateId(), weight: 0, reps: 0, completed: false }],
    };

    onChangeWorkout({
      ...workout,
      exercises: [...workout.exercises, newEntry],
    });
    setNewExerciseName("");
    setExerciseSuggestions([]);
    setShowExerciseDropdown(false);
  };

  const addExercise = (e: React.FormEvent) => {
    e.preventDefault();
    addExerciseWith(newExerciseName, newMuscleGroup);
  };

  const removeExercise = (exerciseId: string) => {
    if (!workout) return;
    onChangeWorkout({
      ...workout,
      exercises: workout.exercises.filter((ex) => ex.id !== exerciseId),
    });
  };

  const addSet = (exerciseId: string) => {
    if (!workout) return;
    onChangeWorkout({
      ...workout,
      exercises: workout.exercises.map((ex) => {
        if (ex.id !== exerciseId) return ex;
        const lastSet = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: generateId(),
              weight: lastSet ? lastSet.weight : 0,
              reps: lastSet ? lastSet.reps : 0,
              completed: false,
            },
          ],
        };
      }),
    });
  };

  const updateSet = (
    exerciseId: string,
    setId: string,
    patch: Partial<{ weight: number; reps: number; completed: boolean }>
  ) => {
    if (!workout) return;
    onChangeWorkout({
      ...workout,
      exercises: workout.exercises.map((ex) => {
        if (ex.id !== exerciseId) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
        };
      }),
    });
  };

  const removeSet = (exerciseId: string, setId: string) => {
    if (!workout) return;
    onChangeWorkout({
      ...workout,
      exercises: workout.exercises.map((ex) => {
        if (ex.id !== exerciseId) return ex;
        return {
          ...ex,
          sets: ex.sets.filter((s) => s.id !== setId),
        };
      }),
    });
  };

  const totalSets = workout
    ? workout.exercises.reduce((sum, ex) => sum + ex.sets.length, 0)
    : 0;
  const completedSets = workout
    ? workout.exercises.reduce(
        (sum, ex) => sum + ex.sets.filter((s) => s.completed).length,
        0
      )
    : 0;
  const totalVolume = workout
    ? Math.round(
        workout.exercises.reduce(
          (sum, ex) =>
            sum +
            ex.sets
              .filter((s) => s.completed)
              .reduce((sSum, s) => sSum + s.weight * s.reps, 0),
          0
        )
      )
    : 0;

  return (
    <div className="space-y-6">
      {/* Rest Timer Cockpit */}
      <div className="glass-card relative overflow-hidden rounded-3xl p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-16 h-40 w-40 rounded-full bg-emerald-500/10 blur-3xl"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/25">
              <Timer className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                Rest Timer
              </p>
              <p className="tabular-nums font-mono text-3xl font-extrabold tracking-tight text-white drop-shadow-[0_0_12px_rgba(52,211,153,0.3)]">
                {formatTimer(restSeconds)}
              </p>
            </div>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <div className="grid w-full grid-cols-5 rounded-xl border border-white/[0.08] bg-black/40 p-1 sm:flex sm:w-auto">
              {[30, 60, 90, 120, 180].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => startTimerWith(sec)}
                  className={`tabular-nums rounded-lg py-2 text-xs font-semibold transition sm:px-2.5 sm:py-1 ${
                    restPreset === sec && timerRunning
                      ? "bg-emerald-500 text-zinc-950 shadow-sm"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>

            <div className="flex w-full items-center gap-2 sm:w-auto">
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-3.5 py-2.5 text-xs font-bold text-zinc-950 shadow-md shadow-emerald-500/20 transition hover:brightness-105 active:scale-95 sm:flex-initial sm:py-2"
              >
                {timerRunning ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    Start
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setRestSeconds(restPreset);
                }}
                aria-label="Reset timer"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.05] text-zinc-300 transition hover:bg-white/[0.1] sm:h-9 sm:w-9"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-300"
            style={{
              width: `${restPreset > 0 ? (restSeconds / restPreset) * 100 : 0}%`,
            }}
          />
        </div>
      </div>

      {/* Undo Deleted Split Banner */}
      {weeklyPlan.length === 0 && pastPlans.length > 0 && onApplyWeeklyPlan && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
          <span>Weekly split deleted.</span>
          <button
            type="button"
            onClick={handleUndoPlan}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1 font-bold text-zinc-950 hover:bg-amber-300"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Undo Delete
          </button>
        </div>
      )}

      {/* Saved Weekly Split Schedule (Account-Synced & Editable) */}
      {weeklyPlan.length > 0 && (() => {
        const activePlanDay =
          weeklyPlan.find((d) => d.day === selectedPlanDay) ?? weeklyPlan[0];

        const updatePlanDay = (
          dayKey: WeekdayKey,
          updater: (d: WeeklyPlanDay) => WeeklyPlanDay
        ) => {
          const next = weeklyPlan.map((d) => (d.day === dayKey ? updater(d) : d));
          commitWeeklyPlan(next);
        };

        return (
          <div className="glass-card rounded-3xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                  <CalendarDays className="h-3.5 w-3.5" />
                </span>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                    Your Weekly Split
                  </h3>
                  <p className="text-[10px] text-zinc-500">
                    Saved to your account · Undo/Redo supported
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {onApplyWeeklyPlan && (
                  <>
                    <button
                      type="button"
                      disabled={pastPlans.length === 0}
                      onClick={handleUndoPlan}
                      title="Undo"
                      aria-label="Undo split change"
                      className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:bg-white/10 disabled:opacity-30"
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={futurePlans.length === 0}
                      onClick={handleRedoPlan}
                      title="Redo"
                      aria-label="Redo split change"
                      className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:bg-white/10 disabled:opacity-30"
                    >
                      <Redo2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingWeeklyPlan((v) => !v)}
                      className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                        editingWeeklyPlan
                          ? "border-sky-400/50 bg-sky-500/20 text-sky-200"
                          : "border-white/10 bg-white/[0.05] text-zinc-300 hover:bg-white/10"
                      }`}
                    >
                      <Pencil className="h-3 w-3" />
                      {editingWeeklyPlan ? "Done" : "Edit Split"}
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteWeeklyPlan}
                      title="Delete weekly split"
                      aria-label="Delete weekly split"
                      className="flex h-8 w-8 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-300 transition hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
                {activePlanDay && !activePlanDay.isRest && (
                  <button
                    type="button"
                    onClick={() => loadWeeklyPlanDay(activePlanDay)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300 ring-1 ring-emerald-500/30 transition hover:bg-emerald-500 hover:text-zinc-950"
                  >
                    <Play className="h-3 w-3" />
                    Load {activePlanDay.day.toUpperCase()}
                  </button>
                )}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-7 gap-1">
              {WEEKDAY_LABELS.map((w) => {
                const entry = weeklyPlan.find((d) => d.day === w.key);
                const isSelected = w.key === selectedPlanDay;
                const isTodayDay = w.key === currentWeekdayKey;
                return (
                  <button
                    key={w.key}
                    type="button"
                    onClick={() => setSelectedPlanDay(w.key)}
                    className={`flex flex-col items-center rounded-xl border px-1 py-1.5 text-[10px] font-semibold transition ${
                      isSelected
                        ? "border-emerald-400/50 bg-emerald-500/20 text-white"
                        : isTodayDay
                        ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-200"
                        : "border-white/[0.06] bg-black/30 text-zinc-400 hover:text-white"
                    }`}
                  >
                    <span>{w.short}</span>
                    <span className="mt-0.5 max-w-full truncate text-[9px] font-normal text-zinc-400">
                      {entry ? (entry.isRest ? "Rest" : entry.title.split(" ")[0]) : "—"}
                    </span>
                  </button>
                );
              })}
            </div>

            {activePlanDay && (
              <div className="mt-3 rounded-2xl border border-white/[0.06] bg-black/35 p-3">
                {editingWeeklyPlan && onApplyWeeklyPlan ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={activePlanDay.title}
                        onChange={(e) =>
                          updatePlanDay(activePlanDay.day, (d) => ({
                            ...d,
                            title: e.target.value,
                          }))
                        }
                        placeholder="Day title (e.g. Upper Body, Chest & Tri)"
                        className="min-w-0 flex-1 rounded-xl border border-white/10 bg-zinc-950 px-3 py-1.5 text-xs font-bold text-white outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updatePlanDay(activePlanDay.day, (d) => ({
                            ...d,
                            isRest: !d.isRest,
                            title: !d.isRest
                              ? "Rest & Recovery"
                              : d.title === "Rest & Recovery"
                              ? "Workout"
                              : d.title,
                          }))
                        }
                        className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold ${
                          activePlanDay.isRest
                            ? "border-amber-500/35 bg-amber-500/15 text-amber-200"
                            : "border-emerald-500/35 bg-emerald-500/15 text-emerald-200"
                        }`}
                      >
                        {activePlanDay.isRest ? "Rest Day" : "Training Day"}
                      </button>
                    </div>

                    {!activePlanDay.isRest && (
                      <>
                        <input
                          type="text"
                          value={activePlanDay.notes ?? ""}
                          onChange={(e) =>
                            updatePlanDay(activePlanDay.day, (d) => ({
                              ...d,
                              notes: e.target.value,
                            }))
                          }
                          placeholder="Day focus / warm-up / progressive overload notes..."
                          className="w-full rounded-xl border border-white/[0.08] bg-zinc-950/80 px-3 py-1.5 text-xs text-zinc-200 outline-none focus:border-emerald-500"
                        />

                        <div className="space-y-2">
                          {activePlanDay.exercises.map((ex, idx) => (
                            <div
                              key={`${ex.name}-${idx}`}
                              className="space-y-2 rounded-xl border border-white/[0.07] bg-black/45 p-2.5 text-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <input
                                  type="text"
                                  value={ex.name}
                                  onChange={(e) =>
                                    updatePlanDay(activePlanDay.day, (d) => ({
                                      ...d,
                                      exercises: d.exercises.map((item, i) =>
                                        i === idx
                                          ? { ...item, name: e.target.value }
                                          : item
                                      ),
                                    }))
                                  }
                                  className="min-w-[140px] flex-1 rounded-lg border border-white/10 bg-zinc-950 px-2 py-1 text-xs font-semibold text-white outline-none focus:border-emerald-500"
                                />
                                <select
                                  value={ex.muscleGroup}
                                  onChange={(e) =>
                                    updatePlanDay(activePlanDay.day, (d) => ({
                                      ...d,
                                      exercises: d.exercises.map((item, i) =>
                                        i === idx
                                          ? {
                                              ...item,
                                              muscleGroup: e.target
                                                .value as MuscleGroup,
                                            }
                                          : item
                                      ),
                                    }))
                                  }
                                  className="rounded-lg border border-white/10 bg-zinc-950 px-2 py-1 text-[11px] text-emerald-300 outline-none"
                                >
                                  {MUSCLE_GROUPS.map((m) => (
                                    <option key={m} value={m}>
                                      {m}
                                    </option>
                                  ))}
                                </select>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() =>
                                      updatePlanDay(activePlanDay.day, (d) => {
                                        const arr = [...d.exercises];
                                        [arr[idx - 1], arr[idx]] = [
                                          arr[idx],
                                          arr[idx - 1],
                                        ];
                                        return { ...d, exercises: arr };
                                      })
                                    }
                                    aria-label="Move up"
                                    className="rounded-lg p-1 text-zinc-400 hover:text-white disabled:opacity-25"
                                  >
                                    <ArrowUp className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={
                                      idx === activePlanDay.exercises.length - 1
                                    }
                                    onClick={() =>
                                      updatePlanDay(activePlanDay.day, (d) => {
                                        const arr = [...d.exercises];
                                        [arr[idx + 1], arr[idx]] = [
                                          arr[idx],
                                          arr[idx + 1],
                                        ];
                                        return { ...d, exercises: arr };
                                      })
                                    }
                                    aria-label="Move down"
                                    className="rounded-lg p-1 text-zinc-400 hover:text-white disabled:opacity-25"
                                  >
                                    <ArrowDown className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updatePlanDay(activePlanDay.day, (d) => ({
                                        ...d,
                                        exercises: d.exercises.filter(
                                          (_, i) => i !== idx
                                        ),
                                      }))
                                    }
                                    aria-label={`Remove ${ex.name}`}
                                    className="rounded-lg p-1 text-zinc-500 hover:text-rose-400"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                                <label className="flex items-center gap-1 rounded-lg border border-white/10 bg-zinc-950 px-2 py-1 text-[10px] text-zinc-400">
                                  <span>Sets</span>
                                  <input
                                    type="number"
                                    min={1}
                                    max={10}
                                    value={ex.sets}
                                    onChange={(e) => {
                                      const sets = Math.min(
                                        10,
                                        Math.max(1, Number(e.target.value) || 1)
                                      );
                                      updatePlanDay(activePlanDay.day, (d) => ({
                                        ...d,
                                        exercises: d.exercises.map((item, i) =>
                                          i === idx ? { ...item, sets } : item
                                        ),
                                      }));
                                    }}
                                    className="w-full bg-transparent text-right text-xs font-semibold text-white outline-none"
                                  />
                                </label>
                                <label className="flex items-center gap-1 rounded-lg border border-white/10 bg-zinc-950 px-2 py-1 text-[10px] text-zinc-400">
                                  <span>Reps</span>
                                  <input
                                    type="text"
                                    value={ex.targetReps ?? ""}
                                    placeholder="8-12"
                                    onChange={(e) =>
                                      updatePlanDay(activePlanDay.day, (d) => ({
                                        ...d,
                                        exercises: d.exercises.map((item, i) =>
                                          i === idx
                                            ? { ...item, targetReps: e.target.value }
                                            : item
                                        ),
                                      }))
                                    }
                                    className="w-full bg-transparent text-right text-xs font-semibold text-white outline-none"
                                  />
                                </label>
                                <label className="flex items-center gap-1 rounded-lg border border-white/10 bg-zinc-950 px-2 py-1 text-[10px] text-zinc-400">
                                  <span>{weightUnit}</span>
                                  <input
                                    type="number"
                                    step="0.5"
                                    min={0}
                                    value={ex.targetWeight ?? ""}
                                    placeholder="—"
                                    onChange={(e) => {
                                      const w = Number(e.target.value);
                                      updatePlanDay(activePlanDay.day, (d) => ({
                                        ...d,
                                        exercises: d.exercises.map((item, i) =>
                                          i === idx
                                            ? {
                                                ...item,
                                                targetWeight:
                                                  e.target.value && w > 0
                                                    ? w
                                                    : undefined,
                                              }
                                            : item
                                        ),
                                      }));
                                    }}
                                    className="w-full bg-transparent text-right text-xs font-semibold text-white outline-none"
                                  />
                                </label>
                                <label className="flex items-center gap-1 rounded-lg border border-white/10 bg-zinc-950 px-2 py-1 text-[10px] text-zinc-400">
                                  <span>Rest(s)</span>
                                  <input
                                    type="number"
                                    step="15"
                                    min={15}
                                    max={300}
                                    value={ex.restSeconds ?? ""}
                                    placeholder="90"
                                    onChange={(e) => {
                                      const r = Number(e.target.value);
                                      updatePlanDay(activePlanDay.day, (d) => ({
                                        ...d,
                                        exercises: d.exercises.map((item, i) =>
                                          i === idx
                                            ? {
                                                ...item,
                                                restSeconds:
                                                  e.target.value && r > 0
                                                    ? r
                                                    : undefined,
                                              }
                                            : item
                                        ),
                                      }));
                                    }}
                                    className="w-full bg-transparent text-right text-xs font-semibold text-white outline-none"
                                  />
                                </label>
                              </div>

                              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                                <input
                                  type="text"
                                  value={ex.rpe ?? ""}
                                  placeholder="RPE / RIR (e.g. RPE 8)"
                                  onChange={(e) =>
                                    updatePlanDay(activePlanDay.day, (d) => ({
                                      ...d,
                                      exercises: d.exercises.map((item, i) =>
                                        i === idx
                                          ? { ...item, rpe: e.target.value }
                                          : item
                                      ),
                                    }))
                                  }
                                  className="rounded-lg border border-white/10 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-200 outline-none"
                                />
                                <input
                                  type="text"
                                  value={ex.notes ?? ""}
                                  placeholder="Form cue / tempo (e.g. 3s negative, pause)"
                                  onChange={(e) =>
                                    updatePlanDay(activePlanDay.day, (d) => ({
                                      ...d,
                                      exercises: d.exercises.map((item, i) =>
                                        i === idx
                                          ? { ...item, notes: e.target.value }
                                          : item
                                      ),
                                    }))
                                  }
                                  className="rounded-lg border border-white/10 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-200 outline-none sm:col-span-2"
                                />
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="space-y-1.5 rounded-xl border border-dashed border-white/10 bg-black/30 p-2.5">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                            Add Exercise to {activePlanDay.day.toUpperCase()}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              type="text"
                              value={planExName}
                              onChange={(e) => setPlanExName(e.target.value)}
                              placeholder="Exercise name..."
                              className="min-w-[140px] flex-1 rounded-xl border border-white/10 bg-zinc-950 px-2.5 py-1.5 text-xs text-white outline-none focus:border-emerald-500"
                            />
                            <select
                              value={planExMuscle}
                              onChange={(e) =>
                                setPlanExMuscle(e.target.value as MuscleGroup)
                              }
                              className="rounded-xl border border-white/10 bg-zinc-950 px-2 py-1.5 text-xs text-white outline-none"
                            >
                              {MUSCLE_GROUPS.map((m) => (
                                <option key={m} value={m}>
                                  {m}
                                </option>
                              ))}
                            </select>
                            <input
                              type="number"
                              min={1}
                              max={10}
                              value={planExSets}
                              onChange={(e) => setPlanExSets(e.target.value)}
                              placeholder="Sets"
                              aria-label="New exercise sets"
                              className="w-12 rounded-xl border border-white/10 bg-zinc-950 px-2 py-1.5 text-center text-xs text-white outline-none"
                            />
                            <input
                              type="text"
                              value={planExReps}
                              onChange={(e) => setPlanExReps(e.target.value)}
                              placeholder="8-12"
                              aria-label="New exercise reps"
                              className="w-14 rounded-xl border border-white/10 bg-zinc-950 px-2 py-1.5 text-center text-xs text-white outline-none"
                            />
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              type="number"
                              step="0.5"
                              min={0}
                              value={planExWeight}
                              onChange={(e) => setPlanExWeight(e.target.value)}
                              placeholder={`Weight (${weightUnit})`}
                              className="w-24 rounded-xl border border-white/10 bg-zinc-950 px-2.5 py-1.5 text-xs text-white outline-none"
                            />
                            <input
                              type="number"
                              step="15"
                              min={15}
                              value={planExRest}
                              onChange={(e) => setPlanExRest(e.target.value)}
                              placeholder="Rest (s)"
                              className="w-20 rounded-xl border border-white/10 bg-zinc-950 px-2.5 py-1.5 text-xs text-white outline-none"
                            />
                            <input
                              type="text"
                              value={planExRpe}
                              onChange={(e) => setPlanExRpe(e.target.value)}
                              placeholder="RPE (e.g. RPE 8)"
                              className="w-24 rounded-xl border border-white/10 bg-zinc-950 px-2.5 py-1.5 text-xs text-white outline-none"
                            />
                            <input
                              type="text"
                              value={planExNotes}
                              onChange={(e) => setPlanExNotes(e.target.value)}
                              placeholder="Cue / tempo (optional)"
                              className="min-w-[120px] flex-1 rounded-xl border border-white/10 bg-zinc-950 px-2.5 py-1.5 text-xs text-white outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const nm = planExName.trim();
                                if (!nm) return;
                                const wNum = Number(planExWeight);
                                const rNum = Number(planExRest);
                                updatePlanDay(activePlanDay.day, (d) => ({
                                  ...d,
                                  isRest: false,
                                  exercises: [
                                    ...d.exercises,
                                    {
                                      name: nm,
                                      muscleGroup: planExMuscle,
                                      sets: Math.min(
                                        10,
                                        Math.max(1, Number(planExSets) || 3)
                                      ),
                                      targetReps: planExReps.trim() || undefined,
                                      targetWeight:
                                        planExWeight && wNum > 0
                                          ? wNum
                                          : undefined,
                                      restSeconds:
                                        planExRest && rNum > 0 ? rNum : undefined,
                                      rpe: planExRpe.trim() || undefined,
                                      notes: planExNotes.trim() || undefined,
                                    },
                                  ],
                                }));
                                setPlanExName("");
                                setPlanExWeight("");
                                setPlanExRpe("");
                                setPlanExNotes("");
                              }}
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Add
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold text-white">
                        {activePlanDay.title}
                      </p>
                      <span className="text-[11px] text-zinc-400">
                        {activePlanDay.isRest
                          ? "Rest & Recovery"
                          : `${activePlanDay.exercises.length} exercises · ${activePlanDay.exercises.reduce(
                              (s, e) => s + (e.sets || 0),
                              0
                            )} total sets`}
                      </span>
                    </div>
                    {activePlanDay.notes && (
                      <p className="mt-1 text-[11px] text-zinc-400">
                        {activePlanDay.notes}
                      </p>
                    )}
                    {!activePlanDay.isRest && activePlanDay.exercises.length > 0 && (
                      <div className="mt-2.5 space-y-1.5">
                        {activePlanDay.exercises.map((ex, i) => (
                          <div
                            key={`${ex.name}-${i}`}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-2 text-[11px]"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-semibold text-zinc-100">
                                  {ex.name}
                                </span>
                                <span className="rounded bg-white/[0.07] px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                                  {ex.muscleGroup}
                                </span>
                              </div>
                              <div className="mt-0.5 flex flex-wrap gap-2 text-[10px] text-zinc-400 tabular-nums">
                                <span>
                                  {ex.sets}
                                  {ex.targetReps ? ` × ${ex.targetReps}` : " sets"}
                                </span>
                                {ex.targetWeight ? (
                                  <span>
                                    · {ex.targetWeight} {weightUnit}
                                  </span>
                                ) : null}
                                {ex.restSeconds ? (
                                  <span>· {ex.restSeconds}s rest</span>
                                ) : null}
                                {ex.rpe ? <span>· {ex.rpe}</span> : null}
                                {ex.notes ? (
                                  <span className="text-zinc-300">
                                    · {ex.notes}
                                  </span>
                                ) : null}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setFormGuideTopic(ex.name)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2 py-1 text-[10px] font-semibold text-rose-300 hover:bg-rose-500/20"
                            >
                              <PlayCircle className="h-3 w-3" />
                              Show Form
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* Empty State: Pick Template or Start Blank */}
      {!workout ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white">
                No Workout Logged Yet
              </h2>
              <p className="text-xs text-zinc-400">
                Start a blank session, create your own weekly split, or load a template below.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {hasSavedSplit && (
                <button
                  type="button"
                  onClick={() => setShowTemplates((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-xs font-semibold text-zinc-300 transition hover:bg-white/10"
                >
                  {showTemplates ? "Hide Templates" : "Browse Templates"}
                </button>
              )}
              {weeklyPlan.length === 0 && onApplyWeeklyPlan && (
                <button
                  type="button"
                  onClick={() => {
                    onApplyWeeklyPlan(
                      WEEKDAY_LABELS.map((w, i) => ({
                        day: w.key,
                        title: i < 5 ? `Day ${i + 1}` : "Rest & Recovery",
                        isRest: i >= 5,
                        exercises: [],
                      }))
                    );
                    setEditingWeeklyPlan(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/15 px-3.5 py-2.5 text-xs font-bold text-sky-200 transition hover:bg-sky-500/25"
                >
                  <CalendarDays className="h-4 w-4" />
                  Create Custom Weekly Split
                </button>
              )}
              <button
                type="button"
                onClick={startBlankWorkout}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-2.5 text-xs font-bold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-105 active:scale-95"
              >
                <Plus className="h-4 w-4" />
                Start Blank Workout
              </button>
            </div>
          </div>

          {/* Account-Saved Custom Splits */}
          {customSplits.length > 0 && (
            <div className="glass-card space-y-3 rounded-3xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BookmarkPlus className="h-4 w-4 text-sky-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300">
                    Your Saved Custom Splits
                  </h3>
                </div>
                <span className="text-[11px] text-zinc-400">
                  Saved to your account
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {customSplits.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="flex flex-col justify-between rounded-2xl border border-sky-500/25 bg-black/35 p-3.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                          Custom Split
                        </span>
                        {onDeleteCustomSplit && (
                          <button
                            type="button"
                            onClick={() => onDeleteCustomSplit(tpl.id)}
                            aria-label={`Delete ${tpl.name}`}
                            className="rounded-lg p-1 text-zinc-500 hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <h4 className="mt-2 text-sm font-bold text-white">
                        {tpl.name}
                      </h4>
                      <p className="mt-1 text-[11px] text-zinc-400">
                        {tpl.exercises.map((e) => e.name).join(" · ")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => startFromTemplate(tpl)}
                      className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-sky-500/20 py-2 text-xs font-bold text-sky-200 transition hover:bg-sky-500 hover:text-zinc-950"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Load Split
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Personalized Weekly Split Recommendations (hidden once a split is made unless toggled) */}
          {(!hasSavedSplit || showTemplates) && onApplyWeeklyPlan && (
            <div className="glass-card space-y-3.5 rounded-3xl p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500/15 text-violet-400">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-violet-300">
                      Recommended Weekly Splits
                    </h3>
                    <p className="text-[11px] text-zinc-400">
                      {profile?.fitnessGoal || goals?.weeklyWorkouts
                        ? "Ranked for your fitness goal, activity level & schedule"
                        : "Pick any weekly program (set your Profile goal for personalized ranking)"}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      "All",
                      "Balanced",
                      "Hypertrophy",
                      "Strength",
                      "Fat Loss / HIIT",
                    ] as const
                  ).map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => setSplitFilter(style)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                        splitFilter === style
                          ? "bg-violet-500/25 text-violet-200 ring-1 ring-violet-400/40"
                          : "bg-black/35 text-zinc-400 hover:text-white"
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredSplits.map((prog, idx) => (
                  <div
                    key={prog.id}
                    className="flex flex-col justify-between rounded-2xl border border-white/[0.07] bg-black/35 p-3.5 transition hover:border-violet-500/30"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-violet-500/15 px-2 py-0.5 text-[10px] font-bold text-violet-300">
                          {idx === 0 && prog.score > 0 ? "Best Match" : prog.style}
                        </span>
                        <span className="text-[10px] font-semibold text-zinc-400 tabular-nums">
                          {prog.daysPerWeek} days/wk
                        </span>
                      </div>
                      <h4 className="mt-2 text-sm font-bold text-white">
                        {prog.name}
                      </h4>
                      <p className="mt-0.5 text-[11px] text-zinc-400">
                        {prog.tagline}
                      </p>
                      <p className="mt-1.5 text-[10px] font-medium text-emerald-300">
                        {prog.matchReason}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onApplyWeeklyPlan(prog.days)}
                      className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-500/15 py-2 text-xs font-bold text-violet-200 transition hover:bg-violet-500 hover:text-zinc-950"
                    >
                      <CalendarDays className="h-3.5 w-3.5" />
                      Use This Weekly Split
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(!hasSavedSplit || showTemplates) && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {WORKOUT_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                className="glass-card glass-card-hover flex flex-col justify-between rounded-3xl p-5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                      <Dumbbell className="h-3 w-3" />
                      Split Template
                    </span>
                    <span className="tabular-nums text-xs font-medium text-zinc-500">
                      {tpl.exercises.length} exercises
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-extrabold tracking-tight text-white">
                    {tpl.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-400">{tpl.focus}</p>
                  <ul className="mt-4 space-y-1.5 border-t border-white/[0.06] pt-3 text-xs text-zinc-300">
                    {tpl.exercises.map((ex) => (
                      <li
                        key={ex.name}
                        className="flex items-center justify-between"
                      >
                        <span>{ex.name}</span>
                        <span className="tabular-nums text-zinc-500">
                          {ex.defaultSets.length} sets
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => startFromTemplate(tpl)}
                  className="mt-5 w-full rounded-xl border border-white/[0.08] bg-white/[0.05] py-2.5 text-xs font-bold text-white transition hover:border-emerald-400/40 hover:bg-emerald-500 hover:text-zinc-950"
                >
                  Use {tpl.name}
                </button>
              </div>
            ))}
          </div>
          )}
        </div>
      ) : (
        /* Active Workout Editor */
        <div className="space-y-5">
          {/* Workout Header & Summary */}
          <div className="glass-card rounded-3xl p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="relative">
                  <input
                    type="text"
                    value={workout.title}
                    onFocus={() => setShowTitleDropdown(true)}
                    onBlur={() =>
                      window.setTimeout(() => setShowTitleDropdown(false), 160)
                    }
                    onChange={(e) => {
                      setShowTitleDropdown(true);
                      onChangeWorkout({ ...workout, title: e.target.value });
                    }}
                    placeholder="Workout title (e.g. Push Day, Upper Body...)"
                    className="w-full rounded-xl border border-white/[0.08] bg-black/40 px-4 py-2.5 text-lg font-bold text-white outline-none transition focus:border-emerald-500"
                  />
                  {showTitleDropdown && titleSuggestions.length > 0 && (
                    <div className="absolute left-0 right-0 top-full z-20 mt-1.5 max-h-48 overflow-y-auto rounded-2xl border border-white/10 bg-[#0d0d13]/95 p-1.5 shadow-2xl backdrop-blur-xl">
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                        Recommended Workout Names
                      </p>
                      {titleSuggestions.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            onChangeWorkout({ ...workout, title: t });
                            setShowTitleDropdown(false);
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold text-zinc-200 transition hover:bg-emerald-500/15 hover:text-emerald-300"
                        >
                          <span>{t}</span>
                          <Sparkles className="h-3 w-3 text-emerald-400" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <input
                  type="text"
                  value={workout.notes}
                  onChange={(e) =>
                    onChangeWorkout({ ...workout, notes: e.target.value })
                  }
                  placeholder="Session notes (energy, PRs, form cues...)"
                  className="w-full rounded-xl border border-white/[0.06] bg-black/25 px-4 py-2 text-xs text-zinc-300 outline-none transition focus:border-emerald-500"
                />
              </div>

              <div className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
                <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                  {onSaveCustomSplit && workout.exercises.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onSaveCustomSplit({
                          id: `custom-${generateId()}`,
                          name: workout.title.trim() || "My Custom Split",
                          focus: `${workout.exercises.length} exercises`,
                          estimatedMinutes: workout.durationMinutes || 45,
                          exercises: workout.exercises.map((ex) => ({
                            name: ex.name,
                            muscleGroup: ex.muscleGroup,
                            defaultSets: ex.sets.map(() => ({
                              weight: 0,
                              reps: 0,
                            })),
                          })),
                        });
                        setSavedSplitToast(true);
                        window.setTimeout(() => setSavedSplitToast(false), 2400);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
                    >
                      <BookmarkPlus className="h-3.5 w-3.5" />
                      {savedSplitToast ? "Saved to Account!" : "Save as Custom Split"}
                    </button>
                  )}
                  <WeightUnitToggle
                    unit={weightUnit}
                    onChange={onChangeWeightUnit}
                  />
                </div>
                <div className="grid w-full grid-cols-4 gap-2 sm:flex sm:w-auto sm:items-center sm:gap-2.5">
                <div className="rounded-2xl border border-white/[0.06] bg-black/35 px-2 py-2 text-center sm:px-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Sets
                  </p>
                  <p className="tabular-nums truncate text-xs font-extrabold text-emerald-400 sm:text-sm">
                    {totalSets > 0 ? `${completedSets}/${totalSets}` : "—"}
                  </p>
                </div>
                <div className="min-w-0 rounded-2xl border border-white/[0.06] bg-black/35 px-1.5 py-2 text-center sm:px-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Volume
                  </p>
                  <p className="tabular-nums truncate text-xs font-extrabold text-white sm:text-sm">
                    {totalVolume > 0
                      ? `${totalVolume.toLocaleString()} ${weightUnit}`
                      : "—"}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/[0.06] bg-black/35 px-2 py-1.5 text-center sm:px-3.5">
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Min
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={300}
                    value={workout.durationMinutes || ""}
                    placeholder="—"
                    onChange={(e) =>
                      onChangeWorkout({
                        ...workout,
                        durationMinutes: Math.max(
                          0,
                          Number(e.target.value) || 0
                        ),
                      })
                    }
                    className="tabular-nums w-full bg-transparent text-center text-sm font-extrabold text-white outline-none sm:w-16"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onChangeWorkout(null)}
                  title="Clear workout"
                  className="flex items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-rose-400 transition hover:bg-rose-500/20"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                </div>
              </div>
            </div>
          </div>

          {/* Exercise Cards */}
          <div className="space-y-4">
            {workout.exercises.map((exercise) => (
              <div
                key={exercise.id}
                className="glass-card rounded-3xl p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                    <h3 className="break-words text-base font-bold text-white">
                      {exercise.name}
                    </h3>
                    <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                      {exercise.muscleGroup}
                    </span>
                    <button
                      type="button"
                      onClick={() => setFormGuideTopic(exercise.name)}
                      className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-rose-300 transition hover:bg-rose-500/20 active:scale-95"
                    >
                      <PlayCircle className="h-3 w-3" />
                      Show Form
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeExercise(exercise.id)}
                    className="rounded-xl p-1.5 text-zinc-500 transition hover:bg-white/[0.06] hover:text-rose-400"
                    aria-label={`Remove ${exercise.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 space-y-1.5">
                  <div className="grid grid-cols-[28px_1fr_1fr_44px_32px] items-center gap-2 border-b border-white/[0.07] pb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    <span>Set</span>
                    <span>Weight ({weightUnit})</span>
                    <span>Reps</span>
                    <span className="text-center">Done</span>
                    <span />
                  </div>
                  <div className="divide-y divide-white/[0.04]">
                    {exercise.sets.map((s, idx) => (
                      <div
                        key={s.id}
                        className={`grid grid-cols-[28px_1fr_1fr_44px_32px] items-center gap-2 rounded-xl py-2 transition-colors ${
                          s.completed
                            ? "bg-emerald-500/[0.06]"
                            : "hover:bg-white/[0.02]"
                        }`}
                      >
                        <span className="tabular-nums text-xs font-bold text-zinc-400">
                          #{idx + 1}
                        </span>
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.5"
                          min={0}
                          value={s.weight === 0 ? "" : s.weight}
                          placeholder="0"
                          onChange={(e) =>
                            updateSet(exercise.id, s.id, {
                              weight: Math.max(
                                0,
                                Number(e.target.value) || 0
                              ),
                            })
                          }
                          className="tabular-nums w-full min-w-0 rounded-xl border border-white/[0.08] bg-black/40 px-2.5 py-2 text-sm font-semibold text-white outline-none transition focus:border-emerald-500"
                        />
                        <input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          value={s.reps === 0 ? "" : s.reps}
                          placeholder="0"
                          onChange={(e) =>
                            updateSet(exercise.id, s.id, {
                              reps: Math.max(
                                0,
                                Number(e.target.value) || 0
                              ),
                            })
                          }
                          className="tabular-nums w-full min-w-0 rounded-xl border border-white/[0.08] bg-black/40 px-2.5 py-2 text-sm font-semibold text-white outline-none transition focus:border-emerald-500"
                        />
                        <div className="flex justify-center">
                          <button
                            type="button"
                            onClick={() => {
                              const nextCompleted = !s.completed;
                              updateSet(exercise.id, s.id, {
                                completed: nextCompleted,
                              });
                              if (nextCompleted) {
                                startTimerWith(restPreset);
                              }
                            }}
                            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition active:scale-90 ${
                              s.completed
                                ? "border-emerald-400 bg-emerald-500 text-zinc-950 shadow-[0_0_14px_rgba(52,211,153,0.45)]"
                                : "border-white/15 bg-black/40 text-zinc-500 hover:border-emerald-500/50"
                            }`}
                            aria-label="Toggle set completed"
                          >
                            <Check className="h-4 w-4 stroke-[2.5]" />
                          </button>
                        </div>
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => removeSet(exercise.id, s.id)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-600 transition hover:bg-white/[0.05] hover:text-rose-400"
                            aria-label="Delete set"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => addSet(exercise.id)}
                  className="mt-3.5 inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-white/[0.09]"
                >
                  <Plus className="h-3.5 w-3.5 text-emerald-400" />
                  Add Set
                </button>
              </div>
            ))}
          </div>

          {/* Add Exercise Form with Live SEO Auto-Recommend */}
          <form
            onSubmit={addExercise}
            className="glass-card relative flex flex-col gap-3 rounded-3xl border-dashed p-4 sm:flex-row sm:items-center"
          >
            <div className="relative w-full flex-1">
              <input
                type="text"
                value={newExerciseName}
                onFocus={() => setShowExerciseDropdown(true)}
                onBlur={() =>
                  window.setTimeout(() => setShowExerciseDropdown(false), 180)
                }
                onChange={(e) => {
                  setNewExerciseName(e.target.value);
                  setShowExerciseDropdown(true);
                }}
                placeholder="Type exercise (e.g. bench, rdl, lat, squat)..."
                className="w-full rounded-xl border border-white/[0.08] bg-black/40 px-4 py-2.5 pr-9 text-sm text-white outline-none transition focus:border-emerald-500"
              />
              {loadingExerciseSuggest && (
                <Loader2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-emerald-400" />
              )}

              {suggestError && (
                <div className="mt-2 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                  <span>{suggestError}</span>
                </div>
              )}

              {showExerciseDropdown && exerciseSuggestions.length > 0 && (
                <div className="absolute bottom-full left-0 right-0 z-30 mb-2 max-h-60 overflow-y-auto rounded-2xl border border-white/10 bg-[#0d0d13]/95 p-1.5 shadow-2xl backdrop-blur-xl">
                  <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Recommended Exercises (tap to add)
                  </p>
                  {exerciseSuggestions.map((item) => (
                    <button
                      key={`${item.name}-${item.muscleGroup}`}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setNewMuscleGroup(item.muscleGroup);
                        addExerciseWith(item.name, item.muscleGroup);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition hover:bg-emerald-500/15"
                    >
                      <span className="font-semibold text-zinc-100">
                        {item.name}
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <span className="rounded-full bg-white/[0.07] px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          {item.muscleGroup}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex gap-2.5">
              <select
                value={newMuscleGroup}
                onChange={(e) => setNewMuscleGroup(e.target.value as MuscleGroup)}
                className="flex-1 rounded-xl border border-white/[0.08] bg-black/40 px-3.5 py-2.5 text-sm text-zinc-200 outline-none focus:border-emerald-500 sm:flex-initial"
              >
                {MUSCLE_GROUPS.map((mg) => (
                  <option key={mg} value={mg} className="bg-zinc-900">
                    {mg}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-2.5 text-xs font-bold text-zinc-950 shadow-md shadow-emerald-500/20 transition hover:brightness-105 sm:flex-initial"
              >
                <Plus className="h-4 w-4" />
                Add Exercise
              </button>
            </div>
          </form>
        </div>
      )}
      {/* 10-Second Form & YouTube Guide Modal */}
      <FormGuideModal
        topic={formGuideTopic}
        onClose={() => setFormGuideTopic(null)}
      />
    </div>
  );
}
