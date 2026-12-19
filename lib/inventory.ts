// SAMPLE PROTOTYPE DATA — not live inventory.
// Structures, sectors and the Semi-Detached 3 / C2-10 figures follow the Tbilisi Hills
// audit; all other prices, areas and availability are illustrative placeholders.

import type { Locale, Localized } from "./i18n";

export type Category = "apartment" | "semi" | "villa" | "plot";
export type Availability = "available" | "reserved" | "sold";
export type Stage = "ready" | "construction";
export type ViewKey = "golf" | "monastery" | "city" | "forest" | "valley";
export type Utility = "electricity" | "water" | "gas" | "sewage" | "fiber";
export type PlanKey = "apt1" | "apt2" | "apt3" | "semi" | "villa";

export const categories: Category[] = ["apartment", "semi", "villa", "plot"];

export const MAINTENANCE = { livingGelPerM2: 2.2, summerGelPerM2: 1.1 } as const;

export interface Property {
  slug: string;
  id: string;
  category: Category;
  name: Localized;
  sector: string;
  status: Availability;
  stage: Stage;
  completion: Localized;
  living?: number;
  land?: number;
  terrace?: number;
  bedrooms?: number;
  bathrooms?: number;
  levels?: number;
  floor?: number;
  price: number;
  priceFrom: boolean;
  view: ViewKey;
  orientation: Localized;
  images: string[];
  plan?: PlanKey;
  map: { x: number; y: number };
  road?: "paved" | "internal";
  utilities?: Utility[];
  slope?: "flat" | "gentle" | "terraced";
  highlights: Localized[];
}

const L = (en: string, ka: string): Localized => ({ en, ka });

const ORIENT = {
  s: L("South-facing", "სამხრეთით"),
  sw: L("South-west", "სამხრეთ-დასავლეთით"),
  se: L("South-east", "სამხრეთ-აღმოსავლეთით"),
  w: L("West (sunset)", "დასავლეთით (მზის ჩასვლა)"),
  e: L("East (sunrise)", "აღმოსავლეთით (მზის ამოსვლა)"),
  n: L("North (monastery)", "ჩრდილოეთით (მონასტერი)"),
};

const DELIVERED = (year: number) => L(`Delivered ${year}`, `ჩაბარდა ${year}`);

// --- Apartments in the delivered AB1–AB5 buildings ---------------------------------
const AB_POS: Record<string, { x: number; y: number }> = {
  AB1: { x: 125, y: 540 },
  AB2: { x: 195, y: 540 },
  AB3: { x: 265, y: 540 },
  AB4: { x: 335, y: 540 },
  AB5: { x: 405, y: 540 },
};
const AB_YEAR: Record<string, number> = { AB1: 2016, AB2: 2017, AB3: 2018, AB4: 2020, AB5: 2022 };

function apartment(
  building: string,
  unit: string,
  o: {
    status: Availability;
    living: number;
    terrace: number;
    bedrooms: number;
    bathrooms: number;
    floor: number;
    price: number;
    view: ViewKey;
    orientation: keyof typeof ORIENT;
    plan: PlanKey;
    img: number;
  },
): Property {
  const id = `${building}-${unit}`;
  return {
    slug: `apartment-${id.toLowerCase()}`,
    id,
    category: "apartment",
    name: L(`Apartment ${id}`, `ბინა ${id}`),
    sector: building,
    status: o.status,
    stage: "ready",
    completion: DELIVERED(AB_YEAR[building]),
    living: o.living,
    terrace: o.terrace,
    bedrooms: o.bedrooms,
    bathrooms: o.bathrooms,
    floor: o.floor,
    price: o.price,
    priceFrom: false,
    view: o.view,
    orientation: ORIENT[o.orientation],
    images: [`apartment-${o.img}`, `interior-${(o.img % 2) + 1}`, `apartment-${(o.img % 3) + 1}`, "nature-1"],
    plan: o.plan,
    map: AB_POS[building],
    highlights: [
      L("Ready to move in — keys on signing", "საცხოვრებლად მზაა — გასაღები ხელშეკრულებისთანავე"),
      L("Underground parking & storage", "მიწისქვეშა პარკინგი და სათავსო"),
      L("Concierge, lift & 24/7 security", "კონსიერჟი, ლიფტი და 24/7 დაცვა"),
    ],
  };
}

