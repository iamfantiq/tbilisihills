"use client";

import Link from "next/link";
import { useEffect } from "react";
import { fmt } from "@/lib/dict";
import { photoProps, photoThumbSrc } from "@/lib/images";
import { formatArea, formatGEL, getById, maintenance, type Property } from "@/lib/inventory";
import { Modal } from "./Modal";
import { PriceTag, StatusBadge } from "./ui";
import { WhatsAppButton } from "./EnquiryForm";
import { useCompare, useEnquiry, useLocale } from "./providers";
import { IconCheck, IconClose, IconCompare, IconPlus } from "./icons";

export function CompareToggle({ p, className = "", size = "md" }: { p: Property; className?: string; size?: "md" | "lg" }) {
  const { t, locale } = useLocale();
  const { has, toggle } = useCompare();
  const on = has(p.id);
  const name = p.name[locale];
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={fmt(on ? t.compare.toggleRemove : t.compare.toggleAdd, { name })}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(p.id);
      }}
      className={`inline-flex items-center gap-2 rounded-full border font-semibold transition-colors duration-200 ${
        size === "lg" ? "min-h-[48px] px-4 text-sm" : "min-h-[44px] px-3.5 text-[0.8125rem]"
      } ${on ? "border-pine bg-pine text-white" : "border-line bg-white text-pine hover:border-pine"} ${className}`}
    >
      <span
        aria-hidden
        className={`inline-flex h-[18px] w-[18px] items-center justify-center rounded-[5px] border ${on ? "border-white bg-white text-pine" : "border-pine/50"}`}
      >
        {on ? <IconCheck size={14} strokeWidth={2.5} /> : <IconPlus size={12} strokeWidth={2.2} />}
      </span>
      {on ? t.common.inCompare : t.common.compare}
    </button>
  );
}

