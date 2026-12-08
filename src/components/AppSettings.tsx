"use client";

import React, { useRef, useState } from "react";
import {
  Bell,
  BellOff,
  CheckCircle2,
  Cloud,
  Download,
  Loader2,
  LogOut,
  Mail,
  RefreshCw,
  RotateCcw,
  Scale,
  Settings,
  ShieldCheck,
  Upload,
  User,
} from "lucide-react";
import UserAvatar from "./UserAvatar";
import type {
  LengthUnit,
  ReminderPreferences,
  TrackerState,
  WeightUnit,
} from "@/types/tracker";
import {
  type NotificationStatus,
  getNotificationStatus,
  isIosBrowserNotStandalone,
  playGentleChime,
  requestAppNotificationPermission,
  sendAppNotification,
} from "@/lib/notifications";
import {
  type CloudAuthSession,
  type SyncStatus,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from "@/lib/firebase-cloud";
import WeightUnitToggle from "./WeightUnitToggle";
import LengthUnitToggle from "./LengthUnitToggle";
import PwaInstallButton from "./PwaInstallButton";
import { ConfirmModal } from "./ConfirmModal";

interface AppSettingsProps {
  state: TrackerState;
  selectedDate: string;
  session: CloudAuthSession | null;
  syncStatus: SyncStatus;
  lastSyncedAt: number | null;
  onAuthenticated: (session: CloudAuthSession) => Promise<void>;
  onSignOut: () => void;
  onManualSync: () => Promise<void>;
  onChangeWeightUnit: (unit: WeightUnit) => void;
  onChangeLengthUnit: (unit: LengthUnit) => void;
  onToggleReminders: (enabled: boolean) => void;
  onUpdateReminderPrefs?: (prefs: ReminderPreferences) => void;
  onClearWaterPlan: () => void;
  onImportState: (next: TrackerState) => void;
  onResetAll: () => void;
}

export default function AppSettings({
  state,
  selectedDate,
  session,
  syncStatus,
  lastSyncedAt,
  onAuthenticated,
  onSignOut,
  onManualSync,
  onChangeWeightUnit,
  onChangeLengthUnit,
  onToggleReminders,
  onUpdateReminderPrefs,
  onClearWaterPlan,
  onImportState,
  onResetAll,
}: AppSettingsProps) {
  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<TrackerState | null>(null);
  const [notifStatus, setNotifStatus] = useState<NotificationStatus>(() =>
    getNotificationStatus()
  );
  const reminderPrefs: ReminderPreferences = state.reminderPrefs ?? {
    workoutEnabled: false,
    workoutTime: "18:00",
    supplementsEnabled: false,
    soundEnabled: true,
  };
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleGoogle = async () => {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      const nextSession = await signInWithGoogle();
      await onAuthenticated(nextSession);
      setInfo("Signed in with Google and synced!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed");
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);

    try {
      if (mode === "reset") {
        await sendPasswordReset(email);
        setInfo("Password reset link sent! Check your email inbox.");
      } else if (mode === "signup") {
        const nextSession = await signUpWithEmail(email, password, displayName);
        await onAuthenticated(nextSession);
        setInfo("Account created and synced!");
      } else {
        const nextSession = await signInWithEmail(email, password);
        await onAuthenticated(nextSession);
        setInfo("Signed in and synced!");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ironpulse-backup-${selectedDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as TrackerState;
        if (
          parsed &&
          typeof parsed === "object" &&
          parsed.goals &&
          typeof parsed.goals === "object" &&
          parsed.days &&
          typeof parsed.days === "object"
        ) {
          setPendingImport(parsed);
        } else {
          setError("Invalid backup format: missing goals or days.");
        }
      } catch {
        setError("Invalid JSON backup file.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/[0.08] text-zinc-200 ring-1 ring-white/10">
          <Settings className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-white">
            App Settings &amp; Cloud Sync
          </h2>
          <p className="text-xs text-zinc-400">
            Manage cloud account, weight units, reminders, and data backups
          </p>
        </div>
      </div>

      {/* Cloud Sync & Account Card */}
      <div className="glass-card relative overflow-hidden rounded-3xl p-5 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-emerald-500/[0.08] to-transparent"
        />
        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/25">
              <Cloud className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                {session ? "Cloud Sync Account" : "Cross-Device Cloud Sync"}
              </h3>
              <p className="text-xs text-zinc-400">
                {session
                  ? "Connected to Firebase Cloud Firestore"
                  : "Sign in to sync workouts, meals, water & profile across devices"}
              </p>
            </div>
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          {info && (
            <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-300">
              {info}
            </div>
          )}

          {session ? (
            <div className="mt-5 space-y-4">
              <div className="rounded-2xl border border-white/[0.07] bg-black/35 p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <UserAvatar
                    photoUrl={session.photoUrl}
                    name={session.displayName || session.email}
                    sizeClass="h-10 w-10"
                    roundedClass="rounded-full"
                    fallbackClass="bg-emerald-500/20 text-emerald-300"
                  />
                  <div className="min-w-0 flex-1">
                    {session.displayName && (
                      <p className="truncate text-sm font-semibold text-white">
                        {session.displayName}
                      </p>
                    )}
                    <p className="truncate text-xs text-zinc-400">
                      {session.email}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {syncStatus === "syncing"
                      ? "Syncing..."
                      : syncStatus === "error"
                      ? "Offline (Saved locally)"
                      : "Synced"}
                  </span>
                </div>

                {lastSyncedAt && (
                  <p className="mt-3 text-[11px] text-zinc-500">
                    Last cloud sync:{" "}
                    {new Date(lastSyncedAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    })}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={syncStatus === "syncing"}
                  onClick={() => onManualSync()}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60 sm:flex-initial"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${
                      syncStatus === "syncing" ? "animate-spin" : ""
                    }`}
                  />
                  Sync Now
                </button>

                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>

              <p className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Protected by per-user Firebase Security Rules. Works offline too.
              </p>
            </div>
          ) : (
            <div className="mt-5 max-w-md space-y-4">
              {mode !== "reset" && (
                <>
                  <button
                    type="button"
                    onClick={handleGoogle}
                    disabled={busy}
                    className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl border border-zinc-700 bg-white py-2.5 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-100 disabled:opacity-60"
                  >
                    <svg viewBox="0 0 48 48" className="h-4 w-4" aria-hidden="true">
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"
                      />
                    </svg>
                    Continue with Google
                  </button>
                  <div className="flex items-center gap-3 text-[11px] text-zinc-500">
                    <span className="h-px flex-1 bg-zinc-800" />
                    <span>or use email</span>
                    <span className="h-px flex-1 bg-zinc-800" />
                  </div>
                </>
              )}

              <form onSubmit={handleSubmit} className="space-y-3">
                {mode !== "reset" && (
                  <div className="grid grid-cols-2 rounded-xl border border-white/[0.08] bg-black/40 p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setMode("signin");
                        setError(null);
                      }}
                      className={`rounded-lg py-1.5 font-semibold transition ${
                        mode === "signin"
                          ? "bg-white/[0.1] text-white"
                          : "text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("signup");
                        setError(null);
                      }}
                      className={`rounded-lg py-1.5 font-semibold transition ${
                        mode === "signup"
                          ? "bg-white/[0.1] text-white"
                          : "text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      Create Account
                    </button>
                  </div>
                )}

                {mode === "signup" && (
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="First name (optional)"
                      className="w-full rounded-xl border border-white/[0.08] bg-black/40 py-2 pl-9 pr-3.5 text-sm text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                )}

                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-white/[0.08] bg-black/40 py-2 pl-9 pr-3.5 text-sm text-white outline-none focus:border-emerald-500"
                  />
                </div>

                {mode !== "reset" && (
                  <div>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password (min 6 characters)"
                      className="w-full rounded-xl border border-white/[0.08] bg-black/40 px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500"
                    />
                    {mode === "signin" && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode("reset");
                          setError(null);
                        }}
                        className="mt-1.5 text-[11px] text-emerald-400 hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60"
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  {mode === "signup"
                    ? "Create Account & Sync"
                    : mode === "reset"
                    ? "Send Reset Email"
                    : "Sign In & Sync"}
                </button>

                {mode === "reset" && (
                  <button
                    type="button"
                    onClick={() => setMode("signin")}
                    className="w-full text-center text-xs text-zinc-400 hover:text-white"
                  >
                    Back to Sign In
                  </button>
                )}
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Preferences: Units, Reminders & App Install */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="glass-card rounded-3xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
                <Scale className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-white">Units</h3>
                <p className="text-xs text-zinc-400">
                  Weight (kg/lb) &amp; Height/Tape (cm/in)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <WeightUnitToggle
                unit={state.goals.weightUnit}
                onChange={onChangeWeightUnit}
              />
              <LengthUnitToggle
                unit={state.goals.lengthUnit ?? "cm"}
                onChange={onChangeLengthUnit}
              />
            </div>
          </div>
        </div>

        <div className="glass-card space-y-3.5 rounded-3xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
                {notifStatus === "granted" ? (
                  <Bell className="h-4 w-4" />
                ) : (
                  <BellOff className="h-4 w-4" />
                )}
              </span>
              <div>
                <h3 className="text-sm font-bold text-white">
                  Notifications &amp; Reminders
                </h3>
                <p className="text-xs text-zinc-400">
                  Status:{" "}
                  <span
                    className={
                      notifStatus === "granted"
                        ? "font-semibold text-emerald-300"
                        : notifStatus === "denied"
                        ? "font-semibold text-rose-300"
                        : "font-semibold text-amber-300"
                    }
                  >
                    {notifStatus === "granted"
                      ? "Allowed"
                      : notifStatus === "denied"
                      ? "Blocked in Browser"
                      : notifStatus === "unsupported"
                      ? "Unavailable"
                      : "Not Enabled"}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {notifStatus !== "granted" && notifStatus !== "unsupported" && (
                <button
                  type="button"
                  onClick={async () => {
                    const next = await requestAppNotificationPermission();
                    setNotifStatus(next);
                    if (next === "granted") {
                      playGentleChime(true);
                      await sendAppNotification({
                        title: "IronPulse Notifications Enabled",
                        body: "You'll receive hydration, workout, supplement, and rest timer alerts.",
                        tag: "ironpulse-test",
                      });
                    }
                  }}
                  className="rounded-xl bg-cyan-500 px-3 py-1.5 text-xs font-bold text-zinc-950 transition hover:bg-cyan-400"
                >
                  Enable Alerts
                </button>
              )}
              {notifStatus === "granted" && (
                <button
                  type="button"
                  onClick={async () => {
                    playGentleChime(true);
                    const ok = await sendAppNotification({
                      title: "IronPulse Test Notification",
                      body: "Notifications & chimes are working on this device!",
                      tag: "ironpulse-test",
                    });
                    setInfo(
                      ok
                        ? "Test notification sent!"
                        : "Could not send browser notification — check OS notification settings."
                    );
                    window.setTimeout(() => setInfo(null), 3000);
                  }}
                  className="rounded-xl border border-cyan-500/35 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
                >
                  Send Test
                </button>
              )}
            </div>
          </div>

          {isIosBrowserNotStandalone() && (
            <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
              On iPhone, install IronPulse to your Home Screen from Safari (Share → Add to Home Screen) to enable push/lock-screen notifications.
            </p>
          )}

          <div className="space-y-2 border-t border-white/[0.06] pt-3 text-xs">
            {state.waterPlan?.slots?.length ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-zinc-300">
                  Hydration schedule ({state.waterPlan.slots.length} slots)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onToggleReminders(!state.waterPlan?.remindersEnabled)
                    }
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                      state.waterPlan.remindersEnabled
                        ? "border-cyan-500/35 bg-cyan-500/15 text-cyan-300"
                        : "border-white/10 bg-white/[0.04] text-zinc-400"
                    }`}
                  >
                    {state.waterPlan.remindersEnabled ? "On" : "Off"}
                  </button>
                  <button
                    type="button"
                    onClick={onClearWaterPlan}
                    className="rounded-lg border border-rose-500/25 bg-rose-500/10 px-2 py-1 text-[11px] font-semibold text-rose-300"
                  >
                    Clear
                  </button>
                </div>
              </div>
            ) : null}

            {onUpdateReminderPrefs && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-zinc-300">Daily Workout Reminder</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={reminderPrefs.workoutTime}
                      onChange={(e) =>
                        onUpdateReminderPrefs({
                          ...reminderPrefs,
                          workoutTime: e.target.value,
                        })
                      }
                      className="rounded-lg border border-white/10 bg-black/50 px-2 py-1 text-[11px] text-white outline-none [color-scheme:dark]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateReminderPrefs({
                          ...reminderPrefs,
                          workoutEnabled: !reminderPrefs.workoutEnabled,
                        })
                      }
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                        reminderPrefs.workoutEnabled
                          ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                          : "border-white/10 bg-white/[0.04] text-zinc-400"
                      }`}
                    >
                      {reminderPrefs.workoutEnabled ? "On" : "Off"}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-zinc-300">Supplement Timing Reminders</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateReminderPrefs({
                        ...reminderPrefs,
                        supplementsEnabled: !reminderPrefs.supplementsEnabled,
                      })
                    }
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                      reminderPrefs.supplementsEnabled
                        ? "border-teal-500/35 bg-teal-500/15 text-teal-300"
                        : "border-white/10 bg-white/[0.04] text-zinc-400"
                    }`}
                  >
                    {reminderPrefs.supplementsEnabled ? "On" : "Off"}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-zinc-300">Chime &amp; Vibration</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateReminderPrefs({
                        ...reminderPrefs,
                        soundEnabled: !reminderPrefs.soundEnabled,
                      })
                    }
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                      reminderPrefs.soundEnabled
                        ? "border-violet-500/35 bg-violet-500/15 text-violet-300"
                        : "border-white/10 bg-white/[0.04] text-zinc-400"
                    }`}
                  >
                    {reminderPrefs.soundEnabled ? "On" : "Off"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Install PWA & Data Backup */}
      <div className="glass-card space-y-4 rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
          <div>
            <h3 className="text-sm font-bold text-white">
              Install App &amp; Data Backup
            </h3>
            <p className="text-xs text-zinc-400">
              Install IronPulse on your device or export/restore your JSON data
            </p>
          </div>
          <PwaInstallButton />
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/[0.1]"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/[0.1]"
          >
            <Upload className="h-3.5 w-3.5" />
            Import JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImport}
            className="hidden"
          />

          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear All Data &amp; Targets
          </button>
        </div>
      </div>

      <ConfirmModal
        open={pendingImport !== null}
        title="Restore JSON Backup?"
        description="Importing this backup will overwrite your current workouts, meals, water logs, splits, and goals. Continue?"
        confirmLabel="Restore Backup"
        danger={false}
        onConfirm={() => {
          if (pendingImport) {
            onImportState(pendingImport);
            setInfo("Backup restored successfully!");
            window.setTimeout(() => setInfo(null), 2600);
          }
          setPendingImport(null);
        }}
        onCancel={() => setPendingImport(null)}
      />
    </div>
  );
}
