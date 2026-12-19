import Link from "next/link";
import { fmt, getDict } from "@/lib/dict";
import { localizePath, type Locale } from "@/lib/i18n";
import { CACHED_CATEGORY_SUMMARY, categories, categorySummary, formatUSD, loadInventory, type Category } from "@/lib/inventory";
import { SectionHeading } from "../ui";
import { IconArrow, IconBuilding, IconCoins, IconFlag, IconKey, IconShield } from "../icons";
import { RequestSheetButton } from "./client-bits";

const CAT_IMAGE: Record<Category, string> = { apartment: "apartment-2", semi: "semi-1", villa: "villa-2", plot: "plot-1" };

export function CategoryCards({ locale, simulateFailure = false }: { locale: Locale; simulateFailure?: boolean }) {
  const t = getDict(locale);
  let summary: { category: Category; count: number; from: number }[];
  let failed = false;
  try {
    summary = categorySummary(loadInventory(simulateFailure));
  } catch {
    failed = true;
    summary = categories.map((c) => ({ category: c, ...CACHED_CATEGORY_SUMMARY[c] }));
  }
  const alts: Record<Category, string> = {
    apartment: `${t.cat.apartment} — AB1–AB5`,
    semi: t.cat.semi,
    villa: t.cat.villa,
    plot: `${t.cat.plot} — C2, C, I`,
  };
  return (
    <section aria-labelledby="cat-title" className="container-x py-16 md:py-24">
      <SectionHeading id="cat-title" eyebrow={t.home.catEyebrow} title={t.home.catTitle} />
      {failed && (
        <div role="status" className="mt-8 flex flex-col gap-4 rounded-2xl border border-reserved/40 bg-reserved/10 p-5 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-semibold text-pine">{t.home.fallbackTitle}</p>
            <p className="mt-1 text-sm text-muted">{t.home.fallbackBody}</p>
          </div>
          <RequestSheetButton />
        </div>
      )}
      <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6" data-testid="category-cards">
        {summary.map(({ category, count, from }) => (
          <li key={category}>
            <Link
              href={`${localizePath(locale, "/properties")}?type=${category}`}
              className="card group flex h-full flex-col overflow-hidden transition-shadow duration-300 hover:shadow-xl hover:shadow-pine/10"
            >
              <div className="aspect-[4/3] overflow-hidden bg-stone">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/images/${CAT_IMAGE[category]}.svg`}
                  alt={alts[category]}
                  width={1600}
                  height={1000}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="text-xl font-semibold">{t.cat[category]}</h3>
                <p className="mt-1 text-sm text-muted">
                  {failed ? t.common.sample : fmt(t.home.catAvailable, { n: count })}
                </p>
                <div className="mt-auto flex items-end justify-between pt-5">
                  <p className="tnum text-lg font-semibold text-pine">
                    <span className="mr-1 text-sm font-medium text-muted">{t.home.catFrom}</span>
                    {formatUSD(from)}
                  </p>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-stone text-pine transition-colors duration-200 group-hover:bg-pine group-hover:text-white">
                    <IconArrow size={18} />
                  </span>
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ProofStrip({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const icons = [IconBuilding, IconKey, IconFlag, IconShield, IconCoins];
  return (
    <section aria-labelledby="proof-title" className="bg-pine text-white">
      <div className="container-x py-16 md:py-20">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="eyebrow !text-[#D7BE8A]">{t.home.proofEyebrow}</p>
            <h2 id="proof-title" className="font-display mt-3 text-[2rem] leading-[1.1] !text-white md:text-[2.75rem]">
              {t.home.proofTitle}
            </h2>
          </div>
          <Link href={localizePath(locale, "/about")} className="btn btn-ghost-light self-start md:self-auto">
            {t.home.proofCta}
            <IconArrow size={18} />
          </Link>
        </div>
        <ul className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-white/15 md:grid-cols-3 lg:grid-cols-5">
          {t.home.proof.map((item, i) => {
            const Icon = icons[i];
            return (
              <li key={item.value} className={`bg-pine p-5 md:p-6 ${i === 4 ? "col-span-2 md:col-span-1" : ""}`}>
                <Icon size={22} className="text-[#D7BE8A]" />
                <p className="font-display tnum mt-4 text-3xl text-white md:text-4xl">{item.value}</p>
                <p className="mt-2 text-sm leading-snug text-white/75">{item.label}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function Lifestyle({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const items = [
    { key: "golf", img: "golf-1", anchor: "golf" },
    { key: "dining", img: "dining-1", anchor: "dining" },
    { key: "nature", img: "nature-1", anchor: "nature" },
  ] as const;
  return (
    <section aria-labelledby="life-title" className="container-x py-16 md:py-24">
      <SectionHeading id="life-title" eyebrow={t.home.lifeEyebrow} title={t.home.lifeTitle} />
      <ul className="mt-10 grid gap-6 md:grid-cols-3">
        {items.map(({ key, img, anchor }) => {
          const c = t.home.life[key];
          return (
            <li key={key}>
              <Link href={`${localizePath(locale, "/masterplan")}#${anchor}`} className="group block">
                <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-stone md:aspect-[4/5]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/images/${img}.svg`} alt={c.alt} width={1600} height={1000} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]" />
                </div>
                <h3 className="mt-4 text-xl font-semibold group-hover:underline group-hover:decoration-brass group-hover:underline-offset-4">{c.title}</h3>
                <p className="mt-1.5 text-muted">{c.body}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function Stories({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  return (
    <section aria-labelledby="stories-title" className="border-y border-line bg-stone/60">
      <div className="container-x py-16 md:py-24">
        <SectionHeading id="stories-title" eyebrow={t.home.storiesEyebrow} title={t.home.storiesTitle} />
        <ul className="mt-10 grid gap-6 md:grid-cols-3">
          {t.home.stories.map((s) => (
            <li key={s.name}>
              <figure className="card flex h-full flex-col p-6">
                <svg width="28" height="22" viewBox="0 0 28 22" aria-hidden className="text-brass">
                  <path d="M0 22V12C0 5 4 1 11 0l1 3C8 4 6 7 6 10h6v12zm16 0V12c0-7 4-11 11-12l1 3c-4 1-6 4-6 7h6v12z" fill="currentColor" />
                </svg>
                <blockquote className="font-display mt-4 flex-1 text-xl leading-snug text-pine md:text-[1.375rem]">{s.quote}</blockquote>
                <figcaption className="mt-5 border-t border-line pt-4 text-sm">
                  <span className="font-semibold text-pine">{s.name}</span>
                  <span className="block text-muted">{s.meta}</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-xs text-muted">{t.home.storiesNote}</p>
      </div>
    </section>
  );
}
