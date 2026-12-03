"use client";

import React, { useEffect, useState } from "react";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Dumbbell,
  Flame,
  LayoutDashboard,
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
  DEFAULT_GOALS,
  computeActiveStreak,
  createEmptyDay,
  getDayTotals,
  loadTrackerState,
  saveTrackerState,
} from "@/lib/storage";
import { createDemoState } from "@/lib/presets";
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

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, accent: "text-white" },
  { id: "workout", label: "Workouts", icon: Dumbbell, accent: "text-emerald-400" },
  { id: "calories", label: "Calories", icon: Flame, accent: "text-orange-400" },
  { id: "water", label: "Water", icon: Droplets, accent: "text-cyan-400" },
  { id: "progress", label: "Progress", icon: TrendingUp, accent: "text-violet-400" },
];

export default function GymTrackerApp() {
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>("overview");
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayKey());
  const [state, setState] = useState<TrackerState>({
    goals: DEFAULT_GOALS,
    days: {},
  });

  useEffect(() => {
    const loaded = loadTrackerState();
    setState(loaded);
    setSelectedDate(getTodayKey());
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    saveTrackerState(state);
  }, [state, mounted]);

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

  const handleSaveBodyWeight = (weight: number | undefined) => {
    updateCurrentDay((day) => ({
      ...day,
      bodyWeight: weight,
    }));
  };

  const handleUpdateGoals = (goals: UserGoals) => {
    setState((prev) => ({ ...prev, goals }));
  };

  const handleLoadDemo = () => {
    setState((prev) => createDemoState(prev.goals));
    setSelectedDate(getTodayKey());
  };

  const handleResetAll = () => {
    setState((prev) => ({ goals: prev.goals, days: {} }));
  };

  const streak = computeActiveStreak(state.days);
  const todayTotals = getDayTotals(currentDay);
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

        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">Active Streak</span>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
              <Zap className="h-3.5 w-3.5" />
              {streak}d
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-zinc-500">
            Log workouts, meals, or water daily to keep your momentum going.
          </p>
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

            {/* Quick Live Pills (Desktop) */}
            <div className="hidden items-center gap-2 md:flex">
              <button
                type="button"
                onClick={() => setActiveTab("calories")}
                className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/25 bg-orange-500/10 px-3 py-1 text-xs font-semibold text-orange-300 transition hover:bg-orange-500/20"
              >
                <Flame className="h-3.5 w-3.5" />
                {todayTotals.calories} / {state.goals.calories} kcal
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("water")}
                className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20"
              >
                <Droplets className="h-3.5 w-3.5" />
                {(todayTotals.waterMl / 1000).toFixed(2)}L
              </button>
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
              onLoadDemo={handleLoadDemo}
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
    </div>
  );
}
