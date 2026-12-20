"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { criteriaPath, criteriaToQuery, type Criteria } from "@/lib/ai/criteria";
import type { OwnershipCosts } from "@/lib/ai/listings";
import { visitSummary } from "@/lib/ai/tools";
import type { PageKind, UIBlock } from "@/lib/ai/types";
import { whatsappHref } from "@/lib/contact";
import { fmt } from "@/lib/dict";
import { basePath } from "@/lib/i18n";
import { formatArea, getById, primaryArea, type Property } from "@/lib/inventory";
import { photoThumbSrc } from "@/lib/images";
import { COMPARE_MAX, useCompare, useEnquiry, useLocale } from "../providers";
import { PriceTag, StatusBadge } from "../ui";
import { IconArrow, IconClose, IconCompare, IconMap, IconWhatsApp } from "../icons";
import { IconSpark } from "./AskButton";
import { useAssistantConfig } from "./AssistantProvider";
import { cardReason, criteriaChips } from "./chips";
import {
  addNotice,
  cancelMessage,
  clearConstraints,
  clearConversation,
  closeAssistant,
  getAssistantState,
  ignoreListing,
  removeConstraint,
  sendMessage,
  setApplied,
  takePendingAsk,
  takeRetry,
  useAssistant,
  type ChatMessage,
  type SendContext,
} from "./store";

const PANEL_W = 420;

function useIsDesktop() {
  const [desktop, setDesktop] = useState<boolean | null>(null);
  useLayoutEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const on = () => setDesktop(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return desktop;
}

function pageKind(path: string): PageKind {
  if (path === "/") return "home";
  if (path === "/properties") return "properties";
  if (path.startsWith("/properties/")) return "listing";
  if (path === "/plots-map") return "plots";
  return "other";
}

/** Keeps the soft keyboard from covering the composer on phones. */
function useVisualViewport(active: boolean) {
  const [box, setBox] = useState<{ h: number; top: number } | null>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!active || !vv) return;
    const on = () => setBox({ h: vv.height, top: vv.offsetTop });
    on();
    vv.addEventListener("resize", on);
    vv.addEventListener("scroll", on);
    return () => {
      vv.removeEventListener("resize", on);
      vv.removeEventListener("scroll", on);
    };
  }, [active]);
  return active ? box : null;
}

