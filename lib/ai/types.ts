// Wire types shared by the assistant API route and the chat UI.

import type { Locale } from "../i18n";
import type { VisitType } from "../enquiry";
import type { Criteria } from "./criteria";
import type { OwnershipCosts } from "./listings";
import type { Relaxation } from "./search";

export type PageKind = "home" | "properties" | "plots" | "listing" | "other";

export interface ChatTurn {
  role: "user" | "assistant";
  text: string;
}

/** Request body sent by the browser. Everything here is untrusted and validated server-side. */
export interface AssistantRequest {
  message: string;
  history: ChatTurn[];
  context: {
    locale: Locale;
    page: PageKind;
    /** Query string of the current results / plot map page, if any. */
    query: string;
    activeListingId: string | null;
    shortlist: string[];
    constraints: Criteria | null;
  };
}

export type ToolName =
  | "search_properties"
  | "get_property"
  | "compare_properties"
  | "calculate_ownership_costs"
  | "get_project_information"
  | "prepare_visit_request";

export type UIBlock =
  | {
      type: "results";
      criteria: Criteria;
      total: number;
      ids: string[];
      applied: boolean;
      excluded: { reserved: number; sold: number };
      relaxation: Relaxation | null;
    }
  | { type: "listing"; id: string }
  | { type: "comparison"; ids: string[] }
  | { type: "costs"; costs: OwnershipCosts }
  | { type: "sources"; links: { title: string; page: string }[] }
  | { type: "handoff"; ids: string[]; visit: VisitType; summary: string };

export type StreamEvent =
  | { t: "meta"; mode: "live" | "test" }
  | { t: "status"; tool: ToolName }
  | { t: "text"; d: string }
  | { t: "block"; block: UIBlock }
  | { t: "constraints"; criteria: Criteria }
  | { t: "apply"; criteria: Criteria; page: "properties" | "plots" }
  | { t: "done" }
  | { t: "error"; code: ErrorCode; retryable: boolean };

export type ErrorCode =
  | "bad_request"
  | "rate_limited"
  | "busy"
  | "unavailable"
  | "timeout"
  | "refusal"
  | "internal";
