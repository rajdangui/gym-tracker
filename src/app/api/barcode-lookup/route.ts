import { NextRequest, NextResponse } from "next/server";
import {
  checkScopedRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/agent-security";

const OFF_HEADERS = {
  "User-Agent": "IronPulseGymTracker/1.0 (https://gym-tracker-xi-umber.vercel.app)",
};

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
};

export interface BarcodeProductNutrition {
  barcode: string;
  name: string;
  brand?: string;
  unitLabel: "g" | "ml";
  defaultGrams: number;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  sugarPer100g: number;
  fatPer100g: number;
  fiberPer100g: number;
  sodiumMgPer100g: number;
}

function toNum(val: unknown): number {
  const n = typeof val === "number" ? val : Number(val);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 10) / 10 : 0;
}

export async function GET(request: NextRequest) {
  const rate = checkScopedRateLimit("barcode-lookup", getClientIp(request), 30, 60_000);
  if (!rate.allowed) {
    return rateLimitResponse(rate.retryAfterSec, "barcode lookups");
  }

  const { searchParams } = new URL(request.url);
  const rawCode = searchParams.get("code")?.trim() ?? "";

  if (!/^\d{8,14}$/.test(rawCode)) {
    return NextResponse.json(
      { error: "Please enter or scan a valid 8–14 digit product barcode." },
      { status: 400, headers: SECURITY_HEADERS }
    );
  }

  try {
    const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(
      rawCode
    )}.json?fields=code,product_name,brands,serving_size,serving_quantity,nutriments`;

    const res = await fetch(url, {
      headers: OFF_HEADERS,
      signal: AbortSignal.timeout(6000),
    });

    if (res.status === 429) {
      return rateLimitResponse(15, "barcode database lookups");
    }

    if (!res.ok) {
      return NextResponse.json(
        {
          error:
            "Barcode database is temporarily busy. Try again in a moment or use Label OCR.",
        },
        { status: 502, headers: SECURITY_HEADERS }
      );
    }

    const data = await res.json();
    const product = data?.product;
    if (data?.status !== 1 || !product?.product_name) {
      return NextResponse.json(
        {
          error:
            "Product not found in Open Food Facts. Try scanning the Nutrition Facts label with Label OCR instead!",
        },
        { status: 404, headers: SECURITY_HEADERS }
      );
    }

    const n = (product.nutriments ?? {}) as Record<string, unknown>;
    const servingSizeStr = String(product.serving_size ?? "").toLowerCase();
    const isLiquid =
      servingSizeStr.includes("ml") ||
      servingSizeStr.includes("cl") ||
      servingSizeStr.includes("l ");

    let caloriesPer100g = toNum(n["energy-kcal_100g"]);
    if (caloriesPer100g === 0 && typeof n["energy_100g"] === "number") {
      // Fallback if only kJ is stored
      caloriesPer100g = Math.round((n["energy_100g"] / 4.184) * 10) / 10;
    }

    const servingQty = toNum(product.serving_quantity);
    const defaultGrams =
      servingQty >= 5 && servingQty <= 2000 ? Math.round(servingQty) : 100;

    // Open Food Facts stores sodium_100g in grams; convert to mg
    let sodiumMgPer100g = Math.round(toNum(n["sodium_100g"]) * 1000);
    if (sodiumMgPer100g === 0 && n["salt_100g"] !== undefined) {
      sodiumMgPer100g = Math.round(toNum(n["salt_100g"]) * 400);
    }

    const item: BarcodeProductNutrition = {
      barcode: rawCode,
      name: String(product.product_name).trim().slice(0, 100),
      brand:
        typeof product.brands === "string"
          ? product.brands.split(",")[0]?.trim().slice(0, 60)
          : undefined,
      unitLabel: isLiquid ? "ml" : "g",
      defaultGrams,
      caloriesPer100g,
      proteinPer100g: toNum(n["proteins_100g"]),
      carbsPer100g: toNum(n["carbohydrates_100g"]),
      sugarPer100g: toNum(n["sugars_100g"]),
      fatPer100g: toNum(n["fat_100g"]),
      fiberPer100g: toNum(n["fiber_100g"]),
      sodiumMgPer100g,
    };

    return NextResponse.json(
      { product: item },
      {
        headers: {
          ...SECURITY_HEADERS,
          "Cache-Control": "public, max-age=3600",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "Network error looking up barcode. Please try again." },
      { status: 502, headers: SECURITY_HEADERS }
    );
  }
}
