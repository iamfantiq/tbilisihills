import { notFound } from "next/navigation";
import { getDict } from "@/lib/dict";
import { isLocale } from "@/lib/i18n";
import { photoAlt, photoProps } from "@/lib/images";
import { CategoryChips, HeroFinder, HeroMobileActions } from "@/components/home/HeroFinder";
import { CategoryCards, Lifestyle, ProofStrip, Stories } from "@/components/home/sections";
import { InventorySwitch, MasterplanTeaser } from "@/components/home/client-bits";
import { HomeEnquiry } from "@/components/home/HomeEnquiry";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);
  const [line1, line2] = t.home.heroTitle.split(/(?<=\.)\s+/);

  return (
    <>
      {/* 1 · Hero + Finder */}
      <section aria-labelledby="hero-title" className="relative">
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-pine sm:aspect-[4/3] md:aspect-auto md:h-[min(56.25vw,calc(100dvh-112px))] md:min-h-[560px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            {...photoProps("hero")}
            sizes="100vw"
            alt={photoAlt("hero", locale)}
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover object-[62%_50%]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-pine-deep/85 via-pine-deep/35 to-pine-deep/10" aria-hidden />
          <div className="absolute inset-0 hidden bg-gradient-to-r from-pine-deep/55 via-pine-deep/15 to-transparent md:block" aria-hidden />
          <div className="container-x relative flex h-full flex-col justify-end pb-6 md:pb-14">
            <div className="max-w-4xl">
              <h1 id="hero-title" className="font-display text-[28px] leading-[1.12] !text-white sm:text-[40px] md:text-[56px] lg:text-[68px]">
                <span className="block">{line1}</span>
                {line2 && <span className="block">{line2}</span>}
              </h1>
              <p className="mt-3 hidden max-w-2xl text-lg leading-relaxed text-white/90 md:block">{t.home.heroSub}</p>
            </div>
            <div className="mt-5 md:mt-8 md:max-w-4xl">
              <HeroFinder />
              <HeroMobileActions />
            </div>
          </div>
        </div>
        <div className="container-x">
          <CategoryChips />
        </div>
      </section>

      {/* 2 · Category cards (graceful inventory fallback) */}
      <InventorySwitch normal={<CategoryCards locale={locale} />} failed={<CategoryCards locale={locale} simulateFailure />} />

      {/* 3 · Masterplan teaser */}
      <MasterplanTeaser />

      {/* 4 · Already built & delivered */}
      <ProofStrip locale={locale} />

      {/* 5 · Lifestyle */}
      <Lifestyle locale={locale} />

      {/* 6 · Resident stories */}
      <Stories locale={locale} />

      {/* 7 · Compact enquiry */}
      <HomeEnquiry />
    </>
  );
}
