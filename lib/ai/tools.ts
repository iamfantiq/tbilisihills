// Tool definitions (model-facing JSON schemas) and the executor. Every input is treated as
// untrusted and validated here, whatever the schema promised. Tools are read-only: they
// read the inventory and curated site copy and never write, fetch URLs or run code.

import { VISIT_TYPES, type VisitType } from "../enquiry";
import { formatArea, formatUSD, getById, type Property } from "../inventory";
import type { Locale } from "../i18n";
import {
  CriteriaError,
  criteriaPath,
  isPlotOnly,
  mergeCriteria,
  parseCriteria,
  type Criteria,
} from "./criteria";
import {
  CompareError,
  ListingError,
  calculateOwnershipCosts,
  compactFacts,
  compareForModel,
  costsForModel,
  listingFacts,
  normalizeId,
  resolveComparison,
  resolveListing,
} from "./listings";
import { PROJECT_TOPICS, projectInformation, type ProjectTopic } from "./project-info";
import { searchProperties } from "./search";
import { COMPARE_MAX_ITEMS, DATA_STATUS } from "./source";
import type { PageKind, ToolName, UIBlock } from "./types";

export const CARD_LIMIT = 3;
const MODEL_LIST_LIMIT = 6;

export interface ToolContext {
  locale: Locale;
  page: PageKind;
  activeListingId: string | null;
  shortlist: string[];
  /** Current search constraints. Updated by search_properties during the turn. */
  criteria: Criteria | null;
}

export interface ToolOutcome {
  /** JSON-serialisable result for the model. */
  result: unknown;
  isError: boolean;
  blocks: UIBlock[];
  constraints?: Criteria;
  apply?: { criteria: Criteria; page: "properties" | "plots" };
}

// --- Schemas ---------------------------------------------------------------------------

const criteriaSchema = {
  type: "object",
  additionalProperties: false,
  description:
    "Exact constraints. Include only what the visitor asked for. Money in US dollars, areas in m². Never widen a limit the visitor gave.",
  properties: {
    categories: {
      type: "array",
      items: { type: "string", enum: ["apartment", "semi", "villa", "plot"] },
      description: "apartment, semi (semi-detached house), villa, plot (land). Omit for any type.",
    },
    availability: {
      type: "string",
      enum: ["available", "available_or_reserved", "any"],
      description: "Default available. Use any only if the visitor explicitly asks to see sold listings.",
    },
    readiness: { type: "string", enum: ["ready", "under_construction"], description: "Homes only." },
    priceMin: { type: "number" },
    priceMax: { type: "number" },
    livingMin: { type: "number", description: "Living area m² (homes)." },
    livingMax: { type: "number" },
    landMin: { type: "number", description: "Land/plot area m²." },
    landMax: { type: "number" },
    bedroomsMin: { type: "integer" },
    bedroomsMax: { type: "integer" },
    views: { type: "array", items: { type: "string", enum: ["golf", "monastery", "city", "forest", "valley"] } },
    sectors: {
      type: "array",
      items: { type: "string" },
      description: "Masterplan sector codes such as AB1, B, V, C, C2. Only when the visitor names a sector.",
    },
    sort: { type: "string", enum: ["recommended", "price-asc", "price-desc", "area-desc"] },
  },
} as const;

const idSchema = { type: "string", description: "Listing ID as shown on the site, e.g. C2-10, AB1-11, V-02." } as const;

export interface ToolDefinition {
  name: ToolName;
  description: string;
  input_schema: Record<string, unknown>;
}

