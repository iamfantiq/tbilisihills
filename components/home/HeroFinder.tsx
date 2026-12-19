"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { categories } from "@/lib/inventory";
import { PRICE_BUCKETS, withParams } from "@/lib/filters";
import { useEnquiry, useLocale } from "../providers";
import { IconArrow, IconVideo } from "../icons";

/** Desktop inline finder: Type · Status · Budget · Search (+ Book Video Tour). */
export function HeroFinder() {
  const { t, href } = useLocale();
  const { openEnquiry } = useEnquiry();
  const router = useRouter();
  const uid = useId();
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [price, setPrice] = useState("all");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`${href("/properties")}${withParams("", { type, status, price })}`);
  };

  const fieldCls = "field !min-h-[52px] !rounded-xl !border-transparent !bg-stone/70 font-medium";
  return (
    <div className="hidden md:block">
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
          <select id={`${uid}-type`} name="type" value={type} onChange={(e) => setType(e.target.value)} className={fieldCls}>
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
      <button
        type="button"
        onClick={() => openEnquiry({ visit: "video" })}
        className="mt-4 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-white underline decoration-white/50 underline-offset-4 hover:decoration-white"
      >
        <IconVideo size={18} />
        {t.home.bookVideo}
      </button>
    </div>
  );
}

/** Mobile first screen: full-width CTA + quick category chips. */
export function HeroMobileActions() {
  const { t, href } = useLocale();
  return (
    <div className="md:hidden">
      <Link href={href("/properties")} className="btn btn-primary w-full">
        {t.home.explore}
        <IconArrow size={18} />
      </Link>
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
