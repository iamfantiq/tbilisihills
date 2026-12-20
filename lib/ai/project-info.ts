// getProjectInformation: a small curated index of approved website content. Every entry
// cites the page it comes from. Resident testimonials are deliberately excluded: they are
// illustrative prototype content, not evidence.

import { en } from "../dict/en";
import { PHONE_DISPLAY } from "../contact";
import { DATA_STATUS } from "./source";

export const PROJECT_TOPICS = [
  "overview",
  "amenities",
  "golf",
  "dining",
  "location_and_access",
  "infrastructure_and_utilities",
  "completed_buildings",
  "security_and_management",
  "maintenance_fees",
  "visits_and_video_tours",
  "buying_process",
  "foreign_buyers",
  "land_plots",
  "masterplan_layout",
  "contact",
] as const;
export type ProjectTopic = (typeof PROJECT_TOPICS)[number];

export interface ProjectEntry {
  topic: ProjectTopic;
  title: string;
  facts: string[];
  /** Locale-neutral website path supporting the facts. */
  page: string;
  /** "published" = website copy; "sample" = labelled prototype data. */
  status: "published" | "sample";
}

const t = en;

export const PROJECT_INDEX: Record<ProjectTopic, ProjectEntry> = {
  overview: {
    topic: "overview",
    title: "Tbilisi Hills at a glance",
    facts: [t.home.heroTitle, t.home.heroSub, t.footer.blurb, t.masterplan.intro],
    page: "/",
    status: "published",
  },
  amenities: {
    topic: "amenities",
    title: t.masterplan.amenitiesTitle,
    facts: [...t.masterplan.amenities],
    page: "/masterplan",
    status: "published",
  },
  golf: {
    topic: "golf",
    title: t.home.life.golf.title,
    facts: [t.home.life.golf.body, "The 18-hole golf course and clubhouse opened in 2014 (delivery years are sample data)."],
    page: "/masterplan#golf",
    status: "published",
  },
  dining: {
    topic: "dining",
    title: t.home.life.dining.title,
    facts: [t.home.life.dining.body],
    page: "/masterplan#dining",
    status: "published",
  },
  location_and_access: {
    topic: "location_and_access",
    title: t.masterplan.distancesTitle,
    facts: [
      t.footer.address,
      ...t.masterplan.distances.map((d) => `${d.label}: ${d.value}`),
      t.masterplan.distancesNote,
      t.contact.directions,
      t.home.life.nature.body,
    ],
    page: "/masterplan",
    status: "published",
  },
  infrastructure_and_utilities: {
    topic: "infrastructure_and_utilities",
    title: "Roads and utilities",
    facts: [
      "Land plots in Sectors C2, C and I have utilities to the boundary. Sector C2: electricity, water, gas, sewage and fibre internet. Sector C: electricity, water, gas and sewage. Sector I: electricity, water and gas.",
      "Each plot lists its road access (paved road frontage or internal estate road) and terrain on its page.",
      t.about.trust[2].body,
    ],
    page: "/plots-map",
    status: "sample",
  },
  completed_buildings: {
    topic: "completed_buildings",
    title: t.about.timelineTitle,
    facts: [...t.about.timeline.map((e) => `${e.year}: ${e.title}. ${e.body}`), t.about.timelineNote, t.home.proof.map((p) => `${p.value} ${p.label}`).join("; ")],
    page: "/about",
    status: "sample",
  },
  security_and_management: {
    topic: "security_and_management",
    title: t.about.trustTitle,
    facts: t.about.trust.map((x) => `${x.title}: ${x.body}`),
    page: "/about",
    status: "published",
  },
  maintenance_fees: {
    topic: "maintenance_fees",
    title: "Maintenance fees",
    facts: [
      t.about.trust[0].body,
      t.detail.costsPlot,
      t.detail.costsNote,
      "For a specific listing, use the ownership cost calculation instead of estimating.",
    ],
    page: "/about",
    status: "published",
  },
  visits_and_video_tours: {
    topic: "visits_and_video_tours",
    title: "Visits and live video tours",
    facts: [
      t.contact.intro,
      `Visit options on the enquiry form: ${Object.values(t.enquiry.visits).join(", ")}.`,
      t.footer.hours,
      t.enquiry.contactHint,
      "The visitor sends the enquiry form or WhatsApp message themselves; nothing is booked until sales confirms.",
    ],
    page: "/contact",
    status: "published",
  },
  buying_process: {
    topic: "buying_process",
    title: t.about.buyTitle,
    facts: [
      ...t.about.buy.map((s, i) => `${i + 1}. ${s.title}: ${s.body}`),
      "Payment terms, deposits, discounts and financing are not published on the website; sales can explain current terms. Legal, tax and financing questions need a qualified professional.",
    ],
    page: "/about",
    status: "published",
  },
  foreign_buyers: {
    topic: "foreign_buyers",
    title: "Foreign buyers",
    facts: [t.about.foreign, "Individual eligibility, tax and residency questions need a qualified Georgian lawyer or tax adviser."],
    page: "/about",
    status: "published",
  },
  land_plots: {
    topic: "land_plots",
    title: "Land plots",
    facts: [
      t.plots.intro,
      "Plot listings note residential zoning, a choice of the estate's architects or your own design, and gated security. These listing highlights are sample data; planning permission for a specific design must be confirmed with sales and the authorities.",
      t.detail.costsPlot,
    ],
    page: "/plots-map",
    status: "sample",
  },
  masterplan_layout: {
    topic: "masterplan_layout",
    title: t.masterplan.legendTitle,
    facts: t.masterplan.zones.map((z) => `${z.title}: ${z.body}`),
    page: "/masterplan",
    status: "published",
  },
  contact: {
    topic: "contact",
    title: t.contact.title,
    facts: [`Phone and WhatsApp: ${PHONE_DISPLAY}`, t.footer.hours, t.footer.address],
    page: "/contact",
    status: "published",
  },
};

export function projectInformation(topics: ProjectTopic[]) {
  return {
    entries: topics.map((k) => {
      const e = PROJECT_INDEX[k];
      return { topic: e.topic, title: e.title, facts: e.facts, page: e.page, content_status: e.status };
    }),
    data_status: DATA_STATUS,
  };
}
