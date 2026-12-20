"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { basePath } from "@/lib/i18n";
import { PHONE_DISPLAY, PHONE_TEL } from "@/lib/contact";
import { categories } from "@/lib/inventory";
import { useEnquiry, useLocale } from "./providers";
import { LangSwitch } from "./LangSwitch";
import { IconChevron, IconClose, IconMenu, IconPhone, IconVideo } from "./icons";
import { BrandLogo } from "./BrandLogo";
import { useAssistantConfig } from "./assistant/AssistantProvider";
import { IconSpark } from "./assistant/AskButton";
import { openAssistant, useAssistant } from "./assistant/store";

export function Logo() {
  const { t, locale } = useLocale();
  return <BrandLogo locale={locale} alt={t.meta.site} className="h-10 sm:h-11 lg:h-12" />;
}

export function Header() {
  const { t, href } = useLocale();
  const { openEnquiry, pageItem } = useEnquiry();
  const pathname = basePath(usePathname());
  const [menuOpen, setMenuOpen] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);

  const nav = [
    { path: "/properties", label: t.nav.properties, sub: true },
    { path: "/plots-map", label: t.nav.plotMap },
    { path: "/masterplan", label: t.nav.masterplan },
    { path: "/about", label: t.nav.about },
    { path: "/contact", label: t.nav.contact },
  ];
  const isActive = (p: string) => pathname === p || pathname.startsWith(`${p}/`);

  useEffect(() => {
    if (!menuOpen) return;
    const btn = menuBtn.current;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      btn?.focus();
    };
  }, [menuOpen]);

  const book = () => {
    setMenuOpen(false);
    openEnquiry({ ids: pageItem ? [pageItem] : undefined, visit: "video" });
  };

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-pine focus:px-4 focus:py-3 focus:text-white">
        {t.nav.skip}
      </a>

      {/* Slim utility bar */}
      <div className="hidden bg-pine text-white md:block">
        <div className="container-x flex h-10 items-center justify-between text-sm">
          <ul className="flex items-center gap-6">
            <li>
              <Link href={`${href("/masterplan")}#golf`} className="text-white/80 transition-colors duration-200 hover:text-white">
                {t.util.golf}
              </Link>
            </li>
            <li>
              <Link href={`${href("/masterplan")}#dining`} className="text-white/80 transition-colors duration-200 hover:text-white">
                {t.util.restaurant}
              </Link>
            </li>
          </ul>
          <div className="flex items-center gap-5">
            <a href={`tel:${PHONE_TEL}`} className="tnum flex items-center gap-2 text-white/90 hover:text-white">
              <IconPhone size={15} />
              {PHONE_DISPLAY}
            </a>
            <span className="h-4 w-px bg-white/25" aria-hidden />
            <LangSwitch tone="light" />
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-line/80 bg-canvas/95 backdrop-blur supports-[backdrop-filter]:bg-canvas/85">
        <div className="container-x flex h-16 items-center justify-between gap-4 lg:h-[72px]">
          <Link href={href("/")} className="rounded-md" aria-label={`${t.meta.site} — ${t.common.home}`}>
            <Logo />
          </Link>

          <nav aria-label={t.nav.primary} className="hidden lg:block" data-header-nav>
            <ul className="flex items-center gap-1 xl:gap-2">
              {nav.map((item) => (
                <li key={item.path} className="group relative">
                  <Link
                    href={href(item.path)}
                    aria-current={isActive(item.path) ? "page" : undefined}
                    className={`flex min-h-[44px] items-center gap-1 rounded-full px-3 text-[0.9375rem] font-medium transition-colors duration-200 xl:px-4 ${
                      isActive(item.path) ? "text-pine underline decoration-brass decoration-2 underline-offset-[10px]" : "text-ink/80 hover:text-pine"
                    }`}
                  >
                    {item.label}
                    {item.sub && <IconChevron size={14} className="transition-transform duration-200 group-hover:rotate-180 group-focus-within:rotate-180" />}
                  </Link>
                  {item.sub && (
                    <div className="invisible absolute left-0 top-full z-50 pt-2 opacity-0 transition-opacity duration-200 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                      <ul className="card w-64 p-2 shadow-xl shadow-pine/10">
                        {categories.map((c) => (
                          <li key={c}>
                            <Link href={`${href("/properties")}?type=${c}`} className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-ink hover:bg-stone">
                              {t.cat[c]}
                            </Link>
                          </li>
                        ))}
                        <li className="mt-1 border-t border-line pt-1">
                          <Link href={`${href("/properties")}?status=ready`} className="flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm font-semibold text-brass-ink hover:bg-stone">
                            <span className="h-2 w-2 rounded-full bg-available" aria-hidden />
                            {t.nav.ready}
                          </Link>
                        </li>
                      </ul>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            <HeaderAsk home={pathname === "/"} />
            <button type="button" onClick={book} className="btn btn-primary hidden md:inline-flex">
              <IconVideo size={18} />
              <span className="hidden xl:inline" data-cta-long>{t.nav.cta}</span>
              <span className="xl:hidden" data-cta-short>{t.nav.ctaShort}</span>
            </button>
            <div className="md:hidden">
              <LangSwitch />
            </div>
            <button
              ref={menuBtn}
              type="button"
              className="inline-flex h-12 w-12 items-center justify-center rounded-full text-pine hover:bg-stone lg:hidden"
              data-menu-button
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen(true)}
            >
              <IconMenu size={24} />
              <span className="sr-only">{t.nav.menu}</span>
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div id="mobile-menu" role="dialog" aria-modal="true" aria-label={t.nav.menu} className="fixed inset-0 z-[60] flex flex-col bg-canvas anim-fade lg:hidden" data-mobile-menu>
          <div className="container-x flex h-16 items-center justify-between border-b border-line">
            <Logo />
            <button type="button" autoFocus onClick={() => setMenuOpen(false)} className="inline-flex h-12 w-12 items-center justify-center rounded-full text-pine hover:bg-stone">
              <IconClose size={24} />
              <span className="sr-only">{t.nav.close}</span>
            </button>
          </div>
          <nav aria-label={t.nav.primary} className="container-x flex-1 overflow-y-auto py-4">
            <ul className="divide-y divide-line">
              {nav.map((item) => (
                <li key={item.path} className="py-1">
                  <Link
                    href={href(item.path)}
                    onClick={() => setMenuOpen(false)}
                    aria-current={isActive(item.path) ? "page" : undefined}
                    className="flex min-h-[52px] items-center font-display text-2xl text-pine"
                  >
                    {item.label}
                  </Link>
                  {item.sub && (
                    <ul className="flex flex-wrap gap-2 pb-3">
                      {categories.map((c) => (
                        <li key={c}>
                          <Link href={`${href("/properties")}?type=${c}`} onClick={() => setMenuOpen(false)} className="chip">
                            {t.chip[c]}
                          </Link>
                        </li>
                      ))}
                      <li>
                        <Link href={`${href("/properties")}?status=ready`} onClick={() => setMenuOpen(false)} className="chip">
                          {t.nav.ready}
                        </Link>
                      </li>
                    </ul>
                  )}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-muted">
              <Link href={`${href("/masterplan")}#golf`} onClick={() => setMenuOpen(false)} className="min-h-[44px] content-center">
                {t.util.golf}
              </Link>
              <Link href={`${href("/masterplan")}#dining`} onClick={() => setMenuOpen(false)} className="min-h-[44px] content-center">
                {t.util.restaurant}
              </Link>
              <a href={`tel:${PHONE_TEL}`} className="tnum min-h-[44px] content-center">
                {PHONE_DISPLAY}
              </a>
            </div>
          </nav>
          <div className="container-x border-t border-line py-4">
            <button type="button" onClick={book} className="btn btn-primary w-full">
              <IconVideo size={18} />
              {t.nav.cta}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Compact "Ask AI". On the homepage it appears once the hero entry scrolls away; on inner
 * pages it is always there. Space is always reserved, so nothing shifts when it appears.
 */
function HeaderAsk({ home }: { home: boolean }) {
  const { enabled } = useAssistantConfig();
  const { t } = useLocale();
  const { messages, open } = useAssistant();
  const [heroVisible, setHeroVisible] = useState(true);

  useEffect(() => {
    if (!home) return;
    const targets = ["hero-ask", "hero-ask-mobile"].map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
    const seen = new Map<Element, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target, e.isIntersecting);
        setHeroVisible(Array.from(seen.values()).some(Boolean));
      },
      { rootMargin: "-72px 0px 0px 0px" },
    );
    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [home]);

  if (!enabled) return null;
  const hidden = home && heroVisible && !open;
  const resume = messages.length > 0;
  const label = resume ? t.ai.resume : t.ai.askShort;
  return (
    <button
      type="button"
      onClick={(e) => openAssistant({ from: e.currentTarget })}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
      className={`relative inline-flex h-11 min-w-11 shrink-0 items-center whitespace-nowrap justify-center gap-1.5 rounded-full border border-pine/70 px-2.5 text-sm font-semibold text-pine transition-opacity duration-200 hover:bg-pine hover:text-white sm:px-3.5 ${
        hidden ? "pointer-events-none invisible opacity-0" : "opacity-100"
      }`}
      data-testid="header-ask"
    >
      <IconSpark size={16} className="text-brass" />
      <span className="sr-only sm:not-sr-only">{label}</span>
      {resume && !open && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-brass" aria-hidden />}
    </button>
  );
}
