"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudOff,
  Droplets,
  Dumbbell,
  Flame,
  LayoutDashboard,
  Loader2,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import type {
  DayLog,
  FoodEntry,
  NavTab,
  TrackerState,
  UserGoals,
  WorkoutLog,
} from "@/types/tracker";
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
  shiftDateKey,
} from "@/lib/date";
import OverviewDashboard from "./OverviewDashboard";
import WorkoutTracker from "./WorkoutTracker";
import CalorieTracker from "./CalorieTracker";
import WaterTracker from "./WaterTracker";
import ProgressSettings from "./ProgressSettings";
import AuthCloudModal from "./AuthCloudModal";
import PwaInstallButton from "./PwaInstallButton";

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}> = [
  {
    id: "overview",
    label: "Overview",
    icon: LayoutDashboard,
    accent: "text-white",
  },
  {
    id: "workout",
    label: "Workouts",
    icon: Dumbbell,
    accent: "text-emerald-400",
  },
  {
    id: "calories",
    label: "Calories",
    icon: Flame,
    accent: "text-orange-400",
  },
  { id: "water", label: "Water", icon: Droplets, accent: "text-cyan-400" },
  {
    id: "progress",
    label: "Progress",
    icon: TrendingUp,
    accent: "text-violet-400",
  },
];

