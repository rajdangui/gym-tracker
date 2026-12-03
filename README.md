# IronPulse — Overall Gym, Water & Calorie Tracker

An all-in-one fitness tracker built with **Next.js (App Router)**, **TypeScript**, and **Tailwind CSS**, ready for zero-config deployment on **Vercel**.

## Features

- **Overview Dashboard**: Live progress rings for Calories (with Protein/Carbs/Fat breakdown), Water Intake (with 1-tap quick add), and Gym Sessions, plus a 7-day interactive Activity Pulse chart and automatic Personal Records (PRs).
- **Gym & Workout Logger**: Quick-start templates (*Push Day*, *Pull Day*, *Leg Day*, *Full Body Express*), custom exercises, weight/reps/set completion tracking, total volume calculation, and a built-in **Rest Timer** (30s–180s).
- **Calories & Macro Tracker**: Daily calorie budget, macro progress bars, meal categories (Breakfast, Lunch, Dinner, Snacks), custom food entry, and 1-click fitness meal presets.
- **Water Intake Tracker**: Visual hydration tank, 1-tap quick-add amounts (+250 ml, +500 ml, +750 ml, +1000 ml), custom ml logging, timestamped daily log, and 7-day hydration history.
- **Progress, Goals & Backup**: Body weight weigh-in tracker with SVG trend chart, customizable daily/weekly targets (`kg`/`lb`), and JSON export/import backup.

## Getting Started Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploying to Vercel

1. Push this repository to GitHub (`https://github.com/rajdangui/gym-tracker`).
2. Go to [vercel.com/new](https://vercel.com/new) and import `rajdangui/gym-tracker`.
3. Keep the default Next.js build settings (`npm run build`) and click **Deploy**.
