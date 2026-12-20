// URL-backed filter state. Keeping every filter in the query string is what lets the
// EN ↔ KA switch (which only swaps the path prefix) preserve the user's exact view.

import type { Availability, Category, Property, Sector, ViewKey } from "./inventory";
import { SECTORS, categories, primaryArea } from "./inventory";

type Params = { get(name: string): string | null };

export const PRICE_BUCKETS = {
  lt150: [0, 150000],
  "150-350": [150000, 350000],
  "350-750": [350000, 750000],
  gt750: [750000, Infinity],
} as const;
export type PriceBucket = keyof typeof PRICE_BUCKETS;

export const AREA_BUCKETS = {
  lt100: [0, 100],
  "100-250": [100, 250],
  "250-600": [250, 600],
  "600-1200": [600, 1200],
  gt1200: [1200, Infinity],
} as const;
export type AreaBucket = keyof typeof AREA_BUCKETS;

export const SORTS = ["recommended", "price-asc", "price-desc", "area-desc"] as const;
export type Sort = (typeof SORTS)[number];

// --- Exact filters ------------------------------------------------------------------
// The dropdowns use broad buckets. These optional params carry exact constraints
// (e.g. "under $180,000", "over 1,000 m²") so a precise request is never silently widened.
// They are shared by /properties and /plots-map and shown as removable chips.

export const VIEW_KEYS: ViewKey[] = ["golf", "monastery", "city", "forest", "valley"];
export const ALL_SECTORS = ["AB1", "AB2", "AB3", "AB4", "AB5", "B", "V", ...SECTORS] as const;
export const MAX_FILTER_NUMBER = 100_000_000;

export interface ExactFilters {
  /** "available" = available only; "open" = available or reserved. Sold is never "open". */
  avail: "available" | "open" | null;
  cats: Category[];
  pmin: number | null;
  pmax: number | null;
  /** living area m² (homes) */
  lmin: number | null;
  lmax: number | null;
  /** land / plot area m² */
  gmin: number | null;
  gmax: number | null;
  bmin: number | null;
  bmax: number | null;
  views: ViewKey[];
  sectors: string[];
}

export const EXACT_KEYS = ["avail", "cats", "pmin", "pmax", "lmin", "lmax", "gmin", "gmax", "bmin", "bmax", "vw", "sec"] as const;

export const emptyExact = (): ExactFilters => ({
  avail: null,
  cats: [],
  pmin: null,
  pmax: null,
  lmin: null,
  lmax: null,
  gmin: null,
  gmax: null,
  bmin: null,
  bmax: null,
  views: [],
  sectors: [],
});

const num = (v: string | null): number | null => {
  if (v === null || !/^\d{1,9}$/.test(v)) return null;
  const n = Number(v);
  return n <= MAX_FILTER_NUMBER ? n : null;
};
const list = <T extends string>(v: string | null, allowed: readonly T[]): T[] =>
  v ? Array.from(new Set(v.split(",").filter((x): x is T => (allowed as readonly string[]).includes(x)))) : [];

export function parseExactFilters(sp: Params): ExactFilters {
  const a = sp.get("avail");
  return {
    avail: a === "available" || a === "open" ? a : null,
    cats: list(sp.get("cats"), categories),
    pmin: num(sp.get("pmin")),
    pmax: num(sp.get("pmax")),
    lmin: num(sp.get("lmin")),
    lmax: num(sp.get("lmax")),
    gmin: num(sp.get("gmin")),
    gmax: num(sp.get("gmax")),
    bmin: num(sp.get("bmin")),
    bmax: num(sp.get("bmax")),
    views: list(sp.get("vw"), VIEW_KEYS),
    sectors: list(sp.get("sec"), ALL_SECTORS),
  };
}

/** URL updates that remove every exact filter. */
export const clearExactUpdates = (): Record<string, null> => Object.fromEntries(EXACT_KEYS.map((k) => [k, null]));

export function exactFilterCount(x: ExactFilters) {
  return [
    x.avail,
    x.cats.length || null,
    x.pmin,
    x.pmax,
    x.lmin,
    x.lmax,
    x.gmin,
    x.gmax,
    x.bmin,
    x.bmax,
    x.views.length || null,
    x.sectors.length || null,
  ].filter((v) => v !== null).length;
}

export function matchesExact(p: Property, x: ExactFilters) {
  if (x.avail === "available" && p.status !== "available") return false;
  if (x.avail === "open" && p.status === "sold") return false;
  if (x.cats.length && !x.cats.includes(p.category)) return false;
  if (x.pmin !== null && p.price < x.pmin) return false;
  if (x.pmax !== null && p.price > x.pmax) return false;
  // A missing measurement never satisfies a minimum or maximum on that measurement.
  if (x.lmin !== null && (p.living === undefined || p.living < x.lmin)) return false;
  if (x.lmax !== null && (p.living === undefined || p.living > x.lmax)) return false;
  if (x.gmin !== null && (p.land === undefined || p.land < x.gmin)) return false;
  if (x.gmax !== null && (p.land === undefined || p.land > x.gmax)) return false;
  if (x.bmin !== null && (p.bedrooms === undefined || p.bedrooms < x.bmin)) return false;
  if (x.bmax !== null && (p.bedrooms === undefined || p.bedrooms > x.bmax)) return false;
  if (x.views.length && !x.views.includes(p.view)) return false;
  if (x.sectors.length && !x.sectors.includes(p.sector)) return false;
  return true;
}

