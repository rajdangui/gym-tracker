import { NextRequest, NextResponse } from "next/server";
import {
  type MealEstimateResult,
  estimateMealLocally,
} from "@/lib/nutrition-db";
import { emitApiMetric } from "@/lib/metrics";
import {
  checkScopedRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/agent-security";

const AI_GATEWAY_URL = "https://ai-gateway.vercel.sh/v1/chat/completions";
const DEFAULT_GATEWAY_MODEL =
  process.env.AI_GATEWAY_MODEL || "google/gemini-2.5-flash";

export async function POST(request: NextRequest) {
  const rate = checkScopedRateLimit("estimate-meal", getClientIp(request), 20, 60_000);
  if (!rate.allowed) {
    return rateLimitResponse(rate.retryAfterSec, "AI meal estimations");
  }

  const startedAt = performance.now();
  try {
    const body = (await request.json()) as { description?: string };
    const description = body?.description?.trim() ?? "";

    if (!description) {
      return NextResponse.json(
        { error: "Please describe what you ate." },
        { status: 400 }
      );
    }

    const mistralKey = process.env.MISTRAL_API_KEY;
    const gatewayToken =
      process.env.AI_GATEWAY_API_KEY ||
      request.headers.get("x-vercel-oidc-token") ||
      process.env.VERCEL_OIDC_TOKEN;

    const endpoint = mistralKey
      ? "https://api.mistral.ai/v1/chat/completions"
      : gatewayToken
      ? AI_GATEWAY_URL
      : null;
    const authToken = mistralKey || gatewayToken;
    const model = mistralKey ? "mistral-small-latest" : DEFAULT_GATEWAY_MODEL;
    const providerName = mistralKey ? "mistral" : "ai-gateway";

    if (endpoint && authToken) {
      try {
        const aiRes = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            model,
            temperature: 0.2,
            response_format: { type: "json_object" },
            messages: [
              {
                role: "system",
                content:
                  "You are a sports nutritionist. Estimate realistic calories and macros for the user's meal description. Return ONLY valid JSON with shape: {\"title\": string, \"calories\": number, \"protein\": number, \"carbs\": number, \"fat\": number, \"items\": [{\"name\": string, \"portion\": string, \"calories\": number, \"protein\": number, \"carbs\": number, \"fat\": number}]}. Round all numbers to integers.",
              },
              {
                role: "user",
                content: description,
              },
            ],
          }),
          signal: AbortSignal.timeout(8000),
        });

        if (aiRes.status === 429) {
          return rateLimitResponse(15, "AI meal estimations");
        }

        if (aiRes.ok) {
          const payload = await aiRes.json();
          const content = payload?.choices?.[0]?.message?.content;
          if (typeof content === "string") {
            const parsed = JSON.parse(content) as Omit<
              MealEstimateResult,
              "provider"
            >;
            if (typeof parsed.calories === "number" && parsed.calories > 0) {
              emitApiMetric("meal_estimate.requests", 1, {
                provider: providerName,
              });
              emitApiMetric(
                "meal_estimate.duration_ms",
                Math.round(performance.now() - startedAt)
              );
              return NextResponse.json({
                estimate: {
                  title: parsed.title || description,
                  calories: Math.round(parsed.calories),
                  protein: Math.round(parsed.protein || 0),
                  carbs: Math.round(parsed.carbs || 0),
                  fat: Math.round(parsed.fat || 0),
                  items: Array.isArray(parsed.items) ? parsed.items : [],
                  provider: "ai-gateway",
                } satisfies MealEstimateResult,
              });
            }
          }
        }
      } catch {
        // Fall through to deterministic built-in nutrition estimator
      }
    }

    const fallback = estimateMealLocally(description);
    emitApiMetric("meal_estimate.requests", 1, {
      provider: "smart-estimator",
    });
    emitApiMetric(
      "meal_estimate.duration_ms",
      Math.round(performance.now() - startedAt)
    );
    return NextResponse.json({ estimate: fallback });
  } catch {
    return NextResponse.json(
      { error: "Unable to estimate meal right now." },
      { status: 500 }
    );
  }
}
