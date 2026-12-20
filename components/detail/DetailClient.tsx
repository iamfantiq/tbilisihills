"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect } from "react";
import { formatArea, getById, type Property } from "@/lib/inventory";
import { CompareToggle } from "../Compare";
import { EnquiryForm } from "../EnquiryForm";
import { Masterplan } from "../Masterplan";
import { PropertyCard } from "../PropertyCard";
import { PriceTag, StatusBadge } from "../ui";
import { useEnquiry, useLocale } from "../providers";
import { FloorPlan } from "./FloorPlan";
import { IconArrow, IconCheck } from "../icons";
import { AskButton } from "../assistant/AskButton";

/** Tells the global header CTA / mobile dock which property this page is about. */
export function RegisterPageItem({ id }: { id: string }) {
  const { setPageItem } = useEnquiry();
  useEffect(() => {
    setPageItem(id);
  }, [id, setPageItem]);
  // Clear when the route is hidden by Activity or unmounted.
  useLayoutEffect(() => () => setPageItem(null), [setPageItem]);
  return null;
}

export function Summary({ id, headingId }: { id: string; headingId: string }) {
  const { t, locale } = useLocale();
  const p = getById(id)!;
  const specs: [string, string][] = [];
  if (p.living) specs.push([t.common.living, formatArea(p.living)]);
  if (p.land) specs.push([t.common.land, formatArea(p.land)]);
  if (p.terrace) specs.push([t.common.terrace, formatArea(p.terrace)]);
  if (p.bedrooms) specs.push([t.common.bedrooms, String(p.bedrooms)]);
  if (p.bathrooms) specs.push([t.common.bathrooms, String(p.bathrooms)]);
  if (p.category === "plot") {
    specs.push([t.common.view, t.viewShort[p.view]]);
    specs.push([t.common.slope, t.slope[p.slope ?? "flat"]]);
    specs.push([t.common.road, t.road[p.road ?? "internal"]]);
  }
  specs.push([t.common.sector, p.sector]);
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={p.status} t={t} />
        <span className="rounded-full bg-stone px-2.5 py-1 text-xs font-semibold text-pine">{p.category === "plot" ? p.completion[locale] : t.stage[p.stage]}</span>
        <span className="tnum text-xs text-muted">
          {t.common.id}: {p.id}
        </span>
      </div>
      <h1 id={headingId} className="font-display mt-3 text-[2rem] leading-[1.05] md:text-[2.5rem]">
        {p.name[locale]}
      </h1>
      <p className="mt-1 text-sm text-muted">
        {t.catOne[p.category]} · {p.category === "plot" ? t.view[p.view] : `${p.completion[locale]} · ${t.view[p.view]}`}
      </p>
      <p className="mt-4 text-[1.75rem] font-semibold leading-none text-pine" data-testid="detail-price">
        <span className="mb-1 block text-xs font-semibold text-muted">{p.priceFrom ? t.detail.priceFrom : t.detail.priceExact}</span>
        <PriceTag p={p} t={t} />
      </p>
      <AskButton
        label={p.category === "plot" ? t.ai.askAboutPlot : t.ai.askAbout}
        className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-pine/60 px-4 text-sm font-semibold text-pine hover:bg-pine hover:text-white"
        testId="detail-ask"
      />
      <dl className="tnum mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line" aria-label={t.detail.specs}>
        {specs.slice(0, 6).map(([k, v], i) => (
          <div key={k} className={`bg-white px-3 py-2.5 ${i >= 4 ? "hidden lg:block" : ""}`}>
            <dt className="text-xs text-muted">{k}</dt>
            <dd className="font-semibold text-pine">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4">
        <CompareToggle p={p} size="lg" className="w-full justify-center" />
      </div>
    </div>
  );
}

export function DetailEnquiry({ id }: { id: string }) {
  const { t } = useLocale();
  const p = getById(id)!;
  return (
    <EnquiryForm
      items={[p]}
      heading={<h2 className="text-lg font-semibold">{p.category === "plot" ? t.detail.askPlot : t.detail.enquireThis}</h2>}
    />
  );
}

export function Highlights({ id }: { id: string }) {
  const { t, locale } = useLocale();
  const p = getById(id)!;
  return (
    <section aria-labelledby="hl-title">
      <h2 id="hl-title" className="text-xl font-semibold">{t.detail.highlights}</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-3">
        {p.highlights.map((h) => (
          <li key={h.en} className="flex gap-3 rounded-xl bg-white p-4 text-sm">
            <IconCheck size={18} className="mt-0.5 shrink-0 text-available" />
            {h[locale]}
          </li>
        ))}
      </ul>
      {p.category === "plot" && p.utilities && (
        <div className="mt-5">
          <h3 className="text-sm font-semibold text-muted">{t.common.utilities}</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {p.utilities.map((u) => (
              <li key={u} className="rounded-full border border-line bg-white px-3 py-1.5 text-sm">{t.utility[u]}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export function PlanSection({ id }: { id: string }) {
  const { t } = useLocale();
  const p = getById(id)!;
  if (p.category === "plot") return null;
  return (
    <section aria-labelledby="plan-title">
      <h2 id="plan-title" className="text-xl font-semibold">{t.detail.planTitle}</h2>
      <div className="mt-4">
        <FloorPlan p={p} interactive />
      </div>
    </section>
  );
}

export function MiniMap({ id }: { id: string }) {
  const { t, href } = useLocale();
  const p = getById(id)!;
  return (
    <section aria-labelledby="mini-title">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="mini-title" className="text-xl font-semibold">{t.detail.mapTitle}</h2>
        <Link href={p.category === "plot" ? `${href("/plots-map")}?plot=${p.id}&sector=${p.sector}` : href("/plots-map")} className="inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-brass-ink hover:underline">
          {t.detail.mapOpen}
          <IconArrow size={16} />
        </Link>
      </div>
      <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-[#EFEADF]">
        <Masterplan mode="mini" highlightId={p.id} />
      </div>
    </section>
  );
}

export function Similar({ ids }: { ids: string[] }) {
  const { t } = useLocale();
  const items = ids.map(getById).filter((x): x is Property => !!x);
  if (!items.length) return null;
  return (
    <section aria-labelledby="sim-title">
      <h2 id="sim-title" className="text-xl font-semibold">{t.detail.similarTitle}</h2>
      <ul className="mt-4 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {items.map((s) => (
          <li key={s.id}>
            <PropertyCard p={s} />
          </li>
        ))}
      </ul>
    </section>
  );
}