export interface PropertyFilters {
  type: Category | "all";
  status: "all" | "ready" | "construction";
  area: AreaBucket | "all";
  price: PriceBucket | "all";
  sort: Sort;
  view: "grid" | "map";
  exact: ExactFilters;
}

const oneOf = <T extends string>(value: string | null, options: readonly T[], fallback: T): T =>
  value && (options as readonly string[]).includes(value) ? (value as T) : fallback;

export function parsePropertyFilters(sp: Params): PropertyFilters {
  return {
    type: oneOf(sp.get("type"), ["all", "apartment", "semi", "villa", "plot"] as const, "all"),
    status: oneOf(sp.get("status"), ["all", "ready", "construction"] as const, "all"),
    area: oneOf(sp.get("area"), ["all", ...(Object.keys(AREA_BUCKETS) as AreaBucket[])], "all"),
    price: oneOf(sp.get("price"), ["all", ...(Object.keys(PRICE_BUCKETS) as PriceBucket[])], "all"),
    sort: oneOf(sp.get("sort"), SORTS, "recommended"),
    view: oneOf(sp.get("view"), ["grid", "map"] as const, "grid"),
    exact: parseExactFilters(sp),
  };
}

export function activeFilterCount(f: PropertyFilters) {
  return [f.status !== "all", f.area !== "all", f.price !== "all", f.sort !== "recommended"].filter(Boolean).length + exactFilterCount(f.exact);
}

const statusRank: Record<Availability, number> = { available: 0, reserved: 1, sold: 2 };

export function applyPropertyFilters(list: Property[], f: PropertyFilters): Property[] {
  const out = list.filter((p) => {
    if (f.type !== "all" && p.category !== f.type) return false;
    if (f.status === "ready" && (p.category === "plot" || p.stage !== "ready")) return false;
    if (f.status === "construction" && p.stage !== "construction") return false;
    if (f.price !== "all") {
      const [min, max] = PRICE_BUCKETS[f.price];
      if (p.price < min || p.price >= max) return false;
    }
    if (f.area !== "all") {
      const [min, max] = AREA_BUCKETS[f.area];
      const a = primaryArea(p);
      if (a < min || a >= max) return false;
    }
    return matchesExact(p, f.exact);
  });
  const sorted = [...out];
  switch (f.sort) {
    case "price-asc":
      sorted.sort((a, b) => a.price - b.price);
      break;
    case "price-desc":
      sorted.sort((a, b) => b.price - a.price);
      break;
    case "area-desc":
      sorted.sort((a, b) => primaryArea(b) - primaryArea(a));
      break;
    default:
      sorted.sort((a, b) => statusRank[a.status] - statusRank[b.status] || a.price - b.price);
  }
  return sorted;
}

// --- Plot map filters ---------------------------------------------------------------
export const PLOT_AREA_BUCKETS = {
  lt1000: [0, 1000],
  "1000-1300": [1000, 1300],
  "1300-1600": [1300, 1600],
  gt1600: [1600, Infinity],
} as const;
export type PlotAreaBucket = keyof typeof PLOT_AREA_BUCKETS;

export interface PlotFilters {
  sector: Sector | "all";
  area: PlotAreaBucket | "all";
  view: ViewKey | "all";
  status: Availability | "all";
  plot: string | null;
  mode: "list" | "map";
  exact: ExactFilters;
}

export function parsePlotFilters(sp: Params): PlotFilters {
  return {
    sector: oneOf(sp.get("sector"), ["all", "C2", "C", "I"] as const, "all"),
    area: oneOf(sp.get("parea"), ["all", ...(Object.keys(PLOT_AREA_BUCKETS) as PlotAreaBucket[])], "all"),
    view: oneOf(sp.get("pview"), ["all", "golf", "monastery", "city", "forest", "valley"] as const, "all"),
    status: oneOf(sp.get("pstatus"), ["all", "available", "reserved", "sold"] as const, "all"),
    plot: sp.get("plot"),
    mode: oneOf(sp.get("mode"), ["list", "map"] as const, "list"),
    exact: parseExactFilters(sp),
  };
}

export function plotMatches(p: Property, f: PlotFilters) {
  if (f.sector !== "all" && p.sector !== f.sector) return false;
  if (f.view !== "all" && p.view !== f.view) return false;
  if (f.status !== "all" && p.status !== f.status) return false;
  if (f.area !== "all") {
    const [min, max] = PLOT_AREA_BUCKETS[f.area];
    const a = p.land ?? 0;
    if (a < min || a >= max) return false;
  }
  return matchesExact(p, f.exact);
}

/** Return a new query string with `updates` applied (null/"all"/default removes the key). */
export function withParams(
  current: string,
  updates: Record<string, string | null | undefined>,
  defaults: Record<string, string> = {},
) {
  const sp = new URLSearchParams(current);
  for (const [k, v] of Object.entries(updates)) {
    if (v === null || v === undefined || v === "all" || v === defaults[k]) sp.delete(k);
    else sp.set(k, v);
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}
