import { NextRequest, NextResponse } from "next/server";
import {
  checkScopedRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/agent-security";
import { emitApiMetric } from "@/lib/metrics";

const AI_GATEWAY_URL = "https://ai-gateway.vercel.sh/v1/chat/completions";
const DEFAULT_GATEWAY_MODEL =
  process.env.AI_GATEWAY_MODEL || "google/gemini-2.5-flash";

export interface PhotoFoodItem {
  name: string;
  estimatedGrams: number;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  sugarPer100g: number;
  fatPer100g: number;
  fiberPer100g: number;
  sodiumMgPer100g: number;
}

export interface PhotoFoodAnalysis {
  title: string;
  category: "cooked" | "packaged" | "fast-food" | "drink" | "mixed";
  confidence: "high" | "medium" | "low";
  estimatedGrams: number;
  unitLabel: "g" | "ml";
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  sugarPer100g: number;
  fatPer100g: number;
  fiberPer100g: number;
  sodiumMgPer100g: number;
  notes: string;
  items: PhotoFoodItem[];
  provider: "mistral-vision" | "ai-gateway";
}

function toSafeNum(val: unknown, fallback = 0): number {
  const n = typeof val === "number" ? val : Number(val);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.round(n * 10) / 10;
}

export async function POST(request: NextRequest) {
  const rate = checkScopedRateLimit("analyze-food-photo", getClientIp(request), 15, 60_000);
  if (!rate.allowed) {
    return rateLimitResponse(rate.retryAfterSec, "food photo scans");
  }

  const startedAt = performance.now();

  try {
    const body = (await request.json()) as {
      imageDataUrl?: string;
      hint?: string;
    };

    const imageDataUrl = body?.imageDataUrl?.trim() ?? "";
    const hint = body?.hint?.trim().slice(0, 120) ?? "";

    if (!imageDataUrl.startsWith("data:image/")) {
      return NextResponse.json(
        { error: "Please take or upload a valid food photo." },
        { status: 400 }
      );
    }

    // Guard payload size (~3.5MB base64 limit)
    if (imageDataUrl.length > 4_500_000) {
      return NextResponse.json(
        {
          error:
            "That image is a bit too large. Please try a smaller photo or retake it.",
        },
        { status: 413 }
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
    const model = mistralKey ? "pixtral-12b-2409" : DEFAULT_GATEWAY_MODEL;
    const provider: "mistral-vision" | "ai-gateway" = mistralKey
      ? "mistral-vision"
      : "ai-gateway";

    if (!endpoint || !authToken) {
      return NextResponse.json(
        {
          error:
            "Vision AI is not configured on the server yet. Please add MISTRAL_API_KEY or AI_GATEWAY_API_KEY.",
        },
        { status: 503 }
      );
    }

    const promptText = `Analyze this food or drink photo (it may be cooked home food, restaurant/fast food like burger or fries, or a packaged product/drink like Coke, chips, chocolate, etc. — if a nutrition label is visible, read it).${
      hint ? ` User note: "${hint}".` : ""
    }
Return ONLY valid JSON with nutrition values normalized PER 100g (or per 100ml for drinks) AND an estimated default serving weight in grams/ml:
{
  "title": "Short clear food name (e.g. 'Cooked White Rice', 'Coca-Cola Can', 'McDonald's Fries & Burger')",
  "category": "cooked" | "packaged" | "fast-food" | "drink" | "mixed",
  "confidence": "high" | "medium" | "low",
  "estimatedGrams": number,
  "unitLabel": "g" | "ml",
  "caloriesPer100g": number,
  "proteinPer100g": number,
  "carbsPer100g": number,
  "sugarPer100g": number,
  "fatPer100g": number,
  "fiberPer100g": number,
  "sodiumMgPer100g": number,
  "notes": "1 short helpful sentence about ingredients, sugar, or portion assumption",
  "items": [
    {
      "name": "Item name",
      "estimatedGrams": number,
      "caloriesPer100g": number,
      "proteinPer100g": number,
      "carbsPer100g": number,
      "sugarPer100g": number,
      "fatPer100g": number,
      "fiberPer100g": number,
      "sodiumMgPer100g": number
    }
  ]
}
If the image is NOT food/drink, return {"error": "No food or drink detected in this photo. Please try a clearer food photo."}.`;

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
            role: "user",
            content: [
              { type: "text", text: promptText },
              {
                type: "image_url",
                image_url: { url: imageDataUrl },
              },
            ],
          },
        ],
      }),
      signal: AbortSignal.timeout(18000),
    });

    if (aiRes.status === 429) {
      return rateLimitResponse(15, "food photo AI scans");
    }

    if (!aiRes.ok) {
      return NextResponse.json(
        {
          error:
            "Could not analyze this photo right now. Please try again in a few seconds.",
        },
        { status: 502 }
      );
    }

    const payload = await aiRes.json();
    const rawContent = payload?.choices?.[0]?.message?.content;
    if (typeof rawContent !== "string") {
      return NextResponse.json(
        { error: "Vision AI returned an unexpected response. Please try again." },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(rawContent) as Record<string, unknown>;
    if (typeof parsed.error === "string" && parsed.error.trim()) {
      return NextResponse.json({ error: parsed.error.trim() }, { status: 422 });
    }

    const estimatedGrams = Math.max(1, Math.round(toSafeNum(parsed.estimatedGrams, 150)));
    const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
    const items: PhotoFoodItem[] = rawItems
      .map((it: unknown) => {
        if (!it || typeof it !== "object") return null;
        const r = it as Record<string, unknown>;
        const nm = typeof r.name === "string" ? r.name.trim() : "";
        if (!nm) return null;
        return {
          name: nm,
          estimatedGrams: Math.max(1, Math.round(toSafeNum(r.estimatedGrams, 100))),
          caloriesPer100g: toSafeNum(r.caloriesPer100g),
          proteinPer100g: toSafeNum(r.proteinPer100g),
          carbsPer100g: toSafeNum(r.carbsPer100g),
          sugarPer100g: toSafeNum(r.sugarPer100g),
          fatPer100g: toSafeNum(r.fatPer100g),
          fiberPer100g: toSafeNum(r.fiberPer100g),
          sodiumMgPer100g: toSafeNum(r.sodiumMgPer100g),
        };
      })
      .filter((x): x is PhotoFoodItem => x !== null);

    const analysis: PhotoFoodAnalysis = {
      title:
        typeof parsed.title === "string" && parsed.title.trim()
          ? parsed.title.trim()
          : "Scanned Food Item",
      category:
        parsed.category === "cooked" ||
        parsed.category === "packaged" ||
        parsed.category === "fast-food" ||
        parsed.category === "drink" ||
        parsed.category === "mixed"
          ? parsed.category
          : "cooked",
      confidence:
        parsed.confidence === "high" ||
        parsed.confidence === "medium" ||
        parsed.confidence === "low"
          ? parsed.confidence
          : "medium",
      estimatedGrams,
      unitLabel: parsed.unitLabel === "ml" ? "ml" : "g",
      caloriesPer100g: toSafeNum(parsed.caloriesPer100g),
      proteinPer100g: toSafeNum(parsed.proteinPer100g),
      carbsPer100g: toSafeNum(parsed.carbsPer100g),
      sugarPer100g: toSafeNum(parsed.sugarPer100g),
      fatPer100g: toSafeNum(parsed.fatPer100g),
      fiberPer100g: toSafeNum(parsed.fiberPer100g),
      sodiumMgPer100g: toSafeNum(parsed.sodiumMgPer100g),
      notes:
        typeof parsed.notes === "string" ? parsed.notes.trim() : "",
      items,
      provider,
    };

    emitApiMetric("food_photo_scan.requests", 1, { provider });
    emitApiMetric(
      "food_photo_scan.duration_ms",
      Math.round(performance.now() - startedAt)
    );

    return NextResponse.json({ analysis });
  } catch (err) {
    console.error("Food photo analysis error:", err);
    return NextResponse.json(
      { error: "Failed to analyze food photo. Please try again." },
      { status: 500 }
    );
  }
}
