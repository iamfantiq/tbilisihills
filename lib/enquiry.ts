export const VISIT_TYPES = ["in-person", "video", "info"] as const;
export type VisitType = (typeof VISIT_TYPES)[number];

export interface EnquiryPayload {
  full_name: string;
  contact: string;
  visit_type: VisitType;
  note?: string;
  property_id: string; // comma-separated when enquiring about several compared items
  category: string;
  language: "en" | "ka";
  context_label: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[\d\s().-]{7,20}$/;

export function isValidContact(value: string) {
  const v = value.trim();
  return EMAIL.test(v) || (PHONE.test(v) && v.replace(/\D/g, "").length >= 7);
}

export function validateEnquiry(p: Partial<EnquiryPayload>): { ok: true; data: EnquiryPayload } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  if (!p.full_name || p.full_name.trim().length < 2) errors.push("full_name");
  if (!p.contact || !isValidContact(p.contact)) errors.push("contact");
  if (!p.visit_type || !(VISIT_TYPES as readonly string[]).includes(p.visit_type)) errors.push("visit_type");
  if (p.language !== "en" && p.language !== "ka") errors.push("language");
  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    data: {
      full_name: p.full_name!.trim().slice(0, 120),
      contact: p.contact!.trim().slice(0, 120),
      visit_type: p.visit_type as VisitType,
      note: (p.note ?? "").trim().slice(0, 1000),
      property_id: (p.property_id ?? "GENERAL").slice(0, 120),
      category: (p.category ?? "general").slice(0, 60),
      language: p.language as "en" | "ka",
      context_label: (p.context_label ?? "").slice(0, 200),
    },
  };
}
