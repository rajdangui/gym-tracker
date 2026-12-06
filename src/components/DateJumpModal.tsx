"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  X,
} from "lucide-react";
import type { DayLog } from "@/types/tracker";
import { getTodayKey, parseDateKey, shiftDateKey, toDateKey } from "@/lib/date";

interface DateJumpModalProps {
  isOpen: boolean;
  selectedDate: string;
  days: Record<string, DayLog>;
  onSelectDate: (dateKey: string) => void;
  onClose: () => void;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function hasLoggedActivity(log?: DayLog): boolean {
  if (!log) return false;
  return (
    (log.workout !== null && log.workout.exercises.length > 0) ||
    log.foodEntries.length > 0 ||
    log.waterEntries.length > 0 ||
    (log.bodyWeight !== undefined && log.bodyWeight !== null) ||
    (log.steps !== undefined && log.steps !== null) ||
    (log.sleepHours !== undefined && log.sleepHours !== null) ||
    (log.restingHr !== undefined && log.restingHr !== null) ||
    (log.takenSupplements?.length ?? 0) > 0
  );
}

export function DateJumpModal({
  isOpen,
  selectedDate,
  days,
  onSelectDate,
  onClose,
}: DateJumpModalProps) {
  const todayKey = getTodayKey();
  const initialDate = useMemo(() => parseDateKey(selectedDate), [selectedDate]);
  const [viewYear, setViewYear] = useState<number>(() => initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(() => initialDate.getMonth());
  const [directInput, setDirectInput] = useState<string>(selectedDate);

  useEffect(() => {
    if (!isOpen) return;
    const d = parseDateKey(selectedDate);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setDirectInput(selectedDate);
  }, [isOpen, selectedDate]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const minYear = Math.min(currentYear - 10, viewYear - 2, 2015);
    const maxYear = Math.max(currentYear + 5, viewYear + 2);
    const years: number[] = [];
    for (let y = maxYear; y >= minYear; y--) {
      years.push(y);
    }
    return years;
  }, [viewYear]);

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstDayOfMonth.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: Array<{ dateKey: string; dayNum: number; inMonth: boolean }> = [];

    // Leading days from previous month
    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = new Date(viewYear, viewMonth, -i);
      cells.push({
        dateKey: toDateKey(d),
        dayNum: d.getDate(),
        inMonth: false,
      });
    }

    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(viewYear, viewMonth, day);
      cells.push({
        dateKey: toDateKey(d),
        dayNum: day,
        inMonth: true,
      });
    }

    // Trailing days to complete 6 rows (42 cells) or 5 rows (35 cells)
    const targetCells = cells.length > 35 ? 42 : 35;
    let nextDay = 1;
    while (cells.length < targetCells) {
      const d = new Date(viewYear, viewMonth + 1, nextDay++);
      cells.push({
        dateKey: toDateKey(d),
        dayNum: d.getDate(),
        inMonth: false,
      });
    }

    return cells;
  }, [viewYear, viewMonth]);

  if (!isOpen || typeof document === "undefined") return null;

  const shiftMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const handlePickDate = (dateKey: string) => {
    onSelectDate(dateKey);
    onClose();
  };

  const handleDirectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (/^\d{4}-\d{2}-\d{2}$/.test(directInput)) {
      handlePickDate(directInput);
    }
  };

  const quickJumps = [
    { label: "Today", key: todayKey },
    { label: "-7d", key: shiftDateKey(todayKey, -7) },
    { label: "-1m", key: shiftDateKey(todayKey, -30) },
    { label: "-3m", key: shiftDateKey(todayKey, -90) },
    { label: "-1y", key: shiftDateKey(todayKey, -365) },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 backdrop-blur-md sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Jump to date"
    >
      <div
        className="safe-bottom max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-3xl border border-white/[0.12] bg-zinc-950/95 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3.5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Calendar className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Jump to Date</h3>
              <p className="text-[11px] text-zinc-400">Pick any month, year, or exact date</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close calendar"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3.5 p-4">
          {/* Quick Jump Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            {quickJumps.map((item) => {
              const active = selectedDate === item.key;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handlePickDate(item.key)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? "border-emerald-500/40 bg-emerald-500/20 text-emerald-300"
                      : "border-white/[0.08] bg-white/[0.04] text-zinc-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Direct Date Picker */}
          <form onSubmit={handleDirectSubmit} className="flex items-center gap-2">
            <input
              type="date"
              value={directInput}
              onChange={(e) => {
                const val = e.target.value;
                setDirectInput(val);
                if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
                  const parsed = parseDateKey(val);
                  setViewYear(parsed.getFullYear());
                  setViewMonth(parsed.getMonth());
                }
              }}
              className="h-9 min-w-0 flex-1 rounded-xl border border-white/10 bg-zinc-900/90 px-3 text-xs font-medium text-white outline-none transition focus:border-emerald-500/50 [color-scheme:dark]"
            />
            <button
              type="submit"
              className="h-9 shrink-0 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
            >
              Go
            </button>
          </form>

          {/* Month & Year Navigation */}
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setViewYear((y) => y - 1)}
                aria-label="Previous year"
                title="Previous year"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-zinc-400 transition hover:bg-white/10 hover:text-white"
              >
                <ChevronsLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Previous month"
                title="Previous month"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-zinc-400 transition hover:bg-white/10 hover:text-white"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <select
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                aria-label="Select month"
                className="h-8 rounded-lg border border-white/10 bg-zinc-900 px-2 text-xs font-semibold text-white outline-none focus:border-emerald-500/50"
              >
                {MONTH_NAMES.map((name, idx) => (
                  <option key={name} value={idx}>
                    {name.slice(0, 3)}
                  </option>
                ))}
              </select>
              <select
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                aria-label="Select year"
                className="h-8 rounded-lg border border-white/10 bg-zinc-900 px-2 text-xs font-semibold text-white outline-none focus:border-emerald-500/50"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Next month"
                title="Next month"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-zinc-400 transition hover:bg-white/10 hover:text-white"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewYear((y) => y + 1)}
                aria-label="Next year"
                title="Next year"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-zinc-400 transition hover:bg-white/10 hover:text-white"
              >
                <ChevronsRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Calendar Grid */}
          <div>
            <div className="mb-1.5 grid grid-cols-7 text-center text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              {WEEKDAY_LABELS.map((w) => (
                <div key={w} className="py-1">
                  {w}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarCells.map((cell) => {
                const isSelected = cell.dateKey === selectedDate;
                const isTodayCell = cell.dateKey === todayKey;
                const hasData = hasLoggedActivity(days[cell.dateKey]);

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => handlePickDate(cell.dateKey)}
                    className={`relative flex h-9 flex-col items-center justify-center rounded-xl text-xs font-medium transition ${
                      isSelected
                        ? "bg-emerald-500 font-semibold text-zinc-950 shadow-md shadow-emerald-500/25"
                        : isTodayCell
                        ? "border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                        : cell.inMonth
                        ? "text-zinc-200 hover:bg-white/[0.08]"
                        : "text-zinc-600 hover:bg-white/[0.04] hover:text-zinc-400"
                    }`}
                  >
                    <span>{cell.dayNum}</span>
                    {hasData && (
                      <span
                        className={`mt-0.5 h-1 w-1 rounded-full ${
                          isSelected ? "bg-zinc-950" : "bg-emerald-400"
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
