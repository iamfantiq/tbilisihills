// Built-in rate limiting without an external service. Counters live in the server
// instance's memory: on Vercel each warm instance keeps its own counters, so the limits are
// per instance (a burst spread across several instances can exceed them). The daily cap
// bounds spend per instance; set a monthly spend limit in the Anthropic Console as the hard
// ceiling. Visitor IPs are hashed and never stored in clear text.

import { createHash, randomBytes } from "node:crypto";

const SALT = randomBytes(16).toString("hex");
const MINUTE = 60_000;
const DAY = 86_400_000;
const MAX_KEYS = 10_000;

interface Bucket {
  minute: number[];
  dayStart: number;
  dayCount: number;
}

const buckets = new Map<string, Bucket>();
let globalDay = { start: 0, count: 0 };

export function visitorKey(headers: Headers): string {
  const ip = headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "unknown";
  return createHash("sha256").update(SALT + ip).digest("hex").slice(0, 24);
}

export type LimitResult = { ok: true } | { ok: false; retryAfter: number; scope: "minute" | "day" | "global" };

export function checkRateLimit(
  key: string,
  limits: { perMinute: number; perDay: number; dailyCap: number },
  now = Date.now(),
): LimitResult {
  if (now - globalDay.start >= DAY) globalDay = { start: now, count: 0 };
  if (globalDay.count >= limits.dailyCap) {
    return { ok: false, retryAfter: Math.ceil((globalDay.start + DAY - now) / 1000), scope: "global" };
  }
  let b = buckets.get(key);
  if (!b) {
    if (buckets.size >= MAX_KEYS) prune(now);
    b = { minute: [], dayStart: now, dayCount: 0 };
    buckets.set(key, b);
  }
  b.minute = b.minute.filter((t) => now - t < MINUTE);
  if (now - b.dayStart >= DAY) {
    b.dayStart = now;
    b.dayCount = 0;
  }
  if (b.dayCount >= limits.perDay) return { ok: false, retryAfter: Math.ceil((b.dayStart + DAY - now) / 1000), scope: "day" };
  if (b.minute.length >= limits.perMinute) {
    return { ok: false, retryAfter: Math.max(1, Math.ceil((b.minute[0] + MINUTE - now) / 1000)), scope: "minute" };
  }
  b.minute.push(now);
  b.dayCount++;
  globalDay.count++;
  return { ok: true };
}

function prune(now: number) {
  for (const [k, b] of buckets) {
    if (now - b.dayStart >= DAY || (b.minute.length === 0 && b.dayCount === 0)) buckets.delete(k);
  }
  // Still full: drop the oldest entries.
  if (buckets.size >= MAX_KEYS) {
    const drop = Array.from(buckets.keys()).slice(0, Math.ceil(MAX_KEYS / 10));
    for (const k of drop) buckets.delete(k);
  }
}

/** Test helper. */
export function resetRateLimits() {
  buckets.clear();
  globalDay = { start: 0, count: 0 };
}
