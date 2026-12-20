"use client";

import { fmt } from "@/lib/dict";
import { clearExactUpdates, exactFilterCount, type ExactFilters } from "@/lib/filters";
import { formatArea, formatUSD } from "@/lib/inventory";
import { useLocale } from "../providers";
import { IconClose } from "../icons";

/**
 * Exact filters (from the assistant or a shared link) shown as removable chips on the
 * results page and plot map, so precise constraints are always visible and undoable.
 */
export function ExactFilterChips({ x, update, className = "" }: { x: ExactFilters; update: (u: Record<string, string | null>) => void; className?: string }) {
  const { t } = useLocale();
  if (!exactFilterCount(x)) return null;
  const a = t.ai.chip;
  const chips: [string, string][] = [];
  if (x.cats.length) chips.push(["cats", x.cats.map((c) => t.chip[c]).join(" / ")]);
  if (x.pmin !== null) chips.push(["pmin", `${a.price} ${fmt(a.over, { v: formatUSD(x.pmin) })}`]);
  if (x.pmax !== null) chips.push(["pmax", `${a.price} ${fmt(a.under, { v: formatUSD(x.pmax) })}`]);
  if (x.lmin !== null) chips.push(["lmin", `${a.living} ${fmt(a.over, { v: formatArea(x.lmin) })}`]);
  if (x.lmax !== null) chips.push(["lmax", `${a.living} ${fmt(a.under, { v: formatArea(x.lmax) })}`]);
  if (x.gmin !== null) chips.push(["gmin", `${a.land} ${fmt(a.over, { v: formatArea(x.gmin) })}`]);
  if (x.gmax !== null) chips.push(["gmax", `${a.land} ${fmt(a.under, { v: formatArea(x.gmax) })}`]);
  if (x.bmin !== null) chips.push(["bmin", `${a.beds} ${fmt(a.over, { v: x.bmin })}`]);
  if (x.bmax !== null) chips.push(["bmax", `${a.beds} ${fmt(a.under, { v: x.bmax })}`]);
  if (x.views.length) chips.push(["vw", fmt(a.view, { v: x.views.map((v) => t.viewShort[v]).join(" / ") })]);
  if (x.sectors.length) chips.push(["sec", fmt(a.sector, { v: x.sectors.join(", ") })]);
  if (x.avail) chips.push(["avail", x.avail === "available" ? a.available : a.open]);

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`} data-testid="exact-chips" aria-label={t.ai.pageFilters} role="group">
      {chips.map(([key, label]) => (
        <button
          key={key}
          type="button"
          onClick={() => update({ [key]: null })}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-brass/50 bg-brass/10 pl-3 pr-2 text-xs font-semibold text-pine hover:border-pine"
          aria-label={fmt(t.ai.remove, { x: label })}
        >
          <span className="tnum">{label}</span>
          <IconClose size={14} />
        </button>
      ))}
      <button type="button" onClick={() => update(clearExactUpdates())} className="min-h-[36px] px-1 text-xs font-medium text-muted underline underline-offset-4 hover:text-pine">
        {t.ai.clearAi}
      </button>
    </div>
  );
}
