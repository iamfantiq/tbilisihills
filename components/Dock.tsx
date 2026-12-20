"use client";

import { useEffect, useRef, useState } from "react";
import { PHONE_TEL } from "@/lib/contact";
import { getById } from "@/lib/inventory";
import { CompareTray } from "./Compare";
import { WhatsAppButton } from "./EnquiryForm";
import { useEnquiry, useLocale } from "./providers";
import { IconMail, IconPhone, IconWhatsApp } from "./icons";
import { whatsappHref } from "@/lib/contact";
import { fmt } from "@/lib/dict";

/** Fixed bottom dock: compare tray (all sizes) + sticky mobile action bar. */
export function Dock() {
  const { t } = useLocale();
  const { openEnquiry, pageItem } = useEnquiry();
  const ref = useRef<HTMLDivElement>(null);
  const [h, setH] = useState(0);
  const item = pageItem ? getById(pageItem) : undefined;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <>
      <div aria-hidden style={{ height: h }} />
      <div ref={ref} data-dock className="fixed inset-x-0 bottom-0 z-30">
        <CompareTray />
        <div className="border-t border-line bg-canvas/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" data-testid="mobile-bar">
          {item ? (
            <div className="container-x flex gap-2 py-2.5">
              <button type="button" className="btn btn-primary flex-[1.6] px-3" onClick={() => openEnquiry({ ids: [item.id] })}>
                {item.category === "plot" ? t.detail.askPlot : t.detail.enquireThis}
              </button>
              <WhatsAppButton items={[item]} label={t.common.whatsapp} className="flex-1 px-3" />
            </div>
          ) : (
            <div className="container-x grid grid-cols-3 gap-2 py-2.5">
              <a href={`tel:${PHONE_TEL}`} className="btn btn-outline px-2">
                <IconPhone size={18} />
                {t.mobileBar.call}
              </a>
              <a
                href={whatsappHref(fmt(t.enquiry.wa, { item: t.enquiry.waGeneral }))}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-wa px-2"
              >
                <IconWhatsApp size={18} />
                {t.mobileBar.whatsapp}
              </a>
              <button type="button" className="btn btn-primary px-2" onClick={() => openEnquiry()}>
                <IconMail size={18} />
                {t.mobileBar.enquire}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
