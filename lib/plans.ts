// Illustrative floor-plan templates (metres). Rooms are scaled per property so the
// indoor total matches the listed living area. Sample prototype data.
import type { PlanKey, Property } from "./inventory";

export type RoomKey =
  | "living" | "kitchen" | "bed1" | "bed2" | "bed3" | "bed4" | "bath" | "ensuite" | "hall"
  | "terrace" | "study" | "garage" | "wc" | "laundry" | "stairs" | "family" | "pool";

export interface Room { id: string; key: RoomKey; x: number; y: number; w: number; h: number; outdoor?: boolean }
export interface Level { key: "single" | "ground" | "first"; w: number; h: number; rooms: Room[] }

const r = (id: string, key: RoomKey, x: number, y: number, w: number, h: number, outdoor = false): Room => ({ id, key, x, y, w, h, outdoor });

export const PLANS: Record<PlanKey, Level[]> = {
  apt1: [
    { key: "single", w: 10, h: 7.2, rooms: [
      r("living", "living", 0, 0, 6, 4.4), r("kitchen", "kitchen", 6, 0, 4, 2.6), r("bath", "bath", 6, 2.6, 2, 1.8),
      r("hall", "hall", 8, 2.6, 2, 1.8), r("bed1", "bed1", 0, 4.4, 5, 2.8), r("terrace", "terrace", 5, 4.4, 5, 2.8, true),
    ] },
  ],
  apt2: [
    { key: "single", w: 12, h: 8, rooms: [
      r("living", "living", 0, 0, 6.5, 4.6), r("kitchen", "kitchen", 6.5, 0, 3, 3), r("hall", "hall", 6.5, 3, 3, 1.6),
      r("bath", "bath", 9.5, 0, 2.5, 2.3), r("ensuite", "ensuite", 9.5, 2.3, 2.5, 2.3), r("bed1", "bed1", 0, 4.6, 4.5, 3.4),
      r("bed2", "bed2", 4.5, 4.6, 3.5, 3.4), r("terrace", "terrace", 8, 4.6, 4, 3.4, true),
    ] },
  ],
  apt3: [
    { key: "single", w: 13, h: 9.5, rooms: [
      r("living", "living", 0, 0, 7, 5), r("kitchen", "kitchen", 7, 0, 3, 3.2), r("bath", "bath", 10, 0, 3, 2.4),
      r("ensuite", "ensuite", 10, 2.4, 3, 2.6), r("hall", "hall", 7, 3.2, 3, 1.8), r("bed1", "bed1", 0, 5, 4.6, 4.5),
      r("bed2", "bed2", 4.6, 5, 4, 4.5), r("bed3", "bed3", 8.6, 5, 4.4, 2.6), r("terrace", "terrace", 8.6, 7.6, 4.4, 1.9, true),
    ] },
  ],
  semi: [
    { key: "ground", w: 10, h: 10.5, rooms: [
      r("living", "living", 0, 0, 6, 6.5), r("kitchen", "kitchen", 6, 0, 4, 4), r("wc", "wc", 6, 4, 1.8, 2.5),
      r("hall", "hall", 7.8, 4, 2.2, 2.5), r("study", "study", 0, 6.5, 6, 4), r("stairs", "stairs", 6, 6.5, 2, 4),
      r("laundry", "laundry", 8, 6.5, 2, 4),
    ] },
    { key: "first", w: 10, h: 10.5, rooms: [
      r("bed1", "bed1", 0, 0, 5, 5), r("ensuite", "ensuite", 5, 0, 2.2, 2.5), r("bath", "bath", 5, 2.5, 2.2, 2.5),
      r("bed2", "bed2", 7.2, 0, 2.8, 5), r("bed3", "bed3", 0, 5, 4, 5.5), r("hall2", "hall", 4, 5, 2, 5.5),
      r("landing", "hall", 6, 5, 4, 1.5), r("stairs2", "stairs", 6, 6.5, 2, 4), r("bed4", "bed4", 8, 6.5, 2, 4),
    ] },
  ],
  villa: [
    { key: "ground", w: 16, h: 15.5, rooms: [
      r("living", "living", 0, 0, 8, 7), r("kitchen", "kitchen", 8, 0, 4, 5), r("family", "family", 12, 0, 4, 5),
      r("wc", "wc", 8, 5, 2, 2), r("hall", "hall", 10, 5, 3, 4), r("stairs", "stairs", 13, 5, 3, 4),
      r("garage", "garage", 0, 7, 6, 5), r("laundry", "laundry", 6, 7, 2, 2.5), r("bath", "bath", 6, 9.5, 2, 2.5),
      r("study", "study", 8, 7, 2, 5), r("bed4", "bed4", 10, 9, 6, 3), r("pool", "pool", 0, 12, 16, 3.5, true),
    ] },
    { key: "first", w: 14, h: 10, rooms: [
      r("bed1", "bed1", 0, 0, 6, 5.5), r("ensuite", "ensuite", 6, 0, 3, 3), r("bath2", "bath", 6, 3, 3, 2.5),
      r("bed2", "bed2", 9, 0, 5, 4.5), r("hall2", "hall", 0, 5.5, 9, 1.5), r("bed3", "bed3", 9, 4.5, 5, 5.5),
      r("terrace", "terrace", 0, 7, 6, 3, true), r("stairs2", "stairs", 6, 7, 3, 3),
    ] },
  ],
};

/** Scale factor so the template's indoor area matches the property's living m². */
export function planScale(p: Property) {
  if (!p.plan || !p.living) return 1;
  const indoor = PLANS[p.plan].flatMap((l) => l.rooms).filter((x) => !x.outdoor && x.key !== "garage").reduce((a, x) => a + x.w * x.h, 0);
  return Math.sqrt(p.living / indoor);
}
