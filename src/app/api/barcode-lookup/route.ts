import { NextRequest, NextResponse } from "next/server";
import {
  checkScopedRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/agent-security";

const OFF_HEADERS = {
  "User-Agent": "IronPulseGymTracker/1.0 (https://gym-tracker-xi-umber.vercel.app)",
  Accept: "application/json",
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

function mapOffProduct(
  rawCode: string,
  product: Record<string, unknown>
): BarcodeProductNutrition | null {
  const productName =
    typeof product.product_name === "string" ? product.product_name.trim() : "";
  if (!productName) return null;

  const n = (product.nutriments ?? {}) as Record<string, unknown>;
  const servingSizeStr = String(product.serving_size ?? "").toLowerCase();
  const isLiquid =
    servingSizeStr.includes("ml") ||
    servingSizeStr.includes("cl") ||
    servingSizeStr.includes("l ");

  let caloriesPer100g = toNum(n["energy-kcal_100g"]);
  if (caloriesPer100g === 0 && typeof n["energy_100g"] === "number") {
    caloriesPer100g = Math.round((n["energy_100g"] / 4.184) * 10) / 10;
  }

  const servingQty = toNum(product.serving_quantity);
  const defaultGrams =
    servingQty >= 5 && servingQty <= 2000 ? Math.round(servingQty) : 100;

  let sodiumMgPer100g = Math.round(toNum(n["sodium_100g"]) * 1000);
  if (sodiumMgPer100g === 0 && n["salt_100g"] !== undefined) {
    sodiumMgPer100g = Math.round(toNum(n["salt_100g"]) * 400);
  }

  return {
    barcode: rawCode,
    name: productName.slice(0, 100),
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

  const offEndpoints = [
    `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(
      rawCode
    )}.json?fields=code,product_name,brands,serving_size,serving_quantity,nutriments`,
    `https://in.openfoodfacts.org/api/v0/product/${encodeURIComponent(rawCode)}.json`,
  ];

  let sawUpstreamError = false;
  let sawRateLimit = false;

  for (const url of offEndpoints) {
    try {
      const res = await fetch(url, {
        headers: OFF_HEADERS,
        signal: AbortSignal.timeout(9000),
      });

      if (res.status === 429) {
        sawRateLimit = true;
        continue;
      }

      if (res.status === 404) {
        // Not found in this OFF endpoint — try next fallback cleanly
        continue;
      }

      if (!res.ok) {
        sawUpstreamError = true;
        continue;
      }

      const data = await res.json();
      const product = data?.product as Record<string, unknown> | undefined;
      if (data?.status === 1 && product) {
        const mapped = mapOffProduct(rawCode, product);
        if (mapped) {
          return NextResponse.json(
            { product: mapped },
            {
              headers: {
                ...SECURITY_HEADERS,
                "Cache-Control": "public, max-age=3600",
              },
            }
          );
        }
      }
    } catch {
      sawUpstreamError = true;
    }
  }

  // Fallback: UPCitemdb free trial lookup (provides product name & brand even if macros aren't listed)
  try {
    const upcRes = await fetch(
      `https://api.upcitemdb.com/prod/trial/lookup?upc=${encodeURIComponent(
        rawCode
      )}`,
      {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(6000),
      }
    );
    if (upcRes.ok) {
      const upcData = await upcRes.json();
      const first = Array.isArray(upcData?.items) ? upcData.items[0] : null;
      if (first?.title) {
        const mapped: BarcodeProductNutrition = {
          barcode: rawCode,
          name: String(first.title).trim().slice(0, 100),
          brand:
            typeof first.brand === "string"
              ? first.brand.trim().slice(0, 60)
              : undefined,
          unitLabel: "g",
          defaultGrams: 100,
          caloriesPer100g: 0,
          proteinPer100g: 0,
          carbsPer100g: 0,
          sugarPer100g: 0,
          fatPer100g: 0,
          fiberPer100g: 0,
          sodiumMgPer100g: 0,
        };
        return NextResponse.json(
          { product: mapped },
          {
            headers: {
              ...SECURITY_HEADERS,
              "Cache-Control": "public, max-age=3600",
            },
          }
        );
      }
    }
  } catch {
    // Ignore UPCitemdb failure and return clean 404/502 below
  }

  if (sawRateLimit) {
    return rateLimitResponse(15, "barcode database lookups");
  }

  if (sawUpstreamError) {
    return NextResponse.json(
      {
        error:
          "Barcode database didn't respond in time. Try again in a few seconds or use Label OCR to read the bottle directly!",
      },
      { status: 502, headers: SECURITY_HEADERS }
    );
  }

  return NextResponse.json(
    {
      error: `Barcode #${rawCode} wasn't found in the open barcode database. Use Label OCR to scan the Nutrition/Supplement Facts label directly!`,
    },
    { status: 404, headers: SECURITY_HEADERS }
  );
}
