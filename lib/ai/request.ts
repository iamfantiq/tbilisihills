// Validation of the browser's request body. Everything from the client is untrusted.

import { getById } from "../inventory";
import { locales, type Locale } from "../i18n";
import { COMPARE_MAX_ITEMS } from "./source";
import { CriteriaError, parseCriteria, type Criteria } from "./criteria";
import { LISTING_ID } from "./listings";
import type { AssistantRequest, ChatTurn, PageKind } from "./types";

export const LIMITS = {
  bodyBytes: 32_000,
  messageChars: 1_000,
  historyTurns: 12,
  turnChars: 2_000,
  historyChars: 12_000,
  queryChars: 400,
} as const;

const PAGES: PageKind[] = ["home", "properties", "plots", "listing", "other"];

export class RequestError extends Error {}

/** Remove control characters (keeps newlines and tabs) and trim. */
export function cleanText(s: string): string {
  return s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, "").trim();
}

function str(v: unknown, field: string, max: number, allowEmpty = false): string {
  if (typeof v !== "string") throw new RequestError(`${field} must be text`);
  const s = cleanText(v);
  if (!allowEmpty && !s) throw new RequestError(`${field} is empty`);
  if (s.length > max) throw new RequestError(`${field} is too long`);
  return s;
}

function validId(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const id = v.trim().toUpperCase();
  return LISTING_ID.test(id) && getById(id) ? id : null;
}

export function parseAssistantRequest(body: unknown): AssistantRequest {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new RequestError("body must be an object");
  const b = body as Record<string, unknown>;
  const message = str(b.message, "message", LIMITS.messageChars);

  const rawHistory = b.history ?? [];
  if (!Array.isArray(rawHistory) || rawHistory.length > LIMITS.historyTurns * 2) throw new RequestError("history is too long");
  let history: ChatTurn[] = rawHistory.map((t, i) => {
    if (!t || typeof t !== "object") throw new RequestError("history entry is invalid");
    const role = (t as ChatTurn).role;
    if (role !== "user" && role !== "assistant") throw new RequestError("history role is invalid");
    return { role, text: str((t as ChatTurn).text, `history[${i}]`, LIMITS.turnChars, true) };
  });
  history = history.filter((t) => t.text).slice(-LIMITS.historyTurns);
  // Keep the most recent turns within the character budget.
  let total = 0;
  const kept: ChatTurn[] = [];
  for (let i = history.length - 1; i >= 0; i--) {
    total += history[i].text.length;
    if (total > LIMITS.historyChars) break;
    kept.unshift(history[i]);
  }
  history = normaliseRoles(kept);

  const c = (b.context ?? {}) as Record<string, unknown>;
  if (typeof c !== "object" || Array.isArray(c)) throw new RequestError("context is invalid");
  const locale = (locales as readonly string[]).includes(c.locale as string) ? (c.locale as Locale) : "en";
  const page = PAGES.includes(c.page as PageKind) ? (c.page as PageKind) : "other";
  const query = typeof c.query === "string" ? c.query.slice(0, LIMITS.queryChars) : "";
  const activeListingId = validId(c.activeListingId);
  const shortlist = Array.isArray(c.shortlist)
    ? Array.from(new Set(c.shortlist.map(validId).filter((x): x is string => !!x))).slice(0, COMPARE_MAX_ITEMS)
    : [];
  let constraints: Criteria | null = null;
  if (c.constraints) {
    try {
      constraints = parseCriteria(c.constraints);
    } catch (e) {
      if (!(e instanceof CriteriaError)) throw e;
      constraints = null;
    }
  }
  return { message, history, context: { locale, page, query, activeListingId, shortlist, constraints } };
}

/** The API needs alternating roles starting with the user; merge or drop anything else. */
function normaliseRoles(turns: ChatTurn[]): ChatTurn[] {
  const out: ChatTurn[] = [];
  for (const t of turns) {
    if (!out.length && t.role === "assistant") continue;
    const last = out[out.length - 1];
    if (last && last.role === t.role) last.text = `${last.text}\n\n${t.text}`;
    else out.push({ ...t });
  }
  // History must end with an assistant turn: the new message is the next user turn.
  if (out.length && out[out.length - 1].role === "user") out.pop();
  return out;
}

const QUERY_KEYS = new Set([
  "type", "status", "price", "beds", "view", "sort", "q", "avail", "cats", "pmin", "pmax", "lmin", "lmax",
  "gmin", "gmax", "bmin", "bmax", "vw", "sec", "sector", "pstatus", "pview", "parea", "area", "plot", "mode",
]);

/** The current page's filters, limited to known keys and plain values. */
export function pageFilters(query: string): Record<string, string> {
  const out: Record<string, string> = {};
  const sp = new URLSearchParams(query.startsWith("?") ? query.slice(1) : query);
  for (const [k, v] of sp) {
    if (QUERY_KEYS.has(k) && /^[\w,.\- ]{1,40}$/.test(v)) out[k] = v;
  }
  return out;
}
