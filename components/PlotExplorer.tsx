"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Component, Suspense, useEffect, useId, useState } from "react";
import { fmt } from "@/lib/dict";
import { PLOT_AREA_BUCKETS, parsePlotFilters, plotMatches, withParams, type PlotFilters } from "@/lib/filters";
import { SECTORS, formatArea, formatUSD, plotList, type Property, type ViewKey } from "@/lib/inventory";
import { CompareToggle } from "./Compare";
import { WhatsAppButton } from "./EnquiryForm";
import { Masterplan } from "./Masterplan";
import { Modal } from "./Modal";
import { PriceTag, StatusBadge } from "./ui";
import { useEnquiry, useLocale } from "./providers";
import { IconArrow, IconClose, IconDownload, IconList, IconMap, IconMinus, IconPlus } from "./icons";
import { AskButton } from "./assistant/AskButton";
import { ExactFilterChips } from "./assistant/ExactFilterChips";

const PDF = "/downloads/tbilisi-hills-masterplan-sample.pdf";

function useIsDesktop() {
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const on = () => setDesktop(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return desktop;
}

class MapBoundary extends Component<{ fallback: React.ReactNode; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function Boom(): never {
  throw new Error("Simulated map rendering failure");
}

function PlotDetails({ p, onClose, showTitle = true }: { p: Property; onClose?: () => void; showTitle?: boolean }) {
  const { t, locale, href } = useLocale();
  const { openEnquiry } = useEnquiry();
  const perM2 = p.land ? Math.round(p.price / p.land) : 0;
  const rows: [string, React.ReactNode][] = [
    [t.common.area, formatArea(p.land ?? 0)],
    [t.common.view, t.view[p.view]],
    [t.common.orientation, p.orientation[locale]],
    [t.common.slope, t.slope[p.slope ?? "flat"]],
    [t.common.road, t.road[p.road ?? "internal"]],
    [t.common.utilities, (p.utilities ?? []).map((u) => t.utility[u]).join(", ")],
  ];
  return (
    <div data-testid="plot-panel">
      <div className="flex items-start justify-between gap-3">
        <div>
          <StatusBadge status={p.status} t={t} />
          {showTitle && <h2 className="font-display mt-2 text-3xl leading-tight">{p.name[locale]}</h2>}
          <p className="text-sm text-muted">
            {t.common.sector} {p.sector}
          </p>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} className="-mr-2 inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-pine hover:bg-stone">
            <IconClose size={22} />
            <span className="sr-only">{t.common.close}</span>
          </button>
        )}
      </div>
      <p className="mt-4 text-2xl font-semibold text-pine">
        <PriceTag p={p} t={t} />
        <span className="tnum ml-2 text-sm font-normal text-muted">{fmt(t.plots.pricePerM2, { p: formatUSD(perM2) })}</span>
      </p>
      <dl className="tnum mt-4 divide-y divide-line rounded-xl border border-line bg-white text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 px-3 py-2.5">
            <dt className="shrink-0 text-muted">{k}</dt>
            <dd className="text-right font-medium text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 grid gap-2">
        <button type="button" className="btn btn-primary w-full" onClick={() => openEnquiry({ ids: [p.id] })} disabled={p.status === "sold"} data-testid="ask-plot">
          {t.plots.ask}
        </button>
        <div className="grid grid-cols-2 gap-2">
          <CompareToggle p={p} size="lg" className="justify-center" />
          <WhatsAppButton items={[p]} label={t.common.whatsapp} />
        </div>
        <Link href={href(`/properties/${p.slug}`)} className="inline-flex min-h-[48px] items-center justify-center gap-1 text-sm font-semibold text-brass-ink hover:underline">
          {t.plots.full}
          <IconArrow size={16} />
        </Link>
      </div>
      <p className="mt-2 text-center text-xs text-muted">{t.plots.compareHint}</p>
    </div>
  );
}

