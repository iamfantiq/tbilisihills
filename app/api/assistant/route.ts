import { AgentError, runAgent, type Provider } from "@/lib/ai/agent";
import { serverAssistantConfig } from "@/lib/ai/config";
import { anthropicProvider } from "@/lib/ai/providers/anthropic";
import { fixtureProvider } from "@/lib/ai/providers/fixture";
import { checkRateLimit, visitorKey } from "@/lib/ai/rate-limit";
import { LIMITS, parseAssistantRequest, RequestError } from "@/lib/ai/request";
import type { ErrorCode, StreamEvent } from "@/lib/ai/types";

// Tbilisi Hills AI property advisor. Streams newline-delimited JSON events.
// Never logs message text, contact details or keys: only metadata.

export const maxDuration = 60;

const json = (code: ErrorCode, status: number, extra: Record<string, unknown> = {}, headers: HeadersInit = {}) =>
  Response.json({ error: code, ...extra }, { status, headers: { "cache-control": "no-store", ...headers } });

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") !== "cross-site";
  try {
    return new URL(origin).host === (request.headers.get("x-forwarded-host") ?? request.headers.get("host"));
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const cfg = serverAssistantConfig();
  if (!cfg.mode) return json("unavailable", 503);
  if (!sameOrigin(request)) return json("bad_request", 403);
  if (!(request.headers.get("content-type") ?? "").includes("application/json")) return json("bad_request", 415);
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > LIMITS.bodyBytes) return json("bad_request", 413);

  const raw = await request.text();
  if (raw.length > LIMITS.bodyBytes) return json("bad_request", 413);
  let req;
  try {
    req = parseAssistantRequest(JSON.parse(raw));
  } catch (e) {
    return json("bad_request", 400, { detail: e instanceof RequestError ? e.message : "invalid json" });
  }

  const limit = checkRateLimit(visitorKey(request.headers), cfg);
  if (!limit.ok) {
    log({ outcome: "rate_limited", scope: limit.scope, mode: cfg.mode });
    return json("rate_limited", 429, { retryAfter: limit.retryAfter }, { "retry-after": String(limit.retryAfter) });
  }

  const provider: Provider =
    cfg.mode === "live"
      ? anthropicProvider({ apiKey: cfg.apiKey, model: cfg.model, effort: cfg.effort, timeoutMs: cfg.callTimeoutMs })
      : fixtureProvider();

  const deadline = new AbortController();
  const timer = setTimeout(() => deadline.abort(), cfg.turnTimeoutMs);
  const onClientAbort = () => deadline.abort();
  request.signal.addEventListener("abort", onClientAbort);
  const started = Date.now();
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let open = true;
      const emit = (e: StreamEvent) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
        } catch {
          open = false;
        }
      };
      emit({ t: "meta", mode: provider.mode });
      try {
        const stats = await runAgent(provider, req, emit, deadline.signal);
        emit({ t: "done" });
        log({ outcome: "ok", mode: provider.mode, ms: Date.now() - started, page: req.context.page, ...stats });
      } catch (e) {
        const err =
          e instanceof AgentError ? e : deadline.signal.aborted ? new AgentError("timeout", true) : new AgentError("internal", true);
        emit({ t: "error", code: err.code, retryable: err.retryable });
        log({ outcome: err.code, mode: provider.mode, ms: Date.now() - started, detail: err.message.slice(0, 400) });
      } finally {
        clearTimeout(timer);
        request.signal.removeEventListener("abort", onClientAbort);
        open = false;
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      }
    },
    cancel() {
      deadline.abort();
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

function log(data: Record<string, unknown>) {
  console.info("[assistant]", JSON.stringify(data));
}
