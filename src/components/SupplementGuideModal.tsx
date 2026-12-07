"use client";

import React from "react";
import { createPortal } from "react-dom";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Pill,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import type { UserGoals, UserProfile, WeightUnit } from "@/types/tracker";
import { toKg } from "@/lib/units";
import {
  type SupplementTier,
  getPersonalizedSupplementAdvice,
} from "@/lib/supplement-guides";
import FormGuideModal from "./FormGuideModal";

interface SupplementGuideModalProps {
  supplementName: string | null;
  profile?: UserProfile;
  goals?: UserGoals;
  currentBodyWeight?: number | null;
  weightUnit?: WeightUnit;
  onClose: () => void;
}

const TIER_STYLES: Record<SupplementTier, string> = {
  S: "border-emerald-400/40 bg-emerald-500/20 text-emerald-200",
  A: "border-cyan-400/40 bg-cyan-500/20 text-cyan-200",
  B: "border-amber-400/40 bg-amber-500/20 text-amber-200",
  C: "border-zinc-500/40 bg-zinc-500/20 text-zinc-300",
  D: "border-rose-500/40 bg-rose-500/20 text-rose-200",
};

export default function SupplementGuideModal({
  supplementName,
  profile,
  goals,
  currentBodyWeight,
  weightUnit = "kg",
  onClose,
}: SupplementGuideModalProps) {
  const [showVideoModal, setShowVideoModal] = React.useState(false);
  const [showDetailedDose, setShowDetailedDose] = React.useState(false);

  React.useEffect(() => {
    setShowDetailedDose(false);
    setShowVideoModal(false);
  }, [supplementName]);

  if (!supplementName || typeof document === "undefined") return null;

  const weightKg =
    typeof currentBodyWeight === "number" && currentBodyWeight > 0
      ? toKg(currentBodyWeight, weightUnit)
      : null;

  const advice = getPersonalizedSupplementAdvice(
    supplementName,
    profile,
    goals,
    weightKg
  );

  if (showVideoModal) {
    return (
      <FormGuideModal
        topic={advice.entry.name}
        customSearchQuery={advice.entry.youtubeQuery}
        customCues={advice.entry.cues}
        onClose={() => setShowVideoModal(false)}
      />
    );
  }

  const verdictBadgeClass =
    advice.verdict === "Recommended"
      ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
      : advice.verdict === "Conditional" || advice.verdict === "Optional"
      ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
      : "bg-rose-500/15 text-rose-300 border-rose-500/30";

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="safe-bottom animate-pop relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/10 bg-[#0c0c12] p-5 shadow-2xl sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close supplement guide"
          className="absolute right-4 top-4 rounded-xl p-2 text-zinc-400 transition hover:bg-white/[0.08] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-3 pr-8">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/15 text-teal-400 ring-1 ring-teal-500/30">
            <Pill className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                  TIER_STYLES[advice.entry.tier]
                }`}
              >
                {advice.entry.tierLabel}
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${verdictBadgeClass}`}
              >
                {advice.verdict}
              </span>
            </div>
            <h3 className="mt-1.5 text-base font-extrabold text-white">
              {advice.entry.name}
            </h3>
          </div>
        </div>

        {/* Personalized Dosage Box */}
        <div className="mt-4 rounded-2xl border border-teal-500/25 bg-teal-500/[0.07] p-4">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-teal-300">
            <Sparkles className="h-3.5 w-3.5" />
            Personalized For Your Profile
          </p>
          <p className="mt-1.5 text-sm font-bold text-white">
            Suggested Dose: {advice.personalizedDosage}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-zinc-300">
            {advice.personalizedReason}
          </p>
          {(!weightKg || !profile?.age) && (
            <p className="mt-2 text-[11px] text-zinc-400">
              Tip: Add your Weight, Age &amp; Goal in Profile for exact weight-based dosing.
            </p>
          )}

          <button
            type="button"
            onClick={() => setShowDetailedDose((v) => !v)}
            className="mt-3 inline-flex w-full items-center justify-between rounded-xl border border-teal-400/25 bg-black/35 px-3 py-2 text-xs font-semibold text-teal-200 transition hover:bg-black/55"
          >
            <span>
              {showDetailedDose
                ? "Hide Detailed Dosage Protocol"
                : "Want to know more? View Detailed Dosage"}
            </span>
            {showDetailedDose ? (
              <ChevronUp className="h-4 w-4 text-teal-300" />
            ) : (
              <ChevronDown className="h-4 w-4 text-teal-300" />
            )}
          </button>

          {showDetailedDose && (
            <div className="mt-2.5 space-y-2 rounded-xl border border-white/[0.08] bg-black/45 p-3 text-[11px] leading-relaxed text-zinc-300">
              <div>
                <span className="font-bold text-white">Daily Maintenance: </span>
                <span>{advice.detailedProtocol.maintenance}</span>
              </div>
              <div>
                <span className="font-bold text-white">Loading / Ramp-Up: </span>
                <span>{advice.detailedProtocol.rampOrLoading}</span>
              </div>
              <div>
                <span className="font-bold text-white">Timing &amp; Pairing: </span>
                <span>{advice.detailedProtocol.timingAndPairing}</span>
              </div>
              <div>
                <span className="font-bold text-white">Upper Limit &amp; Cycling: </span>
                <span>{advice.detailedProtocol.upperLimitAndCycling}</span>
              </div>
              <div className="text-amber-200/90">
                <span className="font-bold text-amber-300">Safety &amp; Who Should Avoid: </span>
                <span>{advice.detailedProtocol.avoidOrCaution}</span>
              </div>
            </div>
          )}
        </div>

        {/* Key Usage & Safety Cues */}
        <div className="mt-4 space-y-2 rounded-2xl border border-white/[0.07] bg-black/40 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            How to Take &amp; Safety Notes
          </p>
          <ul className="space-y-2 text-xs text-zinc-200">
            {advice.entry.cues.map((cue, idx) => (
              <li key={idx} className="flex items-start gap-2">
                {advice.entry.tier === "D" ? (
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                )}
                <span className="leading-relaxed">{cue}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowVideoModal(true)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/15 py-2.5 text-xs font-bold text-rose-200 transition hover:bg-rose-500/25"
          >
            Watch 10-Sec Video Guide
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-zinc-300 hover:bg-white/10"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
