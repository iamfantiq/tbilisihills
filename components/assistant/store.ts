"use client";

// One shared conversation for every entry point. Module-level state survives client-side
// navigation (the layout persists) and is dropped on a full reload. Nothing is persisted.

import { useSyncExternalStore } from "react";
import type { Criteria, CriteriaKey } from "@/lib/ai/criteria";
import type { AssistantRequest, ChatTurn, ErrorCode, PageKind, StreamEvent, ToolName, UIBlock } from "@/lib/ai/types";
import type { Locale } from "@/lib/i18n";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "notice";
  text: string;
  blocks: UIBlock[];
  /** Listing the visitor was looking at when they asked. */
  listingId?: string | null;
  error?: { code: ErrorCode | "offline"; retryable: boolean; retryAfter?: number };
  stopped?: boolean;
}

export interface AppliedView {
  /** URL to go back to (path + search). */
  previous: string;
  page: "properties" | "plots";
}

export interface AssistantState {
  open: boolean;
  messages: ChatMessage[];
  streaming: boolean;
  tool: ToolName | null;
  constraints: Criteria | null;
  mode: "live" | "test" | null;
  /** A question to send as soon as the panel is ready (from an entry point). */
  pendingAsk: string | null;
  /** Listing whose context the visitor removed; not sent until the page changes. */
  ignoredListing: string | null;
  applied: AppliedView | null;
}

export interface SendContext {
  locale: Locale;
  page: PageKind;
  query: string;
  activeListingId: string | null;
  shortlist: string[];
}

const initial: AssistantState = {
  open: false,
  messages: [],
  streaming: false,
  tool: null,
  constraints: null,
  mode: null,
  pendingAsk: null,
  ignoredListing: null,
  applied: null,
};

let state = initial;
const listeners = new Set<() => void>();
let controller: AbortController | null = null;
let returnFocus: HTMLElement | null = null;
let counter = 0;
const uid = () => `m${Date.now().toString(36)}${(counter++).toString(36)}`;

