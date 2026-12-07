"use client";

const TESSERACT_CDN =
  "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
const HTML5_QRCODE_CDN =
  "https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js";

const loadedScripts = new Map<string, Promise<void>>();

export function loadExternalScript(src: string): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Browser required"));
  }
  const existing = loadedScripts.get(src);
  if (existing) return existing;

  const promise = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      loadedScripts.delete(src);
      reject(new Error(`Failed to load ${src}`));
    };
    document.head.appendChild(script);
  });

  loadedScripts.set(src, promise);
  return promise;
}

export interface ParsedNutritionLabel {
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  sugarPer100g: number;
  fatPer100g: number;
  fiberPer100g: number;
  sodiumMgPer100g: number;
  defaultGrams: number;
  unitLabel: "g" | "ml";
  matchedFieldsCount: number;
  rawText: string;
}

function matchFirstNumber(text: string, patterns: RegExp[]): number | null {
  for (const re of patterns) {
    const m = text.match(re);
    if (m?.[1]) {
      const n = Number(m[1].replace(",", "."));
      if (Number.isFinite(n) && n >= 0) return n;
    }
  }
  return null;
}

export function parseNutritionLabelText(rawText: string): ParsedNutritionLabel {
  const cleaned = rawText.replace(/\r/g, "\n").replace(/[|]/g, " ");
  const lower = cleaned.toLowerCase();

  // Detect whether label values are already per 100g/ml or per serving
  const isPer100 = /per\s*100\s*(?:g|ml)/i.test(cleaned);
  const servingMatch = lower.match(
    /(?:serving\s*size|per\s*serving|portion)[^\d\n]{0,25}(\d+(?:[.,]\d+)?)\s*(g|ml)\b/
  );
  const parsedServingQty = servingMatch
    ? Number(servingMatch[1].replace(",", "."))
    : null;
  const unitLabel: "g" | "ml" =
    servingMatch?.[2] === "ml" || /\b100\s*ml\b/i.test(cleaned) ? "ml" : "g";

  const divisor =
    !isPer100 && parsedServingQty && parsedServingQty > 0
      ? parsedServingQty / 100
      : 1;

  const scaleTo100 = (val: number | null) =>
    val !== null ? Math.round((val / divisor) * 10) / 10 : 0;

  let calories = matchFirstNumber(lower, [
    /calories[^\d\n]{0,16}(\d+(?:[.,]\d+)?)/,
    /energy[^\d\n]{0,20}(\d+(?:[.,]\d+)?)\s*kcal/,
    /(\d+(?:[.,]\d+)?)\s*kcal/,
  ]);
  if (calories === null) {
    const kj = matchFirstNumber(lower, [/energy[^\d\n]{0,20}(\d+(?:[.,]\d+)?)\s*kj/]);
    if (kj !== null) calories = Math.round(kj / 4.184);
  }

  const protein = matchFirstNumber(lower, [
    /protein[^\d\n]{0,16}(\d+(?:[.,]\d+)?)\s*g?/,
  ]);
  const carbs = matchFirstNumber(lower, [
    /(?:total\s*)?carbohydrat(?:e|es)[^\d\n]{0,16}(\d+(?:[.,]\d+)?)\s*g?/,
    /\bcarbs?\b[^\d\n]{0,16}(\d+(?:[.,]\d+)?)\s*g?/,
  ]);
  const sugar = matchFirstNumber(lower, [
    /(?:total\s*)?sugars?[^\d\n]{0,16}(\d+(?:[.,]\d+)?)\s*g?/,
  ]);
  const fat = matchFirstNumber(lower, [
    /(?:total\s*)?fat[^\d\n]{0,16}(\d+(?:[.,]\d+)?)\s*g?/,
  ]);
  const fiber = matchFirstNumber(lower, [
    /(?:dietary\s*)?fib(?:er|re)[^\d\n]{0,16}(\d+(?:[.,]\d+)?)\s*g?/,
  ]);

  let sodiumMg = matchFirstNumber(lower, [
    /sodium[^\d\n]{0,16}(\d+(?:[.,]\d+)?)\s*mg/,
  ]);
  if (sodiumMg === null) {
    const saltG = matchFirstNumber(lower, [
      /salt[^\d\n]{0,16}(\d+(?:[.,]\d+)?)\s*g/,
    ]);
    if (saltG !== null) sodiumMg = Math.round(saltG * 400);
  }

  const matchedFieldsCount = [
    calories,
    protein,
    carbs,
    sugar,
    fat,
    fiber,
    sodiumMg,
  ].filter((v) => v !== null).length;

  return {
    caloriesPer100g: scaleTo100(calories),
    proteinPer100g: scaleTo100(protein),
    carbsPer100g: scaleTo100(carbs),
    sugarPer100g: scaleTo100(sugar),
    fatPer100g: scaleTo100(fat),
    fiberPer100g: scaleTo100(fiber),
    sodiumMgPer100g: Math.round(scaleTo100(sodiumMg)),
    defaultGrams:
      parsedServingQty && parsedServingQty > 0
        ? Math.round(parsedServingQty)
        : 100,
    unitLabel,
    matchedFieldsCount,
    rawText: cleaned.trim(),
  };
}

