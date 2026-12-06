const RATE_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 25;

interface RateBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateBucket>();

export function checkRateLimit(clientKey: string): {
  allowed: boolean;
  retryAfterSec: number;
} {
  const now = Date.now();
  const existing = buckets.get(clientKey);

  if (!existing || now > existing.resetAt) {
    buckets.set(clientKey, { count: 1, resetAt: now + RATE_WINDOW_MS });
    // Prune stale entries occasionally
    if (buckets.size > 500) {
      for (const [k, v] of buckets.entries()) {
        if (now > v.resetAt) buckets.delete(k);
      }
    }
    return { allowed: true, retryAfterSec: 0 };
  }

  if (existing.count >= MAX_REQUESTS_PER_WINDOW) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export interface SafeChatMessage {
  role: "user" | "assistant";
  content: string;
}

export function sanitizeMessages(raw: unknown): SafeChatMessage[] {
  if (!Array.isArray(raw)) return [];
  const clean: SafeChatMessage[] = [];

  for (const item of raw.slice(-12)) {
    if (!item || typeof item !== "object") continue;
    const msg = item as Record<string, unknown>;
    // Strictly allowlist only user & assistant roles (never system/tool from client)
    if (msg.role !== "user" && msg.role !== "assistant") continue;
    if (typeof msg.content !== "string") continue;

    // Strip ASCII control chars except newlines/tabs and cap length
    const text = msg.content
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
      .trim()
      .slice(0, 1500);

    if (text.length > 0) {
      clean.push({ role: msg.role, content: text });
    }
  }

  return clean;
}
