import type { Criteria, CriteriaKey } from "@/lib/ai/criteria";
import { fmt, type Dict } from "@/lib/dict";
import { formatArea, formatUSD, type Property } from "@/lib/inventory";

export interface Chip {
  key: CriteriaKey;
  label: string;
}

/** Human-readable, removable chips for a set of criteria. */
export function criteriaChips(c: Criteria, t: Dict): Chip[] {
  const a = t.ai.chip;
  const chips: Chip[] = [];
  if (c.categories?.length) chips.push({ key: "categories", label: c.categories.map((x) => t.chip[x]).join(" / ") });
  if (c.priceMin !== undefined) chips.push({ key: "priceMin", label: `${a.price} ${fmt(a.over, { v: formatUSD(c.priceMin) })}` });
  if (c.priceMax !== undefined) chips.push({ key: "priceMax", label: `${a.price} ${fmt(a.under, { v: formatUSD(c.priceMax) })}` });
  if (c.livingMin !== undefined) chips.push({ key: "livingMin", label: `${a.living} ${fmt(a.over, { v: formatArea(c.livingMin) })}` });
  if (c.livingMax !== undefined) chips.push({ key: "livingMax", label: `${a.living} ${fmt(a.under, { v: formatArea(c.livingMax) })}` });
  if (c.landMin !== undefined) chips.push({ key: "landMin", label: `${a.land} ${fmt(a.over, { v: formatArea(c.landMin) })}` });
  if (c.landMax !== undefined) chips.push({ key: "landMax", label: `${a.land} ${fmt(a.under, { v: formatArea(c.landMax) })}` });
  if (c.bedroomsMin !== undefined && c.bedroomsMin === c.bedroomsMax) {
    chips.push({ key: "bedroomsMin", label: `${a.beds}: ${c.bedroomsMin}` });
  } else {
    if (c.bedroomsMin !== undefined) chips.push({ key: "bedroomsMin", label: `${a.beds} ${fmt(a.over, { v: c.bedroomsMin })}` });
    if (c.bedroomsMax !== undefined) chips.push({ key: "bedroomsMax", label: `${a.beds} ${fmt(a.under, { v: c.bedroomsMax })}` });
  }
  if (c.readiness) chips.push({ key: "readiness", label: c.readiness === "ready" ? a.ready : a.construction });
  if (c.views?.length) chips.push({ key: "views", label: fmt(a.view, { v: c.views.map((v) => t.viewShort[v]).join(" / ") }) });
  if (c.sectors?.length) chips.push({ key: "sectors", label: fmt(a.sector, { v: c.sectors.join(", ") }) });
  const avail = c.availability ?? "available";
  chips.push({ key: "availability", label: avail === "available" ? a.available : avail === "available_or_reserved" ? a.open : a.any });
  return chips;
}

/** Localized "why this matches" line for a result card. Facts only, from the listing. */
export function cardReason(p: Property, c: Criteria, t: Dict): string {
  const a = t.ai.chip;
  const parts: string[] = [];
  if (c.priceMax !== undefined) parts.push(`${formatUSD(p.price)} ≤ ${formatUSD(c.priceMax)}`);
  if (c.landMin !== undefined && p.land) parts.push(`${a.land} ${formatArea(p.land)}`);
  if (c.livingMin !== undefined && p.living) parts.push(`${a.living} ${formatArea(p.living)}`);
  if ((c.bedroomsMin !== undefined || c.bedroomsMax !== undefined) && p.bedrooms) parts.push(`${a.beds}: ${p.bedrooms}`);
  if (c.views?.length) parts.push(fmt(a.view, { v: t.viewShort[p.view] }));
  if (c.readiness) parts.push(c.readiness === "ready" ? a.ready : a.construction);
  if (c.sectors?.length) parts.push(fmt(a.sector, { v: p.sector }));
  return parts.join(" · ");
}
