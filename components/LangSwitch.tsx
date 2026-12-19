"use client";

import { Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { switchLocaleHref, type Locale } from "@/lib/i18n";
import { useLocale } from "./providers";

const LABEL: Record<Locale, string> = { en: "EN", ka: "ქარ" };
const NAME: Record<Locale, string> = { en: "English", ka: "ქართული" };

function Links({ search, tone }: { search: string; tone: "light" | "dark" }) {
  const pathname = usePathname();
  const { locale, t } = useLocale();
  const go = (target: Locale) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    // Use the live URL (incl. hash and any just-pushed filters) as the source of truth.
    e.preventDefault();
    window.location.assign(
      switchLocaleHref(target, window.location.pathname, window.location.search, window.location.hash),
    );
  };
  const base = tone === "light" ? "text-white/70 hover:text-white" : "text-muted hover:text-pine";
  const active = tone === "light" ? "text-white" : "text-pine";
  return (
    <nav aria-label={t.util.language} className="flex items-center gap-1 text-sm font-semibold">
      {(["en", "ka"] as Locale[]).map((l, i) => (
        <span key={l} className="flex items-center gap-1">
          {i > 0 && (
            <span aria-hidden className={tone === "light" ? "text-white/40" : "text-line"}>
              /
            </span>
          )}
          {l === locale ? (
            <span aria-current="true" lang={l} className={`inline-flex min-h-[44px] min-w-[32px] items-center justify-center ${active}`}>
              <span className="sr-only">{NAME[l]}</span>
              <span aria-hidden>{LABEL[l]}</span>
            </span>
          ) : (
            <a
              href={switchLocaleHref(l, pathname, search)}
              hrefLang={l}
              lang={l}
              onClick={go(l)}
              className={`inline-flex min-h-[44px] min-w-[32px] items-center justify-center rounded transition-colors duration-200 ${base}`}
            >
              <span className="sr-only">
                {t.util.switchTo} {NAME[l]}
              </span>
              <span aria-hidden>{LABEL[l]}</span>
            </a>
          )}
        </span>
      ))}
    </nav>
  );
}

function WithSearch({ tone }: { tone: "light" | "dark" }) {
  const sp = useSearchParams();
  return <Links search={sp.toString()} tone={tone} />;
}

export function LangSwitch({ tone = "dark" }: { tone?: "light" | "dark" }) {
  return (
    <Suspense fallback={<Links search="" tone={tone} />}>
      <WithSearch tone={tone} />
    </Suspense>
  );
}
