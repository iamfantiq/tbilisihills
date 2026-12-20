import { describe, expect, it } from "vitest";
import { calculateOwnershipCosts, normalizeId, resolveComparison, resolveListing } from "@/lib/ai/listings";
import { DATA_STATUS } from "@/lib/ai/source";
import { executeTool, TOOL_DEFINITIONS, type ToolContext } from "@/lib/ai/tools";
import { getById, maintenance } from "@/lib/inventory";

const ctx = (over: Partial<ToolContext> = {}): ToolContext => ({
  locale: "en",
  page: "home",
  activeListingId: null,
  shortlist: [],
  criteria: null,
  ...over,
});

describe("listing IDs", () => {
  it("normalizes and validates", () => {
    expect(normalizeId(" c2-10 ")).toBe("C2-10");
    expect(() => normalizeId("C2-10; DROP TABLE")).toThrow();
    expect(() => normalizeId("../../etc/passwd")).toThrow();
    expect(() => resolveListing("ZZ-99")).toThrow(/No listing/);
  });
  it("compares 2 to 3 unique listings", () => {
    expect(resolveComparison(["I-01", "i-02"]).map((p) => p.id)).toEqual(["I-01", "I-02"]);
    expect(() => resolveComparison(["I-01"])).toThrow();
    expect(() => resolveComparison(["I-01", "I-02", "I-04", "I-05"])).toThrow();
  });
});

describe("ownership costs reuse the site formula", () => {
  it("apartment: living year-round, terrace in summer", () => {
    const p = getById("AB1-11")!;
    const c = calculateOwnershipCosts(p);
    const m = maintenance(p);
    expect(c.applicable).toBe(true);
    expect(c.lines.find((l) => l.kind === "living")!.amount).toBeCloseTo(m.living);
    expect(c.lines.find((l) => l.kind === "summer")?.amount ?? 0).toBeCloseTo(m.summer);
  });
  it("plots have no fee while unbuilt", () => {
    expect(calculateOwnershipCosts(getById("C2-10")!).applicable).toBe(false);
  });
});

describe("executeTool", () => {
  it("never throws: bad input becomes an error result", () => {
    for (const [name, input] of [
      ["search_properties", { criteria: { priceMax: "lots" }, mode: "new", apply_to_current_view: false }],
      ["get_property", { id: "NOPE-1" }],
      ["get_property", "not an object"],
      ["compare_properties", { ids: ["I-01"] }],
      ["calculate_ownership_costs", {}],
      ["get_project_information", { topics: ["testimonials"] }],
      ["prepare_visit_request", { ids: ["I-01"], visit_type: "reserve-now" }],
      ["run_sql", { q: "select 1" }],
    ] as const) {
      const out = executeTool(name, input, ctx());
      expect(out.isError, name).toBe(true);
      expect(out.blocks).toHaveLength(0);
    }
  });
  it("search refines the current constraints and labels sample data", () => {
    const c = ctx({ criteria: { categories: ["plot"], views: ["golf"], priceMax: 150000 } });
    const out = executeTool("search_properties", { criteria: { landMin: 1000 }, mode: "refine", apply_to_current_view: false }, c);
    const r = out.result as { total_matches: number; data_status: string };
    expect(r.total_matches).toBe(3);
    expect(r.data_status).toBe(DATA_STATUS);
    expect(c.criteria).toEqual({ categories: ["plot"], views: ["golf"], priceMax: 150000, landMin: 1000 });
    expect(out.apply).toBeUndefined();
  });
  it("applies to the current view only on the matching page", () => {
    const args = { criteria: { categories: ["plot"], landMin: 1000 }, mode: "new", apply_to_current_view: true };
    expect(executeTool("search_properties", args, ctx({ page: "plots" })).apply?.page).toBe("plots");
    expect(executeTool("search_properties", args, ctx({ page: "home" })).apply).toBeUndefined();
  });
  it("shows at most three cards", () => {
    const out = executeTool("search_properties", { criteria: { categories: ["plot"] }, mode: "new", apply_to_current_view: false }, ctx());
    const block = out.blocks[0];
    expect(block.type === "results" && block.ids.length).toBe(3);
  });
  it("project information cites pages and excludes testimonials", () => {
    const out = executeTool("get_project_information", { topics: ["amenities", "golf"] }, ctx());
    const text = JSON.stringify(out.result).toLowerCase();
    expect(text).not.toContain("testimonial");
    const block = out.blocks[0];
    expect(block.type === "sources" && block.links.every((l) => l.page.startsWith("/"))).toBe(true);
  });
  it("visit requests are never sent or booked", () => {
    const out = executeTool("prepare_visit_request", { ids: ["AB2-07"], visit_type: "video" }, ctx());
    expect(out.result).toMatchObject({ sent: false, booked: false });
    const block = out.blocks[0];
    expect(block.type === "handoff" && block.summary).toContain("AB2-07");
    expect(block.type === "handoff" && block.summary).not.toMatch(/@|\+995/);
  });
  it("tool schemas are strict-compatible", () => {
    const walk = (s: Record<string, unknown>) => {
      if (s.type === "object") {
        expect(s.additionalProperties).toBe(false);
        for (const v of Object.values((s.properties ?? {}) as Record<string, Record<string, unknown>>)) walk(v);
      }
      if (s.type === "array") walk(s.items as Record<string, unknown>);
    };
    for (const t of TOOL_DEFINITIONS) walk(t.input_schema);
  });
});
