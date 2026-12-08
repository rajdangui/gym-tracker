"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Dumbbell,
  Flame,
  LayoutDashboard,
  Pill,
  Settings,
  Sparkles,
  TrendingUp,
  User,
  Zap,
} from "lucide-react";
import type {
  DayLog,
  FoodEntry,
  LengthUnit,
  MuscleGroup,
  NavTab,
  ReminderPreferences,
  SupplementItem,
  TrackerState,
  UserGoals,
  UserProfile,
  WeekdayKey,
  WeeklyPlanDay,
  WeightUnit,
  WorkoutLog,
} from "@/types/tracker";
import { convertTrackerWeights } from "@/lib/units";
import { ConfirmModal } from "./ConfirmModal";
import type { AgentAction } from "@/lib/agent-types";
import { WORKOUT_TEMPLATES } from "@/lib/presets";
import { buildWaterPlan, formatSlotTime, slotMinutes } from "@/lib/water-plan";
import { playGentleChime, sendAppNotification } from "@/lib/notifications";
import { DateJumpModal } from "./DateJumpModal";
import PullToRefresh from "./PullToRefresh";
import PulseAgent from "./PulseAgent";
import UserAvatar from "./UserAvatar";
import {
  computeActiveStreak,
  createEmptyDay,
  createEmptyState,
  getDayTotals,
  hasAnyTrackerData,
  loadTrackerState,
  saveTrackerState,
} from "@/lib/storage";
import {
  type CloudAuthSession,
  type SyncStatus,
  loadSavedSession,
  mergeCloudAndLocalStates,
  pullCloudState,
  pushCloudState,
  signOutCloud,
} from "@/lib/firebase-cloud";
import {
  formatDisplayDate,
  formatTimeNow,
  generateId,
  getTodayKey,
  parseDateKey,
  shiftDateKey,
} from "@/lib/date";
import OverviewDashboard from "./OverviewDashboard";
import WorkoutTracker from "./WorkoutTracker";
import CalorieTracker from "./CalorieTracker";
import WaterTracker from "./WaterTracker";
import ProgressSettings from "./ProgressSettings";
import PwaInstallButton from "./PwaInstallButton";
import ProfileCalculators from "./ProfileCalculators";
import AppSettings from "./AppSettings";
import SupplementTracker from "./SupplementTracker";

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
  activeBg: string;
  dotColor: string;
}> = [
  {
    id: "overview",
    label: "Overview",
    icon: LayoutDashboard,
    accent: "text-white",
    activeBg: "bg-white/[0.08] text-white ring-1 ring-white/10",
    dotColor: "bg-white",
  },
  {
    id: "workout",
    label: "Workouts",
    icon: Dumbbell,
    accent: "text-emerald-400",
    activeBg: "bg-emerald-500/12 text-white ring-1 ring-emerald-500/25",
    dotColor: "bg-emerald-400",
  },
  {
    id: "calories",
    label: "Calories",
    icon: Flame,
    accent: "text-orange-400",
    activeBg: "bg-orange-500/12 text-white ring-1 ring-orange-500/25",
    dotColor: "bg-orange-400",
  },
  {
    id: "water",
    label: "Water",
    icon: Droplets,
    accent: "text-cyan-400",
    activeBg: "bg-cyan-500/12 text-white ring-1 ring-cyan-500/25",
    dotColor: "bg-cyan-400",
  },
  {
    id: "supplements",
    label: "Supps",
    icon: Pill,
    accent: "text-teal-400",
    activeBg: "bg-teal-500/12 text-white ring-1 ring-teal-500/25",
    dotColor: "bg-teal-400",
  },
  {
    id: "progress",
    label: "Progress",
    icon: TrendingUp,
    accent: "text-violet-400",
    activeBg: "bg-violet-500/12 text-white ring-1 ring-violet-500/25",
    dotColor: "bg-violet-400",
  },
  {
    id: "profile",
    label: "Profile",
    icon: User,
    accent: "text-sky-400",
    activeBg: "bg-sky-500/12 text-white ring-1 ring-sky-500/25",
    dotColor: "bg-sky-400",
  },
  {
    id: "settings",
    label: "App Settings",
    icon: Settings,
    accent: "text-zinc-200",
    activeBg: "bg-white/[0.08] text-white ring-1 ring-white/15",
    dotColor: "bg-emerald-400",
  },
];

const MOBILE_DOCK_TABS: NavTab[] = [
  "overview",
  "workout",
  "calories",
  "water",
  "supplements",
  "progress",
];

