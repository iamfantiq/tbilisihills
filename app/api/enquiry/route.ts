import { validateEnquiry } from "@/lib/enquiry";

// Prototype endpoint: validates the 4-field enquiry + hidden context payload and returns
// a reference. Wire this to the CRM (e.g. a webhook) when moving beyond the prototype.
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, errors: ["invalid_json"] }, { status: 400 });
  }
  const result = validateEnquiry((body ?? {}) as Record<string, string>);
  if (!result.ok) return Response.json(result, { status: 422 });

  const ref = `TH-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  console.info("[enquiry]", ref, {
    property_id: result.data.property_id,
    category: result.data.category,
    language: result.data.language,
    visit_type: result.data.visit_type,
  });
  return Response.json({ ok: true, ref });
}
