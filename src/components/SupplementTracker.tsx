"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Award,
  Camera,
  Check,
  CheckCircle2,
  FileText,
  Info,
  Loader2,
  Pill,
  PlayCircle,
  Plus,
  ScanBarcode,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type {
  SupplementItem,
  SupplementTiming,
  UserGoals,
  UserProfile,
  WeightUnit,
} from "@/types/tracker";
import { searchLocalSupplements } from "@/lib/supplement-db";
import type { BarcodeProductNutrition } from "@/app/api/barcode-lookup/route";
import {
  detectBarcodeFromFile,
  loadHtml5Qrcode,
  runOnDeviceSupplementOcr,
} from "@/lib/label-ocr";
import { toKg } from "@/lib/units";
import {
  SUPPLEMENT_TIER_LIST,
  getPersonalizedSupplementAdvice,
} from "@/lib/supplement-guides";
import { generateId } from "@/lib/date";
import FormGuideModal from "./FormGuideModal";
import SupplementGuideModal from "./SupplementGuideModal";

interface SupplementTrackerProps {
  supplements: SupplementItem[];
  takenIds: string[];
  profile?: UserProfile;
  goals?: UserGoals;
  currentBodyWeight?: number | null;
  weightUnit?: WeightUnit;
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
  profile,
  goals,
  currentBodyWeight,
  weightUnit = "kg",
  onAddSupplement,
  onDeleteSupplement,
  onToggleTaken,
}: SupplementTrackerProps) {
  const [name, setName] = useState("");
  const [dosage, setDosage] = useState("");
  const [timing, setTiming] = useState<SupplementTiming>("Morning");
  const [notes, setNotes] = useState("");
  const [showGuide, setShowGuide] = useState(false);
  const [guideSupplementName, setGuideSupplementName] = useState<string | null>(
    null
  );
  const [tierFilter, setTierFilter] = useState<"All" | "S" | "A" | "B" | "Skip">(
    "All"
  );

  const weightKg =
    typeof currentBodyWeight === "number" && currentBodyWeight > 0
      ? toKg(currentBodyWeight, weightUnit)
      : null;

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

  // Supplement Barcode & Label OCR Scanner state
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scanSubMode, setScanSubMode] = useState<"barcode" | "ocr">("barcode");
  const supBarcodePhotoRef = useRef<HTMLInputElement | null>(null);
  const supOcrCameraRef = useRef<HTMLInputElement | null>(null);
  const supOcrGalleryRef = useRef<HTMLInputElement | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supLiveScannerRef = useRef<any>(null);
  const [supCameraActive, setSupCameraActive] = useState(false);
  const [supManualBarcode, setSupManualBarcode] = useState("");
  const [supScanBusy, setSupScanBusy] = useState(false);
  const [supOcrProgress, setSupOcrProgress] = useState<number | null>(null);
  const [supScanError, setSupScanError] = useState<string | null>(null);
  const [supScanSuccess, setSupScanSuccess] = useState<string | null>(null);

  const stopSupCamera = async () => {
    const inst = supLiveScannerRef.current;
    supLiveScannerRef.current = null;
    setSupCameraActive(false);
    if (inst) {
      try {
        await inst.stop();
      } catch {
        // ignore
      }
      try {
        inst.clear();
      } catch {
        // ignore
      }
    }
  };

  useEffect(() => {
    return () => {
      if (supLiveScannerRef.current) {
        supLiveScannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    if (!scannerOpen || scanSubMode !== "barcode") {
      void stopSupCamera();
    }
  }, [scannerOpen, scanSubMode]);

  const lookupSupBarcode = async (code: string) => {
    const clean = code.trim();
    if (!/^\d{8,14}$/.test(clean)) {
      setSupScanError("Please enter or scan a valid 8–14 digit barcode.");
      return;
    }
    setSupScanBusy(true);
    setSupScanError(null);
    setSupScanSuccess(null);
    try {
      const res = await fetch(
        `/api/barcode-lookup?code=${encodeURIComponent(clean)}`
      );
      const data = await res.json();
      if (!res.ok || !data?.product) {
        setSupScanError(
          data?.error ||
            "Supplement barcode not found. Try Label OCR to read the bottle directly!"
        );
        return;
      }
      const p = data.product as BarcodeProductNutrition;
      setName(p.brand ? `${p.brand} ${p.name}` : p.name);
      setDosage(`${p.defaultGrams}${p.unitLabel}`);
      setNotes(`Scanned barcode #${p.barcode} · ${p.caloriesPer100g} kcal/100${p.unitLabel}`);
      setSupScanSuccess("Auto-filled from barcode! Review below and tap Add to Stack.");
      setScannerOpen(false);
    } catch {
      setSupScanError("Network error looking up barcode. Please try again.");
    } finally {
      setSupScanBusy(false);
    }
  };

  const startSupLiveCamera = async () => {
    setSupScanError(null);
    setSupScanSuccess(null);
    setSupCameraActive(true);
    try {
      const { Html5Qrcode } = await loadHtml5Qrcode();
      await new Promise((r) => setTimeout(r, 80));
      const scanner = new Html5Qrcode("ironpulse-sup-barcode-reader");
      supLiveScannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 120 } },
        (decoded: string) => {
          const clean = decoded?.trim();
          if (clean && /^\d{8,14}$/.test(clean)) {
            setSupManualBarcode(clean);
            void stopSupCamera();
            void lookupSupBarcode(clean);
          }
        },
        () => {}
      );
    } catch {
      await stopSupCamera();
      setSupScanError(
        "Could not access camera. Allow camera permission or use Barcode Photo / Label OCR."
      );
    }
  };

  const handleSupBarcodePhoto = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setSupScanBusy(true);
    setSupScanError(null);
    setSupScanSuccess(null);
    try {
      const code = await detectBarcodeFromFile(file);
      if (!code) {
        setSupScanError(
          "No barcode detected in that photo. Try Live Camera or Label OCR."
        );
        return;
      }
      setSupManualBarcode(code);
      await lookupSupBarcode(code);
    } catch {
      setSupScanError("Could not read barcode from photo.");
    } finally {
      setSupScanBusy(false);
    }
  };

  const handleSupOcrPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setSupScanBusy(true);
    setSupOcrProgress(0);
    setSupScanError(null);
    setSupScanSuccess(null);
    try {
      const parsed = await runOnDeviceSupplementOcr(file, (pct) =>
        setSupOcrProgress(pct)
      );
      setName(parsed.name);
      setDosage(parsed.dosage);
      setTiming(parsed.timing);
      setNotes(parsed.notes);
      setSupScanSuccess("Auto-filled from supplement label! Review below and tap Add to Stack.");
      setScannerOpen(false);
    } catch {
      setSupScanError("Could not read supplement label. Try a clearer photo.");
    } finally {
      setSupScanBusy(false);
      setSupOcrProgress(null);
    }
  };

  useEffect(() => {
    const q = name.trim();
    if (!q) {
      setSupSuggestions([]);
      setLoadingSupSuggest(false);
      setSupSuggestError(null);
      return;
    }

    setSupSuggestions(searchLocalSupplements(q));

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

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setGuideSupplementName(item.name)}
                      aria-label={`Guide for ${item.name}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-teal-500/25 bg-teal-500/10 px-2 py-1 text-[11px] font-semibold text-teal-300 transition hover:bg-teal-500/20"
                    >
                      <Info className="h-3 w-3" />
                      Guide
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-white">
              <Plus className="h-4 w-4 text-teal-400" />
              Add Custom Supplement
            </h3>
            <button
              type="button"
              onClick={() => {
                setScannerOpen((v) => !v);
                setSupScanError(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                scannerOpen
                  ? "border-cyan-400/50 bg-cyan-500/20 text-cyan-200"
                  : "border-cyan-500/30 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20"
              }`}
            >
              <ScanBarcode className="h-3.5 w-3.5" />
              {scannerOpen ? "Close Scanner" : "Scan Bottle"}
            </button>
          </div>

          {supScanSuccess && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>{supScanSuccess}</span>
            </div>
          )}

          {scannerOpen && (
            <div className="space-y-3 rounded-2xl border border-cyan-500/25 bg-black/45 p-3.5">
              <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/[0.08] bg-black/50 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setScanSubMode("barcode");
                    setSupScanError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
                    scanSubMode === "barcode"
                      ? "bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-500/40"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <ScanBarcode className="h-3.5 w-3.5" />
                  Barcode
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setScanSubMode("ocr");
                    setSupScanError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
                    scanSubMode === "ocr"
                      ? "bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/40"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  Label OCR
                </button>
              </div>

              {scanSubMode === "barcode" ? (
                <div className="space-y-2">
                  <input
                    ref={supBarcodePhotoRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleSupBarcodePhoto}
                    className="hidden"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={supScanBusy}
                      onClick={() =>
                        supCameraActive
                          ? void stopSupCamera()
                          : void startSupLiveCamera()
                      }
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                        supCameraActive
                          ? "border border-rose-500/40 bg-rose-500/20 text-rose-200"
                          : "bg-gradient-to-r from-cyan-400 to-teal-400 text-zinc-950"
                      }`}
                    >
                      {supCameraActive ? (
                        <>
                          <X className="h-3.5 w-3.5" />
                          Stop
                        </>
                      ) : (
                        <>
                          <Camera className="h-3.5 w-3.5" />
                          Live Camera
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={supScanBusy}
                      onClick={() => supBarcodePhotoRef.current?.click()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-bold text-white hover:bg-white/10"
                    >
                      <Upload className="h-3.5 w-3.5 text-cyan-400" />
                      Barcode Photo
                    </button>
                  </div>

                  {supCameraActive && (
                    <div className="overflow-hidden rounded-xl border border-cyan-500/30 bg-black">
                      <div id="ironpulse-sup-barcode-reader" className="w-full" />
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={supManualBarcode}
                      onChange={(e) => setSupManualBarcode(e.target.value)}
                      placeholder="Or enter barcode digits..."
                      className="min-w-0 flex-1 rounded-xl border border-white/10 bg-zinc-950 px-3 py-1.5 text-xs text-white outline-none focus:border-cyan-500"
                    />
                    <button
                      type="button"
                      disabled={supScanBusy}
                      onClick={() => void lookupSupBarcode(supManualBarcode)}
                      className="rounded-xl border border-cyan-500/35 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
                    >
                      Lookup
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <input
                    ref={supOcrCameraRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleSupOcrPhoto}
                    className="hidden"
                  />
                  <input
                    ref={supOcrGalleryRef}
                    type="file"
                    accept="image/*"
                    onChange={handleSupOcrPhoto}
                    className="hidden"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={supScanBusy}
                      onClick={() => supOcrCameraRef.current?.click()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-3 py-2 text-xs font-bold text-zinc-950"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      Take Label Photo
                    </button>
                    <button
                      type="button"
                      disabled={supScanBusy}
                      onClick={() => supOcrGalleryRef.current?.click()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-bold text-white hover:bg-white/10"
                    >
                      <Upload className="h-3.5 w-3.5 text-emerald-400" />
                      Upload Label
                    </button>
                  </div>
                </div>
              )}

              {supScanBusy && (
                <div className="flex items-center justify-center gap-2 py-2 text-xs text-cyan-200">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>
                    {supOcrProgress !== null
                      ? `Reading supplement label... ${supOcrProgress}%`
                      : "Looking up supplement..."}
                  </span>
                </div>
              )}

              {supScanError && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                  <span>{supScanError}</span>
                </div>
              )}
            </div>
          )}

          <input
            type="text"
            required
            value={name}
            onFocus={(e) => {
              setShowSupDropdown(true);
              const el = e.currentTarget;
              window.setTimeout(() => {
                el.scrollIntoView({ behavior: "smooth", block: "start" });
              }, 140);
            }}
            onBlur={() =>
              window.setTimeout(() => setShowSupDropdown(false), 180)
            }
            onChange={(e) => {
              setName(e.target.value);
              setShowSupDropdown(true);
            }}
            placeholder="Supplement name (e.g. Creatine Monohydrate)"
            className="scroll-mt-20 w-full rounded-xl border border-white/[0.08] bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none focus:border-teal-500"
          />

          <div className="relative">
            {loadingSupSuggest && (
              <div className="mb-1 flex items-center gap-1.5 text-[11px] text-teal-300">
                <Loader2 className="h-3 w-3 animate-spin" />
                <span>Finding supplement recommendations...</span>
              </div>
            )}
            {showSupDropdown && supSuggestions.length > 0 && (
              <div className="mb-2 max-h-40 overflow-y-auto rounded-2xl border border-white/10 bg-[#0d0d13]/95 p-1.5 shadow-2xl backdrop-blur-xl sm:max-h-48">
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
      {/* Supplement Tier List (Good vs Skip, Personalized to Profile) */}
      <div className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/25">
              <Award className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-white">
                Supplement Tier List (Good vs. Skip)
              </h3>
              <p className="text-[11px] text-zinc-400">
                Tap any supplement for personalized dosage &amp; recommendation based on your weight, age, goal &amp; region
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            {(
              [
                { id: "All", label: "All" },
                { id: "S", label: "S-Tier" },
                { id: "A", label: "A-Tier" },
                { id: "B", label: "B-Tier" },
                { id: "Skip", label: "C/D (Skip)" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTierFilter(f.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  tierFilter === f.id
                    ? "bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40"
                    : "bg-black/35 text-zinc-400 hover:text-white"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {SUPPLEMENT_TIER_LIST.filter((entry) => {
            if (tierFilter === "All") return true;
            if (tierFilter === "Skip") return entry.tier === "C" || entry.tier === "D";
            return entry.tier === tierFilter;
          }).map((entry) => {
            const advice = getPersonalizedSupplementAdvice(
              entry.name,
              profile,
              goals,
              weightKg
            );
            const tierBadge =
              entry.tier === "S"
                ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/35"
                : entry.tier === "A"
                ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/35"
                : entry.tier === "B"
                ? "bg-amber-500/20 text-amber-300 border-amber-500/35"
                : entry.tier === "C"
                ? "bg-zinc-500/20 text-zinc-300 border-zinc-500/35"
                : "bg-rose-500/20 text-rose-300 border-rose-500/35";

            const verdictColor =
              advice.verdict === "Recommended"
                ? "text-emerald-300"
                : advice.verdict === "Conditional" || advice.verdict === "Optional"
                ? "text-amber-300"
                : "text-rose-300";

            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => setGuideSupplementName(entry.name)}
                className="flex flex-col justify-between rounded-2xl border border-white/[0.07] bg-black/35 p-3.5 text-left transition hover:border-teal-500/35 hover:bg-white/[0.04]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${tierBadge}`}
                    >
                      {entry.tier}-Tier
                    </span>
                    <span className={`text-[10px] font-bold ${verdictColor}`}>
                      {advice.verdict}
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-bold text-white">
                    {entry.name}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-teal-300">
                    {advice.personalizedDosage}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[11px] text-zinc-400">
                    {advice.personalizedReason}
                  </p>
                </div>
                <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-300">
                  <Info className="h-3 w-3 text-teal-400" />
                  Tap for full guide &amp; video
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <SupplementGuideModal
        supplementName={guideSupplementName}
        profile={profile}
        goals={goals}
        currentBodyWeight={currentBodyWeight}
        weightUnit={weightUnit}
        onClose={() => setGuideSupplementName(null)}
      />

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
