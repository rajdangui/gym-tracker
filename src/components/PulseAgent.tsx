"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Bot,
  Check,
  Loader2,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import type {
  ActivityLevel,
  ClimateType,
  FitnessGoalType,
  NavTab,
  UserGoals,
  UserRegion,
  WeeklyPlanDay,
} from "@/types/tracker";
import { type AgentAction, describeAction } from "@/lib/agent-types";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  actions?: AgentAction[];
  actionStatus?: "pending" | "applied" | "cancelled";
}

interface PulseAgentProps {
  activeTab: NavTab;
  selectedDate: string;
  totals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    waterMl: number;
    hasWorkout: boolean;
  };
  goals: UserGoals;
  region?: UserRegion | null;
  climate?: ClimateType | null;
  fitnessGoal?: FitnessGoalType | null;
  activityLevel?: ActivityLevel | null;
  weeklyPlan?: WeeklyPlanDay[];
  hasWaterPlan: boolean;
  onExecuteActions: (actions: AgentAction[]) => void;
}

const TAB_PROMPTS: Record<NavTab, string[]> = {
  overview: [
    "Hey!! Wanna talk about this with me?",
    "Want me to set up your daily goals & water plan?",
  ],
  water: [
    "Hey!! Wanna talk about this with me?",
    "Tell me how much water you drink daily & I'll fill your slots!",
  ],
  supplements: [
    "Hey!! Wanna talk about this with me?",
    "Want help building your creatine, protein & vitamin stack?",
  ],
  workout: [
    "Hey!! Wanna talk about this with me?",
    "Paste your weekly split or ask me to pick a workout for you!",
  ],
  calories: [
    "Hey!! Wanna talk about this with me?",
    "Tell me what you ate and I'll log the macros!",
  ],
  progress: [
    "Hey!! Wanna talk about this with me?",
    "Want me to set your calorie, protein & weight targets?",
  ],
  profile: [
    "Hey!! Wanna talk about this with me?",
    "Tell me your stats & I can help set your targets!",
  ],
  settings: [
    "Hey!! Wanna talk about this with me?",
    "Need help with sync, units, or reminders?",
  ],
};

const QUICK_SUGGESTIONS: Record<NavTab, string[]> = {
  overview: [
    "I drink 3L water every day, remind me on proper times",
    "Set my goal to 2200 kcal and 160g protein",
    "Start an upper body workout",
  ],
  water: [
    "I drink 3L water every day, remind me on proper times",
    "Log 500ml water",
    "Set my water goal to 3.5L",
  ],
  supplements: [
    "Add 5g Creatine Monohydrate post-workout",
    "What supplements help muscle recovery?",
    "Open overview",
  ],
  workout: [
    "Start an upper body workout",
    "Start a full body workout",
    "Start a HIIT & conditioning workout",
  ],
  calories: [
    "I ate 2 eggs and toast for breakfast",
    "I had 150g grilled chicken and rice for lunch",
    "Set my calorie goal to 2400 kcal",
  ],
  progress: [
    "Set my goal to 2200 kcal, 160g protein, 3L water",
    "Log my weight as 75.5 kg",
    "Set target weight to 72 kg",
  ],
  profile: [
    "Set my goal to 2200 kcal, 160g protein, 3L water",
    "Log my weight as 75.5 kg",
    "Open overview",
  ],
  settings: [
    "Open profile",
    "Open water",
    "Set my water goal to 3L",
  ],
};

