# Tbilisi Hills — Residential Website Prototype

A responsive, bilingual (**EN** / **KA ქარ**) prototype for Tbilisi Hills, built from
`CLAUDE_CODE_SPEC.md` (50-site UX benchmark + live site audit). Homes come first: there is no
gateway splash. Golf Club and Restaurant live in the utility bar and the Lifestyle section.

> All listings, prices, availability, delivery years and testimonials are **sample prototype data**
> and are labelled that way in the UI. The structures (AB1–AB5, Semi-Detached 3 at $340,000,
> 2.20 + 1.10 ₾/m² maintenance, Sectors C2 / C / I, plot C2-10 at 1,121 m²) follow the audit.

## Stack

- **Next.js 16 (App Router)**, TypeScript, **Tailwind CSS v4**. Cache Components and Partial Prefetching are on, and every page is prerendered.
- Fonts are self-hosted through Fontsource, so nothing loads from Google Fonts: Plus Jakarta Sans + **Noto Sans Georgian** (UI), Cormorant Garamond + **Noto Serif Georgian** (display).
- No UI library and no runtime image service. Photos are real Tbilisi Hills photography, pre-resized to WebP in `public/images` (full size + small variant for `srcSet`); dimensions and EN/KA alt text live in `lib/images.ts`.

## Routes

| EN | KA | What it is |
|---|---|---|
| `/` | `/ka` | Hero + inline finder, category cards, masterplan teaser, built proof, lifestyle, stories, enquiry |
| `/properties` | `/ka/properties` | Unified finder for all 4 categories: filters in the URL, grid/map view, compare (up to 3) |
| `/properties/[slug]` | `/ka/properties/[slug]` | 65/35 detail: gallery / floor plans / 360 tabs, room dimensions, costs, mini-map, sticky enquiry |
| `/plots-map` | `/ka/plots-map` | Interactive SVG masterplan (70/30) + filtered plot list, slide-over plot card. List-first on mobile |
| `/masterplan` | `/ka/masterplan` | Masterplan & Life (anchors `#golf`, `#dining`, `#nature`) |
| `/about` | `/ka/about` | Built & Trust: delivery timeline, how the estate is run, how buying works |
| `/contact` | `/ka/contact` | Phone, WhatsApp, directions, 4-field enquiry |
| `POST /api/enquiry` | | Validates the 4 fields + hidden `{ property_id, category, language, visit_type }`. Stub for the CRM |

Example slugs: `semi-detached-3`, `apartment-ab3-12`, `villa-v-02`, `plot-c2-10`.

### Demo switches
- `/?simulate=inventory-error` shows the category cards from cached starting prices, plus a "Request Current Availability Sheet" button.
- `/plots-map?simulate=map-error` shows the map fallback: the plot list stays usable and the PDF masterplan can be downloaded.

## Language switching keeps your place

EN is served without a prefix and KA under `/ka`. `proxy.ts` rewrites un-prefixed paths to the internal `app/[locale]` tree.
All state that matters lives in the URL: the path holds the property, and the query string holds filters, view, and the selected plot (`?plot=C2-10`).
The compare tray is stored in `localStorage`. Switching EN ↔ ქარ only swaps the prefix (`lib/i18n.ts → switchLocaleHref`), so the route, the property or plot, and every filter stay the same.

## Design system (Georgian Limestone & Ridge Editorial)

Tokens are in `app/globals.css` (`@theme`):
- canvas `#F6F4EF`
- pine ink `#1A2B25`
- body ink `#1E2220`
- brass `#A88648`, with hover `#8E6E35`
- status colours: Available `#2D6A4F`, Reserved `#B7791F`, Sold `#7A2E2E`

- **Contrast:** white text on `#A88648` is only 3.4:1. So the brass CTA uses dark ink (5.2:1), and its `#8E6E35` hover uses white (4.7:1). Small brass text uses `#7A5D2B`.
- **No Mtavruli:** `:lang(ka) * { text-transform: none !important }`. The `.eyebrow` label is uppercase only under `:lang(en)`.
- **Spacing and motion:** 8px grid, 200–300 ms ease-out, and `prefers-reduced-motion` is respected.

## Scripts

```bash
npm run dev                                   # http://localhost:3000
npm run build && npm start
node scripts/verify.cjs http://localhost:3000 # spec §5 checks (needs a running server)
node scripts/generate-art.mjs                 # regenerate placeholder scenes
node scripts/generate-masterplan-pdf.cjs      # regenerate public/downloads/*.pdf (needs a running server)
```

`scripts/verify.cjs` uses the Playwright/Chromium already installed on the machine. It checks:
- **Layout:** 0 px horizontal overflow, exactly one visible `<h1>`, an `alt` on every `<img>`, the correct `html[lang]`, Noto Sans Georgian loaded, and no uppercase Georgian. It runs on 15 URLs (including fallbacks) × 1440 / 768 / 390 / 360 px × EN / KA.
- **The three buyer scenarios** end to end, plus language-switch persistence.

## Assumptions to confirm with sales
- **Maintenance:** 2.20 ₾/m² applies to living area year-round. 1.10 ₾/m² is the summer landscape rate, applied to land (terrace for apartments). Unbuilt plots pay nothing.
- **Georgian term:** "Semi-Detached" is translated as **დუპლექს სახლი**.
- **Placeholders:** the 360° tour (a wide ridge photo stands in) and floor plans are illustrative; property photos show the development, not necessarily the exact unit.
