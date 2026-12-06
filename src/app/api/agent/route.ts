import { NextRequest, NextResponse } from "next/server";
import type { NavTab } from "@/types/tracker";
import {
  AGENT_TOOLS,
  type AgentAction,
  sanitizeToolCall,
} from "@/lib/agent-types";
import { runLocalAgentFallback } from "@/lib/agent-fallback";
import { emitApiMetric } from "@/lib/metrics";

const AI_GATEWAY_URL = "https://ai-gateway.vercel.sh/v1/chat/completions";
const DEFAULT_GATEWAY_MODEL =
  process.env.AI_GATEWAY_MODEL || "google/gemini-2.5-flash";

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
}

interface AgentRequestBody {
  messages?: ChatMsg[];
  context?: {
    activeTab?: NavTab;
    selectedDate?: string;
    totals?: {
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      waterMl: number;
      hasWorkout: boolean;
    };
    goals?: Record<string, unknown>;
    hasWaterPlan?: boolean;
  };
}

export async function POST(request: NextRequest) {
  const startedAt = performance.now();
  try {
    const body = (await request.json()) as AgentRequestBody;
    const messages = Array.isArray(body?.messages) ? body.messages : [];
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    const userText = lastUser?.content?.trim() ?? "";

    if (!userText) {
      return NextResponse.json(
        { error: "Message is required." },
        { status: 400 }
      );
    }

    const activeTab: NavTab = body?.context?.activeTab ?? "overview";
    const gatewayToken =
      process.env.AI_GATEWAY_API_KEY ||
      request.headers.get("x-vercel-oidc-token") ||
      process.env.VERCEL_OIDC_TOKEN;

    if (gatewayToken) {
      try {
        const systemPrompt = `You are Pulse, a friendly, proactive AI fitness coach inside IronPulse (a gym, calorie, and water tracker).
Current user context:
- Active tab: ${activeTab}
- Selected date: ${body?.context?.selectedDate ?? "today"}
- Today's totals: ${JSON.stringify(body?.context?.totals ?? {})}
- User goals: ${JSON.stringify(body?.context?.goals ?? {})}
- Has water schedule: ${Boolean(body?.context?.hasWaterPlan)}

Guidelines:
- Keep replies concise, encouraging, and conversational.
- Whenever the user asks to change goals, set up a daily water schedule/reminders, log water/food/weight, start a workout, or switch tabs, call the matching tool(s).
- Note that all actions you propose will be shown to the user for 1-tap confirmation before modifying their data, so briefly tell them what you've prepared and ask them to confirm.`;

        const aiRes = await fetch(AI_GATEWAY_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${gatewayToken}`,
          },
          body: JSON.stringify({
            model: DEFAULT_GATEWAY_MODEL,
            temperature: 0.3,
            tools: AGENT_TOOLS,
            tool_choice: "auto",
            messages: [
              { role: "system", content: systemPrompt },
              ...messages.slice(-8).map((m) => ({
                role: m.role,
                content: m.content,
              })),
            ],
          }),
          signal: AbortSignal.timeout(10000),
        });

        if (aiRes.ok) {
          const payload = await aiRes.json();
          const msg = payload?.choices?.[0]?.message;
          const rawCalls = Array.isArray(msg?.tool_calls) ? msg.tool_calls : [];

          const actions: AgentAction[] = [];
          for (const call of rawCalls) {
            const fnName = call?.function?.name;
            const rawArgs = call?.function?.arguments;
            let parsedArgs: unknown = {};
            if (typeof rawArgs === "string") {
              try {
                parsedArgs = JSON.parse(rawArgs);
              } catch {
                parsedArgs = {};
              }
            } else if (rawArgs && typeof rawArgs === "object") {
              parsedArgs = rawArgs;
            }
            const clean = sanitizeToolCall(fnName, parsedArgs);
            if (clean) actions.push(clean);
          }

          const replyText =
            typeof msg?.content === "string" && msg.content.trim()
              ? msg.content.trim()
              : actions.length > 0
              ? "I've prepared the updates below. Tap Confirm to apply them!"
              : "How can I help with your workouts, calories, or hydration today?";

          emitApiMetric("agent.requests", 1, {
            outcome: "success",
            provider: "ai-gateway",
          });
          emitApiMetric(
            "agent.duration_ms",
            Math.round(performance.now() - startedAt),
            { provider: "ai-gateway" }
          );
          return NextResponse.json({
            reply: replyText,
            actions,
            provider: "ai-gateway",
          });
        }
      } catch {
        // Fall through to deterministic local assistant
      }
    }

    const fallback = runLocalAgentFallback(userText, activeTab);
    emitApiMetric("agent.requests", 1, {
      outcome: "success",
      provider: "smart-assistant",
    });
    emitApiMetric(
      "agent.duration_ms",
      Math.round(performance.now() - startedAt),
      { provider: "smart-assistant" }
    );
    return NextResponse.json({
      ...fallback,
      provider: "smart-assistant",
    });
  } catch {
    return NextResponse.json(
      { error: "Assistant is temporarily unavailable." },
      { status: 500 }
    );
  }
}
