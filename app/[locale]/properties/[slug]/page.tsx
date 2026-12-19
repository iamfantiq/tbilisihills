import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getDict } from "@/lib/dict";
import { isLocale, localizePath, locales } from "@/lib/i18n";
import { MAINTENANCE, formatGEL, getProperty, maintenance, properties, type Property } from "@/lib/inventory";
import { MediaTabs } from "@/components/detail/MediaTabs";
import { DetailEnquiry, Highlights, MiniMap, PlanSection, RegisterPageItem, Similar, Summary } from "@/components/detail/DetailClient";
import { SampleNote } from "@/components/ui";

export function generateStaticParams() {
  return locales.flatMap((locale) => properties.map((p) => ({ locale, slug: p.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/properties/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = getProperty(slug);
  if (!isLocale(locale) || !p) return {};
  return { title: `${p.name[locale]} · ${p.id}` };
}

function similarTo(p: Property) {
  return properties
    .filter((x) => x.id !== p.id && x.status === "available")
    .sort((a, b) => (a.category === p.category ? 0 : 1) - (b.category === p.category ? 0 : 1) || Math.abs(a.price - p.price) - Math.abs(b.price - p.price))
    .slice(0, 3)
    .map((x) => x.id);
}

function DetailSkeleton() {
  return (
    <div className="container-x pb-12 pt-10" aria-hidden>
      <div className="grid gap-8 lg:grid-cols-[65fr_35fr]">
        <div className="aspect-[4/3] animate-pulse rounded-2xl bg-stone md:aspect-[16/10]" />
        <div className="space-y-4">
          <div className="h-10 w-3/4 animate-pulse rounded bg-stone" />
          <div className="h-8 w-1/3 animate-pulse rounded bg-stone" />
          <div className="h-40 animate-pulse rounded-xl bg-stone" />
        </div>
      </div>
    </div>
  );
}

export default function PropertyPage({ params }: PageProps<"/[locale]/properties/[slug]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <PropertyContent params={params} />
    </Suspense>
  );
}

async function PropertyContent({ params }: { params: PageProps<"/[locale]/properties/[slug]">["params"] }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const p = getProperty(slug);
  if (!p) notFound();
  const t = getDict(locale);
  const m = maintenance(p);

  return (
    <div className="container-x pb-12 pt-4 md:pt-6">
      <RegisterPageItem id={p.id} />
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href={localizePath(locale, "/")} className="hover:text-pine hover:underline">{t.common.home}</Link>
          </li>
          <li aria-hidden>/</li>
          <li>
            <Link href={`${localizePath(locale, "/properties")}?type=${p.category}`} className="hover:text-pine hover:underline">{t.cat[p.category]}</Link>
          </li>
          <li aria-hidden>/</li>
          <li aria-current="page" className="font-medium text-pine">{p.id}</li>
        </ol>
      </nav>

      {/* Mobile: gallery → summary → details → enquiry. Desktop: 65/35 split with sticky right card. */}
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)] lg:gap-x-10 lg:gap-y-12">
        <div className="order-1 min-w-0 lg:order-none lg:col-start-1">
          <MediaTabs p={p} />
        </div>

        <aside className="contents lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:block" aria-label={t.detail.specs}>
          <div className="contents lg:sticky lg:top-[96px] lg:block lg:max-h-[calc(100dvh-112px)] lg:space-y-6 lg:overflow-y-auto lg:rounded-2xl lg:border lg:border-line lg:bg-canvas lg:p-6 lg:shadow-xl lg:shadow-pine/5">
            <div className="order-2 lg:order-none">
              <Summary id={p.id} headingId="property-title" />
            </div>
            <div id="enquire" className="order-4 scroll-mt-24 rounded-2xl border border-line bg-white p-5 lg:order-none lg:border-0 lg:bg-transparent lg:p-0">
              <DetailEnquiry id={p.id} />
            </div>
          </div>
        </aside>

        <div className="order-3 min-w-0 space-y-12 lg:order-none lg:col-start-1">
          <Highlights id={p.id} />
          <PlanSection id={p.id} />

          <section aria-labelledby="costs-title">
            <h2 id="costs-title" className="text-xl font-semibold">{t.detail.costsTitle}</h2>
            {p.category === "plot" ? (
              <p className="mt-4 rounded-2xl bg-white p-5 text-sm leading-relaxed text-muted">{t.detail.costsPlot}</p>
            ) : (
              <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-white">
                <table className="tnum w-full text-sm">
                  <caption className="sr-only">{t.detail.costsTitle}</caption>
                  <tbody>
                    <tr className="border-b border-line">
                      <th scope="row" className="p-4 text-left font-medium">
                        {t.detail.costsLiving}
                        <span className="block text-xs font-normal text-muted">
                          {p.living} m² × {MAINTENANCE.livingGelPerM2.toFixed(2)} ₾/m²
                        </span>
                      </th>
                      <td className="p-4 text-right font-semibold">{formatGEL(m.living)} <span className="font-normal text-muted">{t.common.perMonth}</span></td>
                    </tr>
                    <tr className="border-b border-line">
                      <th scope="row" className="p-4 text-left font-medium">
                        {p.category === "apartment" ? t.detail.costsSummerTerrace : t.detail.costsSummer}
                        <span className="block text-xs font-normal text-muted">
                          {m.summerBase} m² × {MAINTENANCE.summerGelPerM2.toFixed(2)} ₾/m²
                        </span>
                      </th>
                      <td className="p-4 text-right font-semibold">{formatGEL(m.summer)} <span className="font-normal text-muted">{t.common.perMonth}</span></td>
                    </tr>
                    <tr className="border-b border-line bg-stone/50">
                      <th scope="row" className="p-4 text-left font-semibold text-pine">{t.detail.costsTotalYear}</th>
                      <td className="p-4 text-right font-semibold text-pine">{formatGEL(m.living)}</td>
                    </tr>
                    <tr className="bg-stone/50">
                      <th scope="row" className="p-4 text-left font-semibold text-pine">{t.detail.costsTotalSummer}</th>
                      <td className="p-4 text-right font-semibold text-pine">{formatGEL(m.living + m.summer)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
            <p className="mt-3 text-xs text-muted">{t.detail.costsNote}</p>
          </section>

          <MiniMap id={p.id} />
          <Similar ids={similarTo(p)} />
          <SampleNote t={t} />
        </div>
      </div>
    </div>
  );
}
