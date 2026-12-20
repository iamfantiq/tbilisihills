// Search criteria shared by the assistant (server tools) and the website UI (chips, links,
// "apply to view"). Criteria are always turned into the site's own URL filters and run
// through the same filter functions as the pages, so chat results and the grid/map match.

import {
  ALL_SECTORS,
  MAX_FILTER_NUMBER,
  VIEW_KEYS,
  applyPropertyFilters,
  parsePlotFilters,
  parsePropertyFilters,
  plotMatches,
  withParams,
  type Sort,
} from "../filters";
import { categories, plotList, properties, type Category, type Property, type ViewKey } from "../inventory";

export type Availability = "available" | "available_or_reserved" | "any";
export type Readiness = "ready" | "under_construction";

export interface Criteria {
  categories?: Category[];
  /** Defaults to "available": sold homes are never presented as available. */
  availability?: Availability;
  readiness?: Readiness;
  priceMin?: number;
  priceMax?: number;
  livingMin?: number;
  livingMax?: number;
  landMin?: number;
  landMax?: number;
  bedroomsMin?: number;
  bedroomsMax?: number;
  views?: ViewKey[];
  sectors?: string[];
  sort?: Sort;
}

export type CriteriaKey = keyof Criteria;

const SORTS: Sort[] = ["recommended", "price-asc", "price-desc", "area-desc"];
const AVAIL: Availability[] = ["available", "available_or_reserved", "any"];
const READY: Readiness[] = ["ready", "under_construction"];

export class CriteriaError extends Error {}

type Raw = Record<string, unknown>;

function readNumber(raw: Raw, key: string, mode: "min" | "max"): number | undefined {
  const v = raw[key];
  if (v === undefined || v === null) return undefined;
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > MAX_FILTER_NUMBER) {
    throw new CriteriaError(`${key} must be a number between 0 and ${MAX_FILTER_NUMBER}`);
  }
  // Round inwards so a constraint is never widened: a max rounds down, a min rounds up.
  return mode === "max" ? Math.floor(v) : Math.ceil(v);
}

function readList<T extends string>(raw: Raw, key: string, allowed: readonly T[]): T[] | undefined {
  const v = raw[key];
  if (v === undefined || v === null) return undefined;
  if (!Array.isArray(v) || v.length > 12) throw new CriteriaError(`${key} must be a short list`);
  const bad = v.filter((x) => typeof x !== "string" || !(allowed as readonly string[]).includes(x));
  if (bad.length) throw new CriteriaError(`${key} has unsupported values: ${bad.map(String).join(", ").slice(0, 80)}`);
  const out = Array.from(new Set(v as T[]));
  return out.length ? out : undefined;
}

function readEnum<T extends string>(raw: Raw, key: string, allowed: readonly T[]): T | undefined {
  const v = raw[key];
  if (v === undefined || v === null) return undefined;
  if (typeof v !== "string" || !(allowed as readonly string[]).includes(v)) {
    throw new CriteriaError(`${key} must be one of ${allowed.join(", ")}`);
  }
  return v as T;
}

/** Validate untrusted criteria (model tool input or client context) into a normalized object. */
export function parseCriteria(input: unknown): Criteria {
  if (input === undefined || input === null) return {};
  if (typeof input !== "object" || Array.isArray(input)) throw new CriteriaError("criteria must be an object");
  const raw = input as Raw;
  const c: Criteria = {
    categories: readList(raw, "categories", categories),
    availability: readEnum(raw, "availability", AVAIL),
    readiness: readEnum(raw, "readiness", READY),
    priceMin: readNumber(raw, "priceMin", "min"),
    priceMax: readNumber(raw, "priceMax", "max"),
    livingMin: readNumber(raw, "livingMin", "min"),
    livingMax: readNumber(raw, "livingMax", "max"),
    landMin: readNumber(raw, "landMin", "min"),
    landMax: readNumber(raw, "landMax", "max"),
    bedroomsMin: readNumber(raw, "bedroomsMin", "min"),
    bedroomsMax: readNumber(raw, "bedroomsMax", "max"),
    views: readList(raw, "views", VIEW_KEYS),
    sectors: readList(raw, "sectors", ALL_SECTORS),
    sort: readEnum(raw, "sort", SORTS),
  };
  return checkCriteria(compact(c));
}

function compact(c: Criteria): Criteria {
  const out: Criteria = {};
  for (const [k, v] of Object.entries(c)) {
    if (v !== undefined) (out as Record<string, unknown>)[k] = v;
  }
  return out;
}

const PAIRS: [CriteriaKey, CriteriaKey, string][] = [
  ["priceMin", "priceMax", "price"],
  ["livingMin", "livingMax", "living area"],
  ["landMin", "landMax", "land area"],
  ["bedroomsMin", "bedroomsMax", "bedrooms"],
];

function checkCriteria(c: Criteria): Criteria {
  for (const [lo, hi, label] of PAIRS) {
    const a = c[lo] as number | undefined;
    const b = c[hi] as number | undefined;
    if (a !== undefined && b !== undefined && a > b) throw new CriteriaError(`minimum ${label} is greater than the maximum`);
  }
  if (c.bedroomsMax !== undefined && c.bedroomsMax > 20) throw new CriteriaError("bedrooms out of range");
  return c;
}