const apartments: Property[] = [
  apartment("AB1", "04", { status: "sold", living: 74, terrace: 12, bedrooms: 1, bathrooms: 1, floor: 1, price: 112000, view: "golf", orientation: "s", plan: "apt1", img: 1 }),
  apartment("AB1", "11", { status: "available", living: 96, terrace: 18, bedrooms: 2, bathrooms: 2, floor: 3, price: 158000, view: "golf", orientation: "sw", plan: "apt2", img: 2 }),
  apartment("AB2", "07", { status: "available", living: 88, terrace: 14, bedrooms: 2, bathrooms: 1, floor: 2, price: 139000, view: "monastery", orientation: "n", plan: "apt2", img: 3 }),
  apartment("AB2", "15", { status: "reserved", living: 132, terrace: 26, bedrooms: 3, bathrooms: 2, floor: 4, price: 228000, view: "city", orientation: "e", plan: "apt3", img: 1 }),
  apartment("AB3", "12", { status: "available", living: 118, terrace: 22, bedrooms: 3, bathrooms: 2, floor: 3, price: 198000, view: "golf", orientation: "s", plan: "apt3", img: 2 }),
  apartment("AB4", "03", { status: "available", living: 62, terrace: 10, bedrooms: 1, bathrooms: 1, floor: 1, price: 98000, view: "forest", orientation: "se", plan: "apt1", img: 3 }),
  apartment("AB5", "09", { status: "reserved", living: 104, terrace: 20, bedrooms: 2, bathrooms: 2, floor: 2, price: 176000, view: "valley", orientation: "w", plan: "apt2", img: 1 }),
  apartment("AB5", "14", { status: "available", living: 148, terrace: 32, bedrooms: 3, bathrooms: 2, floor: 4, price: 265000, view: "city", orientation: "sw", plan: "apt3", img: 2 }),
];

// --- Semi-Detached houses --------------------------------------------------------
function semi(
  n: number,
  o: {
    status: Availability;
    stage: Stage;
    living: number;
    land: number;
    terrace: number;
    bedrooms: number;
    bathrooms: number;
    price: number;
    priceFrom?: boolean;
    view: ViewKey;
    orientation: keyof typeof ORIENT;
    completion: Localized;
  },
): Property {
  return {
    slug: `semi-detached-${n}`,
    id: `SD-${n}`,
    category: "semi",
    name: L(`Semi-Detached ${n}`, `დუპლექს სახლი ${n}`),
    sector: "B",
    status: o.status,
    stage: o.stage,
    completion: o.completion,
    living: o.living,
    land: o.land,
    terrace: o.terrace,
    bedrooms: o.bedrooms,
    bathrooms: o.bathrooms,
    levels: 2,
    price: o.price,
    priceFrom: o.priceFrom ?? false,
    view: o.view,
    orientation: ORIENT[o.orientation],
    images: [`semi-${((n - 1) % 3) + 1}`, `interior-${(n % 2) + 1}`, `semi-${(n % 3) + 1}`, "golf-1"],
    plan: "semi",
    map: { x: 143 + (n - 1) * 56, y: 407 },
    highlights: [
      L("Private garden & two-car parking", "კერძო ბაღი და ორადგილიანი პარკინგი"),
      L("Shared wall only on one side — full privacy", "საერთო კედელი მხოლოდ ერთ მხარეს"),
      L("Transparent maintenance: 2.20 + 1.10 GEL/m²", "გამჭვირვალე მომსახურება: 2.20 + 1.10 ₾/მ²"),
    ],
  };
}

