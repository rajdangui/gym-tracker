"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  Calculator,
  Check,
  Dumbbell,
  Flame,
  Globe,
  PlayCircle,
  Scale,
  ShieldCheck,
  User,
} from "lucide-react";
import type {
  ActivityLevel,
  BiologicalSex,
  ClimateType,
  FitnessGoalType,
  LengthUnit,
  TrackerState,
  UserGoals,
  UserProfile,
  UserRegion,
  WeightUnit,
} from "@/types/tracker";
import {
  ACTIVITY_MULTIPLIERS,
  CLIMATE_PROFILES,
  REGION_PROFILES,
  calculateBMI,
  calculateMifflinStJeor,
  calculateNavyBodyFat,
  calculateOneRepMax,
} from "@/lib/calculators";
import { EMPTY_PROFILE } from "@/lib/storage";
import {
  cmToFeetInches,
  feetInchesToCm,
  fromCm,
  fromKg,
  parseHeightToCm,
  toCm,
} from "@/lib/units";
import WeightUnitToggle from "./WeightUnitToggle";
import LengthUnitToggle from "./LengthUnitToggle";
import FormGuideModal from "./FormGuideModal";
import UserAvatar from "./UserAvatar";

interface ProfileCalculatorsProps {
  state: TrackerState;
  photoUrl?: string | null;
  currentBodyWeight?: number | null;
  onSaveBodyWeight: (weight: number | null) => void;
  onChangeWeightUnit: (unit: WeightUnit) => void;
  onChangeLengthUnit: (unit: LengthUnit) => void;
  onUpdateGoals: (goals: UserGoals) => void;
  onUpdateProfile: (profile: UserProfile) => void;
}

type CalcTab = "bodyfat" | "tdee" | "bmi" | "onerm";

