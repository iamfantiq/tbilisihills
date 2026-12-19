export const PHONE_DISPLAY = "+995 551 452 222";
export const PHONE_TEL = "+995551452222";
export const WHATSAPP_NUMBER = "995551452222";

export function whatsappHref(message: string) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
