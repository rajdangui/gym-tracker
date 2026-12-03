import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IronPulse — Gym, Water & Calorie Tracker",
  description:
    "All-in-one fitness dashboard for tracking gym workouts, sets, rest timers, daily water intake, calories, macros, and body weight.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased">
        {children}
      </body>
    </html>
  );
}