export default function PulseAgent({
  activeTab,
  selectedDate,
  totals,
  goals,
  region,
  climate,
  fitnessGoal,
  activityLevel,
  weeklyPlan = [],
  hasWaterPlan,
  onExecuteActions,
}: PulseAgentProps) {
  const [open, setOpen] = useState(false);
  const [promptDismissed, setPromptDismissed] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.sessionStorage.getItem("ironpulse_pulse_prompt_dismissed") === "1";
    } catch {
      return false;
    }
  });
  const [promptIdx, setPromptIdx] = useState(0);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hey! I'm Pulse, your AI fitness co-pilot. I can set up your water schedule & reminders, log meals, start workouts, and update your goals—just tell me what you need!",
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setPromptIdx(0);
  }, [activeTab]);

  useEffect(() => {
    if (open) {
      scrollRef.current?.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, open]);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const id = window.setInterval(() => {
      setCooldownSec((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldownSec]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setPromptIdx((i) => (i + 1) % 2);
    }, 8000);
    return () => window.clearInterval(id);
  }, []);

  const currentPrompt =
    TAB_PROMPTS[activeTab]?.[promptIdx] ?? "Hey!! Wanna talk about this with me?";

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending || cooldownSec > 0) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          context: {
            activeTab,
            selectedDate,
            totals,
            goals,
            region: region ?? null,
            climate: climate ?? null,
            profileSummary: {
              fitnessGoal: fitnessGoal ?? null,
              activityLevel: activityLevel ?? null,
              weeklyWorkouts: goals.weeklyWorkouts ?? null,
            },
            weeklyPlanSummary: weeklyPlan.map((d) => ({
              day: d.day,
              title: d.title,
              isRest: d.isRest,
              exercises: d.exercises.map((e) => `${e.name} (${e.sets}x${e.targetReps || "8-12"})`),
            })),
            hasWaterPlan,
          },
        }),
      });
      const data = await res.json();
      const actions = Array.isArray(data?.actions)
        ? (data.actions as AgentAction[])
        : [];

      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content:
          typeof data?.reply === "string"
            ? data.reply
            : typeof data?.error === "string"
            ? data.error
            : "I'm ready to help! What would you like to do?",
        actions: actions.length > 0 ? actions : undefined,
        actionStatus: actions.length > 0 ? "pending" : undefined,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: "Couldn't reach the assistant right now. Please try again.",
        },
      ]);
    } finally {
      setSending(false);
      setCooldownSec(5);
    }
  };

  const handleConfirmActions = (msgId: string, actions: AgentAction[]) => {
    onExecuteActions(actions);
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId ? { ...m, actionStatus: "applied" } : m
      )
    );
  };

  const handleCancelActions = (msgId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId ? { ...m, actionStatus: "cancelled" } : m
      )
    );
  };

  return (
    <>
      {/* Floating Mascot + Small Prompt Bubble */}
      {!open && (
        <div className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] right-4 z-40 flex flex-col items-end gap-2 lg:bottom-6 lg:right-6">
          {!promptDismissed && (
            <div className="animate-pulse-float relative max-w-[230px] rounded-2xl border border-emerald-400/35 bg-zinc-950/95 px-3.5 py-2.5 pr-7 text-xs font-medium text-zinc-100 shadow-[0_10px_30px_rgba(0,0,0,0.75)] backdrop-blur-xl">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPromptDismissed(true);
                  try {
                    window.sessionStorage.setItem("ironpulse_pulse_prompt_dismissed", "1");
                  } catch {
                    // ignore storage errors
                  }
                }}
                aria-label="Dismiss prompt"
                className="absolute right-1.5 top-1.5 rounded-md p-1 text-zinc-500 transition hover:text-white"
              >
                <X className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="text-left leading-snug hover:text-emerald-300"
              >
                {currentPrompt}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open Pulse AI Assistant"
            className="animate-pulse-float group relative flex h-14 w-14 items-center justify-center rounded-full border border-emerald-400/50 bg-gradient-to-br from-emerald-400 via-teal-400 to-cyan-500 text-zinc-950 shadow-[0_0_28px_rgba(52,211,153,0.55)] transition hover:scale-105 active:scale-95"
          >
            <Bot className="h-7 w-7 stroke-[2.2]" />
            <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-zinc-950 text-emerald-400 ring-2 ring-emerald-400">
              <Sparkles className="h-2.5 w-2.5" />
            </span>
          </button>
        </div>
      )}

      {/* Chatbox Drawer / Floating Window */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-end bg-black/60 p-0 backdrop-blur-xs sm:p-4 lg:bg-transparent lg:p-6 lg:backdrop-blur-none lg:pointer-events-none">
          <div className="safe-bottom pointer-events-auto flex h-[82dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-[#0b0b10]/95 shadow-[0_20px_60px_rgba(0,0,0,0.9)] backdrop-blur-2xl sm:h-[560px] sm:max-w-md sm:rounded-3xl">
            {/* Chat Header */}
            <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-zinc-950">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Pulse AI Coach
                  </h3>
                  <p className="text-[11px] text-emerald-400">
                    All-rounder AI · Chats &amp; controls the app
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="rounded-xl p-2 text-zinc-400 transition hover:bg-white/[0.07] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="flex-1 space-y-3 overflow-x-hidden overflow-y-auto px-4 py-4"
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] break-words whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.role === "user"
                        ? "bg-gradient-to-r from-emerald-400 to-teal-400 font-semibold text-zinc-950"
                        : "border border-white/[0.08] bg-white/[0.05] text-zinc-100"
                    }`}
                  >
                    {msg.content}
                  </div>

                  {/* Confirmation Pop-up Card for Proposed Actions */}
                  {msg.actions && msg.actions.length > 0 && (
                    <div className="mt-2 w-full max-w-[92%] rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.08] p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                        {msg.actionStatus === "applied"
                          ? "Applied to App"
                          : msg.actionStatus === "cancelled"
                          ? "Cancelled"
                          : "Confirm Action"}
                      </p>
                      <ul className="mt-1.5 space-y-1 text-xs text-zinc-200">
                        {msg.actions.map((a, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                            <span>{describeAction(a)}</span>
                          </li>
                        ))}
                      </ul>

                      {msg.actionStatus === "pending" && (
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleConfirmActions(msg.id, msg.actions!)
                            }
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-500 py-2 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Confirm &amp; Apply
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCancelActions(msg.id)}
                            className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:bg-white/[0.1]"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {sending && (
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
                  <span>Pulse is thinking...</span>
                </div>
              )}
            </div>

            {/* Contextual Quick Prompts */}
            <div className="flex gap-1.5 overflow-x-auto border-t border-white/[0.05] px-4 py-2">
              {QUICK_SUGGESTIONS[activeTab].map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={sending || cooldownSec > 0}
                  onClick={() => sendMessage(s)}
                  className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-zinc-300 transition hover:border-emerald-500/40 hover:text-white disabled:opacity-40"
                >
                  {s}
                </button>
              ))}
            </div>

            {(sending || cooldownSec > 0) && (
              <div className="border-t border-white/[0.05] bg-black/30 px-4 py-1 text-[11px] font-medium text-zinc-400">
                {sending
                  ? "Pulse is thinking..."
                  : `Cooldown: wait ${cooldownSec}s before sending next message`}
              </div>
            )}

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="flex items-center gap-2 border-t border-white/[0.07] px-3.5 py-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  sending
                    ? "Waiting for Pulse..."
                    : cooldownSec > 0
                    ? `Wait ${cooldownSec}s...`
                    : "Ask Pulse to set goals, water slots, log meals..."
                }
                className="min-w-0 flex-1 rounded-xl border border-white/[0.08] bg-black/50 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={sending || cooldownSec > 0 || !input.trim()}
                aria-label="Send message"
                className="tabular-nums flex h-10 min-w-[2.5rem] shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-2 text-xs font-extrabold text-zinc-950 transition hover:brightness-105 disabled:opacity-40"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : cooldownSec > 0 ? (
                  <span>{cooldownSec}s</span>
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
