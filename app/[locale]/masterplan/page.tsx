import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDict } from "@/lib/dict";
import { isLocale, localizePath } from "@/lib/i18n";
import { photoAlt, photoProps } from "@/lib/images";
import { Masterplan } from "@/components/Masterplan";
import { IconArrow, IconCheck, IconDining, IconFlag, IconLeaf } from "@/components/icons";

export async function generateMetadata({ params }: PageProps<"/[locale]/masterplan">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDict(locale).masterplan.title } : {};
}

export default async function MasterplanPage({ params }: PageProps<"/[locale]/masterplan">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);
  const life = [
    { id: "golf", img: "golf-1", Icon: IconFlag, c: t.home.life.golf },
    { id: "dining", img: "dining-1", Icon: IconDining, c: t.home.life.dining },
    { id: "nature", img: "nature-1", Icon: IconLeaf, c: t.home.life.nature },
  ];
  return (
    <>
      <div className="container-x pb-8 pt-8 md:pt-12">
        <h1 className="font-display text-[2.25rem] leading-[1.05] md:text-[3.25rem]">{t.masterplan.title}</h1>
        <p className="mt-3 max-w-3xl text-muted md:text-lg">{t.masterplan.intro}</p>
      </div>

      <section aria-labelledby="layout-title" className="container-x">
        <div className="card overflow-hidden">
          <div className="bg-[#EFEADF]">
            <Masterplan mode="full" />
          </div>
          <div className="grid gap-6 p-6 md:grid-cols-[1fr_auto] md:items-end md:p-8">
            <div>
              <h2 id="layout-title" className="text-xl font-semibold">{t.masterplan.legendTitle}</h2>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {t.masterplan.zones.map((z) => (
                  <li key={z.title}>
                    <h3 className="font-semibold">{z.title}</h3>
                    <p className="mt-1 text-sm text-muted">{z.body}</p>
                  </li>
                ))}
              </ul>
            </div>
            <Link href={localizePath(locale, "/plots-map")} className="btn btn-dark self-start">
              {t.masterplan.mapCta}
              <IconArrow size={18} />
            </Link>
          </div>
        </div>
      </section>

      <section aria-label={t.home.lifeTitle} className="container-x space-y-16 py-16 md:space-y-24 md:py-24">
        {life.map(({ id, img, Icon, c }, i) => (
          <article key={id} id={id} className="grid scroll-mt-28 items-center gap-8 md:grid-cols-2 md:gap-14">
            <div className={`aspect-[4/3] overflow-hidden rounded-3xl bg-stone ${i % 2 ? "md:order-2" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img {...photoProps(img)} sizes="(min-width: 768px) 50vw, 100vw" alt={photoAlt(img, locale)} loading="lazy" className="h-full w-full object-cover" />
            </div>
            <div>
              <Icon size={28} className="text-brass-ink" />
              <h2 className="font-display mt-4 text-[2rem] leading-tight md:text-[2.5rem]">{c.title}</h2>
              <p className="mt-3 text-lg leading-relaxed text-muted">{c.body}</p>
            </div>
          </article>
        ))}
      </section>

      <section className="border-t border-line bg-stone/60">
        <div className="container-x grid gap-12 py-16 md:grid-cols-2 md:py-20">
          <div>
            <h2 className="font-display text-[2rem] leading-tight">{t.masterplan.distancesTitle}</h2>
            <dl className="tnum mt-6 divide-y divide-line rounded-2xl border border-line bg-white">
              {t.masterplan.distances.map((d) => (
                <div key={d.label} className="flex justify-between gap-4 p-4">
                  <dt className="text-muted">{d.label}</dt>
                  <dd className="text-right font-semibold text-pine">{d.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs text-muted">{t.masterplan.distancesNote}</p>
          </div>
          <div>
            <h2 className="font-display text-[2rem] leading-tight">{t.masterplan.amenitiesTitle}</h2>
            <ul className="mt-6 grid gap-3">
              {t.masterplan.amenities.map((a) => (
                <li key={a} className="flex gap-3 rounded-xl bg-white p-4">
                  <IconCheck size={20} className="mt-0.5 shrink-0 text-available" />
                  {a}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