const semis: Property[] = [
  semi(1, { status: "sold", stage: "ready", living: 196, land: 340, terrace: 38, bedrooms: 3, bathrooms: 3, price: 312000, view: "golf", orientation: "s", completion: DELIVERED(2021) }),
  semi(2, { status: "reserved", stage: "ready", living: 204, land: 360, terrace: 42, bedrooms: 3, bathrooms: 3, price: 326000, view: "golf", orientation: "s", completion: DELIVERED(2021) }),
  semi(3, { status: "available", stage: "ready", living: 212, land: 380, terrace: 46, bedrooms: 4, bathrooms: 3, price: 340000, view: "golf", orientation: "sw", completion: DELIVERED(2023) }),
  semi(4, { status: "available", stage: "ready", living: 212, land: 395, terrace: 46, bedrooms: 4, bathrooms: 3, price: 348000, view: "monastery", orientation: "w", completion: DELIVERED(2023) }),
  semi(5, { status: "available", stage: "construction", living: 228, land: 410, terrace: 52, bedrooms: 4, bathrooms: 3, price: 355000, priceFrom: true, view: "valley", orientation: "sw", completion: L("Completion Q3 2027", "დასრულება 2027 III კვ.") }),
  semi(6, { status: "available", stage: "construction", living: 228, land: 430, terrace: 52, bedrooms: 4, bathrooms: 3, price: 362000, priceFrom: true, view: "city", orientation: "e", completion: L("Completion Q3 2027", "დასრულება 2027 III კვ.") }),
];

// --- Private Villas ---------------------------------------------------------------
const VILLA_POS = [
  { x: 505, y: 600 },
  { x: 565, y: 650 },
  { x: 630, y: 605 },
  { x: 520, y: 715 },
  { x: 600, y: 725 },
  { x: 675, y: 670 },
];

function villa(
  n: number,
  o: {
    status: Availability;
    stage: Stage;
    living: number;
    land: number;
    terrace: number;
    bedrooms: number;
    bathrooms: number;
    price: number;
    priceFrom?: boolean;
    view: ViewKey;
    orientation: keyof typeof ORIENT;
    completion: Localized;
    pool: boolean;
  },
): Property {
  const id = `V-0${n}`;
  return {
    slug: `villa-v-0${n}`,
    id,
    category: "villa",
    name: L(`Private Villa ${id}`, `კერძო ვილა ${id}`),
    sector: "V",
    status: o.status,
    stage: o.stage,
    completion: o.completion,
    living: o.living,
    land: o.land,
    terrace: o.terrace,
    bedrooms: o.bedrooms,
    bathrooms: o.bathrooms,
    levels: 2,
    price: o.price,
    priceFrom: o.priceFrom ?? false,
    view: o.view,
    orientation: ORIENT[o.orientation],
    images: [`villa-${((n - 1) % 3) + 1}`, `interior-${(n % 2) + 1}`, `villa-${(n % 3) + 1}`, "golf-1"],
    plan: "villa",
    map: VILLA_POS[n - 1],
    highlights: [
      o.pool
        ? L("Private pool & landscaped garden", "კერძო აუზი და ლანდშაფტური ბაღი")
        : L("Landscaped garden, pool-ready", "ლანდშაფტური ბაღი, აუზისთვის მომზადებული"),
      L("Frontage onto the 18-hole golf course", "18-ორმოიანი გოლფის მოედნის ხედი"),
      L("Smart-home, underfloor heating, 2 parking bays", "ჭკვიანი სახლი, იატაკის გათბობა, 2 პარკინგი"),
    ],
  };
}

const villas: Property[] = [
  villa(1, { status: "sold", stage: "ready", living: 340, land: 980, terrace: 80, bedrooms: 4, bathrooms: 4, price: 640000, view: "golf", orientation: "s", completion: DELIVERED(2019), pool: true }),
  villa(2, { status: "available", stage: "ready", living: 385, land: 1120, terrace: 96, bedrooms: 5, bathrooms: 4, price: 745000, view: "golf", orientation: "sw", completion: DELIVERED(2022), pool: true }),
  villa(3, { status: "available", stage: "ready", living: 420, land: 1260, terrace: 110, bedrooms: 5, bathrooms: 5, price: 865000, view: "monastery", orientation: "w", completion: DELIVERED(2024), pool: true }),
  villa(4, { status: "reserved", stage: "ready", living: 455, land: 1380, terrace: 120, bedrooms: 5, bathrooms: 5, price: 940000, view: "city", orientation: "e", completion: DELIVERED(2024), pool: true }),
  villa(5, { status: "available", stage: "construction", living: 480, land: 1450, terrace: 130, bedrooms: 6, bathrooms: 5, price: 990000, priceFrom: true, view: "valley", orientation: "sw", completion: L("Completion Q2 2027", "დასრულება 2027 II კვ."), pool: false }),
  villa(6, { status: "available", stage: "construction", living: 520, land: 1600, terrace: 150, bedrooms: 6, bathrooms: 6, price: 1250000, priceFrom: true, view: "golf", orientation: "s", completion: L("Completion Q4 2027", "დასრულება 2027 IV კვ."), pool: true }),
];

