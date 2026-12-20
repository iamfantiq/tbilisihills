"use client";

import { useId, useRef, useState } from "react";
import { fmt } from "@/lib/dict";
import type { Property } from "@/lib/inventory";
import { photoAlt, photoProps, photoThumbSrc } from "@/lib/images";
import { imageAlt } from "../PropertyCard";
import { useLocale } from "../providers";
import { FloorPlan, SitePlan } from "./FloorPlan";
import { IconArrow, IconCamera, IconPlan, IconTour } from "../icons";

type Tab = "gallery" | "plan" | "tour";

export function MediaTabs({ p }: { p: Property }) {
  const { t, locale } = useLocale();
  const uid = useId();
  const [tab, setTab] = useState<Tab>("gallery");
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const n = p.images.length;
  const isPlot = p.category === "plot";

  const go = (i: number) => {
    const next = (i + n) % n;
    const el = track.current;
    if (el) el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
    setIndex(next);
  };
  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== index) setIndex(i);
  };

  const tabs: { key: Tab; label: string; Icon: typeof IconCamera }[] = [
    { key: "gallery", label: t.detail.gallery, Icon: IconCamera },
    { key: "plan", label: isPlot ? t.detail.sitePlan : t.detail.floorPlans, Icon: IconPlan },
    { key: "tour", label: t.detail.tour, Icon: IconTour },
  ];

  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length].key;
    setTab(next);
    document.getElementById(`${uid}-tab-${next}`)?.focus();
  };

  return (
    <div>
      <div role="tablist" aria-label={t.detail.gallery} className="no-scrollbar mb-3 flex gap-2 overflow-x-auto">
        {tabs.map(({ key, label, Icon }, i) => (
          <button
            key={key}
            id={`${uid}-tab-${key}`}
            role="tab"
            type="button"
            aria-selected={tab === key}
            aria-controls={`${uid}-panel-${key}`}
            tabIndex={tab === key ? 0 : -1}
            onClick={() => setTab(key)}
            onKeyDown={(e) => onTabKey(e, i)}
            className={`chip shrink-0 ${tab === key ? "!border-pine !bg-pine !text-white" : ""}`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>

      <div id={`${uid}-panel-gallery`} role="tabpanel" aria-labelledby={`${uid}-tab-gallery`} hidden={tab !== "gallery"}>
        <div className="relative overflow-hidden rounded-2xl bg-stone">
          <div
            ref={track}
            onScroll={onScroll}
            className="no-scrollbar flex aspect-[4/3] snap-x snap-mandatory overflow-x-auto md:aspect-[16/10]"
            tabIndex={0}
            aria-roledescription="carousel"
            aria-label={p.name[locale]}
          >
            {p.images.map((img, i) => (
              <div key={img + i} className="h-full w-full shrink-0 snap-center" aria-roledescription="slide" aria-label={fmt(t.detail.counter, { i: i + 1, n })}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  {...photoProps(img)}
                  sizes="(min-width: 1024px) 60vw, 100vw"
                  alt={imageAlt(p, locale, i)}
                  loading={i === 0 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : undefined}
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
          </div>
          <span className="tnum pointer-events-none absolute bottom-3 left-3 rounded-full bg-pine-deep/80 px-3 py-1.5 text-xs font-semibold text-white" aria-live="polite" data-testid="gallery-counter">
            {fmt(t.detail.counter, { i: index + 1, n })}
          </span>
          <button
            type="button"
            onClick={() => setTab("plan")}
            className="absolute bottom-3 right-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white/95 px-3.5 text-xs font-semibold text-pine shadow md:hidden"
          >
            <IconPlan size={16} />
            {isPlot ? t.detail.sitePlan : t.detail.floorPlanPill}
          </button>
          <div className="absolute inset-y-0 left-3 hidden items-center md:flex">
            <button type="button" onClick={() => go(index - 1)} className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-pine shadow hover:bg-white">
              <IconArrow size={20} className="rotate-180" />
              <span className="sr-only">{t.detail.prev}</span>
            </button>
          </div>
          <div className="absolute inset-y-0 right-3 hidden items-center md:flex">
            <button type="button" onClick={() => go(index + 1)} className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-pine shadow hover:bg-white">
              <IconArrow size={20} />
              <span className="sr-only">{t.detail.next}</span>
            </button>
          </div>
        </div>
        <div className="mt-3 hidden gap-2 md:flex">
          {p.images.map((img, i) => (
            <button key={img + i} type="button" onClick={() => go(i)} aria-label={fmt(t.detail.counter, { i: i + 1, n })} aria-current={i === index} className={`h-16 w-24 overflow-hidden rounded-lg border-2 transition-colors duration-200 ${i === index ? "border-brass" : "border-transparent opacity-80 hover:opacity-100"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoThumbSrc(img)} alt="" width={96} height={64} className="h-full w-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      </div>

      <div id={`${uid}-panel-plan`} role="tabpanel" aria-labelledby={`${uid}-tab-plan`} hidden={tab !== "plan"}>
        {isPlot ? <SitePlan p={p} /> : <FloorPlan p={p} />}
      </div>

      <div id={`${uid}-panel-tour`} role="tabpanel" aria-labelledby={`${uid}-tab-tour`} hidden={tab !== "tour"}>
        <div className="relative overflow-hidden rounded-2xl bg-stone">
          <div className="no-scrollbar aspect-[4/3] cursor-grab overflow-x-auto md:aspect-[16/10]" tabIndex={0} aria-label={t.detail.tourHint}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img {...photoProps("panorama-1")} sizes="(min-width: 768px) 1800px, 1200px" alt={`${photoAlt("panorama-1", locale)} — ${p.name[locale]}`} className="h-full w-auto max-w-none" loading="lazy" />
          </div>
          <p className="pointer-events-none absolute left-3 top-3 rounded-full bg-pine-deep/80 px-3 py-1.5 text-xs font-semibold text-white">
            ↔ {t.detail.tourHint}
          </p>
          <p className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-white/90 px-3 py-1.5 text-xs text-muted">{t.detail.tourNote}</p>
        </div>
      </div>
    </div>
  );
}
