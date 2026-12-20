// Live provider: Anthropic Messages API with a manual, bounded tool loop. Server-only.

import Anthropic from "@anthropic-ai/sdk";
import type {
  BetaContentBlock,
  BetaContentBlockParam,
  BetaMessageParam,
  BetaToolUnion,
} from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { AgentError, type ModelSession, type Provider, type StepResult, type ToolCall } from "../agent";
import { pageContextBlock, SYSTEM_PROMPT } from "../prompt";
import { TOOL_DEFINITIONS, type ToolContext } from "../tools";
import type { AssistantRequest } from "../types";

export interface AnthropicOptions {
  apiKey: string;
  model: string;
  effort: "low" | "medium" | "high";
  /** Per-request timeout for one model call, in ms. */
  timeoutMs: number;
}

const MAX_TOKENS = 4096;

// Strict (grammar-constrained) schemas have a complexity budget; the search criteria's many
// optional fields exceed it ("Schema is too complex"). Search inputs are fully validated
// server-side by parseCriteria, so that one tool runs without strict mode.
const NON_STRICT = new Set(["search_properties"]);

const TOOLS: BetaToolUnion[] = TOOL_DEFINITIONS.map((t) => ({
  name: t.name,
  description: t.description,
  input_schema: t.input_schema as BetaToolUnion extends { input_schema: infer S } ? S : never,
  strict: !NON_STRICT.has(t.name),
})) as BetaToolUnion[];

/** Models that accept server-side refusal fallbacks. */
const FALLBACK_MODELS = /^claude-(opus-5|opus-5-5|sonnet-5-5|fable-5)/;

export function anthropicProvider(opts: AnthropicOptions): Provider {
  const client = new Anthropic({ apiKey: opts.apiKey, timeout: opts.timeoutMs, maxRetries: 1 });
  const fallbacks = FALLBACK_MODELS.test(opts.model);

  return {
    mode: "live",
    start(req: AssistantRequest, ctx: ToolContext): ModelSession {
      const messages: BetaMessageParam[] = req.history.map((t) => ({ role: t.role, content: t.text }));
      messages.push({
        role: "user",
        content: [
          { type: "text", text: pageContextBlock(req, ctx.criteria) },
          { type: "text", text: req.message },
        ],
      });

      return {
        async step({ allowTools, onText, signal }): Promise<StepResult> {
          let message;
          try {
            const stream = client.beta.messages.stream(
              {
                model: opts.model,
                max_tokens: MAX_TOKENS,
                system: SYSTEM_PROMPT,
                tools: TOOLS,
                tool_choice: allowTools ? { type: "auto" } : { type: "none" },
                thinking: { type: "adaptive" },
                output_config: { effort: opts.effort },
                cache_control: { type: "ephemeral" },
                messages,
                ...(fallbacks ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
              },
              { signal },
            );
            stream.on("text", (d) => onText(d));
            message = await stream.finalMessage();
          } catch (e) {
            throw mapError(e, signal);
          }

          const content = echoable(message.content);
          messages.push({ role: "assistant", content: content as BetaContentBlockParam[] });
          const toolCalls: ToolCall[] = content
            .filter((b): b is Extract<BetaContentBlock, { type: "tool_use" }> => b.type === "tool_use")
            .map((b) => ({ id: b.id, name: b.name, input: b.input }));

          const reason = message.stop_reason;
          const stop =
            reason === "refusal" ? "refusal" : reason === "max_tokens" ? "max_tokens" : reason === "tool_use" ? "tool_use" : "end";
          const u = message.usage;
          return {
            toolCalls: stop === "tool_use" ? toolCalls : [],
            stop,
            usage: {
              input: (u?.input_tokens ?? 0) + (u?.cache_creation_input_tokens ?? 0) + (u?.cache_read_input_tokens ?? 0),
              output: u?.output_tokens ?? 0,
              cacheRead: u?.cache_read_input_tokens ?? 0,
            },
          };
        },
        addToolResults(results) {
          messages.push({
            role: "user",
            content: results.map((r) => ({
              type: "tool_result" as const,
              tool_use_id: r.id,
              content: r.content,
              is_error: r.isError || undefined,
            })),
          });
        },
      };
    },
  };
}

/**
 * When a refusal fallback happened mid-turn, blocks produced before the last `fallback`
 * block by the declining model (thinking and unexecuted tool calls) must not be sent back.
 */
export function echoable(content: BetaContentBlock[]): BetaContentBlock[] {
  let last = -1;
  content.forEach((b, i) => {
    if (b.type === "fallback") last = i;
  });
  if (last < 0) return content;
  return content.filter(
    (b, i) => i >= last || !(b.type === "thinking" || b.type === "redacted_thinking" || b.type === "tool_use"),
  );
}

function mapError(e: unknown, signal: AbortSignal): AgentError {
  if (e instanceof AgentError) return e;
  if (signal.aborted || e instanceof Anthropic.APIUserAbortError) return new AgentError("timeout", true);
  if (e instanceof Anthropic.APIConnectionTimeoutError) return new AgentError("timeout", true);
  if (e instanceof Anthropic.RateLimitError) return new AgentError("busy", true);
  if (e instanceof Anthropic.InternalServerError) return new AgentError("busy", true);
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
    return new AgentError("unavailable", false, "credentials rejected");
  }
  if (e instanceof Anthropic.APIConnectionError) return new AgentError("unavailable", true, "connection failed");
  if (e instanceof Anthropic.APIError) {
    // API error messages describe the request shape, never visitor text: safe to log.
    const body = e.error as { error?: { type?: string; message?: string } } | undefined;
    const detail = `${body?.error?.type ?? "error"}: ${body?.error?.message ?? ""}`.replace(/\s+/g, " ").slice(0, 300);
    return new AgentError("internal", true, `api status ${e.status ?? "?"} ${detail} req ${e.requestID ?? "?"}`);
  }
  return new AgentError("internal", true, "unexpected error");
}