async function recognizeImageText(
  file: File,
  onProgress?: (pct: number) => void
): Promise<string> {
  await loadExternalScript(TESSERACT_CDN);
  const win = window as unknown as {
    Tesseract?: {
      recognize: (
        image: File,
        lang: string,
        opts?: {
          logger?: (m: { status?: string; progress?: number }) => void;
        }
      ) => Promise<{ data?: { text?: string } }>;
    };
  };

  if (!win.Tesseract?.recognize) {
    throw new Error("On-device OCR engine failed to initialize.");
  }

  const result = await win.Tesseract.recognize(file, "eng", {
    logger: (m) => {
      if (
        m?.status === "recognizing text" &&
        typeof m.progress === "number" &&
        onProgress
      ) {
        onProgress(Math.round(m.progress * 100));
      }
    },
  });

  return result?.data?.text ?? "";
}

export async function runOnDeviceLabelOcr(
  file: File,
  onProgress?: (pct: number) => void
): Promise<ParsedNutritionLabel> {
  const text = await recognizeImageText(file, onProgress);
  return parseNutritionLabelText(text);
}

export interface ParsedSupplementLabel {
  name: string;
  dosage: string;
  timing: "Morning" | "Pre-Workout" | "Post-Workout" | "With Meal" | "Before Bed";
  notes: string;
  rawText: string;
}