// --- Land plots in Sectors C2, C and I --------------------------------------------
export const SECTORS = ["C2", "C", "I"] as const;
export type Sector = (typeof SECTORS)[number];

interface SectorGrid {
  x0: number;
  y0: number;
  cols: number;
  rows: number;
  w: number;
  h: number;
  gap: number;
}
export const SECTOR_GRID: Record<Sector, SectorGrid> = {
  C2: { x0: 74, y0: 80, cols: 4, rows: 3, w: 92, h: 66, gap: 8 },
  C: { x0: 690, y0: 96, cols: 5, rows: 2, w: 82, h: 80, gap: 8 },
  I: { x0: 720, y0: 520, cols: 4, rows: 2, w: 96, h: 84, gap: 8 },
};

type PlotSeed = [area: number, status: Availability, view: ViewKey, orientation: keyof typeof ORIENT];

const PLOT_SEEDS: Record<Sector, { pricePerM2: number; plots: PlotSeed[] }> = {
  C2: {
    pricePerM2: 110,
    plots: [
      [980, "sold", "monastery", "n"],
      [1045, "sold", "monastery", "n"],
      [1210, "reserved", "monastery", "n"],
      [1330, "available", "monastery", "w"],
      [1002, "available", "forest", "w"],
      [1150, "sold", "forest", "s"],
      [1275, "available", "golf", "s"],
      [1420, "reserved", "golf", "s"],
      [965, "available", "golf", "sw"],
      [1121, "available", "golf", "s"],
      [1388, "available", "golf", "s"],
      [1560, "available", "golf", "se"],
    ],
  },
  C: {
    pricePerM2: 128,
    plots: [
      [1050, "sold", "city", "e"],
      [1180, "available", "city", "e"],
      [1240, "available", "city", "e"],
      [1395, "reserved", "city", "e"],
      [1820, "available", "city", "se"],
      [1110, "available", "golf", "s"],
      [1265, "sold", "golf", "s"],
      [1302, "available", "golf", "s"],
      [1468, "available", "golf", "sw"],
      [1615, "reserved", "golf", "s"],
    ],
  },
  I: {
    pricePerM2: 88,
    plots: [
      [905, "available", "valley", "s"],
      [1015, "available", "valley", "s"],
      [1130, "sold", "valley", "sw"],
      [1240, "available", "forest", "w"],
      [1180, "available", "forest", "se"],
      [1325, "reserved", "forest", "s"],
      [1490, "available", "valley", "s"],
      [1650, "available", "valley", "sw"],
    ],
  },
};

function plotPolygon(sector: Sector, index: number): { points: string; cx: number; cy: number } {
  const g = SECTOR_GRID[sector];
  const col = index % g.cols;
  const row = Math.floor(index / g.cols);
  const x = g.x0 + col * (g.w + g.gap);
  const y = g.y0 + row * (g.h + g.gap);
  // deterministic slight irregularity so plots read as surveyed parcels, not a spreadsheet
  const j = (k: number) => ((index * 7 + k * 13 + sector.length * 5) % 7) - 3;
  const pts = [
    [x + j(1), y + j(2)],
    [x + g.w + j(3), y + j(4)],
    [x + g.w + j(5), y + g.h + j(6)],
    [x + j(7), y + g.h + j(8)],
  ];
  return {
    points: pts.map(([a, b]) => `${a},${b}`).join(" "),
    cx: x + g.w / 2,
    cy: y + g.h / 2,
  };
}

export interface PlotShape {
  id: string;
  points: string;
  cx: number;
  cy: number;
}
export const plotShapes: Record<string, PlotShape> = {};

