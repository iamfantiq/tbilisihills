"use client";

import { getById } from "@/lib/inventory";
import { Modal } from "./Modal";
import { EnquiryForm } from "./EnquiryForm";
import { useEnquiry, useLocale } from "./providers";

export function EnquiryModal() {
  const { t } = useLocale();
  const { request, closeEnquiry } = useEnquiry();
  const items = (request?.ids ?? []).map(getById).filter((p) => !!p);
  return (
    <Modal open={!!request} onClose={closeEnquiry} title={t.enquiry.modalTitle} closeLabel={t.common.close}>
      {request && <EnquiryForm key={(request.ids ?? []).join(",") + (request.visit ?? "") + (request.note ?? "")} items={items} defaultVisit={request.visit} defaultNote={request.note} autoFocus />}
    </Modal>
  );
}
