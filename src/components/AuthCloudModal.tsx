"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Cloud,
  Loader2,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import {
  type CloudAuthSession,
  type SyncStatus,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from "@/lib/firebase-cloud";
import UserAvatar from "./UserAvatar";

interface AuthCloudModalProps {
  open: boolean;
  onClose: () => void;
  session: CloudAuthSession | null;
  syncStatus: SyncStatus;
  lastSyncedAt: number | null;
  onAuthenticated: (session: CloudAuthSession) => Promise<void>;
  onSignOut: () => void;
  onManualSync: () => Promise<void>;
}

export default function AuthCloudModal({
  open,
  onClose,
  session,
  syncStatus,
  lastSyncedAt,
  onAuthenticated,
  onSignOut,
  onManualSync,
}: AuthCloudModalProps) {
  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (!open) return null;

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
        onClose();
      } else {
        const nextSession = await signInWithEmail(email, password);
        await onAuthenticated(nextSession);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      const nextSession = await signInWithGoogle();
      await onAuthenticated(nextSession);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="safe-bottom relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl sm:rounded-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-900 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <Cloud className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">
              {session ? "Cloud Sync Account" : "Cross-Device Cloud Sync"}
            </h2>
            <p className="text-xs text-zinc-400">
              {session
                ? "Connected to Firebase Cloud Firestore"
                : "Sign in to sync workouts, meals & water across devices"}
            </p>
          </div>
        </div>

        {session ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
              <div className="flex items-center gap-3">
                <UserAvatar
                  photoUrl={session.photoUrl}
                  name={session.displayName || session.email}
                  sizeClass="h-9 w-9"
                  roundedClass="rounded-full"
                  fallbackClass="bg-emerald-500/20 text-emerald-300"
                />
                <div className="min-w-0 flex-1">
                  {session.displayName && (
                    <p className="truncate text-sm font-semibold text-white">
                      {session.displayName}
                    </p>
                  )}
                  <p className="truncate text-xs text-zinc-400">{session.email}</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  {syncStatus === "syncing" ? "Syncing..." : "Synced"}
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

            <div className="flex gap-2.5">
              <button
                type="button"
                disabled={syncStatus === "syncing"}
                onClick={() => onManualSync()}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60"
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
                onClick={() => {
                  onSignOut();
                  onClose();
                }}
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
          <div className="mt-5 space-y-4">
          {mode !== "reset" && (
            <>
              <button
                type="button"
                onClick={handleGoogle}
                disabled={busy}
                className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl border border-zinc-700 bg-white py-2.5 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-100 disabled:opacity-60"
              >
                <svg viewBox="0 0 48 48" className="h-4 w-4" aria-hidden="true">
                  <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z" />
                  <path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z" />
                  <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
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
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode !== "reset" && (
              <div className="grid grid-cols-2 rounded-xl border border-zinc-800 bg-zinc-900 p-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setError(null);
                  }}
                  className={`rounded-lg py-1.5 font-semibold transition ${
                    mode === "signin"
                      ? "bg-zinc-800 text-white"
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
                      ? "bg-zinc-800 text-white"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  Create Account
                </button>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-300">
                {error}
              </div>
            )}

            {info && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-300">
                {info}
              </div>
            )}

            {mode === "signup" && (
              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                  First Name (optional)
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Raj"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2 pl-9 pr-3.5 text-sm text-white outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2 pl-9 pr-3.5 text-sm text-white outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {mode !== "reset" && (
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] font-medium text-zinc-400">
                    Password
                  </label>
                  {mode === "signin" && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode("reset");
                        setError(null);
                      }}
                      className="text-[11px] text-emerald-400 hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60"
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
  );
}
