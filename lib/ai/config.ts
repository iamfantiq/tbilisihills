// Assistant configuration from environment variables. Server-only (reads secrets).
// The API key is only ever read here and never sent to the browser.

export type AssistantMode = "live" | "test";

export interface PublicAssistantConfig {
  enabled: boolean;
  mode: AssistantMode | null;
}

const int = (v: string | undefined, fallback: number, min: number, max: number) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : fallback;
};

export function assistantMode(env: NodeJS.ProcessEnv = process.env): AssistantMode | null {
  if (env.AI_ASSISTANT_ENABLED === "false") return null;
  const production = env.VERCEL_ENV === "production";
  const hasKey = !!env.ANTHROPIC_API_KEY?.trim();
  const testRequested = env.AI_ASSISTANT_TEST_MODE === "1" || (env.NODE_ENV === "development" && !hasKey);
  // Scripted test replies are never served in production, whatever the variables say.
  if (testRequested && !production) return "test";
  return hasKey ? "live" : null;
}

/** What the page needs to know: whether to show entry points, and the label for test mode. */
export function publicAssistantConfig(): PublicAssistantConfig {
  const mode = assistantMode();
  return { enabled: mode !== null, mode };
}

export function serverAssistantConfig(env: NodeJS.ProcessEnv = process.env) {
  const effort = env.AI_ASSISTANT_EFFORT;
  return {
    mode: assistantMode(env),
    apiKey: env.ANTHROPIC_API_KEY?.trim() ?? "",
    model: env.ANTHROPIC_MODEL?.trim() || "claude-opus-5-5",
    effort: (effort === "medium" || effort === "high" ? effort : "low") as "low" | "medium" | "high",
    perMinute: int(env.AI_RATE_LIMIT_PER_MINUTE, 6, 1, 120),
    perDay: int(env.AI_RATE_LIMIT_PER_DAY, 40, 1, 5000),
    dailyCap: int(env.AI_DAILY_REQUEST_CAP, 1500, 1, 1_000_000),
    callTimeoutMs: 30_000,
    turnTimeoutMs: 50_000,
  };
}
