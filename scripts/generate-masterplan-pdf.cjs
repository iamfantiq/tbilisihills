// Renders the masterplan SVG from a running dev/prod server into a printable PDF used as
// the map fallback download. Usage: node scripts/generate-masterplan-pdf.cjs [baseUrl]
const { chromium } = require("playwright");
const path = require("path");

(async () => {
  const base = process.argv[2] || "http://localhost:3000";
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${base}/masterplan`, { waitUntil: "networkidle" });
  const svg = await page.$eval("main svg[viewBox='0 0 1200 800']", (el) => el.outerHTML);
  const fonts = await page.$$eval("link[rel=stylesheet]", (ls) => ls.map((l) => l.outerHTML).join(""));
  await page.setContent(`<!doctype html><html><head><base href="${base}/">${fonts}<style>
    @page { size: A4 landscape; margin: 14mm; }
    html, body { background: #fff !important; }
    body { font-family: "Plus Jakarta Sans Variable", sans-serif; color: #1A2B25; margin: 0; }
    header { display: flex; align-items: center; justify-content: space-between; gap: 10mm; margin-bottom: 2mm; }
    header p { margin: 0; }
    .logo { display: block; height: 13mm; width: auto; flex: none; }
    h1 { font-family: "Cormorant Garamond Variable", serif; font-weight: 500; font-size: 30px; margin: 0 0 4px; }
    p { margin: 0 0 10px; font-size: 11px; color: #545B57; }
    svg { display: block; width: auto; height: 154mm; max-width: 100%; margin: 0 auto; border: 1px solid #DDD7CA; border-radius: 8px; }
  </style></head><body>
  <header><div>
    <h1>Masterplan (Sectors C2, C, I)</h1>
    <p>Sample prototype data · status colours: green available, amber reserved, red sold · 10 km to Tbilisi center</p>
  </div><img class="logo" src="brand/horizontal-en.svg" alt="Tbilisi Hills"></header>
  ${svg}</body></html>`, { waitUntil: "networkidle" });
  const out = path.join(__dirname, "..", "public", "downloads", "tbilisi-hills-masterplan-sample.pdf");
  await page.pdf({ path: out, format: "A4", landscape: true, printBackground: true });
  await browser.close();
  console.log("Wrote", out);
})();