export default function AssistantPanel() {
  const { t, locale, href } = useLocale();
  const { mode: configMode } = useAssistantConfig();
  const s = useAssistant();
  const router = useRouter();
  const path = basePath(usePathname());
  const page = pageKind(path);
  const { pageItem } = useEnquiry();
  const compare = useCompare();
  const desktop = useIsDesktop();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState("");
  const vv = useVisualViewport(s.open && desktop === false);
  const mode = s.mode ?? configMode;

  const activeListing = pageItem && pageItem !== s.ignoredListing ? getById(pageItem) : undefined;

  // --- Layout: desktop panel pushes the page; mobile is a full-screen modal -------------
  useEffect(() => {
    const root = document.documentElement;
    if (s.open && desktop) {
      root.style.setProperty("--assistant-w", `${PANEL_W}px`);
      root.dataset.assistant = "side";
    } else {
      root.style.removeProperty("--assistant-w");
      delete root.dataset.assistant;
    }
    if (s.open && desktop === false) {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
      };
    }
  }, [s.open, desktop]);

  // Focus the input when opening.
  useEffect(() => {
    if (s.open) requestAnimationFrame(() => inputRef.current?.focus());
  }, [s.open]);

  // --- Sending -------------------------------------------------------------------------
  const applyToView = useCallback(
    (criteria: Criteria, target: "properties" | "plots") => {
      const previous = window.location.pathname + window.location.search;
      const current = new URLSearchParams(window.location.search);
      const next =
        target === "plots"
          ? `/plots-map${criteriaToQuery(criteria, "plots", { mode: current.get("mode") })}`
          : `/properties${criteriaToQuery(criteria, "properties", { view: current.get("view") })}`;
      setApplied({ previous, page: target });
      router.push(href(next), { scroll: false });
      // On phones, show the filtered view; the header button resumes the chat.
      if (!window.matchMedia("(min-width: 1024px)").matches) closeAssistant();
    },
    [router, href],
  );

  const context = useCallback(
    (): SendContext => ({
      locale,
      page,
      query: window.location.search,
      activeListingId: pageItem,
      shortlist: compare.ids,
    }),
    [locale, page, pageItem, compare.ids],
  );

  const send = useCallback(
    (text: string) => {
      if (!text.trim()) return;
      setDraft("");
      void sendMessage(text, context(), applyToView);
    },
    [context, applyToView],
  );

  // A question typed at an entry point is sent once, as soon as the panel is ready.
  useEffect(() => {
    if (!s.open || desktop === null || s.streaming) return;
    const ask = takePendingAsk();
    if (ask) void sendMessage(ask, context(), applyToView);
  }, [s.open, s.pendingAsk, desktop, s.streaming, context, applyToView]);

  // Announce the page's listing when it changes mid-conversation; never carry it silently.
  const lastListing = useRef<string | null>(pageItem);
  useEffect(() => {
    if (lastListing.current === pageItem) return;
    lastListing.current = pageItem;
    ignoreListing(null);
    const p = pageItem ? getById(pageItem) : undefined;
    if (p && getAssistantState().messages.length > 0) addNotice(fmt(t.ai.nowDiscussing, { x: `${p.name[locale]} (${p.id})` }));
  }, [pageItem, t, locale]);

  // Keep the newest message in view, and announce finished replies to screen readers.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [s.messages]);
  // Escape closes (when focus is in the panel, or anywhere on phones); Tab is trapped on phones.
  useEffect(() => {
    if (!s.open) return;
    const onKey = (e: KeyboardEvent) => {
      const inside = panelRef.current?.contains(document.activeElement);
      if (e.key === "Escape" && (inside || !desktop)) {
        if (document.querySelector("dialog[open]")) return; // an enquiry/compare modal handles it
        e.preventDefault();
        closeAssistant();
      }
      if (e.key === "Tab" && !desktop && panelRef.current) {
        const f = panelRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [s.open, desktop]);

  if (!s.open || desktop === null) return null;

  // Finished replies are announced to screen readers (not every streamed token).
  const lastMsg = s.messages[s.messages.length - 1];
  const announce = !s.streaming && lastMsg?.role === "assistant" ? (lastMsg.error ? errorText(lastMsg, t) : lastMsg.text) : "";

  const suggestions = t.ai.suggestions[page];
  const chips = s.constraints ? criteriaChips(s.constraints, t) : [];
  const shortlist = compare.ids.map(getById).filter((p): p is Property => !!p);
  const showContext = !!activeListing || shortlist.length > 0 || chips.length > 0;

  const mobileStyle: React.CSSProperties | undefined = desktop
    ? undefined
    : { height: vv ? `${vv.h}px` : "100dvh", top: vv ? `${vv.top}px` : 0 };

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal={desktop ? "false" : "true"}
      aria-labelledby={titleId}
      data-testid="assistant-panel"
      style={mobileStyle}
      className={
        desktop
          ? "anim-slide fixed bottom-0 right-0 top-0 z-50 flex w-[420px] flex-col border-l border-line bg-canvas shadow-2xl shadow-pine/15"
          : "anim-sheet fixed inset-x-0 z-[70] flex flex-col bg-canvas pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]"
      }
    >
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
        <IconSpark className="shrink-0 text-brass" />
        <h2 id={titleId} className="min-w-0 flex-1 truncate text-base font-semibold">
          {t.ai.name}
        </h2>
        {s.messages.length > 0 && (
          <button type="button" onClick={() => clearConversation()} className="min-h-[44px] rounded-full px-3 text-sm font-medium text-muted hover:bg-stone hover:text-pine">
            {t.ai.clear}
          </button>
        )}
        <button type="button" onClick={closeAssistant} className="inline-flex h-11 w-11 items-center justify-center rounded-full text-pine hover:bg-stone" data-testid="assistant-close">
          <IconClose size={22} />
          <span className="sr-only">{t.ai.close}</span>
        </button>
      </div>
      {mode === "test" && (
        <p className="border-b border-reserved/40 bg-reserved/15 px-4 py-1.5 text-xs font-semibold text-[#5c3b0a]" data-testid="assistant-test-mode">
          {t.ai.testMode}
        </p>
      )}

      {/* Context: active listing, shortlist and constraints, all visible and removable */}
      {showContext && (
        <div className="space-y-1.5 border-b border-line bg-white/60 px-4 py-2" aria-label={t.ai.context} role="group" data-testid="assistant-context">
          {activeListing && (
            <ContextRow label={t.ai.discussing}>
              <RemovableChip label={`${activeListing.id} · ${activeListing.name[locale]}`} removeLabel={fmt(t.ai.remove, { x: activeListing.id })} onRemove={() => ignoreListing(activeListing.id)} />
            </ContextRow>
          )}
          {shortlist.length > 0 && (
            <ContextRow label={t.ai.shortlist}>
              {shortlist.map((p) => (
                <RemovableChip key={p.id} label={p.id} removeLabel={fmt(t.ai.remove, { x: p.id })} onRemove={() => compare.remove(p.id)} />
              ))}
            </ContextRow>
          )}
          {chips.length > 0 && (
            <ContextRow label={t.ai.criteria}>
              {chips.map((c) => (
                <RemovableChip key={c.key} label={c.label} removeLabel={fmt(t.ai.remove, { x: c.label })} onRemove={() => removeConstraint(c.key)} />
              ))}
              <button type="button" onClick={clearConstraints} className="min-h-[32px] px-1 text-xs text-muted underline underline-offset-2 hover:text-pine">
                {t.ai.clearCriteria}
              </button>
            </ContextRow>
          )}
        </div>
      )}

      {/* Applied filters: undo / reset */}
      {s.applied && (page === "properties" || page === "plots") && (
        <div className="flex items-center gap-2 border-b border-line bg-available/10 px-4 py-2 text-sm" data-testid="assistant-applied">
          <span className="flex-1 font-medium text-pine">{t.ai.applied}</span>
          <button
            type="button"
            className="min-h-[36px] rounded-full px-3 font-semibold text-pine underline underline-offset-2"
            onClick={() => {
              router.push(s.applied!.previous, { scroll: false });
              setApplied(null);
            }}
          >
            {t.ai.undo}
          </button>
          <button
            type="button"
            className="min-h-[36px] rounded-full px-3 font-medium text-muted underline underline-offset-2"
            onClick={() => {
              router.push(href(s.applied!.page === "plots" ? "/plots-map" : "/properties"), { scroll: false });
              setApplied(null);
            }}
          >
            {t.ai.reset}
          </button>
        </div>
      )}

      {/* Conversation */}
      <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4" data-testid="assistant-log">
        {s.messages.length === 0 ? (
          <div>
            <p className="font-display text-2xl leading-tight text-pine">{t.ai.greeting}</p>
            <ul className="mt-4 space-y-2">
              {suggestions.map((q) => (
                <li key={q}>
                  <button type="button" onClick={() => send(q)} className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-left text-sm font-medium text-pine hover:border-pine" data-testid="assistant-suggestion">
                    {q}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          s.messages.map((m, i) => (
            <Message
              key={m.id}
              m={m}
              last={i === s.messages.length - 1}
              streaming={s.streaming}
              tool={s.tool}
              onRetry={() => {
                const q = takeRetry();
                if (q) send(q);
              }}
            />
          ))
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      {/* Composer */}
      <form
        className="border-t border-line bg-white px-3 pb-2 pt-3"
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
      >
        <div className="flex items-end gap-2">
          <label htmlFor={`${titleId}-input`} className="sr-only">
            {t.ai.inputLabel}
          </label>
          <textarea
            ref={inputRef}
            id={`${titleId}-input`}
            rows={1}
            value={draft}
            maxLength={1000}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send(draft);
              }
            }}
            placeholder={t.ai.placeholder}
            className="field max-h-32 min-h-[48px] flex-1 resize-none text-base"
            data-testid="assistant-input"
          />
          {s.streaming ? (
            <button type="button" onClick={cancelMessage} className="btn btn-outline !min-h-[48px] !px-4" data-testid="assistant-stop">
              {t.ai.cancel}
            </button>
          ) : (
            <button type="submit" disabled={!draft.trim()} className="btn btn-dark !min-h-[48px] !w-12 !px-0 disabled:opacity-40" data-testid="assistant-send">
              <IconArrow size={20} className="-rotate-90" />
              <span className="sr-only">{t.ai.send}</span>
            </button>
          )}
        </div>
        <p className="mt-1.5 text-[11px] leading-snug text-muted">{t.ai.disclaimer}</p>
      </form>
    </div>
  );
}

function ContextRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-0.5 text-[11px] font-semibold text-muted">{label}</span>
      {children}
    </div>
  );
}

function RemovableChip({ label, removeLabel, onRemove }: { label: string; removeLabel: string; onRemove: () => void }) {
  return (
    <span className="tnum inline-flex min-h-[32px] max-w-full items-center gap-1 rounded-full border border-line bg-white pl-2.5 text-xs font-semibold text-pine">
      <span className="truncate">{label}</span>
      <button type="button" onClick={onRemove} className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted hover:text-pine" aria-label={removeLabel}>
        <IconClose size={13} />
      </button>
    </span>
  );
}

function errorText(m: ChatMessage, t: ReturnType<typeof useLocale>["t"]) {
  if (!m.error) return "";
  const msg = t.ai.errors[m.error.code];
  return fmt(msg, { s: m.error.retryAfter ?? 30 });
}

function Message({
  m,
  last,
  streaming,
  tool,
  onRetry,
}: {
  m: ChatMessage;
  last: boolean;
  streaming: boolean;
  tool: string | null;
  onRetry: () => void;
}) {
  const { t } = useLocale();
  if (m.role === "notice") {
    return (
      <p data-role="notice" className="text-center text-xs font-semibold text-brass-ink" data-testid="assistant-notice">
        {m.text}
      </p>
    );
  }
  if (m.role === "user") {
    return (
      <div data-role="user" className="flex justify-end">
        <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-pine px-3.5 py-2.5 text-sm text-white" data-testid="assistant-user-msg">
          {m.text}
        </p>
      </div>
    );
  }
  const pending = last && streaming;
  return (
    <div data-role="assistant" className="space-y-3" data-testid="assistant-reply">
      {m.text && <p className="whitespace-pre-wrap break-words text-[0.9375rem] leading-relaxed text-ink">{m.text}</p>}
      {pending && (
        <p className="flex items-center gap-2 text-sm text-muted" data-testid="assistant-status">
          <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-brass" aria-hidden />
          {tool ? t.ai.tools[tool as keyof typeof t.ai.tools] : t.ai.thinking}
        </p>
      )}
      {m.blocks.map((b, i) => (
        <Block key={`${b.type}-${i}`} b={b} />
      ))}
      {m.stopped && <p className="text-xs text-muted">{t.ai.stopped}</p>}
      {m.error && (
        <div role="alert" className="rounded-xl border border-sold/30 bg-sold/5 p-3 text-sm text-ink" data-testid="assistant-error" data-code={m.error.code}>
          <p>{errorText(m, t)}</p>
          {m.error.retryable && last && (
            <button type="button" onClick={onRetry} className="btn btn-outline mt-2 !min-h-[40px] !px-4 text-sm" data-testid="assistant-retry">
              {t.ai.retry}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// --- Result blocks -----------------------------------------------------------------------

function closeOnPhone() {
  if (!window.matchMedia("(min-width: 1024px)").matches) closeAssistant();
}

function Block({ b }: { b: UIBlock }) {
  switch (b.type) {
    case "results":
      return <ResultsBlock b={b} />;
    case "listing":
      return <ListingCard p={getById(b.id)} />;
    case "comparison":
      return <ComparisonBlock ids={b.ids} />;
    case "costs":
      return <CostsBlock c={b.costs} />;
    case "sources":
      return <SourcesBlock links={b.links} />;
    case "handoff":
      return <HandoffBlock ids={b.ids} visit={b.visit} summary={b.summary} />;
  }
}

function ListingCard({ p, reason }: { p: Property | undefined; reason?: string }) {
  const { t, locale, href } = useLocale();
  if (!p) return null;
  const area = primaryArea(p);
  return (
    <article className="card relative flex gap-3 overflow-hidden p-2.5" data-testid="assistant-card" data-id={p.id}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photoThumbSrc(p.images[0])}
        alt=""
        width={96}
        height={72}
        loading="lazy"
        className={`h-[72px] w-24 shrink-0 rounded-lg object-cover ${p.status === "sold" ? "grayscale-[60%]" : ""}`}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge status={p.status} t={t} className="!px-2 !py-0.5 text-[10px]" />
          <span className="rounded bg-brass/25 px-1 py-0.5 text-[10px] font-bold text-brass-ink">{t.ai.sampleBadge}</span>
          <span className="tnum text-[11px] text-muted">{p.id}</span>
        </div>
        <h3 className="mt-1 truncate text-sm font-semibold">
          <Link href={href(`/properties/${p.slug}`)} onClick={closeOnPhone} className="after:absolute after:inset-0 after:content-[''] hover:underline">
            {p.name[locale]}
          </Link>
        </h3>
        <p className="tnum text-xs text-muted">
          <PriceTag p={p} t={t} className="font-semibold text-pine" />
          {area ? ` · ${formatArea(area)}` : ""}
          {p.bedrooms ? ` · ${t.ai.chip.beds}: ${p.bedrooms}` : ""}
        </p>
        {reason && <p className="mt-0.5 truncate text-[11px] text-muted">{reason}</p>}
      </div>
    </article>
  );
}

function ResultsBlock({ b }: { b: Extract<UIBlock, { type: "results" }> }) {
  const { t, href, locale } = useLocale();
  const compare = useCompare();
  const { openEnquiry } = useEnquiry();
  const [note, setNote] = useState<string | null>(null);
  const items = b.ids.map(getById).filter((p): p is Property => !!p);
  const relax = b.relaxation;

  const addToCompare = () => {
    const left = compare.addMany(items.map((p) => p.id));
    setNote(left ? fmt(t.ai.compareFull, { n: COMPARE_MAX }) : t.ai.compareAdded);
  };

  return (
    <section className="space-y-2" data-testid="assistant-results" data-total={b.total}>
      <p className="tnum text-xs font-semibold text-pine">
        {b.total ? fmt(t.ai.results, { n: b.total }) : t.ai.resultsNone}
        {(b.excluded.reserved > 0 || b.excluded.sold > 0) && (
          <span className="ml-1 font-normal text-muted">
            ·{" "}
            {[
              b.excluded.reserved ? fmt(t.ai.leftReserved, { n: b.excluded.reserved }) : "",
              b.excluded.sold ? fmt(t.ai.leftSold, { n: b.excluded.sold }) : "",
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        )}
      </p>
      {items.map((p) => (
        <ListingCard key={p.id} p={p} reason={cardReason(p, b.criteria, t)} />
      ))}
      {b.total === 0 && relax && (
        <Link
          href={href(criteriaPath(relax.criteria, "list"))}
          onClick={closeOnPhone}
          className="inline-flex min-h-[40px] items-center gap-1 text-sm font-semibold text-brass-ink hover:underline"
          data-testid="assistant-relax"
        >
          {fmt(t.ai.tryInstead, { n: relax.matches, change: t.ai.relaxKeys[relax.key] })}
          <IconArrow size={14} />
        </Link>
      )}
      {b.total > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          <Link href={href(criteriaPath(b.criteria, "list"))} onClick={closeOnPhone} className="chip !min-h-[40px] !px-3 text-xs" data-testid="assistant-view-all">
            {t.ai.viewAll}
          </Link>
          <Link href={href(criteriaPath(b.criteria, "map"))} onClick={closeOnPhone} className="chip !min-h-[40px] !px-3 text-xs" data-testid="assistant-show-map">
            <IconMap size={14} />
            {t.ai.showMap}
          </Link>
          {items.length > 1 && (
            <button type="button" onClick={addToCompare} className="chip !min-h-[40px] !px-3 text-xs" data-testid="assistant-compare">
              <IconCompare size={14} />
              {t.ai.compare}
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              openEnquiry({ ids: items.map((p) => p.id), visit: "in-person", note: visitSummary(locale, items.map((p) => p.id), "in-person", b.criteria) })
            }
            className="chip !min-h-[40px] !px-3 text-xs"
          >
            {t.ai.book}
          </button>
        </div>
      )}
      {note && (
        <p role="status" className="text-xs text-muted">
          {note}
        </p>
      )}
    </section>
  );
}

function ComparisonBlock({ ids }: { ids: string[] }) {
  const { t, locale } = useLocale();
  const compare = useCompare();
  const items = ids.map(getById).filter((p): p is Property => !!p);
  const inTray = items.every((p) => compare.has(p.id));
  const room = COMPARE_MAX - compare.ids.length >= items.filter((p) => !compare.has(p.id)).length;
  return (
    <section className="card overflow-hidden" data-testid="assistant-comparison">
      <h3 className="border-b border-line px-3 py-2 text-xs font-semibold text-muted">{t.ai.compareTitle}</h3>
      <div className="overflow-x-auto">
        <table className="tnum w-full text-xs">
          <tbody>
            <tr>
              <th scope="row" className="px-3 py-1.5 text-left font-medium text-muted">ID</th>
              {items.map((p) => (
                <td key={p.id} className="px-2 py-1.5 font-semibold text-pine">{p.id}</td>
              ))}
            </tr>
            <tr className="border-t border-line">
              <th scope="row" className="px-3 py-1.5 text-left font-medium text-muted">{t.ai.chip.price}</th>
              {items.map((p) => (
                <td key={p.id} className="px-2 py-1.5"><PriceTag p={p} t={t} /></td>
              ))}
            </tr>
            <tr className="border-t border-line">
              <th scope="row" className="px-3 py-1.5 text-left font-medium text-muted">m²</th>
              {items.map((p) => (
                <td key={p.id} className="px-2 py-1.5">{formatArea(primaryArea(p))}</td>
              ))}
            </tr>
            <tr className="border-t border-line">
              <th scope="row" className="px-3 py-1.5 text-left font-medium text-muted">{t.common.view}</th>
              {items.map((p) => (
                <td key={p.id} className="px-2 py-1.5">{t.viewShort[p.view]}</td>
              ))}
            </tr>
            <tr className="border-t border-line">
              <th scope="row" className="px-3 py-1.5 text-left font-medium text-muted">{t.home.status}</th>
              {items.map((p) => (
                <td key={p.id} className="px-2 py-1.5">{t.status[p.status]}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <div className="border-t border-line px-3 py-2">
        <button
          type="button"
          className="text-xs font-semibold text-brass-ink hover:underline disabled:text-muted disabled:no-underline"
          disabled={!inTray && !room}
          onClick={() => {
            compare.addMany(items.map((p) => p.id));
            compare.setOpen(true);
          }}
          title={!inTray && !room ? fmt(t.ai.compareFull, { n: COMPARE_MAX }) : undefined}
        >
          {t.ai.openCompare}
        </button>
        <span className="sr-only">{items.map((p) => p.name[locale]).join(", ")}</span>
      </div>
    </section>
  );
}

function CostsBlock({ c }: { c: OwnershipCosts }) {
  const { t } = useLocale();
  return (
    <section className="card p-3 text-sm" data-testid="assistant-costs">
      <h3 className="text-xs font-semibold text-muted">{fmt(t.ai.costsTitle, { id: c.id })}</h3>
      {c.applicable ? (
        <dl className="tnum mt-2 space-y-1">
          {c.lines.map((l) => (
            <div key={l.kind} className="flex justify-between gap-3">
              <dt className="text-muted">
                {l.basisM2} m² × {l.rateGelPerM2.toFixed(2)} GEL · {l.applies === "year_round" ? t.ai.yearRound : t.ai.summer}
              </dt>
              <dd className="font-semibold text-pine">{l.amountDisplay}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-3 border-t border-line pt-1">
            <dt className="text-muted">{t.ai.total} · {t.ai.summer}</dt>
            <dd className="font-semibold text-pine">{c.monthlySummer}</dd>
          </div>
        </dl>
      ) : (
        <p className="mt-1 text-muted">{t.ai.costsNone}</p>
      )}
      <p className="mt-2 text-[11px] text-muted">
        <span className="mr-1 rounded bg-brass/25 px-1 py-0.5 text-[10px] font-bold text-brass-ink">{t.ai.sampleBadge}</span>
        {t.common.sampleNote}
      </p>
    </section>
  );
}

function SourcesBlock({ links }: { links: { title: string; page: string }[] }) {
  const { t, href } = useLocale();
  if (!links.length) return null;
  return (
    <nav aria-label={t.ai.sources} className="text-xs" data-testid="assistant-sources">
      <span className="font-semibold text-muted">{t.ai.sources}: </span>
      {links.map((l, i) => {
        const [path, hash] = l.page.split("#");
        return (
          <span key={l.page}>
            {i > 0 && " · "}
            <Link href={`${href(path)}${hash ? `#${hash}` : ""}`} onClick={closeOnPhone} className="font-semibold text-brass-ink hover:underline">
              {l.title}
            </Link>
          </span>
        );
      })}
    </nav>
  );
}

function HandoffBlock({ ids, visit, summary }: { ids: string[]; visit: "in-person" | "video" | "info"; summary: string }) {
  const { t } = useLocale();
  const { openEnquiry } = useEnquiry();
  const [text, setText] = useState(summary);
  const id = useId();
  return (
    <section className="card space-y-2 p-3" data-testid="assistant-handoff">
      <label htmlFor={id} className="block text-xs font-semibold text-pine">
        {t.ai.handoffTitle}
      </label>
      <textarea id={id} value={text} onChange={(e) => setText(e.target.value)} rows={5} maxLength={1000} className="field text-sm" data-testid="assistant-handoff-text" />
      <p className="text-[11px] text-muted">{t.ai.handoffNote}</p>
      <div className="flex flex-col gap-2">
        <button type="button" className="btn btn-primary !min-h-[44px]" onClick={() => openEnquiry({ ids, visit, note: text })} data-testid="assistant-to-form">
          {t.ai.toForm}
        </button>
        <a href={whatsappHref(text)} target="_blank" rel="noopener noreferrer" className="btn btn-wa !min-h-[44px]">
          <IconWhatsApp size={18} />
          {t.common.whatsapp}
        </a>
      </div>
    </section>
  );
}
