"use client";

import { useId, useRef, useState } from "react";
import { fmt } from "@/lib/dict";
import { whatsappHref } from "@/lib/contact";
import { VISIT_TYPES, isValidContact, type VisitType } from "@/lib/enquiry";
import { contextLabel, type Property } from "@/lib/inventory";
import { useLocale } from "./providers";
import { IconCheck, IconWhatsApp } from "./icons";

export function useEnquiryContext(items: Property[]) {
  const { locale, t } = useLocale();
  const label =
    items.length === 0
      ? t.enquiry.general
      : items.length === 1
        ? contextLabel(items[0], locale)
        : items.map((p) => `${p.name[locale]} (${p.id})`).join(" · ");
  const waItem =
    items.length === 0
      ? t.enquiry.waGeneral
      : items.map((p) => (p.name[locale].includes(p.id) ? p.name[locale] : `${p.name[locale]} (${p.id})`)).join(", ");
  return {
    label,
    propertyId: items.length ? items.map((p) => p.id).join(",") : "GENERAL",
    category: items.length ? Array.from(new Set(items.map((p) => p.category))).join(",") : "general",
    waHref: whatsappHref(fmt(t.enquiry.wa, { item: waItem })),
  };
}

export function WhatsAppButton({ items, className = "", label }: { items: Property[]; className?: string; label?: string }) {
  const { t } = useLocale();
  const ctx = useEnquiryContext(items);
  return (
    <a href={ctx.waHref} target="_blank" rel="noopener noreferrer" className={`btn btn-wa ${className}`}>
      <IconWhatsApp size={18} />
      {label ?? t.enquiry.continueWa}
    </a>
  );
}

type State = { kind: "idle" } | { kind: "sending" } | { kind: "done"; ref: string } | { kind: "error" };

