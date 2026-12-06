# IronPulse — Gym, Water, Nutrition & Wellness Tracker

An all-in-one fitness and wellness PWA built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Firebase Auth + Cloud Firestore**, deployed on **Vercel**.

Live App: [https://gym-tracker-xi-umber.vercel.app/](https://gym-tracker-xi-umber.vercel.app/)

## Features

- **Overview Dashboard**: Live progress rings for Calories (with Protein/Carbs/Fat breakdown), Water Intake, Gym Sessions, Steps, Sleep Duration, and Resting Heart Rate, plus a 7-day Activity Pulse chart and automatic Personal Records (PRs).
- **Date Jump Calendar**: Header date switcher with a **Jump to Date** calendar modal supporting month/year dropdowns, quick presets (`Today`, `-7d`, `-1m`, `-3m`, `-1y`), direct date input, and activity indicators on logged dates.
- **Gym & Workout Logger**:
  - Quick-start templates (*Push Day*, *Pull Day*, *Leg Day*, *Full Body Express*), custom exercises, weight/reps/set completion tracking, and built-in **Rest Timer** (`30s`–`180s`).
  - Live **SEO auto-suggest** for standardized workout titles and exercise names (local database + Wger API + Mistral AI).
  - Global **`kg` / `lb`** unit switching with exact conversions everywhere.
  - **10-Second Form & YouTube Guides** (`Show Form`) with coaching cues and embedded YouTube tutorials.
- **Smart Calories & Macro Tracker**:
  - **Food Search** with live debounced SEO autocomplete (Open Food Facts + curated Indian & gym staples) and portion multipliers (`0.5x`–`2x`).
  - **AI Text Estimator**: Describe meals in plain English (e.g., *"2 rotis, 1 bowl dal tadka, 150g grilled chicken and 1 banana"*) using Mistral AI / Vercel AI Gateway with a built-in nutrition parser fallback.
  - **Photo Food Scanner** *(Coming Soon in UI; secured `/api/analyze-food-photo` backend ready)*.
  - **Custom & 1-Click Presets**.
- **Water Intake & Hydration Planner**: Visual hydration tank, 1-tap quick add, custom ml logging, scheduled water slots, and browser reminder notifications.
- **Daily Supplement Stack**: Track supplements by timing (*Morning*, *Pre-Workout*, *Post-Workout*, *With Meal*, *Before Bed*) with 1-click presets, live SEO supplement autocomplete, and quick guides.
- **Profile & Clinical Calculators**:
  - Google profile picture avatar across the header, sidebar, Profile, and Settings.
  - Height input in **cm** or **feet & inches** (e.g. `5'10`) with live conversion, plus `cm`/`in` and `kg`/`lb` toggles.
  - Built-in **U.S. Navy Body Fat %**, **Mifflin-St Jeor BMR / TDEE**, **BMI**, and **Epley 1-Rep Max** calculators.
- **Pulse AI Coach**: Conversational fitness assistant (`PulseAgent`) that chats naturally and proposes verified in-app actions (logging workouts, meals, water, steps, and goals) with user confirmation cards.
- **Cloud Sync, Security & App Settings**:
  - **Google Sign-In** and Email/Password authentication via Firebase Auth + Cloud Firestore, with offline-first `localStorage` persistence and JSON export/import backup.
  - Scoped API rate limiting with human-friendly `429` error messages across all search and AI endpoints.
- **Installable PWA & Mobile Optimization**:
  - Animated logo-only startup splash screen, Web App Manifest (`/manifest.webmanifest`), resilient Service Worker (`public/sw.js`), iOS safe-area support, dynamic viewport height (`dvh`), and iPhone 11+ Safari optimizations.

## API Endpoints

- `POST /api/agent` — Pulse AI Coach chat & structured app actions
- `GET /api/exercise-suggest` — SEO autocomplete for `workout`, `exercise`, and `supplement` modes
- `GET /api/food-lookup` — Food search (Open Food Facts + local database)
- `POST /api/estimate-meal` — Natural-language meal calorie & macro estimation
- `GET /api/youtube-guide` — YouTube form guide video lookup
- `POST /api/analyze-food-photo` — Vision food photo analysis *(Coming Soon in UI)*

## Environment Variables

Create a `.env.local` file for local development (configure the same variables in Vercel for production):

```bash
# Firebase Auth & Cloud Firestore
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=

# Optional AI & Video Integrations
MISTRAL_API_KEY=
AI_GATEWAY_API_KEY=
AI_GATEWAY_MODEL=
YOUTUBE_API_KEY=
```

## Getting Started Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).
