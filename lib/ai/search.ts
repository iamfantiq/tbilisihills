// searchProperties: deterministic inventory search with exact constraints, an explanation
// when nothing matches and at most one explicit relaxation. No model involved.

import type { Property } from "../inventory";
import { criteriaNotes, matchCriteria, targetFor, type Criteria, type CriteriaKey, type Target } from "./criteria";

export interface Relaxation {
  key: CriteriaKey;
  /** Replacement value, or null when the constraint is removed. */
  to: number | string | null;
  from: unknown;
  matches: number;
  criteria: Criteria;
}

export interface SearchOutcome {
  criteria: Criteria;
  target: Target;
  matches: Property[];
  /** How many more would match if reserved / sold listings were included. */
  excluded: { reserved: number; sold: number };
  relaxation: Relaxation | null;
  notes: string[];
}

const RELAX_ORDER: CriteriaKey[] = [
  "priceMax",
  "landMin",
  "livingMin",
  "bedroomsMin",
  "bedroomsMax",
  "availability",
  "readiness",
  "views",
  "sectors",
  "priceMin",
  "landMax",
  "livingMax",
];

export function searchProperties(criteria: Criteria): SearchOutcome {
  const matches = matchCriteria(criteria);
  const avail = criteria.availability ?? "available";
  const everyStatus = avail === "any" ? matches : matchCriteria({ ...criteria, availability: "any" });
  const excluded = {
    reserved: avail === "available" ? everyStatus.filter((p) => p.status === "reserved").length : 0,
    sold: avail === "any" ? 0 : everyStatus.filter((p) => p.status === "sold").length,
  };
  return {
    criteria,
    target: targetFor(criteria),
    matches,
    excluded,
    relaxation: matches.length ? null : findRelaxation(criteria),
    notes: criteriaNotes(criteria),
  };
}

/** The smallest single change that produces at least one match. Never includes sold homes. */
export function findRelaxation(c: Criteria): Relaxation | null {
  for (const key of RELAX_ORDER) {
    const current = c[key];
    if (current === undefined && key !== "availability") continue;
    if (key === "availability") {
      if ((c.availability ?? "available") !== "available") continue;
      const next = { ...c, availability: "available_or_reserved" as const };
      const found = matchCriteria(next);
      if (found.length) return { key, from: "available", to: "available_or_reserved", matches: found.length, criteria: next };
      continue;
    }
    const without = { ...c };
    delete without[key];
    const found = matchCriteria(without);
    if (!found.length) continue;
    const proposed = proposeValue(key, found);
    const proposal = proposed !== null && Number.isFinite(proposed) ? proposed : null;
    const next = proposal === null ? without : { ...without, [key]: proposal };
    const count = proposal === null ? found.length : matchCriteria(next).length;
    if (count) return { key, from: current, to: proposal, matches: count, criteria: next };
  }
  return null;
}

/** For numeric limits, move only as far as the nearest real listing. */
function proposeValue(key: CriteriaKey, found: Property[]): number | null {
  switch (key) {
    case "priceMax":
      return Math.min(...found.map((p) => p.price));
    case "priceMin":
      return Math.max(...found.map((p) => p.price));
    case "landMin":
      return Math.max(...found.map((p) => p.land ?? 0));
    case "landMax":
      return Math.min(...found.filter((p) => p.land !== undefined).map((p) => p.land!));
    case "livingMin":
      return Math.max(...found.map((p) => p.living ?? 0));
    case "livingMax":
      return Math.min(...found.filter((p) => p.living !== undefined).map((p) => p.living!));
    default:
      return null;
  }
}
