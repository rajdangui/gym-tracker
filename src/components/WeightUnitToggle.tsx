"use client";

import React from "react";
import type { WeightUnit } from "@/types/tracker";

interface WeightUnitToggleProps {
  unit: WeightUnit;
  onChange: (unit: WeightUnit) => void;
  compact?: boolean;
}

export default function WeightUnitToggle({
  unit,
  onChange,
  compact = false,
}: WeightUnitToggleProps) {
  return (
    <div
      role="group"
      aria-label="Weight unit"
      className={`inline-flex items-center rounded-xl border border-white/10 bg-black/45 p-0.5 ${
        compact ? "h-9" : "h-9"
      }`}
    >
      {(["kg", "lb"] as const).map((u) => {
        const active = unit === u;
        return (
          <button
            key={u}
            type="button"
            onClick={() => {
              if (!active) onChange(u);
            }}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider transition ${
              active
                ? "bg-emerald-500 text-zinc-950 shadow-sm"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            {u}
          </button>
        );
      })}
    </div>
  );
}
