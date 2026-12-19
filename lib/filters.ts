// URL-backed filter state. Keeping every filter in the query string is what lets the
// EN ↔ KA switch (which only swaps the path prefix) preserve the user's exact view.

import type { Availability, Category, Property, Sector, ViewKey } from "./inventory";
import { primaryArea } from "./inventory";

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

export interface PropertyFilters {
  type: Category | "all";
  status: "all" | "ready" | "construction";
  area: AreaBucket | "all";
  price: PriceBucket | "all";
  sort: Sort;
  view: "grid" | "map";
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
  };
}

export function activeFilterCount(f: PropertyFilters) {
  return [f.status !== "all", f.area !== "all", f.price !== "all", f.sort !== "recommended"].filter(Boolean).length;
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
    return true;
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
}

export function parsePlotFilters(sp: Params): PlotFilters {
  return {
    sector: oneOf(sp.get("sector"), ["all", "C2", "C", "I"] as const, "all"),
    area: oneOf(sp.get("parea"), ["all", ...(Object.keys(PLOT_AREA_BUCKETS) as PlotAreaBucket[])], "all"),
    view: oneOf(sp.get("pview"), ["all", "golf", "monastery", "city", "forest", "valley"] as const, "all"),
    status: oneOf(sp.get("pstatus"), ["all", "available", "reserved", "sold"] as const, "all"),
    plot: sp.get("plot"),
    mode: oneOf(sp.get("mode"), ["list", "map"] as const, "list"),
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
  return true;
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
