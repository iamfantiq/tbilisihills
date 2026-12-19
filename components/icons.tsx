import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };
const base = (size = 20, props: P) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  focusable: false,
  ...props,
});

export const IconPhone = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg>
);
export const IconWhatsApp = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" /><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" /></svg>
);
export const IconMail = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
);
export const IconChevron = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="m6 9 6 6 6-6" /></svg>
);
export const IconArrow = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
export const IconClose = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M6 6l12 12M18 6 6 18" /></svg>
);
export const IconMenu = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M4 7h16M4 12h16M4 17h16" /></svg>
);
export const IconMap = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="m9 4-6 2v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" /></svg>
);
export const IconGrid = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><rect x="4" y="4" width="7" height="7" rx="1" /><rect x="13" y="4" width="7" height="7" rx="1" /><rect x="4" y="13" width="7" height="7" rx="1" /><rect x="13" y="13" width="7" height="7" rx="1" /></svg>
);
export const IconList = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" /></svg>
);
export const IconFilter = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M4 6h16M7 12h10M10 18h4" /></svg>
);
export const IconCheck = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="m5 12 4.5 4.5L19 7" /></svg>
);
export const IconPlus = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M12 5v14M5 12h14" /></svg>
);
export const IconMinus = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M5 12h14" /></svg>
);
export const IconCompare = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><rect x="3" y="5" width="7" height="14" rx="1.5" /><rect x="14" y="5" width="7" height="14" rx="1.5" /></svg>
);
export const IconPlan = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><rect x="3" y="3" width="18" height="18" rx="1" /><path d="M3 12h7v9M14 3v6h7M14 13h7" /></svg>
);
export const IconTour = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><ellipse cx="12" cy="12" rx="9" ry="4" /><path d="M12 3a9 9 0 0 1 0 18M12 3a9 9 0 0 0 0 18" /></svg>
);
export const IconCamera = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
);
export const IconVideo = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 10 5-3v10l-5-3" /></svg>
);
export const IconPin = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" /><circle cx="12" cy="9" r="2.5" /></svg>
);
export const IconShield = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z" /><path d="m9 12 2 2 4-4" /></svg>
);
export const IconFlag = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M6 21V4M6 4h10l-2 4 2 4H6" /></svg>
);
export const IconKey = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9M17 6l2 2M15 8l2 2" /></svg>
);
export const IconBuilding = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M4 21V5l8-2v18M12 8l8 2v11M3 21h18M7 8h2M7 12h2M7 16h2M15 13h2M15 17h2" /></svg>
);
export const IconCoins = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><ellipse cx="9" cy="7" rx="6" ry="3" /><path d="M3 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7M3 12v5c0 1.7 2.7 3 6 3 1.3 0 2.6-.2 3.6-.6" /><circle cx="17" cy="16" r="4" /></svg>
);
export const IconSun = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5" /></svg>
);
export const IconDownload = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>
);
export const IconLeaf = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15M5 19l7-7" /></svg>
);
export const IconDining = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 2-2 6 0 8v10" /></svg>
);