function CompareTable({ items }: { items: Property[] }) {
  const { t, locale, href } = useLocale();
  const { remove } = useCompare();
  const { openEnquiry } = useEnquiry();
  const rows: { label: string; render: (p: Property) => React.ReactNode }[] = [
    { label: t.compare.rows.category, render: (p) => t.catOne[p.category] },
    { label: t.compare.rows.price, render: (p) => <PriceTag p={p} t={t} className="font-semibold text-pine" /> },
    { label: t.compare.rows.status, render: (p) => <StatusBadge status={p.status} t={t} /> },
    { label: t.compare.rows.living, render: (p) => (p.living ? formatArea(p.living) : t.common.na) },
    { label: t.compare.rows.terrace, render: (p) => (p.terrace ? formatArea(p.terrace) : t.common.na) },
    { label: t.compare.rows.land, render: (p) => (p.land ? formatArea(p.land) : t.common.na) },
    { label: t.compare.rows.bedrooms, render: (p) => p.bedrooms ?? t.common.na },
    {
      label: t.compare.rows.maintenance,
      render: (p) => {
        if (p.category === "plot") return t.common.na;
        const m = maintenance(p);
        return (
          <span>
            {formatGEL(m.living)} <span className="text-muted">{t.common.perMonth}</span>
            {m.summer > 0 && <span className="block text-xs text-muted">+ {formatGEL(m.summer)} ({t.common.summer})</span>}
          </span>
        );
      },
    },
    { label: t.compare.rows.view, render: (p) => t.view[p.view] },
    { label: t.compare.rows.completion, render: (p) => p.completion[locale] },
  ];
  return (
    <div className="-mx-5 overflow-x-auto px-5 md:-mx-6 md:px-6">
      <table className="tnum w-full min-w-[520px] border-separate border-spacing-0 text-sm">
        <caption className="sr-only">{t.compare.title}</caption>
        <thead>
          <tr>
            <td className="sticky left-0 z-10 w-28 bg-canvas" />
            {items.map((p) => (
              <th key={p.id} scope="col" className="min-w-[150px] p-2 text-left align-top font-normal">
                <div className="card overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img {...photoProps(p.images[0])} sizes="240px" alt="" className="aspect-[16/10] w-full object-cover" />
                  <div className="p-3">
                    <Link href={href(`/properties/${p.slug}`)} className="block font-semibold leading-snug text-pine hover:underline">
                      {p.name[locale]}
                    </Link>
                    <span className="block text-xs text-muted">
                      {t.common.sector} {p.sector}
                    </span>
                    <button
                      type="button"
                      onClick={() => remove(p.id)}
                      className="mt-2 inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-muted hover:text-sold"
                    >
                      <IconClose size={14} />
                      {fmt(t.compare.remove, { name: p.id })}
                    </button>
                  </div>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th scope="row" className="sticky left-0 z-10 border-t border-line bg-canvas py-3 pr-3 text-left align-top text-xs font-semibold text-muted">
                {r.label}
              </th>
              {items.map((p) => (
                <td key={p.id} className="border-t border-line p-3 align-top text-ink">
                  {r.render(p)}
                </td>
              ))}
            </tr>
          ))}
          <tr>
            <td className="sticky left-0 bg-canvas" />
            {items.map((p) => (
              <td key={p.id} className="space-y-2 p-2 align-top">
                <button type="button" className="btn btn-primary w-full" onClick={() => openEnquiry({ ids: [p.id] })}>
                  {t.compare.enquire}
                </button>
                <WhatsAppButton items={[p]} label={t.common.whatsapp} className="w-full" />
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export function CompareDrawer() {
  const { t } = useLocale();
  const { ids, open, setOpen } = useCompare();
  const { openEnquiry } = useEnquiry();
  const items = ids.map(getById).filter((p): p is Property => !!p);
  useEffect(() => {
    if (open && items.length === 0) setOpen(false);
  }, [open, items.length, setOpen]);
  return (
    <Modal open={open && items.length > 0} onClose={() => setOpen(false)} title={t.compare.title} closeLabel={t.common.close} wide>
      <CompareTable items={items} />
      {items.length > 1 && (
        <div className="mt-5 flex flex-col gap-2 border-t border-line pt-5 sm:flex-row">
          <button
            type="button"
            className="btn btn-dark flex-1"
            onClick={() => {
              setOpen(false);
              openEnquiry({ ids: items.map((p) => p.id) });
            }}
          >
            {t.compare.enquireAll}
          </button>
          <WhatsAppButton items={items} className="flex-1" />
        </div>
      )}
    </Modal>
  );
}

export function CompareTray() {
  const { t, locale } = useLocale();
  const { ids, setOpen, clear, remove, notice, setNotice } = useCompare();
  const items = ids.map(getById).filter((p): p is Property => !!p);

  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(id);
  }, [notice, setNotice]);

  return (
    <>
      <div aria-live="polite" className="pointer-events-none">
        {notice === "max" && (
          <p className="container-x pointer-events-auto mb-2">
            <span className="inline-block rounded-xl bg-pine-deep px-4 py-3 text-sm text-white shadow-lg">{t.compare.max}</span>
          </p>
        )}
      </div>
      {items.length > 0 && (
        <div className="border-t border-line bg-white/95 shadow-[0_-8px_24px_rgba(26,43,37,0.08)] backdrop-blur" data-testid="compare-tray">
          <div className="container-x flex items-center gap-3 py-2.5">
            <span className="hidden items-center gap-2 text-sm font-semibold text-pine sm:flex">
              <IconCompare size={18} />
              {t.compare.tray}
            </span>
            <ul className="no-scrollbar flex min-w-0 flex-1 gap-2 overflow-x-auto">
              {items.map((p) => (
                <li key={p.id} className="flex shrink-0 items-center gap-1 rounded-full border border-line bg-canvas py-1 pl-1 pr-1 text-xs font-semibold text-pine">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photoThumbSrc(p.images[0])} alt="" width={28} height={28} className="h-7 w-7 rounded-full object-cover" />
                  <span className="max-w-[9rem] truncate pl-1">{p.id}</span>
                  <button
                    type="button"
                    onClick={() => remove(p.id)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-stone"
                    aria-label={fmt(t.compare.remove, { name: p.name[locale] })}
                  >
                    <IconClose size={14} />
                  </button>
                </li>
              ))}
              {items.length < 3 && (
                <li className="hidden shrink-0 items-center rounded-full border border-dashed border-line px-3 text-xs text-muted md:flex">
                  {t.compare.add}
                </li>
              )}
            </ul>
            <button type="button" onClick={clear} className="hidden min-h-[44px] px-2 text-sm font-medium text-muted hover:text-pine md:block">
              {t.compare.clear}
            </button>
            <button type="button" onClick={() => setOpen(true)} className="btn btn-dark shrink-0 !min-h-[44px] !px-4 text-sm" data-testid="compare-open">
              <span className="hidden sm:inline">{t.compare.open}</span>
              <span className="sm:hidden">{t.compare.tray}</span>
              <span className="tnum rounded-full bg-white/20 px-1.5 text-xs">{items.length}/3</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
