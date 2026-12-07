import { NextRequest, NextResponse } from "next/server";
import { type FoodLookupItem, searchLocalFoods } from "@/lib/nutrition-db";
import { normalizeSearchText, scoreSearchMatch } from "@/lib/search-seo";
import {
  checkScopedRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/agent-security";

const OFF_HEADERS = {
  "User-Agent": "IronPulseGymTracker/1.0 (https://gym-tracker-xi-umber.vercel.app)",
};

interface OpenFoodFactsProduct {
  code?: string;
  product_name?: string;
  brands?: string;
  serving_size?: string;
  nutriments?: Record<string, number | undefined>;
}

function mapOffProduct(p: OpenFoodFactsProduct): FoodLookupItem | null {
  const name = p.product_name?.trim();
  if (!name) return null;

  const n = p.nutriments ?? {};
  const hasServing = typeof n["energy-kcal_serving"] === "number";

  const calories = Math.round(
    (hasServing ? n["energy-kcal_serving"] : n["energy-kcal_100g"]) ?? 0
  );
  if (calories <= 0) return null;

  const protein = Math.round(
    (hasServing ? n.proteins_serving : n.proteins_100g) ?? 0
  );
  const carbs = Math.round(
    (hasServing ? n.carbohydrates_serving : n.carbohydrates_100g) ?? 0
  );
  const fat = Math.round((hasServing ? n.fat_serving : n.fat_100g) ?? 0);

  return {
    id: `off-${p.code || Math.random().toString(36).slice(2, 9)}`,
    name,
    brand: p.brands?.split(",")[0]?.trim() || undefined,
    servingLabel:
      hasServing && p.serving_size ? p.serving_size : "per 100g",
    calories,
    protein,
    carbs,
    fat,
    source: "openfoodfacts",
  };
}

export async function GET(request: NextRequest) {
  const rate = checkScopedRateLimit("food-lookup", getClientIp(request), 35, 60_000);
  if (!rate.allowed) {
    return rateLimitResponse(rate.retryAfterSec, "food searches");
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim();

  if (!query) {
    return NextResponse.json({ items: [] });
  }

  const localResults = searchLocalFoods(query);
  let remoteResults: FoodLookupItem[] = [];

  try {
    const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
      query
    )}&search_simple=1&action=process&json=1&page_size=10`;
    const res = await fetch(url, {
      headers: OFF_HEADERS,
      signal: AbortSignal.timeout(4500),
    });
    if (res.status === 429) {
      return rateLimitResponse(15, "food database searches");
    }
    if (res.ok) {
      const data = await res.json();
      const products = Array.isArray(data?.products) ? data.products : [];
      remoteResults = products
        .map((p: OpenFoodFactsProduct) => mapOffProduct(p))
        .filter((x: FoodLookupItem | null): x is FoodLookupItem => x !== null);
    }
  } catch {
    // Return local curated results immediately if Open Food Facts times out
  }

  const combined = [...localResults, ...remoteResults];
  const seen = new Set<string>();
  const ranked: Array<{ score: number; item: FoodLookupItem }> = [];

  for (const item of combined) {
    const key = normalizeSearchText(`${item.name} ${item.brand ?? ""}`);
    if (!key || seen.has(key)) continue;
    seen.add(key);

    const matchScore = scoreSearchMatch(query, {
      name: item.name,
      aliases: item.brand ? [item.brand] : undefined,
      extraText: item.servingLabel,
    });
    const sourceBoost = item.source === "curated" ? 120 : 0;
    ranked.push({
      score: matchScore + sourceBoost,
      item,
    });
  }

  ranked.sort((a, b) => b.score - a.score);

  return NextResponse.json({
    items: ranked.slice(0, 16).map((r) => r.item),
  });
}
