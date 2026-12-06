import type { DayLog, TrackerState } from "@/types/tracker";
import { EMPTY_GOALS, EMPTY_PROFILE, hasAnyTrackerData } from "./storage";

const AUTH_STORAGE_KEY = "ironpulse_firebase_auth_v1";

const FIREBASE_API_KEY = process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "";
const FIREBASE_PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "";

export interface CloudAuthSession {
  uid: string;
  email: string;
  displayName?: string;
  photoUrl?: string;
  idToken: string;
  refreshToken: string;
  expiresAtMs: number;
}

function safePhotoUrl(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("https://")) return undefined;
  return trimmed.slice(0, 1000);
}

export type SyncStatus = "offline-guest" | "syncing" | "synced" | "error";

export function isFirebaseConfigured(): boolean {
  return Boolean(FIREBASE_API_KEY && FIREBASE_PROJECT_ID);
}

function formatFirebaseAuthError(code: string): string {
  if (code.includes("EMAIL_EXISTS")) {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (
    code.includes("INVALID_LOGIN_CREDENTIALS") ||
    code.includes("INVALID_PASSWORD") ||
    code.includes("EMAIL_NOT_FOUND")
  ) {
    return "Incorrect email or password.";
  }
  if (code.includes("WEAK_PASSWORD")) {
    return "Password must be at least 6 characters.";
  }
  if (code.includes("INVALID_EMAIL")) {
    return "Please enter a valid email address.";
  }
  if (code.includes("TOO_MANY_ATTEMPTS_TRY_LATER")) {
    return "Too many attempts. Please wait a minute and try again.";
  }
  return code || "Authentication failed. Please try again.";
}

export function loadSavedSession(): CloudAuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CloudAuthSession;
    if (!parsed.uid || !parsed.refreshToken) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveSession(session: CloudAuthSession): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
}

export function signOutCloud(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName?: string
): Promise<CloudAuthSession> {
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase is not configured in environment variables.");
  }

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${FIREBASE_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: email.trim(),
        password,
        returnSecureToken: true,
      }),
    }
  );

  const data = await res.json();
  if (!res.ok) {
    throw new Error(formatFirebaseAuthError(data?.error?.message ?? ""));
  }

  let finalName = displayName?.trim() || undefined;
  if (finalName && data.idToken) {
    try {
      await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:update?key=${FIREBASE_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            idToken: data.idToken,
            displayName: finalName,
            returnSecureToken: false,
          }),
        }
      );
    } catch {
      // Optional display name update
    }
  }

  const session: CloudAuthSession = {
    uid: data.localId,
    email: data.email,
    displayName: finalName,
    idToken: data.idToken,
    refreshToken: data.refreshToken,
    expiresAtMs: Date.now() + Number(data.expiresIn || 3600) * 1000,
  };
  saveSession(session);
  return session;
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<CloudAuthSession> {
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase is not configured in environment variables.");
  }

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: email.trim(),
        password,
        returnSecureToken: true,
      }),
    }
  );

  const data = await res.json();
  if (!res.ok) {
    throw new Error(formatFirebaseAuthError(data?.error?.message ?? ""));
  }

  const session: CloudAuthSession = {
    uid: data.localId,
    email: data.email,
    displayName: data.displayName || undefined,
    photoUrl: safePhotoUrl(data.profilePicture || data.photoUrl),
    idToken: data.idToken,
    refreshToken: data.refreshToken,
    expiresAtMs: Date.now() + Number(data.expiresIn || 3600) * 1000,
  };
  saveSession(session);
  return session;
}

const FIREBASE_AUTH_DOMAIN = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "";
const FIREBASE_APP_ID = process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "";
const FIREBASE_JS_CDN = "https://www.gstatic.com/firebasejs/11.0.2/";