export function parseSupplementLabelText(rawText: string): ParsedSupplementLabel {
  const cleaned = rawText.replace(/\r/g, "\n").replace(/[|]/g, " ");
  const lower = cleaned.toLowerCase();

  const knownMap: Array<{
    re: RegExp;
    name: string;
    timing: ParsedSupplementLabel["timing"];
  }> = [
    { re: /\bcreatine\b/, name: "Creatine Monohydrate", timing: "Post-Workout" },
    { re: /\bwhey\b|\bisolate\b/, name: "Whey Protein Isolate", timing: "Post-Workout" },
    { re: /\bcasein\b/, name: "Casein Protein", timing: "Before Bed" },
    { re: /\bomega[\s-]*3\b|\bfish\s*oil\b/, name: "Omega-3 Fish Oil", timing: "With Meal" },
    { re: /\bvitamin\s*d3?\b/, name: "Vitamin D3", timing: "Morning" },
    { re: /\bmagnesium\b/, name: "Magnesium Glycinate", timing: "Before Bed" },
    { re: /\bzinc\b/, name: "Zinc", timing: "With Meal" },
    { re: /\bashwagandha\b/, name: "Ashwagandha", timing: "Before Bed" },
    { re: /\bpre[\s-]*workout\b|\bcitrulline\b|\bbeta[\s-]*alanine\b/, name: "Pre-Workout", timing: "Pre-Workout" },
    { re: /\belectrolyte/, name: "Electrolytes", timing: "Pre-Workout" },
    { re: /\bmultivitamin\b/, name: "Multivitamin", timing: "Morning" },
    { re: /\bcollagen\b/, name: "Collagen Peptides", timing: "Morning" },
    { re: /\bmelatonin\b/, name: "Melatonin", timing: "Before Bed" },
  ];

  const matched = knownMap.find((k) => k.re.test(lower));
  const lines = cleaned
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length >= 3 && !/^supplement\s*facts/i.test(l));

  const name = matched?.name || lines[0]?.slice(0, 60) || "Scanned Supplement";

  const servingMatch = cleaned.match(
    /(?:serving\s*size|dosage|take)[:\s-]*([^\n]{2,32})/i
  );
  const amountUnitMatch = cleaned.match(
    /\b(\d+(?:\.\d+)?\s*(?:mg|mcg|g|iu|ml|scoop|scoops|capsule|capsules|tablet|tablets|softgel|softgels))\b/i
  );
  const dosage = (servingMatch?.[1] || amountUnitMatch?.[1] || "1 serving")
    .trim()
    .slice(0, 40);

  let timing: ParsedSupplementLabel["timing"] = matched?.timing ?? "Morning";
  if (/\bbefore\s*bed\b|\bbedtime\b|\bsleep\b/.test(lower)) timing = "Before Bed";
  else if (/\bpre[\s-]*workout\b|\bbefore\s*exercise\b/.test(lower)) timing = "Pre-Workout";
  else if (/\bpost[\s-]*workout\b|\bafter\s*workout\b/.test(lower)) timing = "Post-Workout";
  else if (/\bwith\s*(?:a\s*)?meal\b|\bwith\s*food\b/.test(lower)) timing = "With Meal";

  return {
    name,
    dosage,
    timing,
    notes: "Scanned from supplement label",
    rawText: cleaned.trim(),
  };
}

export async function runOnDeviceSupplementOcr(
  file: File,
  onProgress?: (pct: number) => void
): Promise<ParsedSupplementLabel> {
  const text = await recognizeImageText(file, onProgress);
  return parseSupplementLabelText(text);
}

export async function loadHtml5Qrcode(): Promise<{
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Html5Qrcode: any;
}> {
  await loadExternalScript(HTML5_QRCODE_CDN);
  const win = window as unknown as {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Html5Qrcode?: any;
  };
  if (!win.Html5Qrcode) {
    throw new Error("Barcode scanner library failed to load.");
  }
  return { Html5Qrcode: win.Html5Qrcode };
}

export async function detectBarcodeFromFile(file: File): Promise<string | null> {
  // Fast native BarcodeDetector on Android Chrome / Desktop Chrome
  const win = window as unknown as {
    BarcodeDetector?: new (opts: { formats: string[] }) => {
      detect: (src: ImageBitmap) => Promise<Array<{ rawValue?: string }>>;
    };
  };

  if (typeof win.BarcodeDetector === "function" && typeof createImageBitmap === "function") {
    try {
      const detector = new win.BarcodeDetector({
        formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128"],
      });
      const bitmap = await createImageBitmap(file);
      const found = await detector.detect(bitmap);
      bitmap.close();
      const code = found?.[0]?.rawValue?.trim();
      if (code && /^\d{8,14}$/.test(code)) return code;
    } catch {
      // Fall through to html5-qrcode
    }
  }

  // Fallback for iPhone Safari via html5-qrcode scanFile
  const { Html5Qrcode } = await loadHtml5Qrcode();
  const tempId = "ironpulse-barcode-file-tmp";
  let el = document.getElementById(tempId);
  if (!el) {
    el = document.createElement("div");
    el.id = tempId;
    el.style.display = "none";
    document.body.appendChild(el);
  }
  const scanner = new Html5Qrcode(tempId);
  try {
    const decoded: string = await scanner.scanFile(file, false);
    const clean = decoded?.trim();
    return clean && /^\d{8,14}$/.test(clean) ? clean : null;
  } finally {
    try {
      scanner.clear();
    } catch {
      // ignore
    }
  }
}
