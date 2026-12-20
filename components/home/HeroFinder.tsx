"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { categories } from "@/lib/inventory";
import { PRICE_BUCKETS, withParams } from "@/lib/filters";
import { useEnquiry, useLocale } from "../providers";
import { IconArrow, IconVideo } from "../icons";
import { useAssistantConfig } from "../assistant/AssistantProvider";
import { IconSpark } from "../assistant/AskButton";
import { openAssistant } from "../assistant/store";

/**
 * Desktop inline finder: Type · Status · Budget · Search. Below it, "Ask Tbilisi Hills AI"
 * turns the same area into a question box (filters are kept for "Back to filters").
 * Without the assistant, the original "Book Video Tour" link stays.
 */
export function HeroFinder() {
  const { t, href } = useLocale();
  const { openEnquiry } = useEnquiry();
  const { enabled: ai } = useAssistantConfig();
  const router = useRouter();
  const uid = useId();
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [price, setPrice] = useState("all");
  const [asking, setAsking] = useState(false);
  const [question, setQuestion] = useState("");
  const askInput = useRef<HTMLInputElement>(null);
  const askToggle = useRef<HTMLButtonElement>(null);
  const firstFilter = useRef<HTMLSelectElement>(null);
  const restoreFocus = useRef<"ask" | "filters" | null>(null);

  useEffect(() => {
    if (restoreFocus.current === "ask") askInput.current?.focus();
    if (restoreFocus.current === "filters") firstFilter.current?.focus();
    restoreFocus.current = null;
  }, [asking]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`${href("/properties")}${withParams("", { type, status, price })}`);
  };

  const ask = (e: React.FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (!q) return askInput.current?.focus();
    openAssistant({ ask: q, from: askToggle.current });
    setQuestion("");
    setAsking(false);
  };

  const fieldCls = "field !min-h-[52px] !rounded-xl !border-transparent !bg-stone/70 font-medium";
  return (
    <div className="hidden md:block" id="hero-ask">
      {asking ? (
        <form
          onSubmit={ask}
          aria-label={t.ai.ask}
          className="flex items-center gap-2 rounded-2xl bg-white p-2.5 shadow-2xl shadow-pine-deep/25"
          data-testid="hero-ask-form"
        >
          <IconSpark className="ml-2 shrink-0 text-brass" />
          <label htmlFor={`${uid}-ask`} className="sr-only">
            {t.ai.inputLabel}
          </label>
          <input
            ref={askInput}
            id={`${uid}-ask`}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                restoreFocus.current = "filters";
                setAsking(false);
              }
            }}
            maxLength={1000}
            placeholder={t.ai.heroPlaceholder}
            className="field !min-h-[52px] flex-1 !rounded-xl !border-transparent !bg-stone/70 font-medium"
            data-testid="hero-ask-input"
          />
          <button type="submit" className="btn btn-primary !min-h-[52px] !rounded-xl !px-6">
            {t.ai.send}
            <IconArrow size={18} />
          </button>
        </form>
      ) : (
        <form
          onSubmit={submit}
          action={href("/properties")}
          method="get"
          aria-label={t.home.finderLabel}
          className="grid grid-cols-[1fr_1fr_1fr_auto] items-end gap-2 rounded-2xl bg-white p-2.5 shadow-2xl shadow-pine-deep/25"
        >
          <div className="min-w-0">
            <label htmlFor={`${uid}-type`} className="block px-1 pb-1 text-xs font-semibold text-muted">
              {t.home.type}
            </label>
            <select ref={firstFilter} id={`${uid}-type`} name="type" value={type} onChange={(e) => setType(e.target.value)} className={fieldCls}>
              <option value="all">{t.home.anyType}</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {t.cat[c]}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-0">
            <label htmlFor={`${uid}-status`} className="block px-1 pb-1 text-xs font-semibold text-muted">
              {t.home.status}
            </label>
            <select id={`${uid}-status`} name="status" value={status} onChange={(e) => setStatus(e.target.value)} className={fieldCls}>
              <option value="all">{t.home.anyStatus}</option>
              <option value="ready">{t.finder.ready}</option>
              <option value="construction">{t.finder.construction}</option>
            </select>
          </div>
          <div className="min-w-0">
            <label htmlFor={`${uid}-price`} className="block px-1 pb-1 text-xs font-semibold text-muted">
              {t.home.budget}
            </label>
            <select id={`${uid}-price`} name="price" value={price} onChange={(e) => setPrice(e.target.value)} className={fieldCls}>
              <option value="all">{t.home.anyBudget}</option>
              {(Object.keys(PRICE_BUCKETS) as (keyof typeof PRICE_BUCKETS)[]).map((k) => (
                <option key={k} value={k}>
                  {t.finder.prices[k]}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn btn-primary !min-h-[52px] !rounded-xl !px-6">
            {t.home.search}
            <IconArrow size={18} />
          </button>
        </form>
      )}
      {ai ? (
        asking ? (
          <button
            type="button"
            onClick={() => {
              restoreFocus.current = "filters";
              setAsking(false);
            }}
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-white underline decoration-white/50 underline-offset-4 hover:decoration-white"
            data-testid="hero-back-to-filters"
          >
            <IconArrow size={16} className="rotate-180" />
            {t.ai.backToFilters}
          </button>
        ) : (
          <button
            ref={askToggle}
            type="button"
            onClick={() => {
              restoreFocus.current = "ask";
              setAsking(true);
            }}
            className="mt-4 inline-flex min-h-[48px] max-w-full items-center gap-3 rounded-full border border-white/70 px-5 text-sm text-white transition-colors duration-200 hover:bg-white/10"
            data-testid="hero-ask"
          >
            <IconSpark className="shrink-0 text-[#E3C88E]" />
            <span className="font-semibold">{t.ai.ask}</span>
            <span className="hidden h-4 w-px bg-white/40 lg:block" aria-hidden />
            <span className="hidden truncate text-white/85 lg:inline">{t.ai.heroPrompt}</span>
            <IconArrow size={16} className="-rotate-45 shrink-0" />
          </button>
        )
      ) : (
        <button
          type="button"
          onClick={() => openEnquiry({ visit: "video" })}
          className="mt-4 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-white underline decoration-white/50 underline-offset-4 hover:decoration-white"
        >
          <IconVideo size={18} />
          {t.home.bookVideo}
        </button>
      )}
    </div>
  );
}

/** Mobile first screen: full-width CTA + quick category chips. */
export function HeroMobileActions() {
  const { t, href } = useLocale();
  const { enabled: ai } = useAssistantConfig();
  return (
    <div className="space-y-2.5 md:hidden" id={ai ? "hero-ask-mobile" : undefined}>
      <Link href={href("/properties")} className="btn btn-primary w-full">
        {t.home.explore}
        <IconArrow size={18} />
      </Link>
      {ai && (
        <button
          type="button"
          onClick={(e) => openAssistant({ from: e.currentTarget })}
          className="btn btn-ghost-light w-full"
          aria-haspopup="dialog"
          data-testid="hero-ask-mobile"
        >
          <IconSpark className="text-[#E3C88E]" />
          {t.ai.ask}
          <IconArrow size={16} className="-rotate-45" />
        </button>
      )}
    </div>
  );
}

export function CategoryChips() {
  const { t, href } = useLocale();
  return (
    <nav aria-label={t.home.type} className="md:hidden">
      <ul className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-3">
        {categories.map((c) => (
          <li key={c} className="shrink-0">
            <Link href={`${href("/properties")}?type=${c}`} className="chip">
              {t.chip[c]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
