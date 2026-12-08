"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Bookmark,
  Camera,
  Copy,
  FileText,
  Flame,
  Loader2,
  Plus,
  ScanBarcode,
  Search,
  Sparkles,
  Target,
  Trash2,
  Upload,
  Utensils,
  Wand2,
  X,
} from "lucide-react";
import type {
  FoodEntry,
  FoodPreset,
  MealCategory,
  UserGoals,
} from "@/types/tracker";
import type { BarcodeProductNutrition } from "@/app/api/barcode-lookup/route";
import {
  detectBarcodeFromFile,
  loadHtml5Qrcode,
  runOnDeviceLabelOcr,
} from "@/lib/label-ocr";
import { FOOD_PRESETS } from "@/lib/presets";
import {
  type FoodLookupItem,
  type MealEstimateResult,
  searchLocalFoods,
} from "@/lib/nutrition-db";
import { formatTimeNow, generateId } from "@/lib/date";

interface CalorieTrackerProps {
  foodEntries: FoodEntry[];
  yesterdayEntries?: FoodEntry[];
  savedMeals?: FoodPreset[];
  goals: UserGoals;
  onAddFood: (entry: FoodEntry) => void;
  onDeleteFood: (id: string) => void;
  onSaveFavoriteMeal?: (preset: FoodPreset) => void;
  onDeleteFavoriteMeal?: (id: string) => void;
  onNavigateToGoals: () => void;
}

const MEAL_CATEGORIES: MealCategory[] = [
  "Breakfast",
  "Lunch",
  "Dinner",
  "Snacks",
];

type LogTab = "search" | "photo" | "ai" | "manual";

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Invalid image file."));
    };
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1024;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Could not process image."));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
    };
    img.src = objectUrl;
  });
}

