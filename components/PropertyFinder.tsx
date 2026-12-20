"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useId, useState } from "react";
import { fmt } from "@/lib/dict";
import {
  AREA_BUCKETS,
  PRICE_BUCKETS,
  SORTS,
  activeFilterCount,
  applyPropertyFilters,
  clearExactUpdates,
  parsePropertyFilters,
  withParams,
  type PropertyFilters,
} from "@/lib/filters";
import { categories, properties, type Property } from "@/lib/inventory";
import { PropertyCard } from "./PropertyCard";
import { Masterplan } from "./Masterplan";
import { Modal } from "./Modal";
import { useEnquiry, useLocale } from "./providers";
import { IconFilter, IconGrid, IconMap } from "./icons";
import { AskButton } from "./assistant/AskButton";
import { ExactFilterChips } from "./assistant/ExactFilterChips";

const DEFAULTS = { sort: "recommended", view: "grid" };

function useFilterNav(query: string) {
  const router = useRouter();
  const pathname = usePathname();
  return (updates: Record<string, string | null>) =>
    router.replace(`${pathname}${withParams(query, updates, DEFAULTS)}`, { scroll: false });
}

function Finder({ query }: { query: string }) {
  const { t, locale } = useLocale();
  const { openEnquiry } = useEnquiry();
  const uid = useId();
  const f = parsePropertyFilters(new URLSearchParams(query));
  const results = applyPropertyFilters(properties, f);
  const update = useFilterNav(query);
  const [sheet, setSheet] = useState(false);
  const [selected, setSelected] = useState<Property | null>(null);
  const n = activeFilterCount(f);
  const typeOptions: (PropertyFilters["type"])[] = ["all", ...categories];

  const typePills = (className = "") => (
    <div role="group" aria-label={t.finder.type} className={`flex gap-2 ${className}`}>
      {typeOptions.map((c) => (
        <button key={c} type="button" aria-pressed={f.type === c} className="chip shrink-0" onClick={() => update({ type: c })}>
          {c === "all" ? t.finder.all : t.chip[c]}
        </button>
      ))}
    </div>
  );

  const selects = (
    <>
      <FilterSelect id={`${uid}-status`} label={t.finder.status} value={f.status} onChange={(v) => update({ status: v })}
        options={[["all", t.finder.statusAny], ["ready", t.finder.ready], ["construction", t.finder.construction]]} />
      <FilterSelect id={`${uid}-area`} label={t.finder.area} value={f.area} onChange={(v) => update({ area: v })}
        options={[["all", t.finder.areaAny], ...(Object.keys(AREA_BUCKETS) as (keyof typeof AREA_BUCKETS)[]).map((k) => [k, t.finder.areas[k]] as [string, string])]} />
      <FilterSelect id={`${uid}-price`} label={t.finder.price} value={f.price} onChange={(v) => update({ price: v })}
        options={[["all", t.finder.priceAny], ...(Object.keys(PRICE_BUCKETS) as (keyof typeof PRICE_BUCKETS)[]).map((k) => [k, t.finder.prices[k]] as [string, string])]} />
      <FilterSelect id={`${uid}-sort`} label={t.finder.sort} value={f.sort} onChange={(v) => update({ sort: v })}
        options={SORTS.map((s) => [s, t.finder.sorts[s]] as [string, string])} />
    </>
  );

  const viewToggle = (
    <div role="group" aria-label={`${t.finder.grid} / ${t.finder.map}`} className="flex shrink-0 rounded-full border border-line bg-white p-1">
      {(["grid", "map"] as const).map((v) => (
        <button
          key={v}
          type="button"
          aria-pressed={f.view === v}
          onClick={() => update({ view: v })}
          className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors duration-200 ${
            f.view === v ? "bg-pine text-white" : "text-pine hover:bg-stone"
          }`}
        >
          {v === "grid" ? <IconGrid size={16} /> : <IconMap size={16} />}
          {v === "grid" ? t.finder.grid : t.finder.map}
        </button>
      ))}
    </div>
  );

  const count = (
    <p className="tnum shrink-0 text-sm font-semibold text-pine" aria-live="polite" data-testid="result-count">
      {fmt(t.finder.results, { n: results.length })}
    </p>
  );

  return (
    <>
      {/* Desktop / tablet: horizontal sticky filter bar */}
      <div className="sticky top-16 z-20 hidden border-y border-line bg-canvas/95 backdrop-blur md:block lg:top-[72px]">
        <div className="container-x space-y-3 py-3">
          <div className="flex items-center justify-between gap-4">
            {typePills("flex-wrap")}
            {viewToggle}
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div className="grid min-w-0 flex-1 grid-cols-2 gap-3 lg:grid-cols-4">{selects}</div>
            <div className="flex min-h-[48px] items-center gap-4">
              <AskButton label={t.ai.findHelp} className="btn btn-outline !min-h-[44px] !px-4 text-sm" testId="results-ask" />
              {n > 0 && (
                <button type="button" className="text-sm font-medium text-muted underline underline-offset-4 hover:text-pine" onClick={() => update({ status: null, area: null, price: null, sort: null, ...clearExactUpdates() })}>
                  {t.finder.clear}
                </button>
              )}
              {count}
            </div>
          </div>
          <ExactFilterChips x={f.exact} update={update} />
        </div>
      </div>

      {/* Mobile: scrollable type pills + Filters (N) sheet + Map toggle */}
      <div className="sticky top-16 z-20 border-y border-line bg-canvas/95 backdrop-blur md:hidden">
        <div className="no-scrollbar overflow-x-auto px-4 pt-3">
          {typePills()}
        </div>
        <div className="flex items-center justify-between gap-2 px-4 py-2.5">
          <button type="button" onClick={() => setSheet(true)} className="chip" aria-haspopup="dialog">
            <IconFilter size={16} />
            {t.finder.filters}
            {n > 0 && <span className="tnum rounded-full bg-brass px-1.5 text-xs text-pine-deep">{n}</span>}
          </button>
          {count}
          <AskButton className="chip !px-3" testId="results-ask-mobile">
            <span className="sr-only">{t.ai.findHelp}</span>
          </AskButton>
          <button type="button" className="chip" onClick={() => update({ view: f.view === "map" ? "grid" : "map" })} aria-pressed={f.view === "map"}>
            {f.view === "map" ? <IconGrid size={16} /> : <IconMap size={16} />}
            {f.view === "map" ? t.finder.grid : t.finder.map}
          </button>
        </div>
        <ExactFilterChips x={f.exact} update={update} className="px-4 pb-2.5" />
      </div>

      <Modal open={sheet} onClose={() => setSheet(false)} title={t.finder.filters} closeLabel={t.common.close}>
        <div className="space-y-6">
          <ChipGroup label={t.finder.status} value={f.status} onChange={(v) => update({ status: v })}
            options={[["all", t.finder.statusAny], ["ready", t.finder.ready], ["construction", t.finder.construction]]} />
          <ChipGroup label={t.finder.area} value={f.area} onChange={(v) => update({ area: v })}
            options={[["all", t.finder.areaAny], ...(Object.keys(AREA_BUCKETS) as (keyof typeof AREA_BUCKETS)[]).map((k) => [k, t.finder.areas[k]] as [string, string])]} />
          <ChipGroup label={t.finder.price} value={f.price} onChange={(v) => update({ price: v })}
            options={[["all", t.finder.priceAny], ...(Object.keys(PRICE_BUCKETS) as (keyof typeof PRICE_BUCKETS)[]).map((k) => [k, t.finder.prices[k]] as [string, string])]} />
          <ChipGroup label={t.finder.sort} value={f.sort} onChange={(v) => update({ sort: v })} options={SORTS.map((s) => [s, t.finder.sorts[s]] as [string, string])} />
          <div className="sticky bottom-0 -mx-5 flex gap-2 border-t border-line bg-canvas px-5 pt-4">
            <button type="button" className="btn btn-outline flex-1" onClick={() => update({ status: null, area: null, price: null, sort: null, ...clearExactUpdates() })}>
              {t.finder.clear}
            </button>
            <button type="button" className="btn btn-dark flex-[1.4]" onClick={() => setSheet(false)}>
              {fmt(t.finder.show, { n: results.length })}
            </button>
          </div>
        </div>
      </Modal>

      <div className="container-x py-6 md:py-8">
        {results.length === 0 ? (
          <div className="card mx-auto max-w-xl p-8 text-center">
            <p className="text-lg font-semibold text-pine">{t.finder.none}</p>
            <p className="mt-2 text-muted">{t.finder.noneBody}</p>
            <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
              <button type="button" className="btn btn-outline" onClick={() => update({ type: null, status: null, area: null, price: null, sort: null, ...clearExactUpdates() })}>
                {t.finder.clear}
              </button>
              <AskButton label={t.ai.adjust} ask={t.ai.adjustPrompt} className="btn btn-outline" testId="zero-ask" />
              <button type="button" className="btn btn-primary" onClick={() => openEnquiry({ visit: "info" })}>
                {t.home.requestSheet}
              </button>
            </div>
          </div>
        ) : f.view === "map" ? (
          <div className="grid gap-6 lg:grid-cols-[1.7fr_1fr]">
            <div className="card overflow-hidden bg-[#EFEADF]">
              <div className="overflow-x-auto">
                <div className="min-w-[640px] md:min-w-0">
                  <Masterplan
                    mode="full"
                    isMatch={(p) => results.includes(p)}
                    selectedId={selected?.category === "plot" ? selected.id : null}
                    onSelectPlot={(id) => setSelected(properties.find((p) => p.id === id) ?? null)}
                    markers={results.filter((p) => p.category !== "plot")}
                    onSelectMarker={setSelected}
                  />
                </div>
              </div>
            </div>
            <div>
              {selected ? (
                <PropertyCard p={selected} />
              ) : (
                <p className="card p-6 text-muted">{t.finder.mapHint}</p>
              )}
              <ul className="mt-4 space-y-1 text-sm">
                {results.slice(0, 8).map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => setSelected(p)} className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-lg px-3 text-left hover:bg-white ${selected?.id === p.id ? "bg-white font-semibold" : ""}`}>
                      <span>{p.name[locale]}</span>
                      <span className="tnum text-muted">${p.price.toLocaleString("en-US")}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6" data-testid="results-grid">
            {results.map((p, i) => (
              <li key={p.id}>
                <PropertyCard p={p} headingLevel="h2" priority={i < 3} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

function FilterSelect({ id, label, value, options, onChange }: { id: string; label: string; value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-xs font-semibold text-muted">
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="field text-sm font-medium">
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </div>
  );
}

function ChipGroup({ label, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-pine">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, l]) => (
          <button key={v} type="button" aria-pressed={value === v} className="chip" onClick={() => onChange(v)}>
            {l}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function FromURL() {
  const sp = useSearchParams();
  return <Finder query={sp.toString()} />;
}

export function PropertyFinder() {
  return (
    <Suspense fallback={<Finder query="" />}>
      <FromURL />
    </Suspense>
  );
}
