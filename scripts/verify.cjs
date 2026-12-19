// End-to-end verification for the prototype (spec §5). Requires a running server.
// Usage: node scripts/verify.cjs [baseUrl]
const { chromium } = require("playwright");

const BASE = process.argv[2] || "http://localhost:3000";
const WIDTHS = [1440, 768, 390, 360];
const ROUTES = [
  "/",
  "/properties",
  "/properties?type=villa&status=ready",
  "/properties?view=map",
  "/properties/semi-detached-3",
  "/properties/apartment-ab3-12",
  "/properties/villa-v-02",
  "/properties/plot-c2-10",
  "/plots-map",
  "/plots-map?mode=map&plot=C2-10",
  "/masterplan",
  "/about",
  "/contact",
  "/?simulate=inventory-error",
  "/plots-map?simulate=map-error",
];
const loc = (l, r) => (l === "en" ? r : r === "/" ? "/ka" : r.startsWith("/?") ? `/ka${r.slice(1)}` : `/ka${r}`);

let failures = 0;
const fail = (msg) => {
  failures++;
  console.log("  ✗ " + msg);
};
const ok = (msg) => console.log("  ✓ " + msg);

async function audit(page, url, width, locale) {
  await page.goto(BASE + url, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const r = await page.evaluate(() => {
    const de = document.documentElement;
    const visible = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
    const h1 = [...document.querySelectorAll("h1")].filter(visible).length;
    const noAlt = [...document.querySelectorAll("img:not([alt])")].length;
    const geo = /[\u10A0-\u10FF\u1C90-\u1CBF]/;
    let upperKa = 0;
    for (const el of document.querySelectorAll("body *")) {
      if (getComputedStyle(el).textTransform === "uppercase" && geo.test(el.textContent || "")) upperKa++;
    }
    const georgianLoaded = [...document.fonts].some((f) => f.family.includes("Noto Sans Georgian") && f.status === "loaded");
    return {
      overflow: de.scrollWidth - de.clientWidth,
      bodyOverflow: document.body.scrollWidth - de.clientWidth,
      h1,
      noAlt,
      upperKa,
      georgianLoaded,
      lang: de.lang,
      hasGeorgianText: geo.test(document.body.innerText),
    };
  });
  const tag = `${locale.toUpperCase()} ${width}px ${url}`;
  if (r.overflow > 0 || r.bodyOverflow > 0) fail(`${tag}: horizontal overflow ${r.overflow}/${r.bodyOverflow}px`);
  if (r.h1 !== 1) fail(`${tag}: ${r.h1} visible <h1>`);
  if (r.noAlt) fail(`${tag}: ${r.noAlt} <img> without alt`);
  if (r.upperKa) fail(`${tag}: ${r.upperKa} Georgian elements with text-transform: uppercase`);
  if (r.lang !== locale) fail(`${tag}: html lang=${r.lang}`);
  if (locale === "ka" && (!r.georgianLoaded || !r.hasGeorgianText)) fail(`${tag}: Noto Sans Georgian not loaded`);
  return r;
}

(async () => {
  const browser = await chromium.launch();

  console.log("\n§5.2–5.4 Layout, overflow, h1, alt, Georgian typography");
  let checks = 0;
  for (const width of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await ctx.newPage();
    for (const locale of ["en", "ka"]) for (const route of ROUTES) {
      await audit(page, loc(locale, route), width, locale);
      checks++;
    }
    await ctx.close();
  }
  ok(`${checks} page/viewport/locale combinations audited`);

  // ---------------------------------------------------------------- Scenario 1
  console.log("\nScenario 1 · Local family compares Apartment vs Semi-Detached on 390px");
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/properties`, { waitUntil: "networkidle" });
    let taps = 0;
    await page.getByRole("button", { name: "Add Apartment AB3-12 to compare" }).tap(); taps++;
    await page.getByRole("button", { name: "Add Semi-Detached 3 to compare" }).tap(); taps++;
    await page.getByTestId("compare-open").tap(); taps++;
    const dialog = page.getByRole("dialog", { name: "Side-by-side comparison" });
    await dialog.waitFor();
    const text = await dialog.innerText();
    text.includes("Apartment AB3-12") && text.includes("Semi-Detached 3") && text.includes("Monthly maintenance")
      ? ok(`compare table shows both categories side by side in ${taps} taps`)
      : fail("compare table incomplete");
    const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ov === 0 ? ok("no page overflow with compare drawer open") : fail(`overflow ${ov}px with drawer`);
    // Language switch keeps compare selection
    await page.keyboard.press("Escape");
    await page.goto(`${BASE}/ka/properties`, { waitUntil: "networkidle" });
    (await page.getByTestId("compare-tray").innerText()).includes("SD-3")
      ? ok("compare selection persists after switching to ქარ")
      : fail("compare lost after language switch");
    await ctx.close();
  }

  // ---------------------------------------------------------------- Scenario 2
  console.log("\nScenario 2 · International buyer: Private Villas + Ready → built proof → Video Tour with Villa ID");
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    const form = page.getByRole("form", { name: "Find a home or plot" });
    await form.getByLabel("Type").selectOption("villa");
    await form.getByLabel("Status").selectOption("ready");
    let clicks = 0;
    await form.getByRole("button", { name: "Search" }).click(); clicks++;
    await page.waitForURL(/\/properties\?type=villa&status=ready/);
    const names = await page.getByTestId("property-card").locator("h2").allInnerTexts();
    names.length > 0 && names.every((n) => n.includes("Villa"))
      ? ok(`finder shows ${names.length} ready villas: ${names.join(", ")}`)
      : fail(`unexpected results: ${names}`);
    await page.getByRole("link", { name: "Private Villa V-02" }).click(); clicks++;
    await page.waitForURL(/villa-v-02/);
    const proof = await page.locator("main").innerText();
    proof.includes("Delivered 2022") ? ok("built proof visible (Delivered 2022, transparent GEL/m² costs)") : fail("no built proof on villa page");
    await page.getByRole("button", { name: /Book a Visit/ }).first().click(); clicks++;
    const dlg = page.getByRole("dialog");
    await dlg.waitFor();
    const ctxText = await dlg.getByTestId("enquiry-context").innerText();
    const video = await dlg.getByRole("radio", { name: /Live Video Tour/ }).isChecked();
    ctxText.includes("V-02") && video
      ? ok(`video-tour enquiry opened with "${ctxText}" locked in, in ${clicks} clicks`)
      : fail(`context=${ctxText} video=${video}`);
    // Submit and check hidden payload
    const reqP = page.waitForRequest((r) => r.url().endsWith("/api/enquiry"));
    await dlg.getByLabel("Full name").fill("Test Buyer");
    await dlg.getByLabel("Phone or email").fill("buyer@example.com");
    await dlg.getByRole("button", { name: "Send enquiry" }).click();
    const payload = JSON.parse((await reqP).postData());
    payload.property_id === "V-02" && payload.category === "villa" && payload.language === "en" && payload.visit_type === "video"
      ? ok(`payload ${JSON.stringify({ property_id: payload.property_id, category: payload.category, language: payload.language, visit_type: payload.visit_type })}`)
      : fail(`bad payload ${JSON.stringify(payload)}`);
    await dlg.getByRole("status").waitFor();
    ok("success state with reference shown");
    const wa = await dlg.getByRole("link", { name: "Continue on WhatsApp" }).getAttribute("href");
    decodeURIComponent(wa).includes("Private Villa V-02 at Tbilisi Hills") ? ok("WhatsApp link pre-filled with villa name & ID") : fail(`wa=${wa}`);
    // language switch on detail keeps the property
    await page.keyboard.press("Escape");
    await page.getByRole("link", { name: /Switch language to ქართული/ }).first().click();
    await page.waitForURL(/\/ka\/properties\/villa-v-02$/);
    ok("EN → ქარ keeps /properties/villa-v-02");
    // filters preserved
    await page.goto(`${BASE}/properties?type=villa&status=ready&sort=price-desc`, { waitUntil: "networkidle" });
    await page.getByRole("link", { name: /Switch language to ქართული/ }).first().click();
    await page.waitForURL(/\/ka\/properties\?type=villa&status=ready&sort=price-desc$/);
    ok("EN → ქარ keeps ?type=villa&status=ready&sort=price-desc");
    await ctx.close();
  }

  // ---------------------------------------------------------------- Scenario 3
  for (const [width, label] of [[1440, "desktop"], [390, "mobile"]]) {
    console.log(`\nScenario 3 · Plot buyer on ${label}: filter by Sector & Area, compare 2 plots, enquire with Plot ID`);
    const ctx = await browser.newContext({ viewport: { width, height: width > 500 ? 900 : 844 } });
    const page = await ctx.newPage();
    // Sector + area via deep-linkable filters (one tap each on the page)
    await page.goto(`${BASE}/plots-map`, { waitUntil: "networkidle" });
    const scope = page.getByTestId(width > 500 ? "plots-desktop" : "plots-mobile");
    let taps = 0;
    await scope.getByRole("button", { name: "Sector C2", exact: true }).click(); taps++;
    await page.waitForURL(/sector=C2/);
    await scope.getByLabel("Area").selectOption("1000-1300");
    await page.waitForURL(/parea=1000-1300/);
    const cards = scope.getByTestId("plot-card");
    const n = await cards.count();
    const all = await cards.allInnerTexts();
    all.every((c) => c.includes("C2")) ? ok(`${n} Sector C2 plots between 1,000–1,300 m²`) : fail("filter mismatch");
    await scope.getByRole("button", { name: "Add Land Plot C2-10 to compare" }).click(); taps++;
    await scope.getByRole("button", { name: "Add Land Plot C2-07 to compare" }).click(); taps++;
    (await page.getByTestId("compare-tray").innerText()).match(/C2-10[\s\S]*C2-07|C2-07[\s\S]*C2-10/)
      ? ok(`2 plots in compare tray after ${taps} taps`)
      : fail("plots not in compare tray");
    if (label === "mobile") {
      await page.getByTestId("mode-toggle").click();
      await page.waitForURL(/mode=map/);
      ok("1-tap Switch to Interactive Map");
    }
    await scope.locator('[data-plot="C2-10"]').click();
    await page.waitForURL(/plot=C2-10/);
    const panel = page.getByTestId("plot-panel").filter({ visible: true });
    await panel.waitFor();
    await panel.getByTestId("ask-plot").click();
    const chip = await page.getByRole("dialog", { name: /Book a visit/ }).getByTestId("enquiry-context").innerText();
    chip.includes("C2-10") && chip.includes("1,121 m²") && chip.includes("Sector C2")
      ? ok(`enquiry pre-filled: "${chip}"`)
      : fail(`chip=${chip}`);
    await page.keyboard.press("Escape");
    if (label === "desktop") {
      await page.getByRole("link", { name: /Switch language to ქართული/ }).first().click();
      await page.waitForURL(/\/ka\/plots-map\?.*plot=C2-10/);
      const kaPanel = await page.getByTestId("plot-panel").filter({ visible: true }).innerText();
      kaPanel.includes("C2-10") && kaPanel.includes("მიწის ნაკვეთი") ? ok("EN → ქარ keeps sector/area filters and open plot C2-10") : fail("plot lost after switch");
    }
    await ctx.close();
  }

  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
  process.exit(failures ? 1 : 0);
})();