export const TOOL_DEFINITIONS: ToolDefinition[] = [
  {
    name: "search_properties",
    description:
      "Search Tbilisi Hills homes and land plots with exact constraints. Returns the number of matches, the best few, how many reserved/sold listings were left out, and, when nothing matches, one suggested relaxation. Use mode=refine to add to or change the current constraints (shown in page_context), mode=new to start over.",
    input_schema: {
      type: "object",
      additionalProperties: false,
      properties: {
        criteria: criteriaSchema,
        mode: { type: "string", enum: ["new", "refine"] },
        apply_to_current_view: {
          type: "boolean",
          description:
            "true only when the visitor explicitly asks to filter the page they are looking at (e.g. 'filter the map to these', 'show these on the page'). Otherwise false.",
        },
      },
      required: ["criteria", "mode", "apply_to_current_view"],
    },
  },
  {
    name: "get_property",
    description: "Facts for one listing: price, status, readiness, areas, bedrooms, view, sector, utilities, highlights and page link.",
    input_schema: { type: "object", additionalProperties: false, properties: { id: idSchema }, required: ["id"] },
  },
  {
    name: "compare_properties",
    description: `Side-by-side comparison of 2 to ${COMPARE_MAX_ITEMS} listings, with precomputed differences. Use the IDs the visitor means; 'these' refers to the shortlist in page_context.`,
    input_schema: {
      type: "object",
      additionalProperties: false,
      properties: { ids: { type: "array", items: idSchema } },
      required: ["ids"],
    },
  },
  {
    name: "calculate_ownership_costs",
    description:
      "Monthly maintenance fees for one listing, computed with the site's published formula. Use this for any question about monthly or running costs; never calculate amounts yourself.",
    input_schema: { type: "object", additionalProperties: false, properties: { id: idSchema }, required: ["id"] },
  },
  {
    name: "get_project_information",
    description:
      "Curated, sourced facts about the Tbilisi Hills project (amenities, golf, location, utilities, security, buying process, visits, contact). Use for any project question instead of general knowledge.",
    input_schema: {
      type: "object",
      additionalProperties: false,
      properties: { topics: { type: "array", items: { type: "string", enum: [...PROJECT_TOPICS] } } },
      required: ["topics"],
    },
  },
  {
    name: "prepare_visit_request",
    description:
      "Show the visitor an editable visit/enquiry summary with buttons to open the enquiry form or WhatsApp. Nothing is sent or booked: the visitor reviews and sends it themselves. Use when they want a visit, a video tour or to contact sales.",
    input_schema: {
      type: "object",
      additionalProperties: false,
      properties: {
        ids: { type: "array", items: idSchema, description: `0 to ${COMPARE_MAX_ITEMS} listing IDs the request is about.` },
        visit_type: { type: "string", enum: [...VISIT_TYPES], description: "in-person visit, video (remote) tour, or info request." },
      },
      required: ["ids", "visit_type"],
    },
  },
];

export const TOOL_NAMES = TOOL_DEFINITIONS.map((t) => t.name);
export const isToolName = (v: string): v is ToolName => (TOOL_NAMES as string[]).includes(v);

// --- Executor --------------------------------------------------------------------------

class InputError extends Error {}

function obj(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new InputError("input must be an object");
  return input as Record<string, unknown>;
}

const fail = (message: string): ToolOutcome => ({
  result: { error: message.slice(0, 300) },
  isError: true,
  blocks: [],
});

/** Run one tool. Never throws: failures come back as an error result the model can explain. */
export function executeTool(name: string, input: unknown, ctx: ToolContext): ToolOutcome {
  try {
    if (!isToolName(name)) return fail(`Unknown tool ${String(name).slice(0, 40)}`);
    const args = obj(input);
    switch (name) {
      case "search_properties":
        return runSearch(args, ctx);
      case "get_property": {
        const p = resolveListing(args.id);
        return { result: listingFacts(p), isError: false, blocks: [{ type: "listing", id: p.id }] };
      }
      case "compare_properties": {
        const items = resolveComparison(args.ids);
        return {
          result: compareForModel(items),
          isError: false,
          blocks: [{ type: "comparison", ids: items.map((p) => p.id) }],
        };
      }
      case "calculate_ownership_costs": {
        const p = resolveListing(args.id);
        const costs = calculateOwnershipCosts(p);
        return { result: costsForModel(costs), isError: false, blocks: [{ type: "costs", costs }] };
      }
      case "get_project_information": {
        const topics = readTopics(args.topics);
        const info = projectInformation(topics);
        const links = dedupeLinks(info.entries.map((e) => ({ title: e.title, page: e.page })));
        return { result: info, isError: false, blocks: [{ type: "sources", links }] };
      }
      case "prepare_visit_request":
        return runHandoff(args, ctx);
    }
  } catch (e) {
    if (e instanceof CriteriaError || e instanceof ListingError || e instanceof CompareError || e instanceof InputError) {
      return fail(e.message);
    }
    return fail("The tool failed unexpectedly.");
  }
}

