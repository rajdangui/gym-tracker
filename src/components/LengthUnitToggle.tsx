"use client";

import React from "react";
import type { LengthUnit } from "@/types/tracker";

interface LengthUnitToggleProps {
  unit: LengthUnit;
  onChange: (unit: LengthUnit) => void;
}

export default function LengthUnitToggle({
  unit,
  onChange,
}: LengthUnitToggleProps) {
  return (
    <div
      role="group"
      aria-label="Length unit"
      className="inline-flex h-9 items-center rounded-xl border border-white/10 bg-black/45 p-0.5"
    >
      {(["cm", "in"] as const).map((u) => {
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
                ? "bg-cyan-500 text-zinc-950 shadow-sm"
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