export default function GymTrackerApp() {
  const [mounted, setMounted] = useState(false);
  const [splashFading, setSplashFading] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<NavTab>("overview");
  const [tabRefreshKey, setTabRefreshKey] = useState(0);
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayKey());
  const [dateJumpOpen, setDateJumpOpen] = useState(false);
  const [state, setState] = useState<TrackerState>(() => createEmptyState());

  // Cloud Auth & Sync State
  const [session, setSession] = useState<CloudAuthSession | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("offline-guest");
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [waterReminderBanner, setWaterReminderBanner] = useState<{
    kind?: "water" | "workout" | "supplements";
    slotId: string;
    time: string;
    amountMl: number;
    message?: string;
  } | null>(null);
  const notifiedSlotsRef = useRef<Set<string>>(new Set());

  const stateRef = useRef<TrackerState>(state);
  stateRef.current = state;
  const skipNextCloudPushRef = useRef(false);

  const syncWithCloudAccount = useCallback(
    async (activeSession: CloudAuthSession, localSnapshot: TrackerState) => {
      setSyncStatus("syncing");
      try {
        const remote = await pullCloudState(activeSession);
        if (remote) {
          const merged = mergeCloudAndLocalStates(remote.state, localSnapshot);
          skipNextCloudPushRef.current = true;
          setState(merged);
          saveTrackerState(merged);

          const pushed = await pushCloudState(remote.session, merged);
          setSession(pushed.session);
          setLastSyncedAt(pushed.updatedAtMs);
        } else if (hasAnyTrackerData(localSnapshot)) {
          const pushed = await pushCloudState(activeSession, localSnapshot);
          setSession(pushed.session);
          setLastSyncedAt(pushed.updatedAtMs);
        }
        setSyncStatus("synced");
      } catch {
        setSyncStatus("error");
      }
    },
    []
  );

  useEffect(() => {
    const loaded = loadTrackerState();
    setState(loaded);
    setSelectedDate(getTodayKey());
    setMounted(true);

    const existingSession = loadSavedSession();
    if (existingSession) {
      setSession(existingSession);
      syncWithCloudAccount(existingSession, loaded);
    }
  }, [syncWithCloudAccount]);

  useEffect(() => {
    if (!mounted) return;
    saveTrackerState(state);

    if (!session) return;
    if (skipNextCloudPushRef.current) {
      skipNextCloudPushRef.current = false;
      return;
    }

    setSyncStatus("syncing");
    const timer = window.setTimeout(async () => {
      try {
        const pushed = await pushCloudState(session, state);
        setSession(pushed.session);
        setLastSyncedAt(pushed.updatedAtMs);
        setSyncStatus("synced");
      } catch {
        setSyncStatus("error");
      }
    }, 800);

    return () => window.clearTimeout(timer);
  }, [state, mounted, session]);

  useEffect(() => {
    if (!session) return;
    const onVisibilityChange = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const remote = await pullCloudState(session);
        if (remote && (!lastSyncedAt || remote.updatedAtMs > lastSyncedAt)) {
          skipNextCloudPushRef.current = true;
          setState(remote.state);
          saveTrackerState(remote.state);
          setSession(remote.session);
          setLastSyncedAt(remote.updatedAtMs);
          setSyncStatus("synced");
        }
      } catch {
        // Keep working offline cleanly
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [session, lastSyncedAt]);

  // Check scheduled water, workout & supplement reminders every 30s
  useEffect(() => {
    const plan = state.waterPlan;
    const prefs = state.reminderPrefs ?? {
      workoutEnabled: false,
      workoutTime: "18:00",
      supplementsEnabled: false,
      soundEnabled: true,
    };

    const checkAllReminders = () => {
      const todayKey = getTodayKey();
      const now = new Date();
      const nowMins = now.getHours() * 60 + now.getMinutes();
      const todayLog = stateRef.current.days[todayKey];
      const todayEntries = todayLog?.waterEntries ?? [];

      // 1. Water schedule slots
      if (plan?.remindersEnabled && plan.slots.length > 0) {
        for (const slot of plan.slots) {
          const sMins = slotMinutes(slot.time);
          const key = `${todayKey}:water:${slot.id}`;
          const alreadyLogged = todayEntries.some((w) => w.slotId === slot.id);
          if (
            !alreadyLogged &&
            !notifiedSlotsRef.current.has(key) &&
            nowMins >= sMins &&
            nowMins <= sMins + 15
          ) {
            notifiedSlotsRef.current.add(key);
            setWaterReminderBanner({
              kind: "water",
              slotId: slot.id,
              time: slot.time,
              amountMl: slot.amountMl,
            });
            if (prefs.soundEnabled) playGentleChime(true);
            void sendAppNotification({
              title: "IronPulse Hydration Reminder",
              body: `Time for your ${formatSlotTime(slot.time)} drink (${slot.amountMl} ml)!`,
              tag: `water-${slot.id}`,
            });
            return;
          }
        }
      }

      // 2. Daily workout reminder
      if (prefs.workoutEnabled && prefs.workoutTime && !todayLog?.workout) {
        const wMins = slotMinutes(prefs.workoutTime);
        const wKey = `${todayKey}:workout`;
        if (
          !notifiedSlotsRef.current.has(wKey) &&
          nowMins >= wMins &&
          nowMins <= wMins + 20
        ) {
          notifiedSlotsRef.current.add(wKey);
          setWaterReminderBanner({
            kind: "workout",
            slotId: "workout",
            time: prefs.workoutTime,
            amountMl: 0,
            message: "Time to train! Start today's workout session.",
          });
          if (prefs.soundEnabled) playGentleChime(true);
          void sendAppNotification({
            title: "IronPulse Workout Reminder",
            body: "Time to train! Open Workouts to start today's session.",
            tag: "ironpulse-workout",
          });
          return;
        }
      }

      // 3. Supplement timing reminders
      const sups = stateRef.current.supplements ?? [];
      if (prefs.supplementsEnabled && sups.length > 0) {
        const taken = todayLog?.takenSupplements ?? [];
        const untaken = sups.filter((s) => !taken.includes(s.id));
        if (untaken.length > 0) {
          const windows = [
            { id: "morning", time: "08:30", label: "Morning supplements" },
            { id: "evening", time: "21:30", label: "Evening / Before Bed supplements" },
          ];
          for (const win of windows) {
            const winMins = slotMinutes(win.time);
            const sKey = `${todayKey}:sup:${win.id}`;
            if (
              !notifiedSlotsRef.current.has(sKey) &&
              nowMins >= winMins &&
              nowMins <= winMins + 20
            ) {
              notifiedSlotsRef.current.add(sKey);
              setWaterReminderBanner({
                kind: "supplements",
                slotId: win.id,
                time: win.time,
                amountMl: 0,
                message: `Don't forget your ${win.label} (${untaken.length} remaining today).`,
              });
              if (prefs.soundEnabled) playGentleChime(true);
              void sendAppNotification({
                title: "IronPulse Supplement Reminder",
                body: `You have ${untaken.length} supplement(s) left to take today.`,
                tag: `ironpulse-sup-${win.id}`,
              });
              break;
            }
          }
        }
      }
    };

    checkAllReminders();
    const id = window.setInterval(checkAllReminders, 30_000);
    return () => window.clearInterval(id);
  }, [state.waterPlan, state.reminderPrefs]);

  const currentDay: DayLog =
    state.days[selectedDate] ?? createEmptyDay(selectedDate);

  const updateCurrentDay = (updater: (day: DayLog) => DayLog) => {
    setState((prev) => {
      const existing = prev.days[selectedDate] ?? createEmptyDay(selectedDate);
      return {
        ...prev,
        days: {
          ...prev.days,
          [selectedDate]: updater(existing),
        },
      };
    });
  };

  const handleAddWater = (amountMl: number, slotId?: string) => {
    updateCurrentDay((day) => ({
      ...day,
      waterEntries: [
        ...day.waterEntries,
        { id: generateId(), amountMl, timestamp: formatTimeNow(), slotId },
      ],
    }));
    showToast(`Added ${amountMl} ml water`);
  };

  const handleDeleteWater = (id: string) => {
    updateCurrentDay((day) => ({
      ...day,
      waterEntries: day.waterEntries.filter((w) => w.id !== id),
    }));
  };

  const handleAddFood = (entry: FoodEntry) => {
    updateCurrentDay((day) => ({
      ...day,
      foodEntries: [...day.foodEntries, entry],
    }));
    showToast(`Added ${entry.name} (${entry.calories} kcal) to ${entry.meal}`);
  };

  const handleDeleteFood = (id: string) => {
    updateCurrentDay((day) => ({
      ...day,
      foodEntries: day.foodEntries.filter((f) => f.id !== id),
    }));
  };

  const handleChangeWorkout = (workout: WorkoutLog | null) => {
    const prevWorkout = currentDay.workout;
    updateCurrentDay((day) => ({
      ...day,
      workout,
    }));
    if (!prevWorkout && workout) {
      showToast(`Started workout: ${workout.title}`);
    } else if (
      prevWorkout &&
      workout &&
      workout.exercises.length > prevWorkout.exercises.length
    ) {
      const addedEx = workout.exercises[workout.exercises.length - 1];
      showToast(`Added ${addedEx.name} to workout`);
    } else if (prevWorkout && !workout) {
      showToast("Cleared today's workout");
    }
  };

  const handleSaveBodyWeight = (weight: number | null) => {
    updateCurrentDay((day) => ({
      ...day,
      bodyWeight: weight,
    }));
  };

  const handleSaveWellnessMetrics = (patch: {
    steps: number | null;
    sleepHours: number | null;
    restingHr: number | null;
  }) => {
    updateCurrentDay((day) => ({
      ...day,
      steps: patch.steps,
      sleepHours: patch.sleepHours,
      restingHr: patch.restingHr,
    }));
  };

  const handleUpdateGoals = (goals: UserGoals) => {
    setState((prev) => {
      if (goals.weightUnit !== prev.goals.weightUnit) {
        const converted = convertTrackerWeights(prev, goals.weightUnit);
        return { ...converted, goals };
      }
      return { ...prev, goals };
    });
  };

  const handleChangeWeightUnit = (nextUnit: WeightUnit) => {
    setState((prev) => convertTrackerWeights(prev, nextUnit));
  };

  const handleChangeLengthUnit = (nextUnit: LengthUnit) => {
    setState((prev) => ({
      ...prev,
      goals: { ...prev.goals, lengthUnit: nextUnit },
    }));
  };

  const handleUpdateProfile = (profile: UserProfile) => {
    setState((prev) => ({ ...prev, profile }));
  };

  const handleToggleReminders = (enabled: boolean) => {
    setState((prev) =>
      prev.waterPlan
        ? { ...prev, waterPlan: { ...prev.waterPlan, remindersEnabled: enabled } }
        : prev
    );
  };

  const handleAddSupplement = (item: SupplementItem) => {
    setState((prev) => ({
      ...prev,
      supplements: [...(prev.supplements ?? []), item],
    }));
    showToast(`Added ${item.name} (${item.dosage}) to supplements`);
  };

  const handleDeleteSupplement = (id: string) => {
    setState((prev) => ({
      ...prev,
      supplements: (prev.supplements ?? []).filter((s) => s.id !== id),
    }));
  };

  const handleToggleSupplementTaken = (id: string) => {
    updateCurrentDay((day) => {
      const current = day.takenSupplements ?? [];
      const exists = current.includes(id);
      return {
        ...day,
        takenSupplements: exists
          ? current.filter((x) => x !== id)
          : [...current, id],
      };
    });
  };

  const handleClearWaterPlan = () => {
    setState((prev) => ({ ...prev, waterPlan: null }));
  };

  const handleExecuteAgentActions = (actions: AgentAction[]) => {
    for (const action of actions) {
      switch (action.type) {
        case "set_goals":
          setState((prev) => ({
            ...prev,
            goals: { ...prev.goals, ...action.goals },
          }));
          break;
        case "log_water":
          handleAddWater(action.amountMl);
          break;
        case "setup_water_plan": {
          const plan = buildWaterPlan(
            action.dailyGoalMl,
            action.startHour,
            action.endHour
          );
          setState((prev) => ({
            ...prev,
            goals: { ...prev.goals, waterMl: action.dailyGoalMl },
            waterPlan: plan,
          }));
          break;
        }
        case "clear_water_plan":
          handleClearWaterPlan();
          break;
        case "log_food":
          handleAddFood({
            id: generateId(),
            name: action.name,
            meal: action.meal,
            calories: action.calories,
            protein: action.protein,
            carbs: action.carbs,
            fat: action.fat,
            timestamp: formatTimeNow(),
          });
          break;
        case "log_body_weight":
          handleSaveBodyWeight(action.weight);
          break;
        case "log_wellness":
          updateCurrentDay((day) => ({
            ...day,
            steps: action.steps !== undefined ? action.steps : day.steps,
            sleepHours:
              action.sleepHours !== undefined
                ? action.sleepHours
                : day.sleepHours,
            restingHr:
              action.restingHr !== undefined
                ? action.restingHr
                : day.restingHr,
          }));
          break;
        case "set_units":
          if (action.weightUnit) {
            handleChangeWeightUnit(action.weightUnit);
          }
          if (action.lengthUnit) {
            handleChangeLengthUnit(action.lengthUnit);
          }
          break;
        case "add_exercise": {
          const makeEmptySets = (count: number) =>
            Array.from({ length: count }, () => ({
              id: generateId(),
              weight: 0,
              reps: 0,
              completed: false,
            }));

          if (action.day) {
            setState((prev) => {
              const plan = prev.weeklyPlan ?? [];
              const targetIdx = plan.findIndex((d) => d.day === action.day);
              const newPlanEx = {
                name: action.name,
                muscleGroup: action.muscleGroup ?? "Chest",
                sets: action.sets ?? 3,
              };
              const nextPlan =
                targetIdx >= 0
                  ? plan.map((d, idx) =>
                      idx === targetIdx
                        ? {
                            ...d,
                            isRest: false,
                            exercises: [...d.exercises, newPlanEx],
                          }
                        : d
                    )
                  : [
                      ...plan,
                      {
                        day: action.day!,
                        title: "Custom Workout",
                        isRest: false,
                        exercises: [newPlanEx],
                      },
                    ];
              return { ...prev, weeklyPlan: nextPlan };
            });
          } else {
            updateCurrentDay((day) => {
              const newEx = {
                id: generateId(),
                name: action.name,
                muscleGroup: action.muscleGroup ?? "Chest",
                sets: makeEmptySets(action.sets ?? 3),
              };
              if (!day.workout) {
                return {
                  ...day,
                  workout: {
                    title: "Custom Workout",
                    notes: "",
                    durationMinutes: 0,
                    exercises: [newEx],
                  },
                };
              }
              return {
                ...day,
                workout: {
                  ...day.workout,
                  exercises: [...day.workout.exercises, newEx],
                },
              };
            });
          }
          break;
        }
        case "start_workout": {
          const tpl = action.templateId
            ? WORKOUT_TEMPLATES.find((t) => t.id === action.templateId)
            : undefined;
          const incomingExercises = tpl
            ? tpl.exercises.map((ex) => ({
                id: generateId(),
                name: ex.name,
                muscleGroup: ex.muscleGroup,
                sets: ex.defaultSets.map(() => ({
                  id: generateId(),
                  weight: 0,
                  reps: 0,
                  completed: false,
                })),
              }))
            : (action.exercises ?? []).map((ex) => ({
                id: generateId(),
                name: ex.name,
                muscleGroup: (ex.muscleGroup as MuscleGroup) || "Chest",
                sets: [{ id: generateId(), weight: 0, reps: 0, completed: false }],
              }));

          updateCurrentDay((day) => {
            // Safety guard: never erase an existing workout that already has exercises
            if (day.workout && day.workout.exercises.length > 0) {
              const existingNames = new Set(
                day.workout.exercises.map((e) => e.name.toLowerCase())
              );
              const toAppend = incomingExercises.filter(
                (e) => !existingNames.has(e.name.toLowerCase())
              );
              return {
                ...day,
                workout: {
                  ...day.workout,
                  exercises: [...day.workout.exercises, ...toAppend],
                },
              };
            }
            return {
              ...day,
              workout: {
                title: tpl?.name || action.title || "Custom Workout",
                notes: "",
                durationMinutes: 0,
                exercises: incomingExercises,
              },
            };
          });
          break;
        }
        case "add_supplement":
          handleAddSupplement({
            id: generateId(),
            name: action.name,
            dosage: action.dosage,
            timing: action.timing,
          });
          break;
        case "setup_weekly_plan": {
          const dayMap: WeekdayKey[] = [
            "sun",
            "mon",
            "tue",
            "wed",
            "thu",
            "fri",
            "sat",
          ];
          const todayWeekday =
            dayMap[parseDateKey(selectedDate).getDay()] ?? "mon";
          const trainingCount = action.days.filter((d) => !d.isRest).length;
          const todayPlan = action.days.find(
            (d) => d.day === todayWeekday && !d.isRest && d.exercises.length > 0
          );

          setState((prev) => {
            const existingDay = prev.days[selectedDate] ?? createEmptyDay(selectedDate);
            const shouldAutoLoadToday = !existingDay.workout && Boolean(todayPlan);
            return {
              ...prev,
              weeklyPlan: action.days,
              goals: {
                ...prev.goals,
                weeklyWorkouts:
                  trainingCount > 0 ? trainingCount : prev.goals.weeklyWorkouts,
              },
              days: shouldAutoLoadToday && todayPlan
                ? {
                    ...prev.days,
                    [selectedDate]: {
                      ...existingDay,
                      workout: {
                        title: todayPlan.title,
                        notes: todayPlan.notes || "",
                        durationMinutes: 0,
                        exercises: todayPlan.exercises.map((ex) => ({
                          id: generateId(),
                          name: ex.name,
                          muscleGroup: ex.muscleGroup,
                          sets: Array.from({ length: ex.sets || 3 }, () => ({
                            id: generateId(),
                            weight: 0,
                            reps: 0,
                            completed: false,
                          })),
                        })),
                      },
                    },
                  }
                : prev.days,
            };
          });
          break;
        }
        case "navigate":
          setActiveTab(action.tab);
          break;
      }
    }
  };

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const handleResetAll = () => {
    setConfirmResetOpen(true);
  };

  const executeResetAll = () => {
    setState(createEmptyState());
    setSelectedDate(getTodayKey());
    setConfirmResetOpen(false);
  };

  const handleExportBeforeReset = () => {
    const blob = new Blob([JSON.stringify(stateRef.current, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ironpulse-backup-${selectedDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAuthenticated = async (nextSession: CloudAuthSession) => {
    setSession(nextSession);
    await syncWithCloudAccount(nextSession, stateRef.current);
  };

  const [confirmSignOutOpen, setConfirmSignOutOpen] = useState(false);
  const [actionToast, setActionToast] = useState<{
    id: number;
    message: string;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setActionToast({ id: Date.now(), message });
    toastTimerRef.current = window.setTimeout(() => {
      setActionToast(null);
      toastTimerRef.current = null;
    }, 2400);
  }, []);

  const handleSignOut = () => {
    setConfirmSignOutOpen(true);
  };

  const executeSignOut = () => {
    signOutCloud();
    setSession(null);
    setSyncStatus("offline-guest");
    setLastSyncedAt(null);
    setConfirmSignOutOpen(false);
  };

  const handleManualSync = async () => {
    if (!session) return;
    await syncWithCloudAccount(session, stateRef.current);
  };

  const streak = computeActiveStreak(state.days);
  const todayTotals = getDayTotals(currentDay);
  const hasStarted = hasAnyTrackerData(state);
  const isToday = selectedDate === getTodayKey();

  useEffect(() => {
    if (!mounted) return;
    const fadeTimer = window.setTimeout(() => setSplashFading(true), 750);
    const hideTimer = window.setTimeout(() => setShowSplash(false), 1100);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [mounted]);

  const handlePullToRefresh = useCallback(async () => {
    try {
      if (session) {
        await handleManualSync();
      } else {
        setState(loadTrackerState());
      }
      if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        void reg?.update();
      }
    } catch {
      // Fall back to re-mounting active tab view cleanly
    }
    setTabRefreshKey((k) => k + 1);
  }, [session, handleManualSync]);

  if (!mounted) {
    return (
      <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#060609]">
        <div className="relative flex items-center justify-center">
          <span className="animate-splash-ring absolute h-24 w-24 rounded-3xl border border-emerald-400/50" />
          <div className="animate-splash-logo relative flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-400 via-teal-400 to-cyan-500 text-zinc-950 shadow-[0_0_50px_rgba(52,211,153,0.55)]">
            <Dumbbell className="h-10 w-10 stroke-[2.3]" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-zinc-100">
      <PullToRefresh onRefresh={handlePullToRefresh} />
      {showSplash && (
        <div
          aria-hidden="true"
          className={`fixed inset-0 z-[120] flex items-center justify-center bg-[#060609] transition-opacity duration-350 ${
            splashFading ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
        >
          <div className="relative flex items-center justify-center">
            <span className="animate-splash-ring absolute h-24 w-24 rounded-3xl border border-emerald-400/50" />
            <div className="animate-splash-logo relative flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-400 via-teal-400 to-cyan-500 text-zinc-950 shadow-[0_0_50px_rgba(52,211,153,0.55)]">
              <Dumbbell className="h-10 w-10 stroke-[2.3]" />
            </div>
          </div>
        </div>
      )}
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] flex-col border-r border-white/[0.06] bg-[#08080c]/90 p-5 backdrop-blur-xl lg:flex">
        {/* Brand */}
        <div className="flex items-center gap-3.5 px-1.5">
          <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 via-teal-400 to-cyan-500 text-zinc-950 shadow-[0_0_24px_-4px_rgba(52,211,153,0.55)]">
            <Dumbbell className="h-5 w-5 stroke-[2.4]" />
          </div>
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-white">
              IronPulse
            </h1>
            <p className="text-[11px] font-medium tracking-wide text-zinc-500">
              PERFORMANCE OS
            </p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="mt-8 flex-1 space-y-1.5">
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            Workspace
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`group relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${
                  active
                    ? item.activeBg
                    : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
                }`}
              >
                <Icon
                  className={`h-4 w-4 transition-transform duration-200 group-hover:scale-105 ${
                    active ? item.accent : "text-zinc-500 group-hover:text-zinc-300"
                  }`}
                />
                <span>{item.label}</span>
                {active && (
                  <span
                    className={`ml-auto h-1.5 w-1.5 rounded-full ${item.dotColor}`}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Utility Stack */}
        <div className="space-y-2.5 pt-4">
          <PwaInstallButton variant="sidebar" />

          <button
            type="button"
            onClick={() => setActiveTab("profile")}
            className="glass-card glass-card-hover flex w-full items-center justify-between rounded-2xl p-3.5 text-left"
          >
            <div className="min-w-0 flex-1 pr-2">
              <p className="truncate text-xs font-semibold text-white">
                {state.profile?.name ||
                  session?.displayName ||
                  "Your Profile"}
              </p>
              <p className="truncate text-[11px] text-zinc-400">
                Profile &amp; Calculators
              </p>
            </div>
            <UserAvatar
              photoUrl={session?.photoUrl}
              name={state.profile?.name || session?.displayName || session?.email}
              sizeClass="h-8 w-8"
              roundedClass="rounded-xl"
              fallbackClass="bg-sky-500/15 text-sky-400"
            />
          </button>

          <div className="glass-card rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                {streak > 0 ? "Active Streak" : "Status"}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-300 tabular-nums">
                {streak > 0 ? (
                  <>
                    <Zap className="h-3 w-3" />
                    {streak}d
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3 w-3" />
                    Welcome
                  </>
                )}
              </span>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-zinc-500">
              {streak > 0
                ? "Keep logging daily to grow your consistency streak."
                : "Log your first workout, meal, or drink to start tracking."}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="pb-[calc(6.5rem+env(safe-area-inset-bottom,0px))] lg:pb-12 lg:pl-[272px]">
        {/* Sticky Frosted Header */}
        <header className="safe-top sticky top-0 z-20 border-b border-white/[0.06] bg-[#060609]/80 backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl flex-col gap-2.5 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-3 lg:px-8 lg:py-3.5">
            {/* Mobile Row 1: Brand + Compact Utility Actions */}
            <div className="flex w-full min-w-0 items-center justify-between gap-2 lg:hidden">
              <div className="flex min-w-0 items-center gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-zinc-950 shadow-md shadow-emerald-500/20">
                  <Dumbbell className="h-4 w-4 stroke-[2.4]" />
                </div>
                <span className="truncate text-xs font-extrabold tracking-tight text-white sm:text-sm">
                  IronPulse
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab("profile")}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-2 text-xs font-semibold transition ${
                    activeTab === "profile"
                      ? "border-sky-400/50 bg-sky-500/20 text-sky-200"
                      : "border-sky-500/30 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20"
                  }`}
                >
                  <UserAvatar
                    photoUrl={session?.photoUrl}
                    name={state.profile?.name || session?.displayName || session?.email}
                    sizeClass="h-5 w-5"
                    roundedClass="rounded-full"
                    fallbackClass="bg-sky-500/20 text-sky-300"
                    iconClass="h-3.5 w-3.5"
                  />
                  <span className="max-w-[52px] truncate sm:max-w-[80px]">
                    {state.profile?.name || session?.displayName || "Profile"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("settings")}
                  aria-label="App Settings"
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${
                    activeTab === "settings"
                      ? "border-white/25 bg-white/15 text-white"
                      : "border-white/10 bg-white/[0.05] text-zinc-300 hover:bg-white/10"
                  }`}
                >
                  <Settings className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Row 2 on Mobile / Left on Desktop: Date Switcher Pill */}
            <div className="flex w-full items-center gap-2 lg:w-auto">
              <div className="flex flex-1 items-center justify-between rounded-xl border border-white/[0.08] bg-zinc-900/75 p-1 shadow-inner lg:flex-initial">
                <button
                  type="button"
                  onClick={() => setSelectedDate((d) => shiftDateKey(d, -1))}
                  aria-label="Previous day"
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/[0.07] hover:text-white lg:h-8 lg:w-8"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setDateJumpOpen(true)}
                  aria-label="Open calendar to jump to any date"
                  title="Jump to any date"
                  className="flex items-center gap-2 rounded-lg px-3 py-1 text-xs font-semibold text-white transition hover:bg-white/[0.07] sm:text-sm"
                >
                  <Calendar className="h-3.5 w-3.5 text-emerald-400" />
                  <span>{formatDisplayDate(selectedDate)}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedDate((d) => shiftDateKey(d, 1))}
                  aria-label="Next day"
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/[0.07] hover:text-white lg:h-8 lg:w-8"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {!isToday && (
                <button
                  type="button"
                  onClick={() => setSelectedDate(getTodayKey())}
                  className="h-10 shrink-0 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25 lg:h-auto lg:py-2"
                >
                  Today
                </button>
              )}
            </div>

            {/* Desktop Right Controls */}
            <div className="hidden items-center gap-2 lg:flex">
              <PwaInstallButton />

              {!hasStarted ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Welcome · Ready to track
                </span>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveTab("calories")}
                    className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/25 bg-orange-500/10 px-3.5 py-1.5 text-xs font-semibold text-orange-300 tabular-nums transition hover:bg-orange-500/20"
                  >
                    <Flame className="h-3.5 w-3.5" />
                    {currentDay.foodEntries.length > 0
                      ? `${todayTotals.calories} kcal`
                      : "—"}
                    {state.goals.calories !== null
                      ? ` / ${state.goals.calories}`
                      : ""}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("water")}
                    className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-semibold text-cyan-300 tabular-nums transition hover:bg-cyan-500/20"
                  >
                    <Droplets className="h-3.5 w-3.5" />
                    {currentDay.waterEntries.length > 0
                      ? `${(todayTotals.waterMl / 1000).toFixed(2)}L`
                      : "—"}
                  </button>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Active View Container */}
        <main
          key={`${activeTab}-${tabRefreshKey}`}
          className="animate-view-in mx-auto w-full min-w-0 max-w-6xl overflow-x-clip px-3.5 py-5 sm:px-6 lg:px-8 lg:py-8"
        >
          {waterReminderBanner && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-500/35 bg-cyan-500/15 px-4 py-3 text-xs text-cyan-100">
              <div className="flex items-center gap-2">
                <Droplets className="h-4 w-4 shrink-0 text-cyan-400" />
                <span>
                  {waterReminderBanner.kind === "workout" ||
                  waterReminderBanner.kind === "supplements" ? (
                    waterReminderBanner.message
                  ) : (
                    <>
                      Hydration reminder ({formatSlotTime(waterReminderBanner.time)}):
                      Time for{" "}
                      <strong>{waterReminderBanner.amountMl} ml</strong> of water!
                    </>
                  )}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {waterReminderBanner.kind === "workout" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("workout");
                      setWaterReminderBanner(null);
                    }}
                    className="rounded-xl bg-emerald-400 px-3 py-1.5 font-bold text-zinc-950 transition hover:bg-emerald-300"
                  >
                    Open Workouts
                  </button>
                ) : waterReminderBanner.kind === "supplements" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("supplements");
                      setWaterReminderBanner(null);
                    }}
                    className="rounded-xl bg-teal-400 px-3 py-1.5 font-bold text-zinc-950 transition hover:bg-teal-300"
                  >
                    Open Supplements
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      handleAddWater(
                        waterReminderBanner.amountMl,
                        waterReminderBanner.slotId
                      );
                      setWaterReminderBanner(null);
                    }}
                    className="rounded-xl bg-cyan-400 px-3 py-1.5 font-bold text-zinc-950 transition hover:bg-cyan-300"
                  >
                    Log {waterReminderBanner.amountMl}ml
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setWaterReminderBanner(null)}
                  className="rounded-xl border border-white/15 px-2.5 py-1.5 font-semibold text-zinc-300 hover:bg-white/10"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}
          {activeTab === "overview" && (
            <OverviewDashboard
              state={state}
              selectedDate={selectedDate}
              dayLog={currentDay}
              streak={streak}
              userName={session?.displayName}
              onQuickAddWater={handleAddWater}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === "workout" && (
            <WorkoutTracker
              workout={currentDay.workout}
              weeklyPlan={state.weeklyPlan ?? []}
              customSplits={state.customSplits ?? []}
              selectedDate={selectedDate}
              profile={state.profile}
              goals={state.goals}
              weightUnit={state.goals.weightUnit}
              onChangeWeightUnit={handleChangeWeightUnit}
              onChangeWorkout={handleChangeWorkout}
              onSaveCustomSplit={(tpl) => {
                setState((prev) => {
                  const existing = prev.customSplits ?? [];
                  const idx = existing.findIndex(
                    (s) => s.name.toLowerCase() === tpl.name.toLowerCase()
                  );
                  const nextSplits =
                    idx >= 0
                      ? existing.map((s, i) => (i === idx ? tpl : s))
                      : [tpl, ...existing];
                  return { ...prev, customSplits: nextSplits };
                });
              }}
              onDeleteCustomSplit={(id) => {
                setState((prev) => ({
                  ...prev,
                  customSplits: (prev.customSplits ?? []).filter(
                    (s) => s.id !== id
                  ),
                }));
              }}
              onApplyWeeklyPlan={(days) => {
                const trainingCount = days.filter((d) => !d.isRest).length;
                setState((prev) => ({
                  ...prev,
                  weeklyPlan: days,
                  goals: {
                    ...prev.goals,
                    weeklyWorkouts:
                      trainingCount > 0 ? trainingCount : prev.goals.weeklyWorkouts,
                  },
                }));
              }}
            />
          )}

          {activeTab === "calories" && (
            <CalorieTracker
              foodEntries={currentDay.foodEntries}
              yesterdayEntries={
                state.days[shiftDateKey(selectedDate, -1)]?.foodEntries ?? []
              }
              savedMeals={state.savedMeals ?? []}
              goals={state.goals}
              onAddFood={handleAddFood}
              onDeleteFood={handleDeleteFood}
              onSaveFavoriteMeal={(preset) => {
                setState((prev) => {
                  const existing = prev.savedMeals ?? [];
                  if (
                    existing.some(
                      (m) => m.name.toLowerCase() === preset.name.toLowerCase()
                    )
                  ) {
                    return prev;
                  }
                  return { ...prev, savedMeals: [preset, ...existing] };
                });
              }}
              onDeleteFavoriteMeal={(id) => {
                setState((prev) => ({
                  ...prev,
                  savedMeals: (prev.savedMeals ?? []).filter((m) => m.id !== id),
                }));
              }}
              onNavigateToGoals={() => setActiveTab("progress")}
            />
          )}

          {activeTab === "water" && (
            <WaterTracker
              selectedDate={selectedDate}
              waterEntries={currentDay.waterEntries}
              waterGoalMl={state.goals.waterMl}
              waterPlan={state.waterPlan ?? null}
              allDays={state.days}
              onAddWater={handleAddWater}
              onDeleteWater={handleDeleteWater}
              onToggleReminders={handleToggleReminders}
              onClearWaterPlan={handleClearWaterPlan}
              onNavigateToGoals={() => setActiveTab("progress")}
            />
          )}

          {activeTab === "supplements" && (
            <SupplementTracker
              supplements={state.supplements ?? []}
              takenIds={currentDay.takenSupplements ?? []}
              profile={state.profile}
              goals={state.goals}
              currentBodyWeight={currentDay.bodyWeight}
              weightUnit={state.goals.weightUnit}
              onAddSupplement={handleAddSupplement}
              onDeleteSupplement={handleDeleteSupplement}
              onToggleTaken={handleToggleSupplementTaken}
            />
          )}

          {activeTab === "progress" && (
            <ProgressSettings
              state={state}
              selectedDate={selectedDate}
              currentBodyWeight={currentDay.bodyWeight}
              currentSteps={currentDay.steps}
              currentSleepHours={currentDay.sleepHours}
              currentRestingHr={currentDay.restingHr}
              onSaveBodyWeight={handleSaveBodyWeight}
              onSaveWellnessMetrics={handleSaveWellnessMetrics}
              onChangeWeightUnit={handleChangeWeightUnit}
              onUpdateGoals={handleUpdateGoals}
              onImportState={setState}
              onResetAll={handleResetAll}
            />
          )}

          {activeTab === "profile" && (
            <ProfileCalculators
              state={state}
              photoUrl={session?.photoUrl}
              currentBodyWeight={currentDay.bodyWeight}
              onSaveBodyWeight={handleSaveBodyWeight}
              onChangeWeightUnit={handleChangeWeightUnit}
              onChangeLengthUnit={handleChangeLengthUnit}
              onUpdateGoals={handleUpdateGoals}
              onUpdateProfile={handleUpdateProfile}
            />
          )}

          {activeTab === "settings" && (
            <AppSettings
              state={state}
              selectedDate={selectedDate}
              session={session}
              syncStatus={syncStatus}
              lastSyncedAt={lastSyncedAt}
              onAuthenticated={handleAuthenticated}
              onSignOut={handleSignOut}
              onManualSync={handleManualSync}
              onChangeWeightUnit={handleChangeWeightUnit}
              onChangeLengthUnit={handleChangeLengthUnit}
              onToggleReminders={handleToggleReminders}
              onUpdateReminderPrefs={(prefs: ReminderPreferences) =>
                setState((prev) => ({ ...prev, reminderPrefs: prefs }))
              }
              onClearWaterPlan={handleClearWaterPlan}
              onImportState={setState}
              onResetAll={handleResetAll}
            />
          )}
        </main>
      </div>

      {/* Floating Glass Mobile Bottom Dock */}
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 px-2 lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-6 gap-0.5 rounded-2xl border border-white/10 bg-[#0d0d12]/90 p-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.85)] backdrop-blur-xl">
          {NAV_ITEMS.filter((item) => MOBILE_DOCK_TABS.includes(item.id)).map(
            (item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative flex min-h-[50px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-0.5 py-1.5 text-[9px] font-semibold transition-all sm:text-[10px] ${
                    active ? "bg-white/[0.09] text-white" : "text-zinc-500"
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? item.accent : ""}`} />
                  <span className="w-full truncate text-center">{item.label}</span>
                  {active && (
                    <span
                      className={`absolute -top-0.5 h-1 w-4 rounded-full ${item.dotColor}`}
                    />
                  )}
                </button>
              );
            }
          )}
        </div>
      </nav>

      {/* Floating Pulse AI Assistant */}
      <PulseAgent
        activeTab={activeTab}
        selectedDate={selectedDate}
        totals={{
          calories: todayTotals.calories,
          protein: todayTotals.protein,
          carbs: todayTotals.carbs,
          fat: todayTotals.fat,
          waterMl: todayTotals.waterMl,
          hasWorkout: todayTotals.hasWorkout,
        }}
        goals={state.goals}
        region={state.profile?.region ?? null}
        climate={state.profile?.climate ?? null}
        fitnessGoal={state.profile?.fitnessGoal ?? null}
        activityLevel={state.profile?.activityLevel ?? null}
        weeklyPlan={state.weeklyPlan ?? []}
        hasWaterPlan={Boolean(state.waterPlan?.slots?.length)}
        onExecuteActions={handleExecuteAgentActions}
      />

      <DateJumpModal
        isOpen={dateJumpOpen}
        selectedDate={selectedDate}
        days={state.days}
        onSelectDate={(dateKey) => setSelectedDate(dateKey)}
        onClose={() => setDateJumpOpen(false)}
      />

      <ConfirmModal
        open={confirmResetOpen}
        title="Clear All Data & Targets?"
        description="This will permanently erase all your logged workouts, meals, water entries, supplements, custom splits, body weight history, and calorie targets. This cannot be undone."
        confirmLabel="Erase Everything"
        requireTypedText="DELETE"
        secondaryAction={{
          label: "Download JSON Backup First",
          onClick: handleExportBeforeReset,
        }}
        onConfirm={executeResetAll}
        onCancel={() => setConfirmResetOpen(false)}
      />

      <ConfirmModal
        open={confirmSignOutOpen}
        title="Sign Out of Cloud Sync?"
        description="You will switch back to local offline mode on this device. Any future changes won't sync to your cloud account until you sign back in."
        confirmLabel="Sign Out"
        onConfirm={executeSignOut}
        onCancel={() => setConfirmSignOutOpen(false)}
      />

      {actionToast && (
        <div
          key={actionToast.id}
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-24 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-center gap-2 rounded-2xl border border-emerald-400/35 bg-zinc-950/95 px-4 py-2.5 text-xs font-semibold text-emerald-200 shadow-2xl shadow-emerald-950/50 backdrop-blur-md sm:bottom-6"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span className="truncate">{actionToast.message}</span>
        </div>
      )}
    </div>
  );
}