export default function ProfileCalculators({
  state,
  photoUrl,
  currentBodyWeight,
  onSaveBodyWeight,
  onChangeWeightUnit,
  onChangeLengthUnit,
  onUpdateGoals,
  onUpdateProfile,
}: ProfileCalculatorsProps) {
  const profile = state.profile ?? EMPTY_PROFILE;
  const { goals } = state;
  const lengthUnit: LengthUnit = goals.lengthUnit ?? "cm";

  const [notice, setNotice] = useState<string | null>(null);
  const [calcTab, setCalcTab] = useState<CalcTab>("bodyfat");

  // Profile form state
  const [name, setName] = useState(profile.name ?? "");
  const [age, setAge] = useState(profile.age !== null ? String(profile.age) : "");
  const [sex, setSex] = useState<BiologicalSex | "">(profile.sex ?? "");
  const [heightInput, setHeightInput] = useState(
    profile.heightCm !== null ? String(Math.round(profile.heightCm * 10) / 10) : ""
  );
  const initialFtIn =
    profile.heightCm !== null ? cmToFeetInches(profile.heightCm) : null;
  const [heightFeetInput, setHeightFeetInput] = useState(
    initialFtIn ? String(initialFtIn.feet) : ""
  );
  const [heightInchesInput, setHeightInchesInput] = useState(
    initialFtIn ? String(initialFtIn.inches) : ""
  );
  const [activityLevel, setActivityLevel] = useState<ActivityLevel | "">(
    profile.activityLevel ?? ""
  );
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoalType | "">(
    profile.fitnessGoal ?? ""
  );
  const [region, setRegion] = useState<UserRegion | "">(profile.region ?? "");
  const [climate, setClimate] = useState<ClimateType | "">(profile.climate ?? "");
  const [weightInput, setWeightInput] = useState(
    typeof currentBodyWeight === "number" && currentBodyWeight > 0
      ? String(currentBodyWeight)
      : ""
  );
  const [targetWeight, setTargetWeight] = useState(
    goals.targetWeight !== null ? String(goals.targetWeight) : ""
  );
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(goals.weightUnit);

  // Body Fat inputs (displayed in lengthUnit, converted to cm for U.S. Navy equation)
  const [neckInput, setNeckInput] = useState(
    profile.neckCm !== null ? String(fromCm(profile.neckCm, lengthUnit)) : ""
  );
  const [waistInput, setWaistInput] = useState(
    profile.waistCm !== null ? String(fromCm(profile.waistCm, lengthUnit)) : ""
  );
  const [hipInput, setHipInput] = useState(
    profile.hipCm !== null ? String(fromCm(profile.hipCm, lengthUnit)) : ""
  );

  // 1RM inputs
  const [liftWeight, setLiftWeight] = useState("");
  const [liftReps, setLiftReps] = useState("");
  const [showMeasureGuide, setShowMeasureGuide] = useState(false);

  useEffect(() => {
    setWeightInput(
      typeof currentBodyWeight === "number" && currentBodyWeight > 0
        ? String(currentBodyWeight)
        : ""
    );
  }, [currentBodyWeight]);

  useEffect(() => {
    setTargetWeight(
      goals.targetWeight !== null ? String(goals.targetWeight) : ""
    );
    setWeightUnit(goals.weightUnit);
  }, [goals.targetWeight, goals.weightUnit]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const parsedNum = (v: string): number | null => {
    const n = Number(v.trim());
    return v.trim() && !Number.isNaN(n) && n > 0 ? n : null;
  };

  const resolveHeightCm = (): number | null => {
    if (lengthUnit === "in") {
      const ft = Number(heightFeetInput.trim());
      const inc = Number(heightInchesInput.trim() || "0");
      if (
        heightFeetInput.trim() &&
        !Number.isNaN(ft) &&
        ft > 0 &&
        !Number.isNaN(inc) &&
        inc >= 0
      ) {
        return feetInchesToCm(ft, inc);
      }
      return null;
    }
    return parseHeightToCm(heightInput);
  };

  const handleSwitchLengthUnit = (nextUnit: LengthUnit) => {
    if (nextUnit === lengthUnit) return;
    const convertInput = (raw: string) => {
      const n = parsedNum(raw);
      if (n === null) return "";
      const cm = toCm(n, lengthUnit);
      return String(fromCm(cm, nextUnit));
    };

    const currentHeightCm = resolveHeightCm();
    if (currentHeightCm !== null) {
      if (nextUnit === "in") {
        const { feet, inches } = cmToFeetInches(currentHeightCm);
        setHeightFeetInput(String(feet));
        setHeightInchesInput(String(inches));
      } else {
        setHeightInput(String(Math.round(currentHeightCm * 10) / 10));
      }
    } else {
      setHeightInput("");
      setHeightFeetInput("");
      setHeightInchesInput("");
    }

    setNeckInput(convertInput(neckInput));
    setWaistInput(convertInput(waistInput));
    setHipInput(convertInput(hipInput));
    onChangeLengthUnit(nextUnit);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const hCm = resolveHeightCm();
    const nVal = parsedNum(neckInput);
    const wVal = parsedNum(waistInput);
    const hpVal = parsedNum(hipInput);
    const nextProfile: UserProfile = {
      name: name.trim() || null,
      age: parsedNum(age),
      sex: sex || null,
      heightCm: hCm !== null ? Math.round(hCm * 10) / 10 : null,
      activityLevel: activityLevel || null,
      fitnessGoal: fitnessGoal || null,
      neckCm: nVal !== null ? Math.round(toCm(nVal, lengthUnit) * 10) / 10 : null,
      waistCm: wVal !== null ? Math.round(toCm(wVal, lengthUnit) * 10) / 10 : null,
      hipCm: hpVal !== null ? Math.round(toCm(hpVal, lengthUnit) * 10) / 10 : null,
      region: region || null,
      climate: climate || null,
    };
    onUpdateProfile(nextProfile);

    const w = parsedNum(weightInput);
    onSaveBodyWeight(w !== null ? Math.round(w * 10) / 10 : null);

    onUpdateGoals({
      ...goals,
      targetWeight: parsedNum(targetWeight),
      weightUnit,
    });

    showNotice("Profile & body stats saved!");
  };

  // Convert weight to kg & lengths to cm for clinical formulas
  const rawWeight = parsedNum(weightInput);
  const weightKg =
    rawWeight !== null
      ? weightUnit === "lb"
        ? rawWeight * 0.45359237
        : rawWeight
      : null;

  const heightCmVal = resolveHeightCm();
  const rawNeck = parsedNum(neckInput);
  const neckCmVal = rawNeck !== null ? toCm(rawNeck, lengthUnit) : null;
  const rawWaist = parsedNum(waistInput);
  const waistCmVal = rawWaist !== null ? toCm(rawWaist, lengthUnit) : null;
  const rawHip = parsedNum(hipInput);
  const hipCmVal = rawHip !== null ? toCm(rawHip, lengthUnit) : null;

  const navyResult =
    sex && heightCmVal && neckCmVal && waistCmVal
      ? calculateNavyBodyFat({
          sex,
          heightCm: heightCmVal,
          neckCm: neckCmVal,
          waistCm: waistCmVal,
          hipCm: hipCmVal ?? undefined,
          weightKg: weightKg ?? undefined,
        })
      : null;

  const tdeeResult =
    sex && weightKg && heightCmVal && parsedNum(age) && activityLevel
      ? calculateMifflinStJeor({
          sex,
          weightKg,
          heightCm: heightCmVal,
          age: parsedNum(age)!,
          activityLevel,
          goal: fitnessGoal || "maintain",
        })
      : null;

  const bmiResult =
    weightKg && heightCmVal
      ? calculateBMI(weightKg, heightCmVal, region || null)
      : null;

  const oneRmResult =
    parsedNum(liftWeight) && parsedNum(liftReps)
      ? calculateOneRepMax(parsedNum(liftWeight)!, parsedNum(liftReps)!)
      : null;

  const handleApplyTdeeToGoals = () => {
    if (!tdeeResult) return;
    onUpdateGoals({
      ...goals,
      calories: tdeeResult.targetCalories,
      protein: tdeeResult.proteinG,
      carbs: tdeeResult.carbsG,
      fat: tdeeResult.fatG,
      waterMl: tdeeResult.waterMl,
    });
    showNotice("Applied recommended calories, macros & water to your daily goals!");
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-xs font-semibold text-emerald-300 shadow-lg shadow-emerald-500/10">
          {notice}
        </div>
      )}

      {/* User Profile Form */}
      <form
        onSubmit={handleSaveProfile}
        className="glass-card relative overflow-hidden rounded-3xl p-5 sm:p-6"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-emerald-500/[0.07] to-transparent"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <UserAvatar
              photoUrl={photoUrl}
              name={profile.name}
              sizeClass="h-10 w-10"
              roundedClass="rounded-xl"
              fallbackClass="bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/25"
              iconClass="h-5 w-5"
            />
            <div>
              <h2 className="text-base font-bold text-white">User Profile</h2>
              <p className="text-xs text-zinc-400">
                Your personal stats power the certified calculators below
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <WeightUnitToggle
              unit={goals.weightUnit}
              onChange={onChangeWeightUnit}
              compact
            />
            <LengthUnitToggle
              unit={lengthUnit}
              onChange={handleSwitchLengthUnit}
            />
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-2 text-xs font-bold text-zinc-950 shadow-md shadow-emerald-500/20 transition hover:brightness-105"
            >
              Save Profile
            </button>
          </div>
        </div>

        <div className="relative mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
              Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-xl border border-white/[0.08] bg-black/40 px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
              Biological Sex
            </label>
            <select
              value={sex}
              onChange={(e) => setSex(e.target.value as BiologicalSex | "")}
              className="w-full rounded-xl border border-white/[0.08] bg-black/40 px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500"
            >
              <option value="" className="bg-zinc-900">
                Select...
              </option>
              <option value="male" className="bg-zinc-900">
                Male
              </option>
              <option value="female" className="bg-zinc-900">
                Female
              </option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
              Age (years)
            </label>
            <input
              type="number"
              inputMode="numeric"
              min={10}
              max={120}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder="e.g. 25"
              className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="block text-[11px] font-medium text-zinc-400">
                Height ({lengthUnit === "cm" ? "cm" : "ft / in"})
              </label>
              {heightCmVal !== null && (
                <span className="tabular-nums text-[10px] font-medium text-zinc-500">
                  {lengthUnit === "cm"
                    ? (() => {
                        const f = cmToFeetInches(heightCmVal);
                        return `= ${f.feet}'${f.inches}"`;
                      })()
                    : `= ${Math.round(heightCmVal * 10) / 10} cm`}
                </span>
              )}
            </div>
            {lengthUnit === "cm" ? (
              <input
                type="text"
                inputMode="decimal"
                value={heightInput}
                onChange={(e) => setHeightInput(e.target.value)}
                placeholder="e.g. 175 or 5'10"
                className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500"
              />
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <div className="relative">
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={8}
                    value={heightFeetInput}
                    onChange={(e) => setHeightFeetInput(e.target.value)}
                    placeholder="5"
                    aria-label="Height feet"
                    className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 pr-8 text-sm text-white outline-none focus:border-emerald-500"
                  />
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-zinc-500">
                    ft
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    min={0}
                    max={11.9}
                    value={heightInchesInput}
                    onChange={(e) => setHeightInchesInput(e.target.value)}
                    placeholder="10"
                    aria-label="Height inches"
                    className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 pr-8 text-sm text-white outline-none focus:border-emerald-500"
                  />
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-zinc-500">
                    in
                  </span>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
              Current Weight ({weightUnit})
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              min={20}
              max={350}
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              placeholder={`e.g. 75 ${weightUnit}`}
              className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3.5 py-2 text-sm text-white outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
              Target Weight ({weightUnit})
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="0.5"
              min={20}
              max={350}
              value={targetWeight}
              onChange={(e) => setTargetWeight(e.target.value)}
              placeholder={`e.g. 72 ${weightUnit}`}
              className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3.5 py-2 text-sm text-white outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
              Activity Level
            </label>
            <select
              value={activityLevel}
              onChange={(e) =>
                setActivityLevel(e.target.value as ActivityLevel | "")
              }
              className="w-full rounded-xl border border-white/[0.08] bg-black/40 px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500"
            >
              <option value="" className="bg-zinc-900">
                Select...
              </option>
              {Object.entries(ACTIVITY_MULTIPLIERS).map(([key, info]) => (
                <option key={key} value={key} className="bg-zinc-900">
                  {info.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
              Primary Goal &amp; Unit
            </label>
            <div className="flex gap-2">
              <select
                value={fitnessGoal}
                onChange={(e) =>
                  setFitnessGoal(e.target.value as FitnessGoalType | "")
                }
                className="min-w-0 flex-1 rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
              >
                <option value="" className="bg-zinc-900">
                  Goal...
                </option>
                <option value="lose" className="bg-zinc-900">
                  Fat Loss
                </option>
                <option value="maintain" className="bg-zinc-900">
                  Maintain
                </option>
                <option value="gain" className="bg-zinc-900">
                  Muscle Gain
                </option>
              </select>
              <select
                value={goals.weightUnit}
                onChange={(e) =>
                  onChangeWeightUnit(e.target.value as WeightUnit)
                }
                className="rounded-xl border border-white/[0.08] bg-black/40 px-2.5 py-2 text-sm text-white outline-none focus:border-emerald-500"
              >
                <option value="kg" className="bg-zinc-900">
                  kg
                </option>
                <option value="lb" className="bg-zinc-900">
                  lb
                </option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
              Location / Region
            </label>
            <select
              value={region}
              onChange={(e) => {
                const next = e.target.value as UserRegion | "";
                setRegion(next);
                if (next && !climate) {
                  setClimate(REGION_PROFILES[next].defaultClimate);
                }
              }}
              className="w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
            >
              <option value="" className="bg-zinc-900">
                Select region...
              </option>
              {(Object.keys(REGION_PROFILES) as UserRegion[]).map((key) => (
                <option key={key} value={key} className="bg-zinc-900">
                  {REGION_PROFILES[key].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">
              Local Weather / Climate
            </label>
            <select
              value={climate}
              onChange={(e) => setClimate(e.target.value as ClimateType | "")}
              className="w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
            >
              <option value="" className="bg-zinc-900">
                Select climate...
              </option>
              {(Object.keys(CLIMATE_PROFILES) as ClimateType[]).map((key) => (
                <option key={key} value={key} className="bg-zinc-900">
                  {CLIMATE_PROFILES[key].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {(region || climate) && (
          <div className="relative mt-4 rounded-2xl border border-sky-500/20 bg-sky-500/[0.06] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                <Globe className="h-4 w-4 shrink-0" />
                <span>
                  Regional Genetics, Climate &amp; Lifestyle Profile
                </span>
              </div>
              {region && (
                <span className="rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-sky-200">
                  {REGION_PROFILES[region].bmiStandard}
                </span>
              )}
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-2.5 text-xs text-zinc-300 sm:grid-cols-3">
              {region && (
                <>
                  <div className="rounded-xl bg-black/35 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      Genetics &amp; Body Comp
                    </p>
                    <p className="mt-1 leading-relaxed text-zinc-300">
                      {REGION_PROFILES[region].geneticsNote}
                    </p>
                  </div>
                  <div className="rounded-xl bg-black/35 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      Diet &amp; Micronutrients
                    </p>
                    <p className="mt-1 leading-relaxed text-zinc-300">
                      {REGION_PROFILES[region].nutritionNote}
                    </p>
                  </div>
                </>
              )}
              <div className="rounded-xl bg-black/35 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                  Weather &amp; QOL
                </p>
                <p className="mt-1 leading-relaxed text-zinc-300">
                  {climate
                    ? CLIMATE_PROFILES[climate].tip
                    : region
                    ? REGION_PROFILES[region].qolNote
                    : ""}
                </p>
                {region && climate && (
                  <p className="mt-1.5 text-[11px] text-zinc-400">
                    {REGION_PROFILES[region].qolNote}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </form>

      {/* Certified Fitness Calculators */}
      <div className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400 ring-1 ring-cyan-500/25">
              <Calculator className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-base font-bold text-white">
                Certified Fitness Calculators
              </h3>
              <p className="flex items-center gap-1 text-[11px] text-zinc-400">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Peer-reviewed clinical equations (U.S. Navy, Mifflin-St Jeor, WHO,
                Epley/Brzycki)
              </p>
            </div>
          </div>

          <div className="grid w-full grid-cols-4 rounded-xl border border-white/[0.08] bg-black/40 p-1 text-[11px] sm:flex sm:w-auto sm:text-xs">
            {(
              [
                { id: "bodyfat", label: "Body Fat" },
                { id: "tdee", label: "TDEE" },
                { id: "bmi", label: "BMI" },
                { id: "onerm", label: "1RM" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setCalcTab(t.id)}
                className={`truncate rounded-lg px-1.5 py-1.5 font-semibold transition sm:px-3 ${
                  calcTab === t.id
                    ? "bg-white/[0.1] text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* 1. U.S. NAVY BODY FAT % CALCULATOR */}
        {calcTab === "bodyfat" && (
          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-zinc-400">
                  <strong>U.S. Navy Circumference Method</strong> (Hodgdon &amp;
                  Beckett, 1984).
                </p>
                <button
                  type="button"
                  onClick={() => setShowMeasureGuide(true)}
                  className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 transition hover:bg-rose-500/20"
                >
                  <PlayCircle className="h-3 w-3" />
                  How to Measure
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] text-zinc-400">
                    Neck ({lengthUnit})
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    value={neckInput}
                    onChange={(e) => setNeckInput(e.target.value)}
                    placeholder={lengthUnit === "cm" ? "e.g. 38" : "e.g. 15"}
                    className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-zinc-400">
                    Waist ({lengthUnit})
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    value={waistInput}
                    onChange={(e) => setWaistInput(e.target.value)}
                    placeholder={lengthUnit === "cm" ? "e.g. 82" : "e.g. 32.3"}
                    className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-cyan-500"
                  />
                </div>
                {sex === "female" && (
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-400">
                      Hip ({lengthUnit})
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      value={hipInput}
                      onChange={(e) => setHipInput(e.target.value)}
                      placeholder={lengthUnit === "cm" ? "e.g. 96" : "e.g. 37.8"}
                      className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-cyan-500"
                    />
                  </div>
                )}
              </div>
              {(!sex || !heightCmVal) && (
                <p className="text-[11px] text-amber-300">
                  Select Biological Sex and Height in your User Profile above to
                  compute Body Fat %.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-white/[0.07] bg-black/35 p-4 lg:col-span-6">
              {navyResult ? (
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                        Estimated Body Fat
                      </p>
                      <p className="tabular-nums text-3xl font-extrabold text-cyan-400">
                        {navyResult.bodyFatPct}%
                      </p>
                    </div>
                    <span className="rounded-full border border-cyan-500/30 bg-cyan-500/15 px-3 py-1 text-xs font-bold text-cyan-300">
                      {navyResult.category} (ACE)
                    </span>
                  </div>
                  {navyResult.fatMassKg !== null &&
                    navyResult.leanMassKg !== null && (
                      <div className="grid grid-cols-2 gap-2.5 border-t border-white/[0.06] pt-3 text-xs">
                        <div>
                          <span className="text-zinc-500">Lean Body Mass</span>
                          <p className="tabular-nums font-bold text-emerald-400">
                            {fromKg(navyResult.leanMassKg, goals.weightUnit)}{" "}
                            {goals.weightUnit}
                          </p>
                        </div>
                        <div>
                          <span className="text-zinc-500">Fat Mass</span>
                          <p className="tabular-nums font-bold text-zinc-200">
                            {fromKg(navyResult.fatMassKg, goals.weightUnit)}{" "}
                            {goals.weightUnit}
                          </p>
                        </div>
                      </div>
                    )}
                </div>
              ) : (
                <div className="flex h-full items-center justify-center py-6 text-center text-xs text-zinc-500">
                  Enter your sex, height, neck, and waist measurements to see your
                  certified U.S. Navy Body Fat %.
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. MIFFLIN-ST JEOR BMR & TDEE CALCULATOR */}
        {calcTab === "tdee" && (
          <div className="mt-5">
            {tdeeResult ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-2xl border border-white/[0.06] bg-black/35 p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                      BMR (Resting)
                    </p>
                    <p className="tabular-nums mt-1 text-xl font-extrabold text-white">
                      {tdeeResult.bmr.toLocaleString()} kcal
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/[0.06] bg-black/35 p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                      TDEE (Maintenance)
                    </p>
                    <p className="tabular-nums mt-1 text-xl font-extrabold text-cyan-400">
                      {tdeeResult.tdee.toLocaleString()} kcal
                    </p>
                  </div>
                  <div className="rounded-2xl border border-orange-500/25 bg-orange-500/10 p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-orange-300">
                      Recommended Target
                    </p>
                    <p className="tabular-nums mt-1 text-xl font-extrabold text-orange-300">
                      {tdeeResult.targetCalories.toLocaleString()} kcal
                    </p>
                  </div>
                  <div className="rounded-2xl border border-cyan-500/25 bg-cyan-500/10 p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                      Recommended Water
                    </p>
                    <p className="tabular-nums mt-1 text-xl font-extrabold text-cyan-300">
                      {(tdeeResult.waterMl / 1000).toFixed(1)} L
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-black/35 p-4">
                  <div className="tabular-nums text-xs text-zinc-300">
                    <span className="font-semibold text-white">
                      Suggested Macros:
                    </span>{" "}
                    Protein {tdeeResult.proteinG}g · Carbs {tdeeResult.carbsG}g ·
                    Fat {tdeeResult.fatG}g
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyTdeeToGoals}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Apply to My Daily Goals
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-white/10 bg-black/25 p-6 text-center text-xs text-zinc-400">
                <Flame className="mx-auto mb-2 h-5 w-5 text-orange-400" />
                Fill in <strong>Sex, Age, Height, Weight &amp; Activity Level</strong>{" "}
                in your User Profile above to calculate your Mifflin-St Jeor BMR
                &amp; TDEE.
              </div>
            )}
          </div>
        )}

        {/* 3. WHO BMI & HEALTHY WEIGHT */}
        {calcTab === "bmi" && (
          <div className="mt-5">
            {bmiResult ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/[0.06] bg-black/35 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Your BMI ({bmiResult.standardLabel})
                  </p>
                  <p className="tabular-nums mt-1 text-3xl font-extrabold text-white">
                    {bmiResult.bmi}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/[0.06] bg-black/35 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Classification
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-emerald-400">
                    {bmiResult.category}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/[0.06] bg-black/35 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Healthy Weight Range
                  </p>
                  <p className="tabular-nums mt-1 text-xl font-extrabold text-violet-300">
                    {fromKg(bmiResult.healthyMinKg, goals.weightUnit)} –{" "}
                    {fromKg(bmiResult.healthyMaxKg, goals.weightUnit)}{" "}
                    {goals.weightUnit}
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-white/10 bg-black/25 p-6 text-center text-xs text-zinc-400">
                <Scale className="mx-auto mb-2 h-5 w-5 text-violet-400" />
                Enter your <strong>Height &amp; Weight</strong> in the User Profile
                above to compute your WHO BMI and healthy weight range.
              </div>
            )}
          </div>
        )}

        {/* 4. 1-REP MAX (1RM) CALCULATOR */}
        {calcTab === "onerm" && (
          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">
                  Weight Lifted ({weightUnit})
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  value={liftWeight}
                  onChange={(e) => setLiftWeight(e.target.value)}
                  placeholder="e.g. 80"
                  className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">
                  Reps Completed (1–30)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={30}
                  value={liftReps}
                  onChange={(e) => setLiftReps(e.target.value)}
                  placeholder="e.g. 6"
                  className="tabular-nums w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {oneRmResult ? (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3 sm:p-3.5">
                    <p className="text-[10px] font-semibold uppercase text-emerald-300">
                      Est. 1RM
                    </p>
                    <p className="tabular-nums mt-0.5 truncate text-lg font-extrabold text-white sm:text-2xl">
                      {oneRmResult.average} {weightUnit}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/[0.06] bg-black/35 p-3.5">
                    <p className="text-[10px] font-semibold uppercase text-zinc-500">
                      Epley
                    </p>
                    <p className="tabular-nums mt-0.5 text-lg font-bold text-zinc-200">
                      {oneRmResult.epley} {weightUnit}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/[0.06] bg-black/35 p-3.5">
                    <p className="text-[10px] font-semibold uppercase text-zinc-500">
                      Brzycki
                    </p>
                    <p className="tabular-nums mt-0.5 text-lg font-bold text-zinc-200">
                      {oneRmResult.brzycki} {weightUnit}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {oneRmResult.percentages.map((p) => (
                    <div
                      key={p.pct}
                      className="rounded-xl border border-white/[0.06] bg-black/35 px-2.5 py-2 text-center"
                    >
                      <p className="tabular-nums text-[10px] font-semibold text-zinc-500">
                        {p.pct}% 1RM
                      </p>
                      <p className="tabular-nums text-xs font-bold text-zinc-100">
                        {p.weight} {weightUnit}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-white/10 bg-black/25 p-5 text-center text-xs text-zinc-400">
                <Dumbbell className="mx-auto mb-2 h-5 w-5 text-emerald-400" />
                Enter any weight and reps (1–30) to calculate your Epley &amp;
                Brzycki 1-Rep Max and training percentages.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Quick Activity Reference */}
      <div className="glass-card rounded-3xl p-4 sm:p-5">
        <p className="flex items-center gap-2 text-xs font-bold text-zinc-300">
          <Activity className="h-3.5 w-3.5 text-emerald-400" />
          Activity Level Guide
        </p>
        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-5">
          {Object.entries(ACTIVITY_MULTIPLIERS).map(([key, item]) => (
            <div
              key={key}
              className={`rounded-xl border px-3 py-2 text-[11px] ${
                activityLevel === key
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                  : "border-white/[0.05] bg-black/25 text-zinc-400"
              }`}
            >
              <p className="font-bold text-zinc-200">{item.label}</p>
              <p>{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
      <FormGuideModal
        topic={showMeasureGuide ? "How to Measure Body Fat (U.S. Navy Method)" : null}
        customSearchQuery="how to measure neck waist hip for navy body fat percentage"
        customCues={[
          "Stand relaxed—do not suck in your stomach or flex your neck.",
          "Neck: measure just below the larynx (Adam's apple), tape sloping slightly downward in front.",
          "Waist (Men): measure horizontally right at navel (belly button) level.",
          "Waist & Hip (Women): waist at the narrowest point; hip at the widest point around glutes.",
        ]}
        onClose={() => setShowMeasureGuide(false)}
      />
    </div>
  );
}
