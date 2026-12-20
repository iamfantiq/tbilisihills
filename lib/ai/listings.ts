// getProperty, compareProperties and calculateOwnershipCosts. All figures come from the
// inventory and the site's published maintenance formula; the model never does arithmetic.

import { COMPARE_MAX_ITEMS, DATA_STATUS } from "./source";
import {
  MAINTENANCE,
  formatArea,
  formatGEL,
  formatUSD,
  getById,
  maintenance,
  primaryArea,
  type Property,
} from "../inventory";

/** Listing IDs look like AB1-11, SD-3, V-02, C2-10, I-01. */
export const LISTING_ID = /^[A-Z0-9]{1,4}-[0-9]{1,3}$/;

export class ListingError extends Error {}

export function normalizeId(raw: unknown): string {
  if (typeof raw !== "string") throw new ListingError("listing id must be a string");
  const id = raw.trim().toUpperCase();
  if (!LISTING_ID.test(id)) throw new ListingError(`"${raw.slice(0, 20)}" is not a valid listing ID`);
  return id;
}

export function resolveListing(raw: unknown): Property {
  const id = normalizeId(raw);
  const p = getById(id);
  if (!p) throw new ListingError(`No listing with ID ${id} exists`);
  return p;
}

export const listingPath = (p: Property) => `/properties/${p.slug}`;

const readinessText = (p: Property) =>
  p.category === "plot" ? "not applicable (land plot)" : p.stage === "ready" ? "ready to move in" : "under construction";

/** Compact, model-facing facts. English labels; the model replies in the visitor's language. */
export function listingFacts(p: Property) {
  return {
    id: p.id,
    name: p.name.en,
    category: p.category,
    availability: p.status,
    readiness: readinessText(p),
    completion: p.completion.en,
    price: (p.priceFrom ? "from " : "") + formatUSD(p.price),
    price_usd: p.price,
    price_is_starting_price: p.priceFrom,
    living_area: p.living ? formatArea(p.living) : null,
    land_area: p.land ? formatArea(p.land) : null,
    terrace_area: p.terrace ? formatArea(p.terrace) : null,
    bedrooms: p.bedrooms ?? null,
    bathrooms: p.bathrooms ?? null,
    floor: p.floor ?? null,
    levels: p.levels ?? null,
    view: p.view,
    orientation: p.orientation.en,
    sector: p.sector,
    road_access: p.road ?? null,
    terrain: p.slope ?? null,
    utilities_to_boundary: p.utilities ?? null,
    listing_highlights: p.highlights.map((h) => h.en),
    page: listingPath(p),
    data_status: DATA_STATUS,
  };
}

export function compactFacts(p: Property) {
  return {
    id: p.id,
    name: p.name.en,
    availability: p.status,
    readiness: readinessText(p),
    price: (p.priceFrom ? "from " : "") + formatUSD(p.price),
    living_area: p.living ? formatArea(p.living) : null,
    land_area: p.land ? formatArea(p.land) : null,
    bedrooms: p.bedrooms ?? null,
    view: p.view,
    sector: p.sector,
  };
}

// --- Ownership costs ---------------------------------------------------------------

export interface CostLine {
  kind: "living" | "summer";
  basis: "living_area" | "terrace" | "land";
  basisM2: number;
  rateGelPerM2: number;
  amount: number;
  amountDisplay: string;
  period: "month";
  applies: "year_round" | "summer_season";
}

export interface OwnershipCosts {
  id: string;
  currency: "GEL";
  applicable: boolean;
  lines: CostLine[];
  monthlyYearRound: string | null;
  monthlySummer: string | null;
  notes: string[];
}

export function calculateOwnershipCosts(p: Property): OwnershipCosts {
  const notes = [
    "Rates are the published sample rates (2.20 GEL/m² living area per month, 1.10 GEL/m² seasonal landscape in summer). Confirm current tariffs with sales.",
    "The exact months of the summer season are not published here.",
    "Amounts are in Georgian lari (GEL). No currency conversion is provided.",
  ];
  if (p.category === "plot") {
    return {
      id: p.id,
      currency: "GEL",
      applicable: false,
      lines: [],
      monthlyYearRound: null,
      monthlySummer: null,
      notes: [
        "No maintenance fee applies to an unbuilt plot. After construction the standard rates apply to the living area built and the land.",
        ...notes,
      ],
    };
  }
  const m = maintenance(p);
  const lines: CostLine[] = [
    {
      kind: "living",
      basis: "living_area",
      basisM2: p.living ?? 0,
      rateGelPerM2: MAINTENANCE.livingGelPerM2,
      amount: m.living,
      amountDisplay: formatGEL(m.living),
      period: "month",
      applies: "year_round",
    },
  ];
  if (m.summer > 0) {
    lines.push({
      kind: "summer",
      basis: p.category === "apartment" ? "terrace" : "land",
      basisM2: m.summerBase,
      rateGelPerM2: MAINTENANCE.summerGelPerM2,
      amount: m.summer,
      amountDisplay: formatGEL(m.summer),
      period: "month",
      applies: "summer_season",
    });
  }
  return {
    id: p.id,
    currency: "GEL",
    applicable: true,
    lines,
    monthlyYearRound: formatGEL(m.living),
    monthlySummer: formatGEL(m.living + m.summer),
    notes,
  };
}