/** Refine: the new values replace or extend the previous ones; nothing is silently dropped. */
export function mergeCriteria(previous: Criteria, next: Criteria): Criteria {
  return checkCriteria(compact({ ...previous, ...next }));
}

export function isPlotOnly(c: Criteria) {
  return c.categories?.length === 1 && c.categories[0] === "plot";
}

/** Notes about constraints that cannot apply (e.g. bedrooms on land). Data, not prose. */
export function criteriaNotes(c: Criteria): string[] {
  const notes: string[] = [];
  if (isPlotOnly(c) && c.readiness) notes.push("readiness_not_applicable_to_plots");
  if (isPlotOnly(c) && (c.bedroomsMin !== undefined || c.bedroomsMax !== undefined)) notes.push("bedrooms_not_applicable_to_plots");
  if (isPlotOnly(c) && (c.livingMin !== undefined || c.livingMax !== undefined)) notes.push("living_area_not_applicable_to_plots");
  return notes;
}

export type Target = "properties" | "plots";

/** Sectors the plot map's own sector filter accepts; anything else uses the exact list. */
const PLOT_SECTOR_PARAM = ["C2", "C", "I"];

/** Build the site's own query string for the criteria. */
export function criteriaToQuery(c: Criteria, target: Target, extra: Record<string, string | null> = {}): string {
  const avail = c.availability ?? "available";
  const u: Record<string, string | null> = {};
  if (target === "plots") {
    if (c.sectors?.length === 1 && PLOT_SECTOR_PARAM.includes(c.sectors[0])) u.sector = c.sectors[0];
    else if (c.sectors?.length) u.sec = c.sectors.join(",");
    if (c.views?.length === 1) u.pview = c.views[0];
    else if (c.views?.length) u.vw = c.views.join(",");
    if (avail === "available") u.pstatus = "available";
    if (avail === "available_or_reserved") u.avail = "open";
    if (c.priceMin !== undefined) u.pmin = String(c.priceMin);
    if (c.priceMax !== undefined) u.pmax = String(c.priceMax);
    if (c.landMin !== undefined) u.gmin = String(c.landMin);
    if (c.landMax !== undefined) u.gmax = String(c.landMax);
  } else {
    if (c.categories?.length === 1) u.type = c.categories[0];
    else if (c.categories?.length) u.cats = c.categories.join(",");
    if (c.readiness === "ready") u.status = "ready";
    if (c.readiness === "under_construction") u.status = "construction";
    if (avail === "available") u.avail = "available";
    if (avail === "available_or_reserved") u.avail = "open";
    if (c.priceMin !== undefined) u.pmin = String(c.priceMin);
    if (c.priceMax !== undefined) u.pmax = String(c.priceMax);
    if (c.livingMin !== undefined) u.lmin = String(c.livingMin);
    if (c.livingMax !== undefined) u.lmax = String(c.livingMax);
    if (c.landMin !== undefined) u.gmin = String(c.landMin);
    if (c.landMax !== undefined) u.gmax = String(c.landMax);
    if (c.bedroomsMin !== undefined) u.bmin = String(c.bedroomsMin);
    if (c.bedroomsMax !== undefined) u.bmax = String(c.bedroomsMax);
    if (c.views?.length) u.vw = c.views.join(",");
    if (c.sectors?.length) u.sec = c.sectors.join(",");
    if (c.sort && c.sort !== "recommended") u.sort = c.sort;
  }
  return withParams("", { ...u, ...extra });
}

export const targetFor = (c: Criteria): Target => (isPlotOnly(c) ? "plots" : "properties");

/** Locale-neutral path + query for "View all matches" / "Show on map". */
export function criteriaPath(c: Criteria, kind: "list" | "map"): string {
  const target = targetFor(c);
  if (target === "plots") return `/plots-map${criteriaToQuery(c, "plots", kind === "map" ? { mode: "map" } : {})}`;
  return `/properties${criteriaToQuery(c, "properties", kind === "map" ? { view: "map" } : {})}`;
}

const statusRank = { available: 0, reserved: 1, sold: 2 } as const;

/** Run the criteria through exactly the filters the target page uses. */
export function matchCriteria(c: Criteria): Property[] {
  const target = targetFor(c);
  const sp = new URLSearchParams(criteriaToQuery(c, target));
  if (target === "plots") {
    const f = parsePlotFilters(sp);
    const out = plotList.filter((p) => plotMatches(p, f));
    return sortLike(out, c.sort ?? "recommended");
  }
  return applyPropertyFilters(properties, parsePropertyFilters(sp));
}

function sortLike(list: Property[], sort: Sort) {
  const out = [...list];
  if (sort === "price-asc") out.sort((a, b) => a.price - b.price);
  else if (sort === "price-desc") out.sort((a, b) => b.price - a.price);
  else if (sort === "area-desc") out.sort((a, b) => (b.land ?? 0) - (a.land ?? 0));
  else out.sort((a, b) => statusRank[a.status] - statusRank[b.status] || a.price - b.price);
  return out;
}

/** Remove one constraint (chip "×"). */
export function withoutKey(c: Criteria, key: CriteriaKey): Criteria {
  const next = { ...c };
  delete next[key];
  return next;
}

export function isEmptyCriteria(c: Criteria | null | undefined) {
  return !c || Object.keys(c).filter((k) => k !== "sort").length === 0;
}
