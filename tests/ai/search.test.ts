import { describe, expect, it } from "vitest";
import { CriteriaError, criteriaPath, matchCriteria, mergeCriteria, parseCriteria } from "@/lib/ai/criteria";
import { searchProperties } from "@/lib/ai/search";
import { applyPropertyFilters, parsePlotFilters, parsePropertyFilters, plotMatches } from "@/lib/filters";
import { plotList, properties } from "@/lib/inventory";

const ids = (list: { id: string }[]) => list.map((p) => p.id).sort();

describe("criteria validation", () => {
  it("accepts exact constraints and never widens them", () => {
    const c = parseCriteria({ categories: ["plot"], priceMax: 150000.9, landMin: 999.2 });
    expect(c).toEqual({ categories: ["plot"], priceMax: 150000, landMin: 1000 });
  });
  it("rejects unknown values, negative numbers and inverted ranges", () => {
    expect(() => parseCriteria({ categories: ["castle"] })).toThrow(CriteriaError);
    expect(() => parseCriteria({ priceMax: -5 })).toThrow(CriteriaError);
    expect(() => parseCriteria({ priceMin: 200000, priceMax: 100000 })).toThrow(CriteriaError);
    expect(() => parseCriteria({ priceMax: "cheap" })).toThrow(CriteriaError);
    expect(() => parseCriteria({ sectors: ["ZZ9"] })).toThrow(CriteriaError);
    expect(() => parseCriteria([])).toThrow(CriteriaError);
  });
  it("refine keeps earlier constraints", () => {
    const merged = mergeCriteria({ categories: ["plot"], views: ["golf"], priceMax: 150000 }, { landMin: 1000 });
    expect(merged).toEqual({ categories: ["plot"], views: ["golf"], priceMax: 150000, landMin: 1000 });
  });
});

describe("searchProperties", () => {
  it("golf plots under $150k: available only, exact budget", () => {
    const out = searchProperties({ categories: ["plot"], views: ["golf"], priceMax: 150000 });
    expect(ids(out.matches)).toEqual(["C-06", "C2-07", "C2-09", "C2-10"]);
    expect(out.matches.every((p) => p.status === "available" && p.price <= 150000)).toBe(true);
  });
  it("then over 1,000 m²", () => {
    const out = searchProperties({ categories: ["plot"], views: ["golf"], priceMax: 150000, landMin: 1000 });
    expect(ids(out.matches)).toEqual(["C-06", "C2-07", "C2-10"]);
  });
  it("2-bed ready under $180k reports reserved listings it left out", () => {
    const out = searchProperties({ bedroomsMin: 2, bedroomsMax: 2, readiness: "ready", priceMax: 180000 });
    expect(ids(out.matches)).toEqual(["AB1-11", "AB2-07"]);
    expect(out.excluded.reserved).toBe(1); // AB5-09
    expect(out.relaxation).toBeNull();
  });
  it("no match is truthful and never proposes sold listings", () => {
    const out = searchProperties({ categories: ["villa"], priceMax: 500000 });
    expect(out.matches).toHaveLength(0);
    expect(out.relaxation?.key).toBe("priceMax");
    expect(out.relaxation?.to).toBe(745000); // the cheapest available villa, not a sold one
    expect(matchCriteria(out.relaxation!.criteria).every((p) => p.status !== "sold")).toBe(true);
  });
  it("sold listings appear only when explicitly asked for", () => {
    const sold = searchProperties({ categories: ["villa"], availability: "any" });
    expect(sold.matches.some((p) => p.status === "sold")).toBe(true);
    const def = searchProperties({ categories: ["villa"] });
    expect(def.matches.some((p) => p.status === "sold")).toBe(false);
    expect(def.excluded.sold).toBe(1);
  });
});

describe("chat results match the website", () => {
  const cases = [
    { categories: ["plot"], views: ["golf"], priceMax: 150000, landMin: 1000 },
    { bedroomsMin: 2, bedroomsMax: 2, readiness: "ready", priceMax: 180000 },
    { categories: ["apartment", "semi"], livingMin: 100 },
    { categories: ["plot"], sectors: ["I"], availability: "available_or_reserved" },
  ] as const;
  for (const raw of cases) {
    it(JSON.stringify(raw), () => {
      const c = parseCriteria(raw);
      const chat = ids(matchCriteria(c));
      const path = criteriaPath(c, "list");
      const sp = new URLSearchParams(path.split("?")[1]);
      const page = path.startsWith("/plots-map")
        ? plotList.filter((p) => plotMatches(p, parsePlotFilters(sp)))
        : applyPropertyFilters(properties, parsePropertyFilters(sp));
      expect(ids(page)).toEqual(chat);
    });
  }
  it("a single non-plot sector on the plot map uses the exact filter", () => {
    const c = parseCriteria({ categories: ["plot"], sectors: ["AB1"] });
    expect(matchCriteria(c)).toHaveLength(0);
  });
});