export function EnquiryForm({
  items,
  defaultVisit = "in-person",
  heading,
  autoFocus = false,
  tone = "light",
  defaultNote,
}: {
  items: Property[];
  defaultVisit?: VisitType;
  defaultNote?: string;
  heading?: React.ReactNode;
  autoFocus?: boolean;
  tone?: "light" | "dark";
}) {
  const { t, locale } = useLocale();
  const uid = useId();
  const ctx = useEnquiryContext(items);
  const [visit, setVisit] = useState<VisitType>(defaultVisit);
  const [errors, setErrors] = useState<{ name?: boolean; contact?: boolean }>({});
  const [state, setState] = useState<State>({ kind: "idle" });
  const nameRef = useRef<HTMLInputElement>(null);
  const contactRef = useRef<HTMLInputElement>(null);
  const dark = tone === "dark";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("full_name") ?? "");
    const contact = String(data.get("contact") ?? "");
    const nextErrors = { name: name.trim().length < 2, contact: !isValidContact(contact) };
    setErrors(nextErrors);
    if (nextErrors.name) return nameRef.current?.focus();
    if (nextErrors.contact) return contactRef.current?.focus();

    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(data.entries())),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error("failed");
      setState({ kind: "done", ref: json.ref });
      form.reset();
    } catch {
      setState({ kind: "error" });
    }
  }

  const labelCls = `mb-1.5 block text-sm font-semibold ${dark ? "text-white" : "text-pine"}`;

  if (state.kind === "done") {
    return (
      <div role="status" className={`rounded-2xl p-5 ${dark ? "bg-white/10 text-white" : "bg-available/10 text-ink"}`}>
        <div className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-available text-white">
            <IconCheck size={18} />
          </span>
          <div>
            <p className={`font-semibold ${dark ? "text-white" : "text-pine"}`}>{t.enquiry.successTitle}</p>
            <p className={`mt-1 text-sm ${dark ? "text-white/80" : "text-muted"}`}>{fmt(t.enquiry.successBody, { ref: state.ref })}</p>
            <p className={`mt-2 text-xs ${dark ? "text-white/70" : "text-muted"}`}>
              {t.enquiry.about}: <span className="font-semibold">{ctx.label}</span>
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={ctx.waHref} target="_blank" rel="noopener noreferrer" className="btn btn-wa">
            <IconWhatsApp size={18} />
            {t.enquiry.continueWa}
          </a>
          <button type="button" className={`btn ${dark ? "btn-ghost-light" : "btn-outline"}`} onClick={() => setState({ kind: "idle" })}>
            {t.enquiry.another}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-4" aria-describedby={`${uid}-privacy`}>
      {heading}
      {/* Read-only context chip — the exact item is locked in and submitted */}
      <div>
        <span className={`mb-1.5 block text-xs font-semibold ${dark ? "text-white/70" : "text-muted"}`}>{t.enquiry.about}</span>
        <p
          className={`tnum flex items-start gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold ${
            dark ? "border-white/25 bg-white/10 text-white" : "border-brass/40 bg-brass/10 text-pine"
          }`}
          data-testid="enquiry-context"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden className="mt-0.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" />
          </svg>
          <span>{ctx.label}</span>
        </p>
      </div>
      <input type="hidden" name="property_id" value={ctx.propertyId} />
      <input type="hidden" name="category" value={ctx.category} />
      <input type="hidden" name="language" value={locale} />
      <input type="hidden" name="visit_type" value={visit} />
      <input type="hidden" name="context_label" value={ctx.label} />

      <div>
        <label htmlFor={`${uid}-name`} className={labelCls}>
          {t.enquiry.name}
        </label>
        <input
          ref={nameRef}
          id={`${uid}-name`}
          name="full_name"
          autoComplete="name"
          autoFocus={autoFocus}
          className="field"
          aria-invalid={errors.name || undefined}
          aria-describedby={errors.name ? `${uid}-name-err` : undefined}
          required
        />
        {errors.name && (
          <p id={`${uid}-name-err`} className={`mt-1 text-sm ${dark ? "text-[#FFB4A8]" : "text-sold"}`}>
            {t.enquiry.errName}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={`${uid}-contact`} className={labelCls}>
          {t.enquiry.contact}
        </label>
        <input
          ref={contactRef}
          id={`${uid}-contact`}
          name="contact"
          autoComplete="tel"
          inputMode="email"
          className="field tnum"
          aria-invalid={errors.contact || undefined}
          aria-describedby={`${uid}-contact-hint${errors.contact ? ` ${uid}-contact-err` : ""}`}
          required
        />
        <p id={`${uid}-contact-hint`} className={`mt-1 text-xs ${dark ? "text-white/70" : "text-muted"}`}>
          {t.enquiry.contactHint}
        </p>
        {errors.contact && (
          <p id={`${uid}-contact-err`} className={`mt-1 text-sm ${dark ? "text-[#FFB4A8]" : "text-sold"}`}>
            {t.enquiry.errContact}
          </p>
        )}
      </div>

      <fieldset>
        <legend className={labelCls}>{t.enquiry.visit}</legend>
        <div className="grid gap-2">
          {VISIT_TYPES.map((v) => (
            <label
              key={v}
              className={`flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border px-3 text-sm font-medium transition-colors duration-200 ${
                visit === v
                  ? dark
                    ? "border-brass bg-brass/25 text-white"
                    : "border-pine bg-pine text-white"
                  : dark
                    ? "border-white/25 text-white/90 hover:border-white/60"
                    : "border-line bg-white text-ink hover:border-pine"
              }`}
            >
              <input
                type="radio"
                name={`${uid}-visit`}
                value={v}
                checked={visit === v}
                onChange={() => setVisit(v)}
                className="h-4 w-4 accent-[#A88648]"
              />
              {t.enquiry.visits[v]}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor={`${uid}-note`} className={labelCls}>
          {t.enquiry.note}
        </label>
        <textarea id={`${uid}-note`} name="note" rows={defaultNote ? 5 : 2} defaultValue={defaultNote} maxLength={1000} className="field min-h-[72px] resize-y" placeholder={t.enquiry.notePlaceholder} />
      </div>

      {state.kind === "error" && (
        <p role="alert" className={`text-sm ${dark ? "text-[#FFB4A8]" : "text-sold"}`}>
          {t.enquiry.errGeneric}
        </p>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <button type="submit" className="btn btn-primary flex-1" disabled={state.kind === "sending"}>
          {state.kind === "sending" ? t.enquiry.sending : t.enquiry.submit}
        </button>
        <a href={ctx.waHref} target="_blank" rel="noopener noreferrer" className="btn btn-wa flex-1">
          <IconWhatsApp size={18} />
          {t.enquiry.continueWa}
        </a>
      </div>
      <p id={`${uid}-privacy`} className={`text-xs ${dark ? "text-white/70" : "text-muted"}`}>
        {t.enquiry.privacy}
      </p>
    </form>
  );
}
