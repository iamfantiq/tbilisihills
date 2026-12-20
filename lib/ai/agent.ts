// The bounded tool loop. Provider-independent: the live Anthropic provider and the
// deterministic test fixture both implement ModelSession.

import { executeTool, type ToolContext } from "./tools";
import type { AssistantRequest, ErrorCode, StreamEvent, ToolName } from "./types";

export interface ToolCall {
  id: string;
  name: string;
  input: unknown;
}

export type StopKind = "end" | "tool_use" | "refusal" | "max_tokens";

export interface StepResult {
  toolCalls: ToolCall[];
  stop: StopKind;
  usage?: { input: number; output: number; cacheRead: number };
}

export interface ModelSession {
  step(opts: { allowTools: boolean; onText: (d: string) => void; signal: AbortSignal }): Promise<StepResult>;
  addToolResults(results: { id: string; content: string; isError: boolean }[]): void;
}

export interface Provider {
  mode: "live" | "test";
  start(req: AssistantRequest, ctx: ToolContext): ModelSession;
}

export class AgentError extends Error {
  constructor(public code: ErrorCode, public retryable: boolean, message?: string) {
    super(message ?? code);
  }
}

export const AGENT_LIMITS = { modelCalls: 4, toolCalls: 6 } as const;

export interface AgentStats {
  modelCalls: number;
  toolCalls: number;
  tools: ToolName[];
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
}

/** Run one visitor turn. Emits stream events; throws AgentError for failures to report. */
export async function runAgent(
  provider: Provider,
  req: AssistantRequest,
  emit: (e: StreamEvent) => void,
  signal: AbortSignal,
): Promise<AgentStats> {
  const ctx: ToolContext = {
    locale: req.context.locale,
    page: req.context.page,
    activeListingId: req.context.activeListingId,
    shortlist: req.context.shortlist,
    criteria: req.context.constraints,
  };
  const stats: AgentStats = { modelCalls: 0, toolCalls: 0, tools: [], inputTokens: 0, outputTokens: 0, cacheReadTokens: 0 };
  const session = provider.start(req, ctx);
  let wroteText = false;

  for (let call = 0; call < AGENT_LIMITS.modelCalls; call++) {
    const last = call === AGENT_LIMITS.modelCalls - 1 || stats.toolCalls >= AGENT_LIMITS.toolCalls;
    const r = await session.step({
      allowTools: !last,
      signal,
      onText: (d) => {
        if (d) {
          wroteText = true;
          emit({ t: "text", d });
        }
      },
    });
    stats.modelCalls++;
    if (r.usage) {
      stats.inputTokens += r.usage.input;
      stats.outputTokens += r.usage.output;
      stats.cacheReadTokens += r.usage.cacheRead;
    }
    if (r.stop === "refusal") throw new AgentError("refusal", false);
    // A turn cut off at max_tokens may carry a truncated tool input: never run it.
    if (r.stop !== "tool_use" || !r.toolCalls.length) break;

    const results = r.toolCalls.map((tc) => {
      if (stats.toolCalls >= AGENT_LIMITS.toolCalls) {
        return { id: tc.id, content: JSON.stringify({ error: "Tool limit reached for this message. Answer with what you have." }), isError: true };
      }
      stats.toolCalls++;
      const name = tc.name as ToolName;
      stats.tools.push(name);
      emit({ t: "status", tool: name });
      const out = executeTool(tc.name, tc.input, ctx);
      for (const block of out.blocks) emit({ t: "block", block });
      if (out.constraints) emit({ t: "constraints", criteria: out.constraints });
      if (out.apply) emit({ t: "apply", criteria: out.apply.criteria, page: out.apply.page });
      return { id: tc.id, content: JSON.stringify(out.result), isError: out.isError };
    });
    session.addToolResults(results);
  }
  if (!wroteText && stats.toolCalls === 0) throw new AgentError("internal", true, "empty reply");
  return stats;
}