export default function GymTrackerApp() {
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>("overview");
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayKey());
  const [state, setState] = useState<TrackerState>(() => createEmptyState());

  // Cloud Auth & Sync State
  const [session, setSession] = useState<CloudAuthSession | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("offline-guest");
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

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
          // Only push initial cloud doc if user actually logged something locally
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

  const handleAddWater = (amountMl: number) => {
    updateCurrentDay((day) => ({
      ...day,
      waterEntries: [
        ...day.waterEntries,
        { id: generateId(), amountMl, timestamp: formatTimeNow() },
      ],
    }));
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
  };

  const handleDeleteFood = (id: string) => {
    updateCurrentDay((day) => ({
      ...day,
      foodEntries: day.foodEntries.filter((f) => f.id !== id),
    }));
  };

  const handleChangeWorkout = (workout: WorkoutLog | null) => {
    updateCurrentDay((day) => ({
      ...day,
      workout,
    }));
  };

  const handleSaveBodyWeight = (weight: number | null) => {
    updateCurrentDay((day) => ({
      ...day,
      bodyWeight: weight,
    }));
  };

  const handleUpdateGoals = (goals: UserGoals) => {
    setState((prev) => ({ ...prev, goals }));
  };

  const handleResetAll = () => {
    setState(createEmptyState());
    setSelectedDate(getTodayKey());
  };

  const handleAuthenticated = async (nextSession: CloudAuthSession) => {
    setSession(nextSession);
    await syncWithCloudAccount(nextSession, stateRef.current);
  };

  const handleSignOut = () => {
    signOutCloud();
    setSession(null);
    setSyncStatus("offline-guest");
    setLastSyncedAt(null);
  };

  const handleManualSync = async () => {
    if (!session) return;
    await syncWithCloudAccount(session, stateRef.current);
  };

  const streak = computeActiveStreak(state.days);
  const todayTotals = getDayTotals(currentDay);
  const hasStarted = hasAnyTrackerData(state);
  const isToday = selectedDate === getTodayKey();

  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-400">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Dumbbell className="h-5 w-5 animate-pulse text-emerald-400" />
          <span>Loading IronPulse...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-zinc-800/80 bg-zinc-950/95 p-5 lg:flex">
        <div className="flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-zinc-950 shadow-lg shadow-emerald-500/20">
            <Dumbbell className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-white">
              IronPulse
            </h1>
            <p className="text-[11px] text-zinc-500">Gym · Water · Calories</p>
          </div>
        </div>

        <nav className="mt-8 flex-1 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-zinc-900 text-white shadow-sm ring-1 ring-zinc-800"
                    : "text-zinc-400 hover:bg-zinc-900/50 hover:text-zinc-200"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${active ? item.accent : "text-zinc-500"}`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-3">
          {/* Install App Card */}
          <PwaInstallButton variant="sidebar" />

          {/* Cloud Sync Card */}
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="flex w-full items-center justify-between rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-3.5 text-left transition hover:border-emerald-500/40"
          >
            <div className="min-w-0 flex-1 pr-2">
              <p className="truncate text-xs font-semibold text-white">
                {session
                  ? session.displayName || session.email
                  : "Sign In to Cloud"}
              </p>
              <p className="truncate text-[11px] text-zinc-400">
                {!session
                  ? "Sync across phone & PC"
                  : syncStatus === "syncing"
                  ? "Syncing to cloud..."
                  : syncStatus === "error"
                  ? "Saved locally (offline)"
                  : "Cloud synced"}
              </p>
            </div>
            {!session ? (
              <Cloud className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : syncStatus === "syncing" ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-400" />
            ) : syncStatus === "error" ? (
              <CloudOff className="h-4 w-4 shrink-0 text-amber-400" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            )}
          </button>

          <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-400">
                {streak > 0 ? "Active Streak" : "Status"}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                {streak > 0 ? (
                  <>
                    <Zap className="h-3.5 w-3.5" />
                    {streak}d
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    Welcome
                  </>
                )}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-zinc-500">
              {streak > 0
                ? "Keep logging daily to build your streak."
                : "Add your first workout, meal, or water entry to begin."}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="pb-24 lg:pb-10 lg:pl-64">
        {/* Sticky Top Bar */}
        <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            {/* Mobile Brand */}
            <div className="flex items-center gap-2.5 lg:hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-zinc-950">
                <Dumbbell className="h-4 w-4" />
              </div>
              <span className="text-sm font-bold text-white">IronPulse</span>
            </div>

            {/* Date Switcher */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedDate((d) => shiftDateKey(d, -1))}
                aria-label="Previous day"
                className="rounded-xl border border-zinc-800 bg-zinc-900 p-2 text-zinc-300 transition hover:bg-zinc-800"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-white sm:text-sm">
                <Calendar className="h-4 w-4 text-emerald-400" />
                <span>{formatDisplayDate(selectedDate)}</span>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDate((d) => shiftDateKey(d, 1))}
                aria-label="Next day"
                className="rounded-xl border border-zinc-800 bg-zinc-900 p-2 text-zinc-300 transition hover:bg-zinc-800"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              {!isToday && (
                <button
                  type="button"
                  onClick={() => setSelectedDate(getTodayKey())}
                  className="rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
                >
                  Today
                </button>
              )}
            </div>

            {/* Right Controls: PWA Install + Cloud Sync + Live Pills */}
            <div className="flex items-center gap-2">
              <PwaInstallButton />

              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20 lg:hidden"
              >
                <Cloud className="h-3.5 w-3.5" />
                <span>{session ? "Synced" : "Sign In"}</span>
              </button>

              <div className="hidden items-center gap-2 md:flex">
                {!hasStarted ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    Welcome · Ready to track
                  </span>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveTab("calories")}
                      className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/25 bg-orange-500/10 px-3 py-1 text-xs font-semibold text-orange-300 transition hover:bg-orange-500/20"
                    >
                      <Flame className="h-3.5 w-3.5" />
                      {currentDay.foodEntries.length > 0
                        ? `${todayTotals.calories} kcal`
                        : "—"}{" "}
                      {state.goals.calories !== null
                        ? `/ ${state.goals.calories} kcal`
                        : ""}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("water")}
                      className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20"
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
          </div>
        </header>

        {/* Active View */}
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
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
              weightUnit={state.goals.weightUnit}
              onChangeWorkout={handleChangeWorkout}
            />
          )}

          {activeTab === "calories" && (
            <CalorieTracker
              foodEntries={currentDay.foodEntries}
              goals={state.goals}
              onAddFood={handleAddFood}
              onDeleteFood={handleDeleteFood}
              onNavigateToGoals={() => setActiveTab("progress")}
            />
          )}

          {activeTab === "water" && (
            <WaterTracker
              selectedDate={selectedDate}
              waterEntries={currentDay.waterEntries}
              waterGoalMl={state.goals.waterMl}
              allDays={state.days}
              onAddWater={handleAddWater}
              onDeleteWater={handleDeleteWater}
              onNavigateToGoals={() => setActiveTab("progress")}
            />
          )}

          {activeTab === "progress" && (
            <ProgressSettings
              state={state}
              selectedDate={selectedDate}
              currentBodyWeight={currentDay.bodyWeight}
              onSaveBodyWeight={handleSaveBodyWeight}
              onUpdateGoals={handleUpdateGoals}
              onImportState={setState}
              onResetAll={handleResetAll}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-800/90 bg-zinc-950/95 px-2 py-2 backdrop-blur-md lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition ${
                  active ? "bg-zinc-900 text-white" : "text-zinc-500"
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? item.accent : ""}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Firebase Auth & Cloud Sync Modal */}
      <AuthCloudModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        session={session}
        syncStatus={syncStatus}
        lastSyncedAt={lastSyncedAt}
        onAuthenticated={handleAuthenticated}
        onSignOut={handleSignOut}
        onManualSync={handleManualSync}
      />
    </div>
  );
}