function runSearch(args: Record<string, unknown>, ctx: ToolContext): ToolOutcome {
  const mode = args.mode === "refine" ? "refine" : "new";
  const incoming = parseCriteria(args.criteria);
  const criteria = mode === "refine" && ctx.criteria ? mergeCriteria(ctx.criteria, incoming) : incoming;
  const out = searchProperties(criteria);
  ctx.criteria = criteria;

  const wantsApply = args.apply_to_current_view === true;
  const applyPage = wantsApply ? applyTarget(ctx.page, criteria) : null;
  const top = out.matches.slice(0, MODEL_LIST_LIMIT);

  const result = {
    constraints_used: criteria,
    total_matches: out.matches.length,
    top_matches: top.map((p) => ({ ...compactFacts(p), match_reason: matchReason(p, criteria) })),
    left_out: {
      reserved_listings: out.excluded.reserved,
      sold_listings: out.excluded.sold,
      note: "Reserved and sold listings are never presented as available.",
    },
    no_match_relaxation: out.relaxation
      ? {
          change: out.relaxation.key,
          from: out.relaxation.from,
          to: out.relaxation.to,
          would_match: out.relaxation.matches,
        }
      : null,
    notes: out.notes,
    view_all_link: criteriaPath(criteria, "list"),
    cards_shown: Math.min(CARD_LIMIT, out.matches.length),
    applied_to_current_view: applyPage !== null,
    apply_note: wantsApply && !applyPage ? "This page cannot show these results; the visitor can use View all matches." : undefined,
    data_status: DATA_STATUS,
  };

  return {
    result,
    isError: false,
    constraints: criteria,
    apply: applyPage ? { criteria, page: applyPage } : undefined,
    blocks: [
      {
        type: "results",
        criteria,
        total: out.matches.length,
        ids: out.matches.slice(0, CARD_LIMIT).map((p) => p.id),
        applied: applyPage !== null,
        excluded: out.excluded,
        relaxation: out.relaxation,
      },
    ],
  };
}

/** Results can only be applied to the page the visitor is on, never by navigating elsewhere. */
function applyTarget(page: PageKind, c: Criteria): "properties" | "plots" | null {
  if (page === "properties") return "properties";
  if (page === "plots" && isPlotOnly(c)) return "plots";
  return null;
}

/** A short, factual reason built from the constraints the listing satisfies. */
export function matchReason(p: Property, c: Criteria): string {
  const parts: string[] = [];
  if (c.priceMax !== undefined) parts.push(`${formatUSD(p.price)}, within ${formatUSD(c.priceMax)}`);
  if (c.landMin !== undefined && p.land) parts.push(`${formatArea(p.land)} land`);
  if (c.livingMin !== undefined && p.living) parts.push(`${formatArea(p.living)} living`);
  if ((c.bedroomsMin !== undefined || c.bedroomsMax !== undefined) && p.bedrooms) parts.push(`${p.bedrooms} bedrooms`);
  if (c.views?.length) parts.push(`${p.view} view`);
  if (c.readiness === "ready") parts.push("ready to move in");
  if (c.readiness === "under_construction") parts.push("under construction");
  if (c.sectors?.length) parts.push(`sector ${p.sector}`);
  if (!parts.length) parts.push(p.status === "available" ? "available" : p.status);
  return parts.join(" · ");
}

function readTopics(raw: unknown): ProjectTopic[] {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 5) throw new InputError("topics must list 1 to 5 topics");
  const bad = raw.filter((t) => typeof t !== "string" || !(PROJECT_TOPICS as readonly string[]).includes(t));
  if (bad.length) throw new InputError(`Unknown topics: ${bad.map(String).join(", ").slice(0, 80)}`);
  return Array.from(new Set(raw as ProjectTopic[]));
}

function dedupeLinks(links: { title: string; page: string }[]) {
  const seen = new Set<string>();
  return links.filter((l) => (seen.has(l.page) ? false : (seen.add(l.page), true)));
}

function readIds(raw: unknown): string[] {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) throw new InputError("ids must be a list");
  const ids = Array.from(new Set(raw.map(normalizeId)));
  if (ids.length > COMPARE_MAX_ITEMS) throw new InputError(`At most ${COMPARE_MAX_ITEMS} listings per request`);
  for (const id of ids) if (!getById(id)) throw new ListingError(`No listing with ID ${id} exists`);
  return ids;
}

