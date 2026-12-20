"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Dict } from "@/lib/dict";
import type { Locale } from "@/lib/i18n";
import { localizePath } from "@/lib/i18n";
import type { VisitType } from "@/lib/enquiry";
import { COMPARE_MAX } from "@/lib/compare";

// ---------------------------------------------------------------- Locale
type LocaleCtx = { locale: Locale; t: Dict; href: (path: string) => string };
const LocaleContext = createContext<LocaleCtx | null>(null);

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale outside provider");
  return ctx;
}

// ---------------------------------------------------------------- Compare
export { COMPARE_MAX };
const COMPARE_KEY = "th-compare-v1";
type CompareCtx = {
  ids: string[];
  has: (id: string) => boolean;
  toggle: (id: string) => "added" | "removed" | "full";
  remove: (id: string) => void;
  /** Add several without removing any; returns how many could not fit. */
  addMany: (ids: string[]) => number;
  clear: () => void;
  open: boolean;
  setOpen: (v: boolean) => void;
  notice: string | null;
  setNotice: (v: string | null) => void;
};
const CompareContext = createContext<CompareCtx | null>(null);
export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error("useCompare outside provider");
  return ctx;
}

// ---------------------------------------------------------------- Enquiry
export type EnquiryRequest = { ids?: string[]; visit?: VisitType; /** Prefilled, editable note (e.g. from the assistant). */ note?: string };
type EnquiryCtx = {
  request: EnquiryRequest | null;
  openEnquiry: (req?: EnquiryRequest) => void;
  closeEnquiry: () => void;
  /** Property/plot the current page is about (detail pages register it). */
  pageItem: string | null;
  setPageItem: (id: string | null) => void;
};
const EnquiryContext = createContext<EnquiryCtx | null>(null);
export function useEnquiry() {
  const ctx = useContext(EnquiryContext);
  if (!ctx) throw new Error("useEnquiry outside provider");
  return ctx;
}

export function Providers({ locale, dict, children }: { locale: Locale; dict: Dict; children: React.ReactNode }) {
  const localeValue = useMemo<LocaleCtx>(
    () => ({ locale, t: dict, href: (path: string) => localizePath(locale, path) }),
    [locale, dict],
  );

  // Compare store, persisted so it survives language switches and reloads.
  const [ids, setIds] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(COMPARE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from storage after mount
        if (Array.isArray(parsed)) setIds(parsed.filter((x) => typeof x === "string").slice(0, COMPARE_MAX));
      }
    } catch {}
  }, []);
  const persist = useCallback((next: string[]) => {
    try {
      localStorage.setItem(COMPARE_KEY, JSON.stringify(next));
    } catch {}
  }, []);
  const toggle = useCallback(
    (id: string) => {
      if (ids.includes(id)) {
        const next = ids.filter((x) => x !== id);
        setIds(next);
        persist(next);
        return "removed" as const;
      }
      if (ids.length >= COMPARE_MAX) {
        setNotice("max");
        return "full" as const;
      }
      const next = [...ids, id];
      setIds(next);
      persist(next);
      setNotice(null);
      return "added" as const;
    },
    [ids, persist],
  );
  const remove = useCallback(
    (id: string) =>
      setIds((prev) => {
        const next = prev.filter((x) => x !== id);
        persist(next);
        return next;
      }),
    [persist],
  );
  const addMany = useCallback(
    (add: string[]) => {
      const fresh = add.filter((id) => !ids.includes(id));
      const room = Math.max(0, COMPARE_MAX - ids.length);
      const next = [...ids, ...fresh.slice(0, room)];
      if (next.length !== ids.length) {
        setIds(next);
        persist(next);
      }
      const left = fresh.length - Math.min(room, fresh.length);
      setNotice(left ? "max" : null);
      return left;
    },
    [ids, persist],
  );
  const clear = useCallback(() => {
    setIds([]);
    persist([]);
    setOpen(false);
  }, [persist]);
  const compareValue = useMemo<CompareCtx>(
    () => ({ ids, has: (id) => ids.includes(id), toggle, remove, addMany, clear, open, setOpen, notice, setNotice }),
    [ids, toggle, remove, addMany, clear, open, notice],
  );

  // Enquiry modal
  const [request, setRequest] = useState<EnquiryRequest | null>(null);
  const [pageItem, setPageItem] = useState<string | null>(null);
  const enquiryValue = useMemo<EnquiryCtx>(
    () => ({
      request,
      openEnquiry: (req) => setRequest(req ?? {}),
      closeEnquiry: () => setRequest(null),
      pageItem,
      setPageItem,
    }),
    [request, pageItem],
  );

  return (
    <LocaleContext.Provider value={localeValue}>
      <CompareContext.Provider value={compareValue}>
        <EnquiryContext.Provider value={enquiryValue}>{children}</EnquiryContext.Provider>
      </CompareContext.Provider>
    </LocaleContext.Provider>
  );
}
