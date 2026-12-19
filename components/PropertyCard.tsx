"use client";

import Link from "next/link";
import { formatArea, type Property } from "@/lib/inventory";
import type { Dict } from "@/lib/dict";
import type { Locale } from "@/lib/i18n";
import { CompareToggle } from "./Compare";
import { PriceTag, StatusBadge } from "./ui";
import { useLocale } from "./providers";

export function imageAlt(p: Property, t: Dict, locale: Locale, i = 0) {
  const kind = p.images[i]?.split("-")[0];
  const what =
    kind === "interior"
      ? locale === "ka" ? "ინტერიერი" : "interior"
      : kind === "golf"
        ? t.view.golf
        : kind === "nature"
          ? t.view.monastery
          : locale === "ka" ? "ექსტერიერი" : "exterior";
  return `${p.name[locale]} — ${what}, ${t.view[p.view].toLowerCase()} (${locale === "ka" ? "სანიმუშო ილუსტრაცია" : "illustrative image"})`;
}

export function PropertyCard({ p, headingLevel = "h3", priority = false }: { p: Property; headingLevel?: "h2" | "h3"; priority?: boolean }) {
  const { t, locale, href } = useLocale();
  const H = headingLevel;
  return (
    <article className="card group relative flex flex-col overflow-hidden transition-shadow duration-300 ease-out hover:shadow-xl hover:shadow-pine/10" data-testid="property-card">
      <div className="relative aspect-[16/10] overflow-hidden bg-stone md:aspect-[4/3]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/images/${p.images[0]}.svg`}
          alt={imageAlt(p, t, locale)}
          width={1600}
          height={1000}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          className={`h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] ${p.status === "sold" ? "grayscale-[60%]" : ""}`}
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <StatusBadge status={p.status} t={t} />
          {p.stage === "construction" && (
            <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold leading-none text-pine">{t.stage.construction}</span>
          )}
        </div>
        <span className="absolute bottom-3 left-3 rounded-full bg-pine-deep/80 px-2.5 py-1 text-xs font-semibold text-white">{t.catOne[p.category]}</span>
      </div>
      <div className="flex flex-1 flex-col p-4 md:p-5">
        <H className="text-lg font-semibold leading-snug">
          <Link href={href(`/properties/${p.slug}`)} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {p.name[locale]}
          </Link>
        </H>
        <p className="mt-0.5 text-sm text-muted">
          {t.common.sector} {p.sector} · {p.completion[locale]}
        </p>
        <dl className="tnum mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink">
          {p.living && (
            <div className="flex gap-1">
              <dt className="text-muted">{t.common.living}</dt>
              <dd className="font-semibold">{formatArea(p.living)}</dd>
            </div>
          )}
          {p.land && (
            <div className="flex gap-1">
              <dt className="text-muted">{t.common.land}</dt>
              <dd className="font-semibold">{formatArea(p.land)}</dd>
            </div>
          )}
          {p.bedrooms && (
            <div className="flex gap-1">
              <dt className="sr-only">{t.common.bedrooms}</dt>
              <dd className="font-semibold">
                {p.bedrooms} {t.common.beds}
              </dd>
            </div>
          )}
          {p.category === "plot" && (
            <div className="flex gap-1">
              <dt className="sr-only">{t.common.view}</dt>
              <dd>{t.viewShort[p.view]}</dd>
            </div>
          )}
        </dl>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-3 gap-y-2 pt-4">
          <p className="text-xl font-semibold text-pine">
            <span className="sr-only">{p.priceFrom ? t.detail.priceFrom : t.detail.priceExact}: </span>
            <PriceTag p={p} t={t} />
          </p>
          <CompareToggle p={p} className="relative z-10" />
        </div>
      </div>
    </article>
  );
}