function PlotCard({ p, selected, onSelect }: { p: Property; selected: boolean; onSelect: () => void }) {
  const { t, locale } = useLocale();
  return (
    <article className={`card relative flex items-stretch gap-3 p-3 transition-shadow duration-200 ${selected ? "ring-2 ring-brass" : "hover:shadow-md"}`} data-testid="plot-card">
      <span className={`w-1.5 shrink-0 rounded-full ${p.status === "available" ? "bg-available" : p.status === "reserved" ? "bg-reserved" : "bg-sold"}`} aria-hidden />
      <div className="min-w-0 flex-1">
        <h3 className="text-base font-semibold">
          <button type="button" onClick={onSelect} aria-pressed={selected} className="text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {p.name[locale]}
          </button>
        </h3>
        <p className="tnum mt-0.5 text-sm text-muted">
          {formatArea(p.land ?? 0)} · {t.viewShort[p.view]} · {t.common.sector} {p.sector}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <StatusBadge status={p.status} t={t} />
          <span className="tnum text-base font-semibold text-pine">{formatUSD(p.price)}</span>
        </div>
      </div>
      <div className="relative z-10 flex flex-col items-end justify-between">
        <CompareToggle p={p} />
      </div>
    </article>
  );
}

function Explorer({ query }: { query: string }) {
  const { t, locale } = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const uid = useId();
  const desktop = useIsDesktop();
  const sp = new URLSearchParams(query);
  const f = parsePlotFilters(sp);
  const simulateMapError = sp.get("simulate") === "map-error";
  const results = plotList.filter((p) => plotMatches(p, f));
  const selected = f.plot ? plotList.find((p) => p.id === f.plot) ?? null : null;
  const [zoom, setZoom] = useState(1);

  const update = (u: Record<string, string | null>) =>
    router.replace(`${pathname}${withParams(query, u, { mode: "list" })}`, { scroll: false });
  const select = (id: string | null) => update({ plot: id });

  const pill = (key: "sector", value: PlotFilters["sector"], label: string) => (
    <button key={value} type="button" className="chip shrink-0" aria-pressed={f[key] === value} onClick={() => update({ [key]: value })}>
      {label}
    </button>
  );

  const filters = (scope: string) => (
    <div className="space-y-3" role="search" aria-label={t.plots.filtersLabel}>
      {scope === "d" && <AskButton label={t.ai.findPlot} className="btn btn-outline w-full !min-h-[44px] text-sm" testId="plots-ask" />}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label={t.plots.sector}>
        {scope === "m" && <AskButton label={t.ai.findPlot} className="chip shrink-0 !border-pine" testId="plots-ask-mobile" />}
        {pill("sector", "all", t.plots.allSectors)}
        {SECTORS.map((s) => pill("sector", s, `${t.common.sector} ${s}`))}
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div className="min-w-0">
          <label htmlFor={`${uid}-${scope}-area`} className="mb-1 block text-xs font-semibold text-muted">{t.plots.area}</label>
          <select id={`${uid}-${scope}-area`} className="field !pl-2.5 !pr-8 text-sm" value={f.area} onChange={(e) => update({ parea: e.target.value })}>
            <option value="all">{t.plots.anyArea}</option>
            {(Object.keys(PLOT_AREA_BUCKETS) as (keyof typeof PLOT_AREA_BUCKETS)[]).map((k) => (
              <option key={k} value={k}>{t.plots.areas[k]}</option>
            ))}
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor={`${uid}-${scope}-view`} className="mb-1 block text-xs font-semibold text-muted">{t.plots.view}</label>
          <select id={`${uid}-${scope}-view`} className="field !pl-2.5 !pr-8 text-sm" value={f.view} onChange={(e) => update({ pview: e.target.value })}>
            <option value="all">{t.plots.anyView}</option>
            {(["golf", "monastery", "city", "forest", "valley"] as ViewKey[]).map((v) => (
              <option key={v} value={v}>{t.viewShort[v]}</option>
            ))}
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor={`${uid}-${scope}-status`} className="mb-1 block text-xs font-semibold text-muted">{t.plots.status}</label>
          <select id={`${uid}-${scope}-status`} className="field !pl-2.5 !pr-8 text-sm" value={f.status} onChange={(e) => update({ pstatus: e.target.value })}>
            <option value="all">{t.plots.anyStatus}</option>
            {(["available", "reserved", "sold"] as const).map((s) => (
              <option key={s} value={s}>{t.status[s]}</option>
            ))}
          </select>
        </div>
      </div>
      <ExactFilterChips x={f.exact} update={update} />
    </div>
  );

  const fallback = (
    <div role="alert" className="flex h-full flex-col items-start justify-center gap-3 p-6">
      <p className="text-lg font-semibold text-pine">{t.plots.fallbackTitle}</p>
      <p className="text-sm text-muted">{t.plots.fallbackBody}</p>
      <a href={PDF} className="btn btn-outline" download>
        <IconDownload size={18} />
        {t.plots.pdf}
      </a>
    </div>
  );

  const map = (
    <div className="relative overflow-hidden rounded-2xl border border-line bg-[#EFEADF]" data-testid="plot-map">
      <MapBoundary key={String(simulateMapError)} fallback={fallback}>
        {simulateMapError && <Boom />}
        <div className="overflow-auto overscroll-contain" style={{ maxHeight: desktop ? "calc(100dvh - 260px)" : "62dvh" }}>
          <div style={{ width: `${zoom * 100}%` }}>
            <Masterplan mode="full" isMatch={(p) => plotMatches(p, f)} selectedId={f.plot} onSelectPlot={(id) => select(id)} />
          </div>
        </div>
        <div className="absolute bottom-3 right-3 flex overflow-hidden rounded-xl border border-line bg-white shadow">
          <button type="button" className="inline-flex h-12 w-12 items-center justify-center text-pine hover:bg-stone disabled:opacity-40" onClick={() => setZoom((z) => Math.min(2.6, z + 0.6))} disabled={zoom >= 2.6}>
            <IconPlus size={20} />
            <span className="sr-only">{t.plots.zoomIn}</span>
          </button>
          <button type="button" className="inline-flex h-12 w-12 items-center justify-center border-l border-line text-pine hover:bg-stone disabled:opacity-40" onClick={() => setZoom((z) => Math.max(1, z - 0.6))} disabled={zoom <= 1}>
            <IconMinus size={20} />
            <span className="sr-only">{t.plots.zoomOut}</span>
          </button>
        </div>
      </MapBoundary>
        <ul className="flex flex-wrap gap-4 border-t border-line bg-white px-4 py-2.5 text-xs font-medium" aria-label={t.plots.legend}>
          {(["available", "reserved", "sold"] as const).map((s) => (
            <li key={s} className="flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-sm ${s === "available" ? "bg-available" : s === "reserved" ? "bg-reserved" : "bg-sold"}`} aria-hidden />
              {t.status[s]}
            </li>
          ))}
        </ul>
    </div>
  );

  const list = (
    <div>
      <p className="tnum mb-3 text-sm font-semibold text-pine" aria-live="polite" data-testid="plot-count">
        {fmt(t.plots.count, { n: results.length })}
      </p>
      <ul className="space-y-2.5">
        {results.map((p) => (
          <li key={p.id}>
            <PlotCard p={p} selected={f.plot === p.id} onSelect={() => select(p.id)} />
          </li>
        ))}
      </ul>
      <a href={PDF} download className="mt-4 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-brass-ink hover:underline">
        <IconDownload size={16} />
        {t.plots.pdf}
      </a>
    </div>
  );

  return (
    <div className="container-x pb-10">
      {/* Desktop 70 / 30 */}
      <div className="hidden gap-6 lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]" data-testid="plots-desktop">
        <div className="min-w-0">{map}</div>
        <div className="relative min-w-0">
          <div className="sticky top-[96px] max-h-[calc(100dvh-112px)] overflow-y-auto pr-1">
            {selected ? (
              <div className="card anim-slide p-5" key={selected.id}>
                <PlotDetails p={selected} onClose={() => select(null)} />
              </div>
            ) : (
              <>
                {filters("d")}
                <div className="mt-5">{list}</div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile / tablet: list first, 1-tap switch to the map */}
      <div className="lg:hidden" data-testid="plots-mobile">
        <div className="sticky top-16 z-20 -mx-4 border-b border-line bg-canvas/95 px-4 pb-3 pt-2 backdrop-blur md:-mx-8 md:px-8">
          <button
            type="button"
            className="btn btn-dark mb-3 w-full"
            onClick={() => update({ mode: f.mode === "map" ? "list" : "map" })}
            data-testid="mode-toggle"
          >
            {f.mode === "map" ? <IconList size={18} /> : <IconMap size={18} />}
            {f.mode === "map" ? t.plots.toList : t.plots.toMap}
          </button>
          {filters("m")}
        </div>
        <div className="pt-4">{f.mode === "map" ? map : list}</div>
        <Modal open={!desktop && !!selected} onClose={() => select(null)} title={selected ? selected.name[locale] : ""} closeLabel={t.common.close}>
          {selected && <PlotDetails p={selected} showTitle={false} />}
        </Modal>
      </div>
    </div>
  );
}

function FromURL() {
  const sp = useSearchParams();
  return <Explorer query={sp.toString()} />;
}

export function PlotExplorer() {
  return (
    <Suspense fallback={<Explorer query="" />}>
      <FromURL />
    </Suspense>
  );
}