export function costsForModel(c: OwnershipCosts) {
  return {
    listing_id: c.id,
    currency: c.currency,
    fee_applies: c.applicable,
    lines: c.lines.map((l) => ({
      charge: l.kind === "living" ? "living-area maintenance" : "seasonal landscape maintenance",
      basis: `${l.basisM2} m² of ${l.basis.replace("_", " ")} × ${l.rateGelPerM2.toFixed(2)} GEL/m²`,
      amount: `${l.amountDisplay} per month`,
      applies: l.applies === "year_round" ? "every month" : "summer season only",
    })),
    monthly_total_outside_summer: c.monthlyYearRound,
    monthly_total_in_summer: c.monthlySummer,
    notes: c.notes,
    data_status: DATA_STATUS,
  };
}

// --- Comparison --------------------------------------------------------------------

export class CompareError extends Error {}

export function resolveComparison(ids: unknown): Property[] {
  if (!Array.isArray(ids)) throw new CompareError("ids must be a list");
  const unique = Array.from(new Set(ids.map(normalizeId)));
  if (unique.length < 2) throw new CompareError("Comparing needs at least two listing IDs");
  if (unique.length > COMPARE_MAX_ITEMS) throw new CompareError(`At most ${COMPARE_MAX_ITEMS} listings can be compared`);
  return unique.map(resolveListing);
}

const perM2 = (p: Property) => {
  const a = primaryArea(p);
  return a ? Math.round(p.price / a) : null;
};

export function compareForModel(items: Property[]) {
  const missing = "not listed";
  const rows = items.map((p) => {
    const m = p.category === "plot" ? null : maintenance(p);
    const ppm = perM2(p);
    return {
      id: p.id,
      name: p.name.en,
      category: p.category,
      availability: p.status,
      readiness: readinessText(p),
      completion: p.completion.en,
      price: (p.priceFrom ? "from " : "") + formatUSD(p.price),
      living_area: p.living ? formatArea(p.living) : missing,
      terrace: p.terrace ? formatArea(p.terrace) : missing,
      land: p.land ? formatArea(p.land) : missing,
      bedrooms: p.bedrooms ?? missing,
      bathrooms: p.bathrooms ?? missing,
      view: p.view,
      sector: p.sector,
      price_per_m2: ppm ? `${formatUSD(ppm)} per m² of ${p.category === "plot" ? "land" : "living area"}` : missing,
      monthly_maintenance: m ? `${formatGEL(m.living)} per month (+ ${formatGEL(m.summer)} in summer)` : "none while unbuilt",
    };
  });
  const byPrice = [...items].sort((a, b) => a.price - b.price);
  const byArea = [...items].sort((a, b) => primaryArea(b) - primaryArea(a));
  const priced = items.filter((p) => perM2(p) !== null).sort((a, b) => perM2(a)! - perM2(b)!);
  const cheapest = byPrice[0];
  const dearest = byPrice[byPrice.length - 1];
  const tradeoffs = [
    `Lowest price: ${cheapest.id} (${formatUSD(cheapest.price)}). Highest: ${dearest.id} (${formatUSD(dearest.price)}), ${formatUSD(dearest.price - cheapest.price)} more.`,
    `Largest ${byArea[0].category === "plot" ? "land" : "living"} area: ${byArea[0].id} (${formatArea(primaryArea(byArea[0]))}).`,
  ];
  if (priced.length >= 2) tradeoffs.push(`Lowest price per m²: ${priced[0].id} (${formatUSD(perM2(priced[0])!)}).`);
  const mixed = new Set(items.map((p) => p.category)).size > 1;
  if (mixed) tradeoffs.push("These are different property types, so area and price per m² measure different things (living area vs land).");
  for (const p of items) {
    if (p.status !== "available") tradeoffs.push(`${p.id} is ${p.status}${p.status === "sold" ? " and cannot be bought" : ""}.`);
    if (p.priceFrom) tradeoffs.push(`${p.id} shows a starting price; the final price is not listed.`);
  }
  return { listings: rows, tradeoffs, data_status: DATA_STATUS };
}