function set(patch: Partial<AssistantState> | ((s: AssistantState) => Partial<AssistantState>)) {
  state = { ...state, ...(typeof patch === "function" ? patch(state) : patch) };
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useAssistant() {
  return useSyncExternalStore(subscribe, () => state, () => initial);
}

export const getAssistantState = () => state;

// --- Panel ---------------------------------------------------------------------------

export function openAssistant(opts: { ask?: string; from?: HTMLElement | null } = {}) {
  returnFocus = opts.from ?? (document.activeElement as HTMLElement | null);
  const ask = opts.ask?.trim();
  set({ open: true, pendingAsk: ask ? ask.slice(0, 1000) : state.pendingAsk });
}

export function closeAssistant() {
  set({ open: false });
  const el = returnFocus;
  returnFocus = null;
  if (el && document.contains(el)) requestAnimationFrame(() => el.focus());
}

export const takePendingAsk = () => {
  const ask = state.pendingAsk;
  if (ask) set({ pendingAsk: null });
  return ask;
};

export function clearConversation() {
  controller?.abort();
  set({ messages: [], streaming: false, tool: null, constraints: null, ignoredListing: null, pendingAsk: null });
}

export function removeConstraint(key: CriteriaKey) {
  if (!state.constraints) return;
  const next = { ...state.constraints };
  delete next[key];
  set({ constraints: Object.keys(next).length ? next : null });
}

export const clearConstraints = () => set({ constraints: null });
export const ignoreListing = (id: string | null) => set({ ignoredListing: id });
export const setApplied = (applied: AppliedView | null) => set({ applied });

export function addNotice(text: string) {
  set((s) => ({ messages: [...s.messages, { id: uid(), role: "notice", text, blocks: [] }] }));
}

// --- Sending -------------------------------------------------------------------------

const HISTORY_TURNS = 12;

function historyText(m: ChatMessage): string {
  // Give the model the IDs the visitor saw, so "the second one" stays resolvable.
  const ids = m.blocks.flatMap((b) =>
    b.type === "results" || b.type === "comparison" || b.type === "handoff" ? b.ids : b.type === "listing" ? [b.id] : [],
  );
  const tag = ids.length ? `\n[Listings shown: ${Array.from(new Set(ids)).join(", ")}]` : "";
  return (m.text + tag).slice(0, 2000);
}

function buildHistory(): ChatTurn[] {
  return state.messages
    .filter((m) => (m.role === "user" || m.role === "assistant") && !m.error && (m.text || m.blocks.length))
    .slice(-HISTORY_TURNS)
    .map((m) => ({ role: m.role as "user" | "assistant", text: historyText(m) || "…" }));
}

export type ApplyHandler = (criteria: Criteria, page: "properties" | "plots") => void;

export async function sendMessage(text: string, ctx: SendContext, onApply: ApplyHandler) {
  const message = text.trim().slice(0, 1000);
  if (!message || state.streaming) return;

  const activeListingId = ctx.activeListingId && ctx.activeListingId !== state.ignoredListing ? ctx.activeListingId : null;
  const body: AssistantRequest = {
    message,
    history: buildHistory(),
    context: { ...ctx, activeListingId, constraints: state.constraints },
  };
  const userMsg: ChatMessage = { id: uid(), role: "user", text: message, blocks: [], listingId: activeListingId };
  const reply: ChatMessage = { id: uid(), role: "assistant", text: "", blocks: [] };
  set((s) => ({ messages: [...s.messages, userMsg, reply], streaming: true, tool: null }));

  const patchReply = (p: Partial<ChatMessage> | ((m: ChatMessage) => Partial<ChatMessage>)) =>
    set((s) => ({
      messages: s.messages.map((m) => (m.id === reply.id ? { ...m, ...(typeof p === "function" ? p(m) : p) } : m)),
    }));

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    patchReply({ error: { code: "offline", retryable: true } });
    set({ streaming: false });
    return;
  }

  controller = new AbortController();
  const signal = controller.signal;
  try {
    const res = await fetch("/api/assistant", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
    if (!res.ok || !res.body) {
      let code: ErrorCode = "internal";
      let retryAfter: number | undefined;
      try {
        const j = await res.json();
        if (typeof j.error === "string") code = j.error as ErrorCode;
        if (typeof j.retryAfter === "number") retryAfter = j.retryAfter;
      } catch {}
      if (res.status === 429) code = "rate_limited";
      patchReply({ error: { code, retryable: code !== "unavailable" && code !== "bad_request", retryAfter } });
      return;
    }
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      let nl: number;
      while ((nl = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (line) handleEvent(JSON.parse(line) as StreamEvent, patchReply, onApply);
      }
    }
  } catch {
    if (signal.aborted) patchReply({ stopped: true });
    else patchReply({ error: { code: navigator.onLine === false ? "offline" : "internal", retryable: true } });
  } finally {
    controller = null;
    set({ streaming: false, tool: null });
  }
}

function handleEvent(
  e: StreamEvent,
  patchReply: (p: Partial<ChatMessage> | ((m: ChatMessage) => Partial<ChatMessage>)) => void,
  onApply: ApplyHandler,
) {
  switch (e.t) {
    case "meta":
      set({ mode: e.mode });
      break;
    case "status":
      set({ tool: e.tool });
      break;
    case "text":
      set({ tool: null });
      patchReply((m) => ({ text: m.text + e.d }));
      break;
    case "block":
      patchReply((m) => ({ blocks: mergeBlocks(m.blocks, e.block) }));
      break;
    case "constraints":
      set({ constraints: Object.keys(e.criteria).length ? e.criteria : null });
      break;
    case "apply":
      onApply(e.criteria, e.page);
      break;
    case "error":
      patchReply({ error: { code: e.code, retryable: e.retryable } });
      break;
  }
}

/** One block per kind per reply: a later search in the same turn replaces the earlier one. */
function mergeBlocks(blocks: UIBlock[], next: UIBlock): UIBlock[] {
  return [...blocks.filter((b) => b.type !== next.type), next];
}

export function cancelMessage() {
  controller?.abort();
}

/** Remove the failed reply and its question, and return the question to resend. */
export function takeRetry(): string | null {
  const msgs = state.messages;
  const last = msgs[msgs.length - 1];
  const prev = msgs[msgs.length - 2];
  if (!last || last.role !== "assistant" || !prev || prev.role !== "user") return null;
  set({ messages: msgs.slice(0, -2) });
  return prev.text;
}
