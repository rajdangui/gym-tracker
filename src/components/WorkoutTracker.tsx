"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Dumbbell,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Timer,
  Trash2,
} from "lucide-react";
import type {
  ExerciseEntry,
  MuscleGroup,
  WeightUnit,
  WorkoutLog,
  WorkoutTemplate,
} from "@/types/tracker";
import { MUSCLE_GROUPS, WORKOUT_TEMPLATES } from "@/lib/presets";
import { generateId } from "@/lib/date";

interface WorkoutTrackerProps {
  workout: WorkoutLog | null;
  weightUnit: WeightUnit;
  onChangeWorkout: (workout: WorkoutLog | null) => void;
}

export default function WorkoutTracker({
  workout,
  weightUnit,
  onChangeWorkout,
}: WorkoutTrackerProps) {
  // Rest timer state
  const [restPreset, setRestPreset] = useState(90);
  const [restSeconds, setRestSeconds] = useState(90);
  const [timerRunning, setTimerRunning] = useState(false);

  // Add exercise form state
  const [newExerciseName, setNewExerciseName] = useState("");
  const [newMuscleGroup, setNewMuscleGroup] = useState<MuscleGroup>("Chest");

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setRestSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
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

  const addExercise = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newExerciseName.trim();
    if (!trimmed || !workout) return;

    const newEntry: ExerciseEntry = {
      id: generateId(),
      name: trimmed,
      muscleGroup: newMuscleGroup,
      sets: [{ id: generateId(), weight: 0, reps: 0, completed: false }],
    };

    onChangeWorkout({
      ...workout,
      exercises: [...workout.exercises, newEntry],
    });
    setNewExerciseName("");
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
      {/* Rest Timer Bar */}
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Timer className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                Rest Timer
              </p>
              <p className="font-mono text-2xl font-bold text-white">
                {formatTimer(restSeconds)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[30, 60, 90, 120, 180].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => startTimerWith(sec)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  restPreset === sec && timerRunning
                    ? "bg-emerald-500 text-zinc-950"
                    : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                }`}
              >
                {sec}s
              </button>
            ))}

            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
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
              className="rounded-lg bg-zinc-800 p-1.5 text-zinc-300 transition hover:bg-zinc-700"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full rounded-full bg-emerald-400 transition-all duration-300"
            style={{
              width: `${restPreset > 0 ? (restSeconds / restPreset) * 100 : 0}%`,
            }}
          />
        </div>
      </div>

      {/* Empty State: Pick Template or Start Blank */}
      {!workout ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-white">
                No Workout Logged Yet
              </h2>
              <p className="text-xs text-zinc-400">
                Start a blank session or load an exercise structure below—weights
                and reps stay blank until you enter them.
              </p>
            </div>
            <button
              type="button"
              onClick={startBlankWorkout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" />
              Start Blank Workout
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {WORKOUT_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                className="flex flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-5 transition hover:border-emerald-500/40"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                      <Dumbbell className="h-3 w-3" />
                      Split Template
                    </span>
                    <span className="text-xs text-zinc-500">
                      {tpl.exercises.length} exercises
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-white">
                    {tpl.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-400">{tpl.focus}</p>
                  <ul className="mt-3 space-y-1 text-xs text-zinc-300">
                    {tpl.exercises.map((ex) => (
                      <li
                        key={ex.name}
                        className="flex items-center justify-between"
                      >
                        <span>{ex.name}</span>
                        <span className="text-zinc-500">
                          {ex.defaultSets.length} sets
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => startFromTemplate(tpl)}
                  className="mt-4 w-full rounded-xl bg-zinc-800 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 hover:text-zinc-950"
                >
                  Use {tpl.name}
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Active Workout Editor */
        <div className="space-y-5">
          {/* Workout Header & Summary */}
          <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-[220px] flex-1 space-y-2">
                <input
                  type="text"
                  value={workout.title}
                  onChange={(e) =>
                    onChangeWorkout({ ...workout, title: e.target.value })
                  }
                  placeholder="Workout title (e.g. Push Day)"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-lg font-bold text-white outline-none focus:border-emerald-500"
                />
                <input
                  type="text"
                  value={workout.notes}
                  onChange={(e) =>
                    onChangeWorkout({ ...workout, notes: e.target.value })
                  }
                  placeholder="Session notes (energy, PRs, form cues...)"
                  className="w-full rounded-xl border border-zinc-800/80 bg-zinc-950/60 px-3.5 py-1.5 text-xs text-zinc-300 outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="rounded-xl bg-zinc-950 px-3.5 py-2 text-center">
                  <p className="text-[11px] text-zinc-500">Sets</p>
                  <p className="text-sm font-bold text-emerald-400">
                    {totalSets > 0 ? `${completedSets}/${totalSets}` : "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-zinc-950 px-3.5 py-2 text-center">
                  <p className="text-[11px] text-zinc-500">Volume</p>
                  <p className="text-sm font-bold text-white">
                    {totalVolume > 0
                      ? `${totalVolume.toLocaleString()} ${weightUnit}`
                      : "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-zinc-950 px-3 py-1.5 text-center">
                  <label className="block text-[11px] text-zinc-500">
                    Duration (m)
                  </label>
                  <input
                    type="number"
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
                    className="w-16 bg-transparent text-center text-sm font-bold text-white outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onChangeWorkout(null)}
                  title="Clear workout"
                  className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-rose-400 transition hover:bg-rose-500/20"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Exercise Cards */}
          <div className="space-y-4">
            {workout.exercises.map((exercise) => (
              <div
                key={exercise.id}
                className="rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-white">
                      {exercise.name}
                    </h3>
                    <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                      {exercise.muscleGroup}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeExercise(exercise.id)}
                    className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-800 hover:text-rose-400"
                    aria-label={`Remove ${exercise.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-zinc-800 text-zinc-500">
                        <th className="pb-2 font-medium">Set</th>
                        <th className="pb-2 font-medium">
                          Weight ({weightUnit})
                        </th>
                        <th className="pb-2 font-medium">Reps</th>
                        <th className="pb-2 text-center font-medium">Done</th>
                        <th className="pb-2 text-right font-medium" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/50">
                      {exercise.sets.map((s, idx) => (
                        <tr
                          key={s.id}
                          className={s.completed ? "bg-emerald-500/5" : ""}
                        >
                          <td className="py-2 font-semibold text-zinc-400">
                            #{idx + 1}
                          </td>
                          <td className="py-2 pr-2">
                            <input
                              type="number"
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
                              className="w-20 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-sm font-medium text-white outline-none focus:border-emerald-500"
                            />
                          </td>
                          <td className="py-2 pr-2">
                            <input
                              type="number"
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
                              className="w-20 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-sm font-medium text-white outline-none focus:border-emerald-500"
                            />
                          </td>
                          <td className="py-2 text-center">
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
                              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition ${
                                s.completed
                                  ? "border-emerald-400 bg-emerald-500 text-zinc-950"
                                  : "border-zinc-700 bg-zinc-950 text-zinc-500 hover:border-emerald-500/60"
                              }`}
                              aria-label="Toggle set completed"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                          </td>
                          <td className="py-2 text-right">
                            <button
                              type="button"
                              onClick={() => removeSet(exercise.id, s.id)}
                              className="rounded-lg p-1 text-zinc-600 transition hover:text-rose-400"
                              aria-label="Delete set"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <button
                  type="button"
                  onClick={() => addSet(exercise.id)}
                  className="mt-3 inline-flex items-center gap-1 rounded-lg bg-zinc-800/80 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800"
                >
                  <Plus className="h-3.5 w-3.5 text-emerald-400" />
                  Add Set
                </button>
              </div>
            ))}
          </div>

          {/* Add Exercise Form */}
          <form
            onSubmit={addExercise}
            className="flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/40 p-4"
          >
            <input
              type="text"
              value={newExerciseName}
              onChange={(e) => setNewExerciseName(e.target.value)}
              placeholder="Add exercise (e.g. Barbell Bench Press)..."
              className="min-w-[200px] flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500"
            />
            <select
              value={newMuscleGroup}
              onChange={(e) => setNewMuscleGroup(e.target.value as MuscleGroup)}
              className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-200 outline-none focus:border-emerald-500"
            >
              {MUSCLE_GROUPS.map((mg) => (
                <option key={mg} value={mg}>
                  {mg}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" />
              Add Exercise
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
