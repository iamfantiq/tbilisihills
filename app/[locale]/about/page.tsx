import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDict } from "@/lib/dict";
import { isLocale, localizePath } from "@/lib/i18n";
import { photoAlt, photoProps } from "@/lib/images";
import { IconArrow, IconBuilding, IconCoins, IconShield } from "@/components/icons";

export async function generateMetadata({ params }: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDict(locale).about.title } : {};
}

export default async function AboutPage({ params }: PageProps<"/[locale]/about">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);
  const trustIcons = [IconCoins, IconShield, IconBuilding];
  return (
    <>
      <div className="container-x grid gap-8 pb-12 pt-8 md:grid-cols-[1.1fr_1fr] md:items-end md:pt-12">
        <div>
          <h1 className="font-display text-[2.25rem] leading-[1.05] md:text-[3.25rem]">{t.about.title}</h1>
          <p className="mt-3 max-w-xl text-muted md:text-lg">{t.about.intro}</p>
        </div>
        <div className="aspect-[16/10] overflow-hidden rounded-3xl bg-stone">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img {...photoProps("apartment-1")} sizes="(min-width: 768px) 46vw, 100vw" alt={photoAlt("apartment-1", locale)} className="h-full w-full object-cover" />
        </div>
      </div>

      <section aria-labelledby="proof" className="bg-pine text-white">
        <div className="container-x py-14">
          <h2 id="proof" className="sr-only">{t.home.proofEyebrow}</h2>
          <ul className="grid grid-cols-2 gap-6 md:grid-cols-5">
            {t.home.proof.map((p) => (
              <li key={p.value}>
                <p className="font-display tnum text-4xl text-white">{p.value}</p>
                <p className="mt-1 text-sm text-white/75">{p.label}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="timeline" className="container-x py-16 md:py-24">
        <h2 id="timeline" className="font-display text-[2rem] leading-tight md:text-[2.5rem]">{t.about.timelineTitle}</h2>
        <ol className="mt-10 grid gap-x-8 gap-y-8 border-l-2 border-line pl-6 md:grid-cols-3 md:border-l-0 md:pl-0">
          {t.about.timeline.map((e) => (
            <li key={e.year} className="relative md:border-t-2 md:border-line md:pt-6">
              <span className="absolute -left-[33px] top-1 h-4 w-4 rounded-full border-4 border-canvas bg-brass md:-top-[9px] md:left-0" aria-hidden />
              <p className="tnum text-sm font-semibold text-brass-ink">{e.year}</p>
              <h3 className="mt-1 text-lg font-semibold">{e.title}</h3>
              <p className="mt-1 text-muted">{e.body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-xs text-muted">{t.about.timelineNote}</p>
      </section>

      <section aria-labelledby="trust" className="border-y border-line bg-stone/60">
        <div className="container-x py-16 md:py-20">
          <h2 id="trust" className="font-display text-[2rem] leading-tight md:text-[2.5rem]">{t.about.trustTitle}</h2>
          <ul className="mt-8 grid gap-5 md:grid-cols-3">
            {t.about.trust.map((item, i) => {
              const Icon = trustIcons[i];
              return (
                <li key={item.title} className="card p-6">
                  <Icon size={26} className="text-brass-ink" />
                  <h3 className="mt-4 text-lg font-semibold">{item.title}</h3>
                  <p className="mt-2 text-muted">{item.body}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section aria-labelledby="buy" className="container-x py-16 md:py-24">
        <h2 id="buy" className="font-display text-[2rem] leading-tight md:text-[2.5rem]">{t.about.buyTitle}</h2>
        <ol className="mt-8 grid gap-5 md:grid-cols-4">
          {t.about.buy.map((s, i) => (
            <li key={s.title} className="card p-6">
              <span className="font-display tnum text-4xl text-brass-ink">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-3 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-muted">{s.body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-6 max-w-3xl text-muted">{t.about.foreign}</p>
        <Link href={localizePath(locale, "/properties?status=ready")} className="btn btn-primary mt-8">
          {t.nav.ready}
          <IconArrow size={18} />
        </Link>
      </section>
    </>
  );
}
