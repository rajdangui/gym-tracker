# IronPulse — Overall Gym, Water & Calorie Tracker

An all-in-one fitness tracker built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Firebase Auth + Cloud Firestore**, deployed on **Vercel**.

Live App: [https://gym-tracker-xi-umber.vercel.app/](https://gym-tracker-xi-umber.vercel.app/)

## Features

- **Cross-Device Cloud Sync & Login**: Sign up / sign in with Email & Password (backed by Firebase Auth & per-user Cloud Firestore Security Rules) to automatically sync workouts, water intake, calories, and body weight across your phone and laptop—while continuing to work offline cleanly.
- **Installable PWA**: Full Web App Manifest (`/manifest.webmanifest`), generated `192x192` / `512x512` / Apple Touch icons, offline Service Worker (`sw.js`), and an in-app **Install App** button for Android, iOS, and desktop.
- **Overview Dashboard**: Live progress rings for Calories (with Protein/Carbs/Fat breakdown), Water Intake (with 1-tap quick add), and Gym Sessions, plus a 7-day interactive Activity Pulse chart and automatic Personal Records (PRs).
- **Gym & Workout Logger**: Quick-start templates (*Push Day*, *Pull Day*, *Leg Day*, *Full Body Express*), custom exercises, weight/reps/set completion tracking, total volume calculation, and a built-in **Rest Timer** (30s–180s).
- **Smart Calories & Macro Tracker**:
  - **Food Search**: Search global foods (via Open Food Facts) + curated Indian & gym staples with adjustable portion multipliers (`0.5x`–`2x`).
  - **AI Meal Estimator**: Describe meals in plain English (e.g. *"2 rotis, 1 bowl dal tadka, 150g grilled chicken and 1 banana"*) powered by Vercel AI Gateway (`google/gemini-2.5-flash`) with an instant built-in nutrition parser fallback.
  - **Custom & 1-Click Presets**: Log custom macros or add popular fitness meals in one tap.
- **Water Intake Tracker**: Visual hydration tank, 1-tap quick-add amounts (+250 ml, +500 ml, +750 ml, +1000 ml), custom ml logging, timestamped daily log, and 7-day hydration history.
- **Progress, Goals & Backup**: Body weight weigh-in tracker with SVG trend chart, customizable daily/weekly targets (`kg`/`lb`), and JSON export/import backup.

## Getting Started Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).
