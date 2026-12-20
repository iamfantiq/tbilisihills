# Tbilisi Hills AI property advisor

A grounded chat advisor built on the Anthropic Messages API. The model answers only from
server-side, read-only tools over the site's own inventory and curated copy. Without
configuration it stays hidden, and the site works exactly as before.

## Setup

1. Copy `.env.example` to `.env.local`. On Vercel, add the variables in Project Settings →
   Environment Variables.
2. Set `ANTHROPIC_API_KEY`. It is read only on the server and never sent to the browser.
3. Redeploy. The entry points are rendered at build time, so a key added later needs a new
   deployment.
4. In the Anthropic Console, set a monthly spend limit for the key. The built-in limits run
   per server instance. They are not a global cap.

| Variable | Default | Purpose |
| --- | --- | --- |
| `AI_ASSISTANT_ENABLED` | `true` | `false` removes every entry point and disables `/api/assistant`. |
| `ANTHROPIC_API_KEY` | — | Required for live mode. |
| `ANTHROPIC_MODEL` | `claude-opus-5-5` | Model ID. |
| `AI_ASSISTANT_EFFORT` | `low` | Reasoning effort: `low`, `medium` or `high`. |
| `AI_ASSISTANT_TEST_MODE` | `0` | `1` turns on scripted replies, labelled "Test mode". This is not AI, and it is ignored when `VERCEL_ENV=production`. `next dev` uses test mode automatically when there is no key. |
| `AI_RATE_LIMIT_PER_MINUTE` | `6` | Requests per visitor (hashed IP) per minute, per instance. |
| `AI_RATE_LIMIT_PER_DAY` | `40` | Requests per visitor per day, per instance. |
| `AI_DAILY_REQUEST_CAP` | `1500` | Total requests per instance per day. |

The model calls use:
- adaptive thinking;
- strict tool schemas;
- prompt caching;
- server-side refusal fallbacks (`fallbacks: "default"`);
- a 30 s timeout per call and a 50 s limit per turn;
- at most 4 model calls and 6 tool calls per message.

## How it works

The code lives in `lib/ai/`:

- `tools.ts`: tool schemas and the executor.
  - The tools are `search_properties`, `get_property`, `compare_properties`,
    `calculate_ownership_costs`, `get_project_information` and `prepare_visit_request`.
  - Every input is validated again on the server.
  - Failures come back to the model as explanations.
- `criteria.ts` and `search.ts`: exact constraints mapped to the site's own URL filters.
  Chat results, the grid and the map therefore always agree.
  - A budget is never widened.
  - Sold listings never count as available.
  - When nothing matches, the search proposes one explicit relaxation.
- `listings.ts`: listing facts, comparisons and monthly fees. Fees use the site's
  `maintenance()` formula, so the model never does arithmetic.
- `project-info.ts`: a curated index of project facts. Each entry cites a page, and
  testimonials are excluded.
- `agent.ts`: the bounded tool loop, which is independent of the provider.
- `providers/anthropic.ts` runs live mode. `providers/fixture.ts` runs test mode.
- `app/api/assistant/route.ts`:
  - checks the origin and body size, and validates the request;
  - applies the rate limits;
  - streams NDJSON;
  - logs metadata only, never message text.

The UI lives in `components/assistant/`:

- One shared conversation, held in memory across client-side navigation.
- The panel loads on first open.
- It is a 420 px side panel at 1024 px and wider, and full screen below that.
- Nothing is ever sent or booked from the chat. Visit requests become an editable summary
  for the existing enquiry form or WhatsApp.

## Connecting real inventory

Listing data is sample data, labelled through `DATA_STATUS` in `lib/ai/source.ts`. To
connect real inventory:

1. Replace `properties` in `lib/inventory.ts` with the authoritative source, or load it in
   `lib/ai/source.ts`.
2. Keep the same `Property` shape so the filters, cards and tools keep working.
3. Set `DATA_STATUS` to `"live"` only while the source is current.
4. If the source is stale or unavailable, make the tools return an error so the assistant
   says what it cannot confirm.
5. Review `project-info.ts` against approved copy before launch.

## Tests

```bash
npm test                                   # unit tests (vitest)
AI_ASSISTANT_TEST_MODE=1 npm run build && npm start
node scripts/verify-assistant.cjs http://localhost:3000 ./shots   # UI journeys in test mode
node scripts/verify.cjs http://localhost:3000                      # existing site checks
```
