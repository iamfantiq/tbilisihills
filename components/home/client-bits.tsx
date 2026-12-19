"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Masterplan } from "../Masterplan";
import { useEnquiry, useLocale } from "../providers";
import { IconArrow } from "../icons";

export function RequestSheetButton() {
  const { t } = useLocale();
  const { openEnquiry } = useEnquiry();
  return (
    <button type="button" className="btn btn-primary shrink-0" onClick={() => openEnquiry({ visit: "info" })}>
      {t.home.requestSheet}
    </button>
  );
}

function Switch({ normal, failed }: { normal: React.ReactNode; failed: React.ReactNode }) {
  const sp = useSearchParams();
  return <>{sp.get("simulate") === "inventory-error" ? failed : normal}</>;
}

/** Lets reviewers preview the inventory-failure fallback with ?simulate=inventory-error. */
export function InventorySwitch({ normal, failed }: { normal: React.ReactNode; failed: React.ReactNode }) {
  return (
    <Suspense fallback={normal}>
      <Switch normal={normal} failed={failed} />
    </Suspense>
  );
}

export function MasterplanTeaser() {
  const { t, href } = useLocale();
  return (
    <section aria-labelledby="map-title" className="container-x pb-16 md:pb-24">
      <div className="card grid overflow-hidden lg:grid-cols-[1fr_1.35fr]">
        <div className="flex flex-col justify-center p-6 md:p-10">
          <p className="eyebrow">{t.home.mapEyebrow}</p>
          <h2 id="map-title" className="font-display mt-3 text-[2rem] leading-[1.1] md:text-[2.5rem]">
            {t.home.mapTitle}
          </h2>
          <p className="mt-4 leading-relaxed text-muted">{t.home.mapBody}</p>
          <ul className="mt-6 flex flex-wrap gap-4 text-sm">
            {(["available", "reserved", "sold"] as const).map((s) => (
              <li key={s} className="flex items-center gap-2">
                <span className={`h-3 w-3 rounded-sm ${s === "available" ? "bg-available" : s === "reserved" ? "bg-reserved" : "bg-sold"}`} aria-hidden />
                {t.status[s]}
              </li>
            ))}
          </ul>
          <Link href={href("/plots-map")} className="btn btn-dark mt-8 self-start">
            {t.home.mapCta}
            <IconArrow size={18} />
          </Link>
        </div>
        <Link href={href("/plots-map")} className="block border-t border-line bg-[#EFEADF] lg:border-l lg:border-t-0" tabIndex={-1} aria-hidden>
          <Masterplan mode="teaser" />
        </Link>
      </div>
    </section>
  );
}