function formatGoogleError(code: string): string {
  if (code.includes("popup-closed-by-user") || code.includes("cancelled-popup-request")) {
    return "Google sign-in was cancelled.";
  }
  if (code.includes("popup-blocked")) {
    return "Your browser blocked the Google sign-in popup. Allow popups and try again.";
  }
  if (code.includes("unauthorized-domain")) {
    return "This domain isn't authorized for Google sign-in yet. Add it under Firebase Console → Authentication → Settings → Authorized domains.";
  }
  if (code.includes("operation-not-allowed")) {
    return "Google sign-in isn't enabled in Firebase Authentication yet.";
  }
  return "Google sign-in failed. Please try again.";
}

// Loads the Firebase Web SDK from Google's CDN at click time (no npm dependency).
export async function signInWithGoogle(): Promise<CloudAuthSession> {
  if (!isFirebaseConfigured() || !FIREBASE_AUTH_DOMAIN) {
    throw new Error("Firebase is not configured in environment variables.");
  }

  try {
    const appUrl = `${FIREBASE_JS_CDN}firebase-app.js`;
    const authUrl = `${FIREBASE_JS_CDN}firebase-auth.js`;
    /* eslint-disable @typescript-eslint/no-explicit-any */
    const appMod: any = await import(/* webpackIgnore: true */ appUrl);
    const authMod: any = await import(/* webpackIgnore: true */ authUrl);
    /* eslint-enable @typescript-eslint/no-explicit-any */

    const app = appMod.getApps().length
      ? appMod.getApp()
      : appMod.initializeApp({
          apiKey: FIREBASE_API_KEY,
          authDomain: FIREBASE_AUTH_DOMAIN,
          projectId: FIREBASE_PROJECT_ID,
          appId: FIREBASE_APP_ID,
        });
    const auth = authMod.getAuth(app);
    const provider = new authMod.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });

    const result = await authMod.signInWithPopup(auth, provider);
    const user = result.user;
    const idToken: string = await user.getIdToken();

    const session: CloudAuthSession = {
      uid: user.uid,
      email: user.email || "",
      displayName: user.displayName || undefined,
      photoUrl: safePhotoUrl(user.photoURL),
      idToken,
      refreshToken: user.refreshToken,
      expiresAtMs: Date.now() + 3500 * 1000,
    };
    saveSession(session);
    return session;
  } catch (err) {
    const code =
      (err as { code?: string; message?: string })?.code ||
      (err as { message?: string })?.message ||
      "";
    throw new Error(formatGoogleError(String(code)));
  }
}

export async function sendPasswordReset(email: string): Promise<void> {
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase is not configured.");
  }
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${FIREBASE_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requestType: "PASSWORD_RESET",
        email: email.trim(),
      }),
    }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(formatFirebaseAuthError(data?.error?.message ?? ""));
  }
}

