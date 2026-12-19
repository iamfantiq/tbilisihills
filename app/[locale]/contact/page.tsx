import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDict } from "@/lib/dict";
import { isLocale } from "@/lib/i18n";
import { PHONE_DISPLAY, PHONE_TEL, WHATSAPP_NUMBER } from "@/lib/contact";
import { EnquiryForm } from "@/components/EnquiryForm";
import { IconPhone, IconPin, IconWhatsApp } from "@/components/icons";

export async function generateMetadata({ params }: PageProps<"/[locale]/contact">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDict(locale).contact.title } : {};
}

export default async function ContactPage({ params }: PageProps<"/[locale]/contact">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);
  const wa = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(t.enquiry.wa.replace("{item}", t.enquiry.waGeneral))}`;
  return (
    <div className="container-x pb-16 pt-8 md:pt-12">
      <h1 className="font-display text-[2.25rem] leading-[1.05] md:text-[3.25rem]">{t.contact.title}</h1>
      <p className="mt-3 max-w-2xl text-muted md:text-lg">{t.contact.intro}</p>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <a href={`tel:${PHONE_TEL}`} className="card flex items-center gap-4 p-5 hover:border-pine">
              <IconPhone size={24} className="text-brass-ink" />
              <span>
                <span className="block text-xs font-semibold text-muted">{t.contact.phone}</span>
                <span className="tnum text-lg font-semibold text-pine">{PHONE_DISPLAY}</span>
              </span>
            </a>
            <a href={wa} target="_blank" rel="noopener noreferrer" className="card flex items-center gap-4 p-5 hover:border-pine">
              <IconWhatsApp size={24} className="text-available" />
              <span>
                <span className="block text-xs font-semibold text-muted">WhatsApp</span>
                <span className="tnum text-lg font-semibold text-pine">{PHONE_DISPLAY}</span>
              </span>
            </a>
          </div>
          <div className="card p-5">
            <p className="flex items-center gap-2 font-semibold text-pine">
              <IconPin size={20} className="text-brass-ink" />
              {t.contact.office}
            </p>
            <p className="mt-2 text-muted">{t.footer.address}</p>
            <p className="text-muted">{t.footer.hours}</p>
          </div>
          <figure className="card overflow-hidden">
            <svg viewBox="0 0 600 340" className="block h-auto w-full" role="img" aria-label={`${t.contact.mapAlt}: ${t.plots.tbilisi}`}>
              <rect width="600" height="340" fill="#EFEADF" />
              <path d="M40 0C90 80 60 160 140 220S260 300 250 340" fill="none" stroke="#A9CBD2" strokeWidth="14" />
              <path d="M150 150C260 160 330 200 470 230" fill="none" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" />
              <path d="M150 150C260 160 330 200 470 230" fill="none" stroke="#A88648" strokeWidth="3" strokeDasharray="8 8" />
              <circle cx="150" cy="150" r="10" fill="#1A2B25" />
              <text x="150" y="128" textAnchor="middle" fontSize="15" fontWeight="600" fill="#1A2B25">{locale === "ka" ? "თბილისი" : "Tbilisi"}</text>
              <circle cx="470" cy="230" r="14" fill="#A88648" stroke="#FFFFFF" strokeWidth="4" />
              <text x="470" y="270" textAnchor="middle" fontSize="15" fontWeight="600" fill="#1A2B25">{t.meta.site}</text>
              <rect x="268" y="162" width="72" height="28" rx="14" fill="#1A2B25" />
              <text x="304" y="181" textAnchor="middle" fontSize="13" fontWeight="600" fill="#FFFFFF">10 km</text>
            </svg>
            <figcaption className="p-5">
              <p className="font-semibold text-pine">{t.contact.directionsTitle}</p>
              <p className="mt-1 text-sm text-muted">{t.contact.directions}</p>
            </figcaption>
          </figure>
        </div>
        <div className="card p-5 md:p-8">
          <h2 className="font-display mb-5 text-2xl">{t.enquiry.modalTitle}</h2>
          <EnquiryForm items={[]} />
        </div>
      </div>
    </div>
  );
}
