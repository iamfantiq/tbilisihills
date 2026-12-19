"use client";

import { PHONE_DISPLAY, PHONE_TEL } from "@/lib/contact";
import { EnquiryForm } from "../EnquiryForm";
import { useLocale } from "../providers";
import { IconPhone } from "../icons";

export function HomeEnquiry() {
  const { t } = useLocale();
  return (
    <section aria-labelledby="enq-title" className="container-x py-16 md:py-24">
      <div className="grid gap-10 rounded-3xl bg-pine p-6 text-white md:p-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16 lg:p-14">
        <div>
          <p className="eyebrow !text-[#D7BE8A]">{t.home.enquiryEyebrow}</p>
          <h2 id="enq-title" className="font-display mt-3 text-[2rem] leading-[1.1] !text-white md:text-[2.75rem]">
            {t.home.enquiryTitle}
          </h2>
          <p className="mt-4 text-white/80 md:text-lg">{t.home.enquiryBody}</p>
          <a href={`tel:${PHONE_TEL}`} className="tnum mt-8 inline-flex min-h-[48px] items-center gap-3 text-2xl font-semibold text-white">
            <IconPhone size={22} className="text-[#D7BE8A]" />
            {PHONE_DISPLAY}
          </a>
          <p className="text-sm text-white/70">{t.footer.hours}</p>
        </div>
        <EnquiryForm items={[]} tone="dark" />
      </div>
    </section>
  );
}