export async function ensureValidSession(
  session: CloudAuthSession
): Promise<CloudAuthSession> {
  if (Date.now() < session.expiresAtMs - 60_000) {
    return session;
  }

  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: session.refreshToken,
  });

  const res = await fetch(
    `https://securetoken.googleapis.com/v1/token?key=${FIREBASE_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    }
  );

  if (!res.ok) {
    signOutCloud();
    throw new Error("Session expired. Please sign in again.");
  }

  const data = await res.json();
  const refreshed: CloudAuthSession = {
    ...session,
    idToken: data.id_token,
    refreshToken: data.refresh_token || session.refreshToken,
    expiresAtMs: Date.now() + Number(data.expires_in || 3600) * 1000,
  };
  saveSession(refreshed);
  return refreshed;
}

export async function pullCloudState(
  session: CloudAuthSession
): Promise<{
  state: TrackerState;
  updatedAtMs: number;
  session: CloudAuthSession;
} | null> {
  const valid = await ensureValidSession(session);
  const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/users/${encodeURIComponent(
    valid.uid
  )}`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${valid.idToken}`,
    },
    cache: "no-store",
  });

  if (res.status === 404) {
    return null;
  }

  if (!res.ok) {
    throw new Error(`Failed to fetch cloud data (${res.status})`);
  }

  const doc = await res.json();
  const rawState = doc?.fields?.stateJson?.stringValue;
  const updatedAtMs = Number(doc?.fields?.updatedAtMs?.integerValue ?? 0);

  if (!rawState) return null;

  const parsed = JSON.parse(rawState) as Partial<TrackerState>;
  return {
    state: {
      goals: { ...EMPTY_GOALS, ...(parsed.goals ?? {}) },
      days: parsed.days ?? {},
      waterPlan: parsed.waterPlan ?? null,
      profile: { ...EMPTY_PROFILE, ...(parsed.profile ?? {}) },
      supplements: Array.isArray(parsed.supplements) ? parsed.supplements : [],
    },
    updatedAtMs,
    session: valid,
  };
}

export async function pushCloudState(
  session: CloudAuthSession,
  state: TrackerState
): Promise<{ updatedAtMs: number; session: CloudAuthSession }> {
  const valid = await ensureValidSession(session);
  const updatedAtMs = Date.now();
  const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/users/${encodeURIComponent(
    valid.uid
  )}`;

  const res = await fetch(url, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${valid.idToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      fields: {
        stateJson: { stringValue: JSON.stringify(state) },
        updatedAtMs: { integerValue: String(updatedAtMs) },
        email: { stringValue: valid.email },
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Cloud sync failed (${res.status})`);
  }

  return { updatedAtMs, session: valid };
}

export function mergeCloudAndLocalStates(
  cloud: TrackerState,
  local: TrackerState
): TrackerState {
  if (!hasAnyTrackerData(local)) {
    return cloud;
  }

  const mergedDays: Record<string, DayLog> = { ...local.days };
  for (const [dateKey, cloudDay] of Object.entries(cloud.days)) {
    const localDay = mergedDays[dateKey];
    if (!localDay) {
      mergedDays[dateKey] = cloudDay;
      continue;
    }

    // Prefer cloud day if it has logged items, while preserving any unique entries by id
    const waterMap = new Map(localDay.waterEntries.map((w) => [w.id, w]));
    for (const w of cloudDay.waterEntries) waterMap.set(w.id, w);

    const foodMap = new Map(localDay.foodEntries.map((f) => [f.id, f]));
    for (const f of cloudDay.foodEntries) foodMap.set(f.id, f);

    mergedDays[dateKey] = {
      date: dateKey,
      workout: cloudDay.workout ?? localDay.workout,
      waterEntries: Array.from(waterMap.values()),
      foodEntries: Array.from(foodMap.values()),
      bodyWeight: cloudDay.bodyWeight ?? localDay.bodyWeight,
      steps: cloudDay.steps ?? localDay.steps,
      sleepHours: cloudDay.sleepHours ?? localDay.sleepHours,
      restingHr: cloudDay.restingHr ?? localDay.restingHr,
      takenSupplements: Array.from(
        new Set([
          ...(localDay.takenSupplements ?? []),
          ...(cloudDay.takenSupplements ?? []),
        ])
      ),
    };
  }

  return {
    goals: {
      calories: cloud.goals.calories ?? local.goals.calories,
      protein: cloud.goals.protein ?? local.goals.protein,
      carbs: cloud.goals.carbs ?? local.goals.carbs,
      fat: cloud.goals.fat ?? local.goals.fat,
      waterMl: cloud.goals.waterMl ?? local.goals.waterMl,
      weeklyWorkouts: cloud.goals.weeklyWorkouts ?? local.goals.weeklyWorkouts,
      targetWeight: cloud.goals.targetWeight ?? local.goals.targetWeight,
      weightUnit: cloud.goals.weightUnit || local.goals.weightUnit,
    },
    days: mergedDays,
    waterPlan: cloud.waterPlan ?? local.waterPlan ?? null,
    profile: {
      ...EMPTY_PROFILE,
      ...(local.profile ?? {}),
      ...(cloud.profile ?? {}),
    },
    supplements:
      cloud.supplements && cloud.supplements.length > 0
        ? cloud.supplements
        : local.supplements ?? [],
  };
}