export default function CalorieTracker({
  foodEntries,
  yesterdayEntries = [],
  savedMeals = [],
  goals,
  onAddFood,
  onDeleteFood,
  onSaveFavoriteMeal,
  onDeleteFavoriteMeal,
  onNavigateToGoals,
}: CalorieTrackerProps) {
  const [logTab, setLogTab] = useState<LogTab>("search");
  const [meal, setMeal] = useState<MealCategory>("Lunch");

  // Search tab state
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<FoodLookupItem[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [showFoodDropdown, setShowFoodDropdown] = useState(false);
  const [servingMultiplier, setServingMultiplier] = useState<number>(1);

  // AI Estimator tab state
  const [aiPrompt, setAiPrompt] = useState("");
  const [estimating, setEstimating] = useState(false);
  const [estimateResult, setEstimateResult] =
    useState<MealEstimateResult | null>(null);
  const [estimateError, setEstimateError] = useState<string | null>(null);

  // Manual form state
  const [name, setName] = useState("");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");

interface ScannedNutritionResult {
  title: string;
  brand?: string;
  unitLabel: "g" | "ml";
  defaultGrams: number;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  sugarPer100g: number;
  fatPer100g: number;
  fiberPer100g: number;
  sodiumMgPer100g: number;
  sourceLabel: string;
  rawOcrText?: string;
}

  // Barcode & On-Device OCR Scanner state
  const [scanSubMode, setScanSubMode] = useState<"barcode" | "ocr">("barcode");
  const barcodePhotoRef = useRef<HTMLInputElement | null>(null);
  const ocrCameraRef = useRef<HTMLInputElement | null>(null);
  const ocrGalleryRef = useRef<HTMLInputElement | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const liveScannerRef = useRef<any>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [manualBarcode, setManualBarcode] = useState("");
  const [scanBusy, setScanBusy] = useState(false);
  const [ocrProgress, setOcrProgress] = useState<number | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scannedResult, setScannedResult] =
    useState<ScannedNutritionResult | null>(null);
  const [scannedTitle, setScannedTitle] = useState("");
  const [scannedGrams, setScannedGrams] = useState("100");
  const [showRawOcr, setShowRawOcr] = useState(false);

  const hasEntries = foodEntries.length > 0;
  const totalCalories = foodEntries.reduce((s, f) => s + f.calories, 0);
  const totalProtein = foodEntries.reduce((s, f) => s + f.protein, 0);
  const totalCarbs = foodEntries.reduce((s, f) => s + f.carbs, 0);
  const totalFat = foodEntries.reduce((s, f) => s + f.fat, 0);

  const remaining =
    goals.calories !== null ? goals.calories - totalCalories : null;
  const pct =
    goals.calories && goals.calories > 0
      ? Math.min(100, (totalCalories / goals.calories) * 100)
      : 0;

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      setSearchError(null);
      setSearching(false);
      return;
    }

    // Instant local SEO food matches while typing
    setSearchResults(searchLocalFoods(q));
    if (q.length < 2) return;

    setSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/food-lookup?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        if (res.status === 429 || !res.ok) {
          setSearchError(
            data?.error ||
              "You're searching foods too fast. Please wait a few seconds and try again."
          );
        } else {
          setSearchError(null);
          if (Array.isArray(data?.items)) {
            setSearchResults(data.items);
          }
        }
      } catch {
        // Keep instant local matches if offline/network error
      } finally {
        setSearching(false);
      }
    }, 280);

    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    setShowFoodDropdown(false);
    setSearching(true);
    setSearchError(null);
    try {
      const res = await fetch(`/api/food-lookup?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (res.status === 429 || !res.ok) {
        setSearchError(
          data?.error ||
            "You're searching foods too fast. Please wait a few seconds and try again."
        );
      } else {
        setSearchResults(Array.isArray(data?.items) ? data.items : []);
      }
    } catch {
      setSearchError("Network error while searching foods. Please try again.");
    } finally {
      setSearching(false);
    }
  };

  const logSearchItem = (item: FoodLookupItem) => {
    const mult = servingMultiplier || 1;
    const labelSuffix = mult !== 1 ? ` (${mult}x)` : "";
    onAddFood({
      id: generateId(),
      name: `${item.name}${item.brand ? ` · ${item.brand}` : ""}${labelSuffix}`,
      meal,
      calories: Math.round(item.calories * mult),
      protein: Math.round(item.protein * mult),
      carbs: Math.round(item.carbs * mult),
      fat: Math.round(item.fat * mult),
      timestamp: formatTimeNow(),
    });
  };

  const handleEstimateMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    const desc = aiPrompt.trim();
    if (!desc) return;

    setEstimating(true);
    setEstimateError(null);
    try {
      const res = await fetch("/api/estimate-meal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: desc }),
      });
      const data = await res.json();
      if (!res.ok || !data?.estimate) {
        setEstimateError(data?.error || "Could not estimate meal.");
      } else {
        setEstimateResult(data.estimate as MealEstimateResult);
      }
    } catch {
      setEstimateError("Network error while estimating meal.");
    } finally {
      setEstimating(false);
    }
  };

  const logEstimatedMeal = () => {
    if (!estimateResult) return;
    onAddFood({
      id: generateId(),
      name: estimateResult.title,
      meal,
      calories: estimateResult.calories,
      protein: estimateResult.protein,
      carbs: estimateResult.carbs,
      fat: estimateResult.fat,
      timestamp: formatTimeNow(),
    });
    setAiPrompt("");
    setEstimateResult(null);
  };

  const stopLiveCamera = async () => {
    const inst = liveScannerRef.current;
    liveScannerRef.current = null;
    setCameraActive(false);
    if (inst) {
      try {
        await inst.stop();
      } catch {
        // ignore if already stopped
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
      if (liveScannerRef.current) {
        liveScannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    if (logTab !== "photo" || scanSubMode !== "barcode") {
      void stopLiveCamera();
    }
  }, [logTab, scanSubMode]);

  const lookupBarcode = async (code: string) => {
    const clean = code.trim();
    if (!/^\d{8,14}$/.test(clean)) {
      setScanError("Please enter or scan a valid 8–14 digit barcode.");
      return;
    }
    setScanBusy(true);
    setScanError(null);
    setScannedResult(null);
    try {
      const res = await fetch(
        `/api/barcode-lookup?code=${encodeURIComponent(clean)}`
      );
      const data = await res.json();
      if (!res.ok || !data?.product) {
        setScanError(
          data?.error ||
            "Could not find that barcode. Try scanning the Nutrition Facts label with Label OCR."
        );
        return;
      }
      const p = data.product as BarcodeProductNutrition;
      setScannedResult({
        title: p.name,
        brand: p.brand,
        unitLabel: p.unitLabel,
        defaultGrams: p.defaultGrams,
        caloriesPer100g: p.caloriesPer100g,
        proteinPer100g: p.proteinPer100g,
        carbsPer100g: p.carbsPer100g,
        sugarPer100g: p.sugarPer100g,
        fatPer100g: p.fatPer100g,
        fiberPer100g: p.fiberPer100g,
        sodiumMgPer100g: p.sodiumMgPer100g,
        sourceLabel: `Barcode #${p.barcode}`,
      });
      setScannedTitle(p.brand ? `${p.name} · ${p.brand}` : p.name);
      setScannedGrams(String(p.defaultGrams || 100));
    } catch {
      setScanError("Network error looking up barcode. Please try again.");
    } finally {
      setScanBusy(false);
    }
  };

  const startLiveBarcodeCamera = async () => {
    setScanError(null);
    setScannedResult(null);
    setCameraActive(true);
    try {
      const { Html5Qrcode } = await loadHtml5Qrcode();
      // Allow React to mount #ironpulse-barcode-reader
      await new Promise((r) => setTimeout(r, 80));
      const scanner = new Html5Qrcode("ironpulse-barcode-reader");
      liveScannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 120 } },
        (decodedText: string) => {
          const clean = decodedText?.trim();
          if (clean && /^\d{8,14}$/.test(clean)) {
            setManualBarcode(clean);
            void stopLiveCamera();
            void lookupBarcode(clean);
          }
        },
        () => {
          // ignore per-frame decode misses
        }
      );
    } catch {
      await stopLiveCamera();
      setScanError(
        "Could not access camera. Allow camera permission in browser settings, or use 'Scan Barcode Photo' / manual entry."
      );
    }
  };

  const handleBarcodePhotoSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setScanBusy(true);
    setScanError(null);
    setScannedResult(null);
    try {
      const code = await detectBarcodeFromFile(file);
      if (!code) {
        setScanError(
          "No barcode detected in that photo. Try getting closer with good lighting, or type the barcode digits below."
        );
        return;
      }
      setManualBarcode(code);
      await lookupBarcode(code);
    } catch {
      setScanError(
        "Could not read a barcode from that photo. Try Live Camera or typing the digits."
      );
    } finally {
      setScanBusy(false);
    }
  };

  const handleOcrFileSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setScanBusy(true);
    setOcrProgress(0);
    setScanError(null);
    setScannedResult(null);
    setShowRawOcr(false);

    try {
      const parsed = await runOnDeviceLabelOcr(file, (pct) =>
        setOcrProgress(pct)
      );
      if (parsed.matchedFieldsCount === 0) {
        setScanError(
          "Could not read nutrition numbers from that image. Make sure the Nutrition Facts table is well-lit, flat, and in focus."
        );
        return;
      }
      setScannedResult({
        title: "Scanned Nutrition Label",
        unitLabel: parsed.unitLabel,
        defaultGrams: parsed.defaultGrams,
        caloriesPer100g: parsed.caloriesPer100g,
        proteinPer100g: parsed.proteinPer100g,
        carbsPer100g: parsed.carbsPer100g,
        sugarPer100g: parsed.sugarPer100g,
        fatPer100g: parsed.fatPer100g,
        fiberPer100g: parsed.fiberPer100g,
        sodiumMgPer100g: parsed.sodiumMgPer100g,
        sourceLabel: "On-Device Label OCR",
        rawOcrText: parsed.rawText,
      });
      setScannedTitle("Scanned Food Item");
      setScannedGrams(String(parsed.defaultGrams || 100));
    } catch {
      setScanError(
        "On-device OCR failed on this photo. Please try a clearer image."
      );
    } finally {
      setScanBusy(false);
      setOcrProgress(null);
    }
  };

  const activeScannedGrams = Math.max(0, Number(scannedGrams) || 0);
  const scannedScale = activeScannedGrams / 100;
  const scaledScannedNutrition = scannedResult
    ? {
        calories: Math.round(scannedResult.caloriesPer100g * scannedScale),
        protein: Math.round(scannedResult.proteinPer100g * scannedScale),
        carbs: Math.round(scannedResult.carbsPer100g * scannedScale),
        sugar: Math.round(scannedResult.sugarPer100g * scannedScale * 10) / 10,
        fat: Math.round(scannedResult.fatPer100g * scannedScale),
        fiber: Math.round(scannedResult.fiberPer100g * scannedScale * 10) / 10,
        sodiumMg: Math.round(scannedResult.sodiumMgPer100g * scannedScale),
      }
    : null;

  const logScannedItem = () => {
    if (!scannedResult || !scaledScannedNutrition) return;
    const g = Math.max(
      1,
      Math.round(activeScannedGrams || scannedResult.defaultGrams)
    );
    const labelName = scannedTitle.trim() || scannedResult.title;
    onAddFood({
      id: generateId(),
      name: `${labelName} (${g}${scannedResult.unitLabel})`,
      meal,
      calories: scaledScannedNutrition.calories,
      protein: scaledScannedNutrition.protein,
      carbs: scaledScannedNutrition.carbs,
      fat: scaledScannedNutrition.fat,
      sugar: scaledScannedNutrition.sugar,
      fiber: scaledScannedNutrition.fiber,
      sodiumMg: scaledScannedNutrition.sodiumMg,
      grams: g,
      timestamp: formatTimeNow(),
    });
    setScannedResult(null);
    setManualBarcode("");
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    const calNum = Math.max(0, Number(calories) || 0);
    if (!trimmed || calNum <= 0) return;

    onAddFood({
      id: generateId(),
      name: trimmed,
      meal,
      calories: calNum,
      protein: Math.max(0, Number(protein) || 0),
      carbs: Math.max(0, Number(carbs) || 0),
      fat: Math.max(0, Number(fat) || 0),
      timestamp: formatTimeNow(),
    });

    setName("");
    setCalories("");
    setProtein("");
    setCarbs("");
    setFat("");
  };

  return (
    <div className="space-y-6">
      {/* Calorie & Macro Summary Hero */}
      <div className="glass-card relative overflow-hidden rounded-3xl p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-orange-500/[0.09] to-transparent"
        />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-500/15 text-orange-400 ring-1 ring-orange-500/25">
                <Flame className="h-3.5 w-3.5" />
              </span>
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-orange-300">
                Daily Nutrition
              </span>
            </div>
            <div className="tabular-nums mt-3 flex items-baseline gap-2">
              <span className="text-4xl font-extrabold tracking-tight text-white">
                {hasEntries ? totalCalories.toLocaleString() : "—"}
              </span>
              <span className="text-sm font-medium text-zinc-400">
                {goals.calories !== null
                  ? `/ ${goals.calories.toLocaleString()} kcal`
                  : hasEntries
                  ? "kcal logged"
                  : "No meals logged yet"}
              </span>
            </div>
          </div>

          <div className="text-right">
            {remaining !== null ? (
              <>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  {remaining >= 0 ? "Remaining Budget" : "Over Daily Target"}
                </p>
                <p
                  className={`tabular-nums mt-0.5 text-2xl font-extrabold ${
                    remaining >= 0 ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {Math.abs(remaining).toLocaleString()} kcal
                </p>
              </>
            ) : (
              <button
                type="button"
                onClick={onNavigateToGoals}
                className="inline-flex items-center gap-1.5 rounded-xl border border-orange-500/30 bg-orange-500/15 px-3.5 py-2 text-xs font-bold text-orange-300 transition hover:bg-orange-500/25"
              >
                <Target className="h-3.5 w-3.5" />
                Set Calorie Goal
              </button>
            )}
          </div>
        </div>

        <div className="relative mt-5 h-2.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
          {goals.calories !== null && hasEntries && (
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                remaining !== null && remaining < 0
                  ? "bg-gradient-to-r from-orange-500 to-rose-500 shadow-[0_0_14px_rgba(244,63,94,0.5)]"
                  : "bg-gradient-to-r from-amber-400 to-orange-500 shadow-[0_0_14px_rgba(249,115,22,0.45)]"
              }`}
              style={{ width: `${pct}%` }}
            />
          )}
        </div>

        <div className="relative mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            {
              label: "Protein",
              val: totalProtein,
              goal: goals.protein,
              bar: "bg-gradient-to-r from-emerald-400 to-teal-400",
            },
            {
              label: "Carbs",
              val: totalCarbs,
              goal: goals.carbs,
              bar: "bg-gradient-to-r from-amber-400 to-orange-400",
            },
            {
              label: "Fat",
              val: totalFat,
              goal: goals.fat,
              bar: "bg-gradient-to-r from-rose-400 to-pink-500",
            },
          ].map((macro) => (
            <div
              key={macro.label}
              className="rounded-2xl border border-white/[0.06] bg-black/35 p-3.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-zinc-400">{macro.label}</span>
                <span className="tabular-nums font-bold text-white">
                  {hasEntries ? `${macro.val}g` : "—"}
                  {macro.goal !== null && (
                    <span className="font-normal text-zinc-500">
                      {" "}
                      / {macro.goal}g
                    </span>
                  )}
                </span>
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                {macro.goal && macro.goal > 0 && hasEntries ? (
                  <div
                    className={`h-full rounded-full ${macro.bar} transition-all duration-500`}
                    style={{
                      width: `${Math.min(100, (macro.val / macro.goal) * 100)}%`,
                    }}
                  />
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Smart Food Logger + Quick Presets */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="glass-card min-w-0 space-y-4 rounded-3xl p-4 sm:p-6 lg:col-span-7">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            {/* Mode Switcher */}
            <div className="grid w-full grid-cols-4 rounded-xl border border-white/[0.08] bg-black/40 p-1 text-xs sm:flex sm:w-auto">
              <button
                type="button"
                onClick={() => setLogTab("search")}
                className={`inline-flex items-center justify-center gap-1 rounded-lg px-1.5 py-2 font-semibold transition sm:gap-1.5 sm:px-3 sm:py-1.5 ${
                  logTab === "search"
                    ? "bg-white/[0.1] text-white shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Search className="h-3.5 w-3.5 shrink-0 text-orange-400" />
                <span className="truncate">Search</span>
              </button>
              <button
                type="button"
                onClick={() => setLogTab("photo")}
                className={`inline-flex items-center justify-center gap-1 rounded-lg px-1.5 py-2 font-semibold transition sm:gap-1.5 sm:px-3 sm:py-1.5 ${
                  logTab === "photo"
                    ? "bg-white/[0.1] text-white shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <ScanBarcode className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                <span className="truncate">Scan</span>
              </button>
              <button
                type="button"
                onClick={() => setLogTab("ai")}
                className={`inline-flex items-center justify-center gap-1 rounded-lg px-1.5 py-2 font-semibold transition sm:gap-1.5 sm:px-3 sm:py-1.5 ${
                  logTab === "ai"
                    ? "bg-white/[0.1] text-white shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Wand2 className="h-3.5 w-3.5 shrink-0 text-violet-400" />
                <span className="truncate">AI Text</span>
              </button>
              <button
                type="button"
                onClick={() => setLogTab("manual")}
                className={`inline-flex items-center justify-center gap-1 rounded-lg px-1.5 py-2 font-semibold transition sm:gap-1.5 sm:px-3 sm:py-1.5 ${
                  logTab === "manual"
                    ? "bg-white/[0.1] text-white shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Utensils className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span className="truncate">Custom</span>
              </button>
            </div>

            {/* Target Meal Selector */}
            <select
              value={meal}
              onChange={(e) => setMeal(e.target.value as MealCategory)}
              aria-label="Meal category"
              className="w-full rounded-xl border border-white/[0.08] bg-black/45 px-3 py-2 text-xs font-semibold text-zinc-200 outline-none focus:border-orange-500 sm:w-auto sm:py-1.5"
            >
              {MEAL_CATEGORIES.map((m) => (
                <option key={m} value={m} className="bg-zinc-900">
                  Log to: {m}
                </option>
              ))}
            </select>
          </div>

          {/* TAB 1: GLOBAL & INDIAN FOOD SEARCH */}
          {logTab === "search" && (
            <div className="space-y-3">
              <form onSubmit={handleSearch} className="relative flex gap-2">
                <div className="relative min-w-0 flex-1">
                  <input
                    type="text"
                    inputMode="search"
                    value={searchQuery}
                    onFocus={(e) => {
                      setShowFoodDropdown(true);
                      const el = e.currentTarget;
                      window.setTimeout(() => {
                        el.scrollIntoView({ behavior: "smooth", block: "start" });
                      }, 140);
                    }}
                    onBlur={() =>
                      window.setTimeout(() => setShowFoodDropdown(false), 180)
                    }
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setShowFoodDropdown(true);
                    }}
                    placeholder="Search foods (e.g. chicken, roti, paneer, oats)..."
                    className="scroll-mt-20 w-full rounded-xl border border-white/[0.08] bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-orange-500"
                  />
                  {showFoodDropdown &&
                    searchQuery.trim().length > 0 &&
                    searchResults.length > 0 && (
                      <div className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-44 overflow-y-auto rounded-2xl border border-white/10 bg-[#0d0d13]/95 p-1.5 shadow-2xl backdrop-blur-xl sm:max-h-56">
                        <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                          Recommended Foods (tap to select)
                        </p>
                        {searchResults.slice(0, 6).map((item) => (
                          <button
                            key={`ac-${item.id}`}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setSearchQuery(item.name);
                              setShowFoodDropdown(false);
                            }}
                            className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition hover:bg-orange-500/15"
                          >
                            <span className="truncate font-semibold text-zinc-100">
                              {item.name}
                              {item.brand ? ` · ${item.brand}` : ""}
                            </span>
                            <span className="shrink-0 text-[10px] font-semibold text-orange-300 tabular-nums">
                              {item.calories} kcal
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                </div>
                <button
                  type="submit"
                  disabled={searching}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2.5 text-xs font-bold text-zinc-950 shadow-md shadow-orange-500/20 transition hover:brightness-105 disabled:opacity-60"
                >
                  {searching ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                  Search
                </button>
              </form>

              {searchError && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                  <span>{searchError}</span>
                </div>
              )}

              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <span className="shrink-0">Portion:</span>
                <div className="flex flex-1 gap-1.5 sm:flex-initial">
                  {[0.5, 1, 1.5, 2].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setServingMultiplier(m)}
                      className={`tabular-nums flex-1 rounded-lg py-1.5 font-semibold transition sm:flex-none sm:px-2.5 sm:py-1 ${
                        servingMultiplier === m
                          ? "bg-orange-500/20 text-orange-300 ring-1 ring-orange-500/40"
                          : "bg-black/40 text-zinc-400 hover:text-white"
                      }`}
                    >
                      {m}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {searchResults.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-white/[0.08] bg-black/20 py-7 text-center text-xs text-zinc-500">
                    Search thousands of foods (Open Food Facts + Indian &amp; gym
                    staples) to log macros in one click.
                  </p>
                ) : (
                  searchResults.map((item) => {
                    const cals = Math.round(item.calories * servingMultiplier);
                    const p = Math.round(item.protein * servingMultiplier);
                    const c = Math.round(item.carbs * servingMultiplier);
                    const f = Math.round(item.fat * servingMultiplier);

                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-black/35 px-3.5 py-2.5 transition hover:border-white/[0.12]"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-white">
                            {item.name}
                            {item.brand && (
                              <span className="ml-1.5 font-normal text-zinc-400">
                                · {item.brand}
                              </span>
                            )}
                          </p>
                          <p className="tabular-nums text-[11px] text-zinc-500">
                            {item.servingLabel} ({servingMultiplier}x) · P {p}g · C{" "}
                            {c}g · F {f}g
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => logSearchItem(item)}
                          className="tabular-nums inline-flex shrink-0 items-center gap-1 rounded-xl border border-orange-500/25 bg-orange-500/15 px-3 py-1.5 text-xs font-bold text-orange-300 transition hover:bg-orange-500 hover:text-zinc-950"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          {cals} kcal
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 2: FREE BARCODE SCANNER + ON-DEVICE LABEL OCR */}
          {logTab === "photo" && (
            <div className="space-y-3">
              {/* Sub-mode switcher: Barcode vs Label OCR */}
              <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/[0.08] bg-black/40 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setScanSubMode("barcode");
                    setScanError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                    scanSubMode === "barcode"
                      ? "bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-500/40"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <ScanBarcode className="h-3.5 w-3.5" />
                  Barcode Scanner
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setScanSubMode("ocr");
                    setScanError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                    scanSubMode === "ocr"
                      ? "bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/40"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  Label OCR (Free)
                </button>
              </div>

              {scanSubMode === "barcode" ? (
                <div className="space-y-2.5">
                  <input
                    ref={barcodePhotoRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleBarcodePhotoSelected}
                    className="hidden"
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={scanBusy}
                      onClick={() =>
                        cameraActive
                          ? void stopLiveCamera()
                          : void startLiveBarcodeCamera()
                      }
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                        cameraActive
                          ? "border border-rose-500/40 bg-rose-500/20 text-rose-200"
                          : "bg-gradient-to-r from-cyan-400 to-teal-400 text-zinc-950 shadow-md shadow-cyan-500/20 hover:brightness-105"
                      }`}
                    >
                      {cameraActive ? (
                        <>
                          <X className="h-4 w-4" />
                          Stop Camera
                        </>
                      ) : (
                        <>
                          <Camera className="h-4 w-4" />
                          Live Camera
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={scanBusy}
                      onClick={() => barcodePhotoRef.current?.click()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-white/10 disabled:opacity-60"
                    >
                      <Upload className="h-4 w-4 text-cyan-400" />
                      Barcode Photo
                    </button>
                  </div>

                  {cameraActive && (
                    <div className="overflow-hidden rounded-2xl border border-cyan-500/30 bg-black">
                      <div
                        id="ironpulse-barcode-reader"
                        className="w-full"
                      />
                      <p className="py-1.5 text-center text-[11px] text-cyan-300">
                        Point your camera at the product barcode...
                      </p>
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void lookupBarcode(manualBarcode);
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      inputMode="numeric"
                      value={manualBarcode}
                      onChange={(e) => setManualBarcode(e.target.value)}
                      placeholder="Or type barcode digits (e.g. 5449000000996)"
                      className="min-w-0 flex-1 rounded-xl border border-white/[0.08] bg-black/40 px-3.5 py-2 text-xs text-white outline-none transition focus:border-cyan-500"
                    />
                    <button
                      type="submit"
                      disabled={scanBusy}
                      className="shrink-0 rounded-xl border border-cyan-500/35 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 disabled:opacity-50"
                    >
                      Lookup
                    </button>
                  </form>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <input
                    ref={ocrCameraRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleOcrFileSelected}
                    className="hidden"
                  />
                  <input
                    ref={ocrGalleryRef}
                    type="file"
                    accept="image/*"
                    onChange={handleOcrFileSelected}
                    className="hidden"
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={scanBusy}
                      onClick={() => ocrCameraRef.current?.click()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-3 py-2.5 text-xs font-bold text-zinc-950 shadow-md shadow-emerald-500/20 transition hover:brightness-105 disabled:opacity-60"
                    >
                      <Camera className="h-4 w-4" />
                      Take Label Photo
                    </button>
                    <button
                      type="button"
                      disabled={scanBusy}
                      onClick={() => ocrGalleryRef.current?.click()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-white/10 disabled:opacity-60"
                    >
                      <Upload className="h-4 w-4 text-emerald-400" />
                      Upload Label
                    </button>
                  </div>
                </div>
              )}

              {scanBusy && (
                <div className="space-y-2 rounded-2xl border border-cyan-500/25 bg-cyan-500/10 p-4 text-center text-xs font-semibold text-cyan-200">
                  <div className="flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                    <span>
                      {ocrProgress !== null
                        ? `Reading nutrition label on-device... ${ocrProgress}%`
                        : "Looking up product nutrition..."}
                    </span>
                  </div>
                  {ocrProgress !== null && (
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/40">
                      <div
                        className="h-full rounded-full bg-emerald-400 transition-all"
                        style={{ width: `${ocrProgress}%` }}
                      />
                    </div>
                  )}
                </div>
              )}

              {scanError && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                  <span>{scanError}</span>
                </div>
              )}

              {scannedResult && scaledScannedNutrition && (
                <div className="space-y-3 rounded-2xl border border-cyan-500/25 bg-cyan-500/[0.07] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-cyan-300">
                      {scannedResult.sourceLabel}
                    </span>
                    {scannedResult.rawOcrText && (
                      <button
                        type="button"
                        onClick={() => setShowRawOcr((v) => !v)}
                        className="text-[11px] font-medium text-zinc-400 underline hover:text-white"
                      >
                        {showRawOcr ? "Hide OCR Text" : "View OCR Text"}
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    value={scannedTitle}
                    onChange={(e) => setScannedTitle(e.target.value)}
                    placeholder="Food / product name"
                    className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm font-bold text-white outline-none focus:border-cyan-400"
                  />

                  {showRawOcr && scannedResult.rawOcrText && (
                    <pre className="max-h-28 overflow-y-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-black/50 p-2.5 text-[10px] text-zinc-400">
                      {scannedResult.rawOcrText}
                    </pre>
                  )}

                  {/* Live Grams / ml Input */}
                  <div className="rounded-xl border border-white/[0.08] bg-black/40 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-zinc-300">
                        Exact Weight ({scannedResult.unitLabel}):
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          inputMode="decimal"
                          min={1}
                          value={scannedGrams}
                          onChange={(e) => setScannedGrams(e.target.value)}
                          className="w-24 rounded-lg border border-cyan-500/40 bg-zinc-950 px-2.5 py-1 text-right text-sm font-bold text-white outline-none focus:border-cyan-400 tabular-nums"
                        />
                        <span className="text-xs font-semibold text-zinc-400">
                          {scannedResult.unitLabel}
                        </span>
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {[100, 150, 200, 300, 500].map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setScannedGrams(String(g))}
                          className={`rounded-lg px-2 py-1 text-[11px] font-semibold tabular-nums transition ${
                            Number(scannedGrams) === g
                              ? "bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/50"
                              : "bg-white/[0.05] text-zinc-400 hover:text-white"
                          }`}
                        >
                          {g}
                          {scannedResult.unitLabel}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Live Scaled Nutrition Grid */}
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    <div className="rounded-xl bg-black/40 p-2 text-center">
                      <p className="text-[10px] text-zinc-400">Calories</p>
                      <p className="text-sm font-extrabold text-orange-300 tabular-nums">
                        {scaledScannedNutrition.calories}
                      </p>
                    </div>
                    <div className="rounded-xl bg-black/40 p-2 text-center">
                      <p className="text-[10px] text-zinc-400">Protein</p>
                      <p className="text-sm font-extrabold text-emerald-300 tabular-nums">
                        {scaledScannedNutrition.protein}g
                      </p>
                    </div>
                    <div className="rounded-xl bg-black/40 p-2 text-center">
                      <p className="text-[10px] text-zinc-400">Carbs</p>
                      <p className="text-sm font-extrabold text-amber-300 tabular-nums">
                        {scaledScannedNutrition.carbs}g
                      </p>
                    </div>
                    <div className="rounded-xl bg-black/40 p-2 text-center">
                      <p className="text-[10px] text-zinc-400">Sugar</p>
                      <p className="text-sm font-extrabold text-pink-300 tabular-nums">
                        {scaledScannedNutrition.sugar}g
                      </p>
                    </div>
                    <div className="rounded-xl bg-black/40 p-2 text-center">
                      <p className="text-[10px] text-zinc-400">Fat</p>
                      <p className="text-sm font-extrabold text-rose-300 tabular-nums">
                        {scaledScannedNutrition.fat}g
                      </p>
                    </div>
                    <div className="rounded-xl bg-black/40 p-2 text-center">
                      <p className="text-[10px] text-zinc-400">Fiber</p>
                      <p className="text-sm font-extrabold text-teal-300 tabular-nums">
                        {scaledScannedNutrition.fiber}g
                      </p>
                    </div>
                    <div className="col-span-3 rounded-xl bg-black/40 p-2 text-center sm:col-span-2">
                      <p className="text-[10px] text-zinc-400">Sodium</p>
                      <p className="text-sm font-extrabold text-sky-300 tabular-nums">
                        {scaledScannedNutrition.sodiumMg} mg
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={logScannedItem}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-400 py-2.5 text-xs font-bold text-zinc-950 shadow-md shadow-cyan-500/20 transition hover:brightness-105"
                  >
                    <Plus className="h-4 w-4" />
                    Add to {meal} ({scaledScannedNutrition.calories} kcal)
                  </button>
                </div>
              )}

              {!scannedResult && !scanBusy && !cameraActive && (
                <p className="rounded-2xl border border-dashed border-white/[0.08] bg-black/20 px-3 py-5 text-center text-xs text-zinc-500">
                  {scanSubMode === "barcode"
                    ? "100% free barcode lookup via Open Food Facts (Coke, chips, protein bars, snacks) + live grams/ml calculator."
                    : "100% free on-device OCR (runs privately in your browser) — snap any Nutrition Facts label to extract calories, sugar & macros."}
                </p>
              )}
            </div>
          )}

          {/* TAB 3: AI MEAL ESTIMATOR */}
          {logTab === "ai" && (
            <div className="space-y-3">
              <form onSubmit={handleEstimateMeal} className="space-y-2.5">
                <textarea
                  rows={2}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Describe your meal in plain English (e.g. '2 rotis, 1 bowl dal tadka, 150g grilled chicken breast and 1 banana')..."
                  className="w-full resize-none rounded-xl border border-white/[0.08] bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-violet-500"
                />
                <button
                  type="submit"
                  disabled={estimating}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 py-2.5 text-xs font-bold text-white shadow-md shadow-violet-500/25 transition hover:brightness-110 disabled:opacity-60"
                >
                  {estimating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Wand2 className="h-4 w-4" />
                  )}
                  Estimate Calories &amp; Macros
                </button>
              </form>

              {estimateError && (
                <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {estimateError}
                </p>
              )}

              {estimateResult && (
                <div className="space-y-3 rounded-2xl border border-violet-500/30 bg-black/45 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-white">
                        {estimateResult.title}
                      </p>
                      <p className="tabular-nums text-[11px] text-zinc-400">
                        Total: {estimateResult.calories} kcal · P{" "}
                        {estimateResult.protein}g · C {estimateResult.carbs}g · F{" "}
                        {estimateResult.fat}g
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={logEstimatedMeal}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Log to {meal}
                    </button>
                  </div>

                  {estimateResult.items.length > 0 && (
                    <ul className="divide-y divide-white/[0.06] border-t border-white/[0.06] pt-2 text-[11px] text-zinc-300">
                      {estimateResult.items.map((it, idx) => (
                        <li
                          key={`${it.name}-${idx}`}
                          className="flex items-center justify-between py-1.5"
                        >
                          <span>
                            {it.name}{" "}
                            <span className="text-zinc-500">({it.portion})</span>
                          </span>
                          <span className="tabular-nums font-semibold text-zinc-200">
                            {it.calories} kcal · P{it.protein}g
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: MANUAL CUSTOM FOOD FORM */}
          {logTab === "manual" && (
            <form onSubmit={handleManualSubmit} className="space-y-3">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Food name (e.g. Homemade Protein Smoothie)"
                className="w-full rounded-xl border border-white/[0.08] bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-orange-500"
              />

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                    Calories *
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    required
                    min={1}
                    value={calories}
                    onChange={(e) => setCalories(e.target.value)}
                    placeholder="kcal"
                    className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                    Protein (g)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={protein}
                    onChange={(e) => setProtein(e.target.value)}
                    placeholder="0"
                    className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                    Carbs (g)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={carbs}
                    onChange={(e) => setCarbs(e.target.value)}
                    placeholder="0"
                    className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                    Fat (g)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={fat}
                    onChange={(e) => setFat(e.target.value)}
                    placeholder="0"
                    className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-2.5 text-sm font-bold text-zinc-950 shadow-md shadow-orange-500/20 transition hover:brightness-105"
              >
                <Plus className="h-4 w-4" />
                Add to {meal}
              </button>
            </form>
          )}
        </div>

        {/* Quick Presets, Saved Meals & Copy Yesterday */}
        <div className="glass-card min-w-0 space-y-4 rounded-3xl p-4 sm:p-6 lg:col-span-5">
          {yesterdayEntries.length > 0 && (
            <div className="rounded-2xl border border-cyan-500/25 bg-cyan-500/[0.06] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-bold text-cyan-200">
                  <Copy className="h-3.5 w-3.5 text-cyan-400" />
                  Copy Yesterday&apos;s Meals
                </p>
                <button
                  type="button"
                  onClick={() => {
                    yesterdayEntries.forEach((entry) =>
                      onAddFood({
                        ...entry,
                        id: generateId(),
                        timestamp: formatTimeNow(),
                      })
                    );
                  }}
                  className="rounded-lg bg-cyan-400 px-2.5 py-1 text-[11px] font-bold text-zinc-950 transition hover:bg-cyan-300"
                >
                  Copy All ({yesterdayEntries.length})
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {MEAL_CATEGORIES.map((cat) => {
                  const catItems = yesterdayEntries.filter((f) => f.meal === cat);
                  if (catItems.length === 0) return null;
                  return (
                    <button
                      key={`yest-${cat}`}
                      type="button"
                      onClick={() => {
                        catItems.forEach((entry) =>
                          onAddFood({
                            ...entry,
                            id: generateId(),
                            timestamp: formatTimeNow(),
                          })
                        );
                      }}
                      className="rounded-lg border border-cyan-500/30 bg-black/35 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
                    >
                      + {cat} ({catItems.length})
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {savedMeals.length > 0 && (
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                <Bookmark className="h-4 w-4 text-sky-400" />
                Your Saved Meals
              </h3>
              <div className="mt-2.5 max-h-44 space-y-2 overflow-y-auto pr-1">
                {savedMeals.map((preset) => (
                  <div
                    key={preset.id}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-sky-500/25 bg-black/30 px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onAddFood({
                          id: generateId(),
                          name: preset.name,
                          meal: preset.meal,
                          calories: preset.calories,
                          protein: preset.protein,
                          carbs: preset.carbs,
                          fat: preset.fat,
                          timestamp: formatTimeNow(),
                        })
                      }
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-xs font-semibold text-zinc-100">
                        {preset.name}
                      </p>
                      <p className="tabular-nums text-[11px] text-zinc-500">
                        {preset.meal} · P {preset.protein}g · C {preset.carbs}g · F{" "}
                        {preset.fat}g · +{preset.calories}
                      </p>
                    </button>
                    {onDeleteFavoriteMeal && (
                      <button
                        type="button"
                        onClick={() => onDeleteFavoriteMeal(preset.id)}
                        aria-label={`Remove saved meal ${preset.name}`}
                        className="rounded-lg p-1 text-zinc-500 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-white">
              <Sparkles className="h-4 w-4 text-amber-400" />
              1-Click Fitness Meals
            </h3>
            <div className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
            {FOOD_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  onAddFood({
                    id: generateId(),
                    name: preset.name,
                    meal: preset.meal,
                    calories: preset.calories,
                    protein: preset.protein,
                    carbs: preset.carbs,
                    fat: preset.fat,
                    timestamp: formatTimeNow(),
                  })
                }
                className="flex w-full items-center justify-between rounded-2xl border border-white/[0.06] bg-black/30 px-3.5 py-2.5 text-left transition hover:border-orange-500/40 hover:bg-white/[0.04]"
              >
                <div>
                  <p className="text-xs font-semibold text-zinc-100">
                    {preset.name}
                  </p>
                  <p className="tabular-nums text-[11px] text-zinc-500">
                    {preset.meal} · P {preset.protein}g · C {preset.carbs}g · F{" "}
                    {preset.fat}g
                  </p>
                </div>
                <span className="tabular-nums ml-2 shrink-0 rounded-lg border border-orange-500/25 bg-orange-500/15 px-2.5 py-1 text-xs font-bold text-orange-300">
                  +{preset.calories}
                </span>
              </button>
            ))}
            </div>
          </div>
        </div>
      </div>

      {/* Meal Sections */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {MEAL_CATEGORIES.map((category) => {
          const items = foodEntries.filter((f) => f.meal === category);
          const mealCals = items.reduce((s, f) => s + f.calories, 0);

          return (
            <div key={category} className="glass-card rounded-3xl p-5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h4 className="text-sm font-bold text-white">{category}</h4>
                <span className="tabular-nums text-xs font-bold text-orange-400">
                  {items.length > 0 ? `${mealCals.toLocaleString()} kcal` : "—"}
                </span>
              </div>

              {items.length === 0 ? (
                <p className="py-6 text-center text-xs text-zinc-500">
                  No {category.toLowerCase()} logged yet.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-white/[0.05] bg-black/30 px-3 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-zinc-100">
                          {item.name}
                        </p>
                        <p className="tabular-nums text-[11px] text-zinc-500">
                          P {item.protein}g · C {item.carbs}g · F {item.fat}g ·{" "}
                          {item.timestamp}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="tabular-nums text-xs font-bold text-zinc-200">
                          {item.calories} kcal
                        </span>
                        {onSaveFavoriteMeal && (
                          <button
                            type="button"
                            onClick={() =>
                              onSaveFavoriteMeal({
                                id: `meal-${generateId()}`,
                                name: item.name,
                                meal: item.meal,
                                calories: item.calories,
                                protein: item.protein,
                                carbs: item.carbs,
                                fat: item.fat,
                              })
                            }
                            title="Save as favorite meal"
                            aria-label={`Save ${item.name} to favorites`}
                            className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-white/[0.06] hover:text-sky-400"
                          >
                            <Bookmark className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteFood(item.id)}
                          aria-label={`Delete ${item.name}`}
                          className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-white/[0.06] hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