const plots: Property[] = SECTORS.flatMap((sector) =>
  PLOT_SEEDS[sector].plots.map(([area, status, view, orientation], i) => {
    const id = `${sector}-${String(i + 1).padStart(2, "0")}`;
    const shape = plotPolygon(sector, i);
    plotShapes[id] = { id, ...shape };
    const g = SECTOR_GRID[sector];
    const row = Math.floor(i / g.cols);
    const road: "paved" | "internal" = row === g.rows - 1 ? "paved" : "internal";
    const utilities: Utility[] =
      sector === "C2"
        ? ["electricity", "water", "gas", "sewage", "fiber"]
        : sector === "C"
          ? ["electricity", "water", "gas", "sewage"]
          : ["electricity", "water", "gas"];
    const price = Math.round((area * PLOT_SEEDS[sector].pricePerM2) / 10) * 10;
    const p: Property = {
      slug: `plot-${id.toLowerCase()}`,
      id,
      category: "plot",
      name: L(`Land Plot ${id}`, `მიწის ნაკვეთი ${id}`),
      sector,
      status,
      stage: "ready",
      completion: L("Utilities to boundary", "კომუნიკაციები საზღვრამდე"),
      land: area,
      price,
      priceFrom: false,
      view,
      orientation: ORIENT[orientation],
      images: [`plot-${(i % 3) + 1}`, `plot-${((i + 1) % 3) + 1}`, "golf-1", "nature-1"],
      map: { x: shape.cx, y: shape.cy },
      road,
      utilities,
      slope: i % 3 === 0 ? "gentle" : i % 3 === 1 ? "flat" : "terraced",
      highlights: [
        L("Approved residential zoning, build-ready", "დამტკიცებული საცხოვრებელი ზონა, მშენებლობისთვის მზა"),
        L("Use our architects or bring your own design", "ჩვენი არქიტექტორები ან თქვენი პროექტი"),
        L("Gated, 24/7 security from day one", "დაცული ტერიტორია, 24/7 დაცვა პირველივე დღიდან"),
      ],
    };
    return p;
  }),
);

export const properties: Property[] = [...apartments, ...semis, ...villas, ...plots];

export const getProperty = (slug: string) => properties.find((p) => p.slug === slug);
export const getById = (id: string) => properties.find((p) => p.id === id);
export const plotList = plots;

/** Simulated inventory loader. Pass `fail` to exercise the graceful fallback UI. */
export function loadInventory(fail = false): Property[] {
  if (fail) throw new Error("Inventory service unavailable");
  return properties;
}

/** Cached category summary used when live inventory cannot be loaded. */
export const CACHED_CATEGORY_SUMMARY: Record<Category, { from: number; count: number }> = {
  apartment: { from: 98000, count: 5 },
  semi: { from: 340000, count: 4 },
  villa: { from: 745000, count: 4 },
  plot: { from: 79640, count: 19 },
};

export function categorySummary(list: Property[]) {
  return categories.map((c) => {
    const items = list.filter((p) => p.category === c && p.status === "available");
    return {
      category: c,
      count: items.length,
      from: items.length ? Math.min(...items.map((p) => p.price)) : CACHED_CATEGORY_SUMMARY[c].from,
    };
  });
}

// --- Formatting -------------------------------------------------------------------
export function formatUSD(value: number) {
  return `$${value.toLocaleString("en-US")}`;
}
export function formatArea(value: number) {
  return `${value.toLocaleString("en-US")} m²`;
}
export function formatGEL(value: number) {
  return `${value.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })} ₾`;
}

/** Monthly ownership costs (sample interpretation of the published GEL/m² rates). */
export function maintenance(p: Property) {
  const living = p.living ? p.living * MAINTENANCE.livingGelPerM2 : 0;
  const summerBase = p.category === "apartment" ? (p.terrace ?? 0) : (p.land ?? 0);
  const summer = p.category === "plot" ? 0 : summerBase * MAINTENANCE.summerGelPerM2;
  return { living, summer, summerBase };
}

export function primaryArea(p: Property) {
  return p.category === "plot" ? (p.land ?? 0) : (p.living ?? 0);
}

export function contextLabel(p: Property, locale: Locale) {
  const name = p.name[locale];
  if (p.category === "plot") return `${name} · ${formatArea(p.land ?? 0)} · ${locale === "ka" ? "სექტორი" : "Sector"} ${p.sector}`;
  return `${name} · ${p.priceFrom ? (locale === "ka" ? "დან " : "from ") : ""}${formatUSD(p.price)}`;
}