function runHandoff(args: Record<string, unknown>, ctx: ToolContext): ToolOutcome {
  const ids = readIds(args.ids);
  const visit = args.visit_type;
  if (typeof visit !== "string" || !(VISIT_TYPES as readonly string[]).includes(visit)) {
    throw new InputError(`visit_type must be one of ${VISIT_TYPES.join(", ")}`);
  }
  const summary = visitSummary(ctx.locale, ids, visit as VisitType, ctx.criteria);
  const sold = ids.filter((id) => getById(id)?.status === "sold");
  return {
    result: {
      shown_to_visitor: "An editable summary with buttons for the enquiry form and WhatsApp.",
      sent: false,
      booked: false,
      next_step: "The visitor reviews the summary and sends it themselves. Do not say a visit is booked or confirmed.",
      listing_ids: ids,
      sold_listings: sold,
    },
    isError: false,
    blocks: [{ type: "handoff", ids, visit: visit as VisitType, summary }],
  };
}

const SUMMARY_TEXT = {
  en: {
    "in-person": "I would like to arrange an on-site visit.",
    video: "I would like to arrange a remote video tour.",
    info: "I would like more information.",
    listings: "Listings",
    criteria: "My criteria",
    sample: "(Prepared with the Tbilisi Hills assistant from sample listing data.)",
  },
  ka: {
    "in-person": "მსურს ადგილზე ვიზიტის დაგეგმვა.",
    video: "მსურს დისტანციური ვიდეო ტურის დაგეგმვა.",
    info: "მსურს დამატებითი ინფორმაცია.",
    listings: "ობიექტები",
    criteria: "ჩემი კრიტერიუმები",
    sample: "(მომზადებულია Tbilisi Hills-ის ასისტენტით, სანიმუშო მონაცემებით.)",
  },
} as const;

/** Deterministic, editable summary for the enquiry form / WhatsApp. No contact details. */
export function visitSummary(locale: Locale, ids: string[], visit: VisitType, criteria: Criteria | null): string {
  const t = SUMMARY_TEXT[locale];
  const lines: string[] = [t[visit]];
  if (ids.length) {
    const names = ids.map((id) => {
      const p = getById(id)!;
      return `${p.id} — ${p.name[locale]} (${(p.priceFrom ? "from " : "") + formatUSD(p.price)})`;
    });
    lines.push(`${t.listings}: ${names.join("; ")}`);
  }
  if (criteria && Object.keys(criteria).length) {
    lines.push(`${t.criteria}: ${describeCriteria(criteria)}`);
  }
  lines.push(t.sample);
  return lines.join("\n");
}

/** Compact, language-neutral description of criteria (numbers and codes). */
export function describeCriteria(c: Criteria): string {
  const parts: string[] = [];
  if (c.categories?.length) parts.push(c.categories.join("/"));
  if (c.priceMin !== undefined && c.priceMax !== undefined) parts.push(`${formatUSD(c.priceMin)}–${formatUSD(c.priceMax)}`);
  else if (c.priceMax !== undefined) parts.push(`≤ ${formatUSD(c.priceMax)}`);
  else if (c.priceMin !== undefined) parts.push(`≥ ${formatUSD(c.priceMin)}`);
  if (c.landMin !== undefined) parts.push(`land ≥ ${c.landMin} m²`);
  if (c.landMax !== undefined) parts.push(`land ≤ ${c.landMax} m²`);
  if (c.livingMin !== undefined) parts.push(`living ≥ ${c.livingMin} m²`);
  if (c.livingMax !== undefined) parts.push(`living ≤ ${c.livingMax} m²`);
  if (c.bedroomsMin !== undefined) parts.push(`${c.bedroomsMin}+ bed`);
  if (c.bedroomsMax !== undefined) parts.push(`≤ ${c.bedroomsMax} bed`);
  if (c.readiness) parts.push(c.readiness.replace("_", " "));
  if (c.views?.length) parts.push(`${c.views.join("/")} view`);
  if (c.sectors?.length) parts.push(`sector ${c.sectors.join("/")}`);
  return parts.join(", ");
}

