import Link from "next/link";
import { getDict } from "@/lib/dict";
import { localizePath, type Locale } from "@/lib/i18n";
import { PHONE_DISPLAY, PHONE_TEL } from "@/lib/contact";
import { BrandLogo } from "./BrandLogo";

export function Footer({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const href = (p: string) => localizePath(locale, p);
  const links = [
    { path: "/properties", label: t.nav.properties },
    { path: "/plots-map", label: t.nav.plotMap },
    { path: "/masterplan", label: t.nav.masterplan },
    { path: "/about", label: t.nav.about },
    { path: "/contact", label: t.nav.contact },
  ];
  return (
    <footer className="bg-pine-deep text-white/80">
      <div className="container-x grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr] md:py-16">
        <div>
          <BrandLogo locale={locale} alt={t.meta.site} className="h-16 md:h-[72px]" />
          <p className="mt-5 max-w-sm text-sm leading-relaxed">{t.footer.blurb}</p>
          <p className="mt-4 text-sm">{t.footer.address}</p>
          <p className="text-sm">{t.footer.hours}</p>
        </div>
        <nav aria-label={t.footer.explore}>
          <p className="eyebrow !text-[#D7BE8A]">{t.footer.explore}</p>
          <ul className="mt-3 space-y-1">
            {links.map((l) => (
              <li key={l.path}>
                <Link href={href(l.path)} className="inline-flex min-h-[36px] items-center text-sm hover:text-white">
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <a href="/downloads/tbilisi-hills-masterplan-sample.pdf" className="inline-flex min-h-[36px] items-center text-sm hover:text-white">
                {t.footer.pdf}
              </a>
            </li>
          </ul>
        </nav>
        <div>
          <p className="eyebrow !text-[#D7BE8A]">{t.contact.phone}</p>
          <a href={`tel:${PHONE_TEL}`} className="tnum mt-3 inline-flex min-h-[44px] items-center text-xl font-semibold text-white">
            {PHONE_DISPLAY}
          </a>
          <ul className="mt-2 space-y-1 text-sm">
            <li>
              <Link href={`${href("/masterplan")}#golf`} className="inline-flex min-h-[36px] items-center hover:text-white">
                {t.util.golf}
              </Link>
            </li>
            <li>
              <Link href={`${href("/masterplan")}#dining`} className="inline-flex min-h-[36px] items-center hover:text-white">
                {t.util.restaurant}
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-1 py-5 text-xs text-white/60 md:flex-row md:justify-between">
          <p>{t.footer.rights}</p>
          <p>{t.footer.prototype}</p>
        </div>
      </div>
    </footer>
  );
}
