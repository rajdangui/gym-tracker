/**
 * Shared client+server SEO search scoring with:
 * - Accent/punctuation normalization
 * - Common fitness & Indian/Goan food spelling normalization
 * - Multi-token (any-order) matching
 * - Bounded Levenshtein typo tolerance
 */

const SPELLING_NORMALIZATIONS: Array<[RegExp, string]> = [
  [/\bbiriyani\b/g, "biryani"],
  [/\bbiryani\b/g, "biryani"],
  [/\bomlet\b/g, "omelette"],
  [/\bomelet\b/g, "omelette"],
  [/\bross\b/g, "ros"],
  [/\bkafreal\b/g, "cafreal"],
  [/\bkafrial\b/g, "cafreal"],
  [/\bcafrial\b/g, "cafreal"],
  [/\bchiken\b/g, "chicken"],
  [/\bchikn\b/g, "chicken"],
  [/\bpanneer\b/g, "paneer"],
  [/\bpanir\b/g, "paneer"],
  [/\bprotien\b/g, "protein"],
  [/\bcreatin\b/g, "creatine"],
  [/\bway\b/g, "whey"],
  [/\bchapathi\b/g, "chapati"],
  [/\bchappati\b/g, "chapati"],
  [/\bdaal\b/g, "dal"],
  [/\bcurd\b/g, "curd"],
  [/\bdhai\b/g, "dahi"],
  [/\byoghurt\b/g, "yogurt"],
  [/\bshake\b/g, "shake"],
  [/\bbhaji\b/g, "bhaji"],
  [/\bparota\b/g, "paratha"],
  [/\bparotta\b/g, "paratha"],
  [/\bshaakuti\b/g, "xacuti"],
  [/\bshakuti\b/g, "xacuti"],
  [/\bshacuti\b/g, "xacuti"],
  [/\bvindalo\b/g, "vindaloo"],
  [/\bthali\b/g, "thali"],
  [/\bpav\b/g, "pav"],
  [/\bpao\b/g, "pav"],
];

export function normalizeSearchText(input: string): string {
  let s = input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  for (const [pattern, replacement] of SPELLING_NORMALIZATIONS) {
    s = s.replace(pattern, replacement);
  }
  return s;
}

export function tokenizeSearch(input: string): string[] {
  const norm = normalizeSearchText(input);
  if (!norm) return [];
  return norm.split(" ").filter(Boolean);
}

function boundedEditDistance(a: string, b: string, maxDist = 2): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > maxDist) return maxDist + 1;
  const n = a.length;
  const m = b.length;
  let prev = Array.from({ length: m + 1 }, (_, j) => j);
  for (let i = 1; i <= n; i++) {
    const curr = [i];
    let rowMin = i;
    for (let j = 1; j <= m; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const val = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
      curr.push(val);
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    prev = curr;
  }
  return prev[m];
}

export interface SearchableFields {
  name: string;
  aliases?: string[];
  extraText?: string;
}

/**
 * Returns a relevance score >= 0 (0 means no meaningful match).
 */
export function scoreSearchMatch(
  query: string,
  fields: SearchableFields
): number {
  const qNorm = normalizeSearchText(query);
  if (!qNorm) return 0;

  const qTokens = qNorm.split(" ").filter(Boolean);
  const nameNorm = normalizeSearchText(fields.name);
  const nameTokens = nameNorm.split(" ").filter(Boolean);
  const aliasNorms = (fields.aliases ?? []).map(normalizeSearchText).filter(Boolean);
  const extraNorm = fields.extraText ? normalizeSearchText(fields.extraText) : "";
  const combinedNorm = [nameNorm, ...aliasNorms, extraNorm].filter(Boolean).join(" ");
  const combinedTokens = combinedNorm.split(" ").filter(Boolean);

  // 1. Exact & prefix matches on primary name
  if (nameNorm === qNorm) return 1000;
  if (nameNorm.startsWith(qNorm)) return 880;
  if (aliasNorms.some((a) => a === qNorm)) return 850;
  if (aliasNorms.some((a) => a.startsWith(qNorm))) return 780;

  // 2. Word-prefix match in name
  if (nameTokens.some((t) => t.startsWith(qNorm))) return 740;
  if (nameNorm.includes(qNorm)) return 700;
  if (aliasNorms.some((a) => a.includes(qNorm))) return 640;

  // 3. Multi-token matching (handles any word order, e.g. "omlet ros", "meal thick ripped")
  if (qTokens.length > 0) {
    let exactOrPrefixHits = 0;
    let fuzzyHits = 0;

    for (const qt of qTokens) {
      const hasDirect = combinedTokens.some(
        (ct) => ct === qt || ct.startsWith(qt) || (qt.length >= 3 && ct.includes(qt))
      );
      if (hasDirect) {
        exactOrPrefixHits += 1;
        continue;
      }

      if (qt.length >= 4) {
        const maxDist = qt.length >= 7 ? 2 : 1;
        const hasFuzzy = combinedTokens.some(
          (ct) => ct.length >= 3 && boundedEditDistance(qt, ct, maxDist) <= maxDist
        );
        if (hasFuzzy) {
          fuzzyHits += 1;
        }
      }
    }

    const totalMatched = exactOrPrefixHits + fuzzyHits;
    if (totalMatched === qTokens.length) {
      // All tokens matched! Bonus if they all matched in the name itself
      const allInName = qTokens.every((qt) =>
        nameTokens.some((nt) => nt.startsWith(qt) || nt.includes(qt))
      );
      const base = allInName ? 600 : 500;
      return base + exactOrPrefixHits * 25 - fuzzyHits * 35;
    }

    // Partial multi-token match (only when query has 2+ words and at least half match)
    if (qTokens.length >= 2 && exactOrPrefixHits >= Math.ceil(qTokens.length / 2)) {
      return 220 + exactOrPrefixHits * 40;
    }

    // Single-token fuzzy typo fallback (e.g., "banch", "creatin", "biriyani")
    if (qTokens.length === 1 && fuzzyHits === 1) {
      return 260;
    }
  }

  if (extraNorm.includes(qNorm)) return 180;

  return 0;
}
