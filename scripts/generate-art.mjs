// Generates lightweight, illustrative SVG scenes used as placeholder photography for
// the prototype (public/images/*.svg). Run: node scripts/generate-art.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "images");
mkdirSync(OUT, { recursive: true });

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const r1 = (n) => Math.round(n * 10) / 10;

const PALETTES = {
  dawn: { sky: ["#BFCFD6", "#E9E3D6", "#F4DDBE"], sun: "#F6C978", sunY: 0.5 },
  day: { sky: ["#A9C2CF", "#DCE5E6", "#F1EEE6"], sun: "#FBEBC4", sunY: 0.22 },
  dusk: { sky: ["#56657A", "#B98C83", "#EDB989"], sun: "#F4A86A", sunY: 0.55 },
};
const RIDGES = ["#B7C1BC", "#94A69C", "#738C7B", "#557060", "#3B5546"];

function defs(id, pal, extra = "") {
  return `<defs>
<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${pal.sky[0]}"/><stop offset=".6" stop-color="${pal.sky[1]}"/><stop offset="1" stop-color="${pal.sky[2]}"/></linearGradient>
<radialGradient id="${id}g"><stop offset="0" stop-color="${pal.sun}" stop-opacity=".9"/><stop offset="1" stop-color="${pal.sun}" stop-opacity="0"/></radialGradient>
<linearGradient id="${id}grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9B57E"/><stop offset="1" stop-color="#9C8A57"/></linearGradient>
<linearGradient id="${id}glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5B6F6A"/><stop offset=".55" stop-color="#2F3E3A"/><stop offset="1" stop-color="#46595A"/></linearGradient>
<linearGradient id="${id}pool" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9CC7CF"/><stop offset="1" stop-color="#5E9AA6"/></linearGradient>
${extra}
</defs>`;
}

function ridge(W, H, yBase, amp, seed, color, opacity = 1) {
  const rand = rng(seed);
  const n = 14;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const x = (W / n) * i;
    const y = yBase + Math.sin(i * 0.9 + seed) * amp * 0.6 + (rand() - 0.5) * amp;
    pts.push([x, y]);
  }
  let d = `M0 ${H} L0 ${r1(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    d += ` Q${r1(x0 + (x1 - x0) / 2)} ${r1(y0)} ${r1(x1)} ${r1(y1)}`;
  }
  d += ` L${W} ${H} Z`;
  return `<path d="${d}" fill="${color}" opacity="${opacity}"/>`;
}

function monastery(x, y, s, color = "#3E4A44") {
  // Georgian cross-dome church silhouette with bell tower
  return `<g fill="${color}">
<rect x="${r1(x - 30 * s)}" y="${r1(y - 22 * s)}" width="${r1(60 * s)}" height="${r1(22 * s)}"/>
<polygon points="${r1(x - 33 * s)},${r1(y - 22 * s)} ${r1(x)},${r1(y - 34 * s)} ${r1(x + 33 * s)},${r1(y - 22 * s)}"/>
<rect x="${r1(x - 8 * s)}" y="${r1(y - 46 * s)}" width="${r1(16 * s)}" height="${r1(16 * s)}"/>
<polygon points="${r1(x - 10 * s)},${r1(y - 46 * s)} ${r1(x)},${r1(y - 62 * s)} ${r1(x + 10 * s)},${r1(y - 46 * s)}"/>
<rect x="${r1(x - 0.8 * s)}" y="${r1(y - 70 * s)}" width="${r1(1.6 * s)}" height="${r1(9 * s)}"/>
<rect x="${r1(x - 3 * s)}" y="${r1(y - 67 * s)}" width="${r1(6 * s)}" height="${r1(1.4 * s)}"/>
<rect x="${r1(x + 38 * s)}" y="${r1(y - 34 * s)}" width="${r1(10 * s)}" height="${r1(34 * s)}"/>
<polygon points="${r1(x + 37 * s)},${r1(y - 34 * s)} ${r1(x + 43 * s)},${r1(y - 42 * s)} ${r1(x + 49 * s)},${r1(y - 34 * s)}"/>
</g>`;
}

function trees(seed, x0, x1, y, count, h, color = "#2F4A3B") {
  const rand = rng(seed);
  let out = "";
  for (let i = 0; i < count; i++) {
    const x = x0 + rand() * (x1 - x0);
    const th = h * (0.7 + rand() * 0.6);
    const w = th * (0.22 + rand() * 0.12);
    out += `<path d="M${r1(x)} ${r1(y - th)} C${r1(x + w)} ${r1(y - th * 0.55)} ${r1(x + w * 0.9)} ${r1(y)} ${r1(x)} ${r1(y)} C${r1(x - w * 0.9)} ${r1(y)} ${r1(x - w)} ${r1(y - th * 0.55)} ${r1(x)} ${r1(y - th)}Z" fill="${color}"/>`;
  }
  return out;
}

function windows(x, y, w, h, cols, rows, color = "#2C3A35", op = 0.85) {
  let out = "";
  const gx = w / cols;
  const gy = h / rows;
  for (let c = 0; c < cols; c++)
    for (let r = 0; r < rows; r++)
      out += `<rect x="${r1(x + c * gx + gx * 0.18)}" y="${r1(y + r * gy + gy * 0.22)}" width="${r1(gx * 0.64)}" height="${r1(gy * 0.56)}" fill="${color}" opacity="${op}"/>`;
  return out;
}

function apartmentBlock(x, base, w, floors, fh, tone = "#E9E2D4") {
  const h = floors * fh;
  const y = base - h;
  let out = `<rect x="${x}" y="${r1(y)}" width="${w}" height="${r1(h)}" fill="${tone}"/>`;
  out += `<rect x="${x - 4}" y="${r1(y - 6)}" width="${w + 8}" height="6" fill="#C9BFAC"/>`;
  out += windows(x + 6, y + 6, w - 12, h - 10, Math.max(3, Math.round(w / 34)), floors);
  for (let f = 1; f < floors; f++)
    out += `<rect x="${x - 3}" y="${r1(y + f * fh - 3)}" width="${w + 6}" height="4" fill="#CFC5B2"/>`;
  out += `<rect x="${x}" y="${r1(y)}" width="${r1(w * 0.08)}" height="${r1(h)}" fill="#000" opacity=".06"/>`;
  return out;
}

function semiPair(cx, base, s) {
  const unit = (dir) => {
    const w = 170 * s;
    const h = 150 * s;
    const x = dir < 0 ? cx - w : cx;
    const y = base - h;
    const roofHigh = dir < 0 ? `${r1(x)},${r1(y - 30 * s)} ${r1(x + w)},${r1(y)}` : `${r1(x)},${r1(y)} ${r1(x + w)},${r1(y - 30 * s)}`;
    return `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="#EDE6D8"/>
<polygon points="${r1(x - 6 * s)},${r1(y + 2)} ${roofHigh} ${r1(x + w + 6 * s)},${r1(y + 2)}" fill="#3C4743"/>
<rect x="${r1(x)}" y="${r1(base - 46 * s)}" width="${r1(w)}" height="${r1(46 * s)}" fill="#D6CBB5"/>
<rect x="${r1(x + (dir < 0 ? 18 : 70) * s)}" y="${r1(y + 22 * s)}" width="${r1(82 * s)}" height="${r1(58 * s)}" fill="url(#aglass)"/>
<rect x="${r1(x + (dir < 0 ? 18 : 70) * s)}" y="${r1(base - 88 * s)}" width="${r1(82 * s)}" height="${r1(84 * s)}" fill="url(#aglass)"/>
<g fill="#A88648">${Array.from({ length: 7 }, (_, i) => `<rect x="${r1(x + (dir < 0 ? 118 : 10) * s + i * 6 * s)}" y="${r1(y + 18 * s)}" width="${r1(3 * s)}" height="${r1(70 * s)}"/>`).join("")}</g>`;
  };
  return unit(-1) + unit(1) + `<rect x="${r1(cx - 2)}" y="${r1(base - 160 * s)}" width="4" height="${r1(160 * s)}" fill="#C9BFAC"/>`;
}

function villa(x, base, s, pool = true) {
  const g = `<rect x="${r1(x)}" y="${r1(base - 70 * s)}" width="${r1(300 * s)}" height="${r1(70 * s)}" fill="url(#aglass)"/>
<rect x="${r1(x + 30 * s)}" y="${r1(base - 70 * s)}" width="${r1(3 * s)}" height="${r1(70 * s)}" fill="#D8CFBD"/>
<rect x="${r1(x + 150 * s)}" y="${r1(base - 70 * s)}" width="${r1(3 * s)}" height="${r1(70 * s)}" fill="#D8CFBD"/>
<rect x="${r1(x - 40 * s)}" y="${r1(base - 128 * s)}" width="${r1(250 * s)}" height="${r1(58 * s)}" fill="#F2EDE3"/>
<rect x="${r1(x - 20 * s)}" y="${r1(base - 116 * s)}" width="${r1(150 * s)}" height="${r1(30 * s)}" fill="url(#aglass)" opacity=".9"/>
<rect x="${r1(x - 44 * s)}" y="${r1(base - 132 * s)}" width="${r1(258 * s)}" height="${r1(6 * s)}" fill="#D2C8B5"/>
<rect x="${r1(x + 230 * s)}" y="${r1(base - 104 * s)}" width="${r1(110 * s)}" height="${r1(34 * s)}" fill="#CDBE9F"/>
<rect x="${r1(x + 226 * s)}" y="${r1(base - 108 * s)}" width="${r1(118 * s)}" height="${r1(5 * s)}" fill="#3C4743"/>`;
  const p = pool
    ? `<polygon points="${r1(x - 60 * s)},${r1(base + 16 * s)} ${r1(x + 320 * s)},${r1(base + 16 * s)} ${r1(x + 360 * s)},${r1(base + 60 * s)} ${r1(x - 90 * s)},${r1(base + 60 * s)}" fill="url(#apool)"/>
<polygon points="${r1(x - 60 * s)},${r1(base + 16 * s)} ${r1(x + 320 * s)},${r1(base + 16 * s)} ${r1(x + 322 * s)},${r1(base + 19 * s)} ${r1(x - 62 * s)},${r1(base + 19 * s)}" fill="#fff" opacity=".6"/>`
    : "";
  return g + p;
}

function svg(W, H, body, label) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label}">${body}</svg>\n`;
}

function landscape(W, H, pal, seed, { monasteryAt = null, horizon = 0.5 } = {}) {
  const hy = H * horizon;
  let b = `<rect width="${W}" height="${H}" fill="url(#as)"/>`;
  b += `<circle cx="${W * 0.72}" cy="${H * pal.sunY}" r="${H * 0.35}" fill="url(#ag)"/>`;
  b += `<circle cx="${W * 0.72}" cy="${H * pal.sunY}" r="${H * 0.045}" fill="${pal.sun}"/>`;
  b += ridge(W, H, hy - H * 0.06, H * 0.05, seed + 1, RIDGES[0]);
  if (monasteryAt) b += monastery(W * monasteryAt[0], hy - H * monasteryAt[1], (H / 900) * monasteryAt[2], "#5F6E66");
  b += ridge(W, H, hy, H * 0.05, seed + 2, RIDGES[1]);
  b += ridge(W, H, hy + H * 0.07, H * 0.05, seed + 3, RIDGES[2]);
  return b;
}

const files = {};

// HERO (16:9)
{
  const W = 1600, H = 900;
  let b = defs("a", PALETTES.dawn);
  b += landscape(W, H, PALETTES.dawn, 3, { monasteryAt: [0.82, 0.075, 0.9], horizon: 0.46 });
  b += trees(11, 0, W, H * 0.58, 40, 34, "#4C6656");
  b += ridge(W, H, H * 0.62, H * 0.03, 7, "#7E9A6E");
  b += `<path d="M-50 ${H * 0.8} C ${W * 0.25} ${H * 0.66}, ${W * 0.5} ${H * 0.74}, ${W + 50} ${H * 0.66} L ${W + 50} ${H * 0.76} C ${W * 0.55} ${H * 0.84}, ${W * 0.3} ${H * 0.76}, -50 ${H * 0.9}Z" fill="#9DB883"/>`;
  b += `<ellipse cx="${W * 0.62}" cy="${H * 0.73}" rx="60" ry="14" fill="#AFC98F"/><rect x="${W * 0.62}" y="${H * 0.66}" width="2" height="48" fill="#3C4743"/><polygon points="${W * 0.62 + 2},${H * 0.66} ${W * 0.62 + 28},${H * 0.67} ${W * 0.62 + 2},${H * 0.685}" fill="#A88648"/>`;
  b += villa(W * 0.12, H * 0.66, 0.9, false) + villa(W * 0.4, H * 0.63, 0.6, false);
  b += apartmentBlock(W * 0.78, H * 0.62, 90, 5, 24) + apartmentBlock(W * 0.85, H * 0.625, 80, 4, 24);
  b += `<rect y="${H * 0.82}" width="${W}" height="${H * 0.18}" fill="url(#agrass)"/>`;
  b += trees(5, 0, W, H * 0.98, 18, 120, "#2F4A3B");
  files["hero.svg"] = svg(W, H, b, "Tbilisi Hills ridge at dawn");
}

const W = 1600, H = 1000;

// APARTMENTS
[["dawn", 21], ["day", 22], ["dusk", 23]].forEach(([p, seed], i) => {
  const pal = PALETTES[p];
  let b = defs("a", pal);
  b += landscape(W, H, pal, seed, { monasteryAt: i === 1 ? [0.2, 0.06, 0.8] : null, horizon: 0.48 });
  b += ridge(W, H, H * 0.62, H * 0.02, seed + 9, "#839D78");
  b += apartmentBlock(180, H * 0.8, 300, 6, 52, "#ECE5D7");
  b += apartmentBlock(560, H * 0.78, 260, 5, 52, "#E4DCCB");
  b += apartmentBlock(900, H * 0.8, 340, 6, 52, "#EFE9DD");
  b += apartmentBlock(1300, H * 0.79, 220, 4, 52, "#E6DECF");
  b += `<rect y="${H * 0.8}" width="${W}" height="${H * 0.2}" fill="url(#agrass)"/>`;
  b += `<path d="M${W * 0.45} ${H} C ${W * 0.5} ${H * 0.9}, ${W * 0.55} ${H * 0.85}, ${W * 0.6} ${H * 0.8} L ${W * 0.64} ${H * 0.8} C ${W * 0.62} ${H * 0.86}, ${W * 0.6} ${H * 0.92}, ${W * 0.62} ${H}Z" fill="#E2D8C3"/>`;
  b += trees(seed, 0, W, H * 0.86, 12, 170, i === 2 ? "#26392F" : "#2F4A3B");
  files[`apartment-${i + 1}.svg`] = svg(W, H, b, "Apartment buildings");
});

// SEMI-DETACHED
[["day", 31], ["dawn", 32], ["dusk", 33]].forEach(([p, seed], i) => {
  const pal = PALETTES[p];
  let b = defs("a", pal);
  b += landscape(W, H, pal, seed, { monasteryAt: i === 0 ? [0.85, 0.06, 0.8] : null, horizon: 0.46 });
  b += trees(seed + 2, 0, W, H * 0.6, 30, 50, "#4C6656");
  b += semiPair(W * 0.5, H * 0.8, 2.1);
  b += `<rect y="${H * 0.8}" width="${W}" height="${H * 0.2}" fill="#8FAE76"/>`;
  b += `<rect y="${H * 0.8}" width="${W}" height="${H * 0.03}" fill="#6E8F5E"/>`;
  b += `<polygon points="${W * 0.46},${H * 0.8} ${W * 0.54},${H * 0.8} ${W * 0.6},${H} ${W * 0.4},${H}" fill="#E2D8C3"/>`;
  b += trees(seed, 0, W * 0.15, H * 0.86, 4, 220) + trees(seed + 1, W * 0.85, W, H * 0.86, 4, 220);
  files[`semi-${i + 1}.svg`] = svg(W, H, b, "Semi-detached houses");
});

// VILLAS
[["dusk", 41], ["day", 42], ["dawn", 43]].forEach(([p, seed], i) => {
  const pal = PALETTES[p];
  let b = defs("a", pal);
  b += landscape(W, H, pal, seed, { monasteryAt: i === 2 ? [0.15, 0.06, 0.8] : null, horizon: 0.44 });
  b += ridge(W, H, H * 0.6, H * 0.02, seed + 9, "#839D78");
  b += villa(W * 0.3, H * 0.72, 2.2, true);
  b += `<rect y="${H * 0.9}" width="${W}" height="${H * 0.1}" fill="#8FAE76"/>`;
  b += trees(seed, 0, W * 0.2, H * 0.92, 5, 260) + trees(seed + 3, W * 0.86, W, H * 0.92, 3, 260);
  files[`villa-${i + 1}.svg`] = svg(W, H, b, "Private villa with pool");
});

// PLOTS
[["day", 51], ["dawn", 52], ["dusk", 53]].forEach(([p, seed], i) => {
  const pal = PALETTES[p];
  let b = defs("a", pal);
  b += landscape(W, H, pal, seed, { monasteryAt: [0.25 + i * 0.25, 0.06, 0.9], horizon: 0.42 });
  b += villa(W * 0.62, H * 0.56, 0.45, false);
  b += ridge(W, H, H * 0.58, H * 0.03, seed + 9, "#B3A570");
  b += `<rect y="${H * 0.62}" width="${W}" height="${H * 0.38}" fill="url(#agrass)"/>`;
  const poly = [[W * 0.22, H * 0.66], [W * 0.78, H * 0.64], [W * 0.95, H * 0.94], [W * 0.05, H * 0.96]];
  b += `<polygon points="${poly.map((q) => q.map(r1).join(",")).join(" ")}" fill="#D3C28E" opacity=".55" stroke="#FFFFFF" stroke-width="4" stroke-dasharray="18 12"/>`;
  poly.forEach(([x, y]) => {
    b += `<rect x="${r1(x - 3)}" y="${r1(y - 70)}" width="6" height="70" fill="#3C4743"/><polygon points="${r1(x + 3)},${r1(y - 70)} ${r1(x + 40)},${r1(y - 60)} ${r1(x + 3)},${r1(y - 50)}" fill="#A88648"/>`;
  });
  b += trees(seed, 0, W, H * 0.63, 14, 70, "#4C6656");
  files[`plot-${i + 1}.svg`] = svg(W, H, b, "Build-ready land plot with survey stakes");
});

// GOLF
{
  const pal = PALETTES.day;
  let b = defs("a", pal);
  b += landscape(W, H, pal, 61, { monasteryAt: [0.8, 0.06, 1], horizon: 0.44 });
  b += trees(62, 0, W, H * 0.58, 40, 50, "#4C6656");
  b += `<rect y="${H * 0.56}" width="${W}" height="${H * 0.44}" fill="#7E9E66"/>`;
  b += `<path d="M-40 ${H} C ${W * 0.2} ${H * 0.8}, ${W * 0.35} ${H * 0.66}, ${W * 0.62} ${H * 0.62} C ${W * 0.8} ${H * 0.6}, ${W * 0.9} ${H * 0.64}, ${W + 40} ${H * 0.62} L ${W + 40} ${H * 0.72} C ${W * 0.8} ${H * 0.74}, ${W * 0.6} ${H * 0.72}, ${W * 0.45} ${H * 0.82} C ${W * 0.35} ${H * 0.9}, ${W * 0.3} ${H}, ${W * 0.3} ${H}Z" fill="#A6C48A"/>`;
  b += `<ellipse cx="${W * 0.66}" cy="${H * 0.67}" rx="120" ry="26" fill="#B9D59C"/>`;
  b += `<ellipse cx="${W * 0.5}" cy="${H * 0.76}" rx="90" ry="22" fill="#EADDB6"/>`;
  b += `<rect x="${W * 0.66}" y="${H * 0.56}" width="4" height="${H * 0.11}" fill="#3C4743"/><polygon points="${W * 0.66 + 4},${H * 0.56} ${W * 0.66 + 60},${H * 0.575} ${W * 0.66 + 4},${H * 0.59}" fill="#A88648"/>`;
  b += trees(63, 0, W * 0.18, H * 0.95, 4, 300) + trees(64, W * 0.9, W, H * 0.95, 2, 300);
  files["golf-1.svg"] = svg(W, H, b, "Golf fairway with flag");
}

// DINING
{
  const pal = PALETTES.dusk;
  let b = defs("a", pal);
  b += landscape(W, H, pal, 71, { horizon: 0.5 });
  b += ridge(W, H, H * 0.6, H * 0.03, 72, "#3F5548");
  b += `<rect y="${H * 0.7}" width="${W}" height="${H * 0.3}" fill="#8C7357"/>`;
  b += `<rect y="${H * 0.7}" width="${W}" height="10" fill="#6E5A44"/>`;
  for (let i = 0; i < 9; i++) b += `<rect x="${i * 200 - 20}" y="0" width="22" height="${H * 0.72}" fill="#2B2620" opacity="${i % 4 === 0 ? 1 : 0}"/>`;
  b += `<rect x="0" y="40" width="${W}" height="26" fill="#2B2620"/>`;
  for (let i = 0; i < 16; i++) b += `<rect x="${i * 100}" y="66" width="10" height="20" fill="#2B2620"/>`;
  b += `<path d="M0 140 Q ${W / 4} 220 ${W / 2} 140 T ${W} 140" stroke="#2B2620" stroke-width="2" fill="none"/>`;
  for (let i = 0; i < 24; i++) {
    const x = (W / 24) * i + 30;
    const y = 140 + Math.sin((x / W) * Math.PI * 2) * 40 + 30;
    b += `<circle cx="${r1(x)}" cy="${r1(y)}" r="7" fill="#FFD58A"/><circle cx="${r1(x)}" cy="${r1(y)}" r="22" fill="#FFD58A" opacity=".18"/>`;
  }
  [[0.25, 0.8], [0.55, 0.84], [0.82, 0.79]].forEach(([fx, fy]) => {
    const x = W * fx, y = H * fy;
    b += `<ellipse cx="${x}" cy="${y}" rx="120" ry="24" fill="#F2EDE3"/><rect x="${x - 6}" y="${y}" width="12" height="90" fill="#2B2620"/><circle cx="${x - 30}" cy="${y - 14}" r="8" fill="#FFD58A"/>`;
    b += `<rect x="${x - 190}" y="${y - 50}" width="50" height="120" rx="8" fill="#3A3129"/><rect x="${x + 140}" y="${y - 50}" width="50" height="120" rx="8" fill="#3A3129"/>`;
  });
  files["dining-1.svg"] = svg(W, H, b, "Restaurant terrace at sunset");
}

// NATURE
{
  const pal = PALETTES.dawn;
  let b = defs("a", pal);
  b += `<rect width="${W}" height="${H}" fill="url(#as)"/><circle cx="${W * 0.3}" cy="${H * 0.35}" r="${H * 0.3}" fill="url(#ag)"/>`;
  b += ridge(W, H, H * 0.45, H * 0.05, 81, RIDGES[0]);
  b += `<path d="M${W * 0.4} ${H} C ${W * 0.5} ${H * 0.55}, ${W * 0.6} ${H * 0.36}, ${W * 0.68} ${H * 0.34} C ${W * 0.78} ${H * 0.36}, ${W * 0.9} ${H * 0.55}, ${W} ${H * 0.62} L ${W} ${H}Z" fill="${RIDGES[2]}"/>`;
  b += monastery(W * 0.68, H * 0.345, 2.1, "#E9E2D4");
  b += `<g opacity=".25">${monastery(W * 0.68, H * 0.345, 2.1, "#3E4A44")}</g>`;
  b += trees(82, W * 0.45, W, H * 0.6, 40, 90, "#3B5546");
  b += ridge(W, H, H * 0.7, H * 0.04, 83, RIDGES[3]);
  b += trees(84, 0, W, H * 0.8, 50, 130, "#2F4A3B");
  b += `<path d="M${W * 0.2} ${H} C ${W * 0.3} ${H * 0.9}, ${W * 0.36} ${H * 0.84}, ${W * 0.48} ${H * 0.8} L ${W * 0.5} ${H * 0.81} C ${W * 0.42} ${H * 0.86}, ${W * 0.38} ${H * 0.92}, ${W * 0.34} ${H}Z" fill="#D8C9A6"/>`;
  b += `<rect y="${H * 0.92}" width="${W}" height="${H * 0.08}" fill="url(#agrass)"/>`;
  files["nature-1.svg"] = svg(W, H, b, "Shavnabada Monastery above pine forest");
}

// INTERIORS
[["day", 91, "#EFEAE0", "#6F7F76"], ["dusk", 92, "#ECE6DA", "#8C6E4F"]].forEach(([p, seed, wall, sofa], i) => {
  const pal = PALETTES[p];
  let b = defs("a", pal, `<clipPath id="win"><rect x="${W * 0.18}" y="${H * 0.12}" width="${W * 0.64}" height="${H * 0.56}"/></clipPath>`);
  b += `<rect width="${W}" height="${H}" fill="${wall}"/>`;
  b += `<g clip-path="url(#win)">${landscape(W, H, pal, seed, { monasteryAt: [0.6, 0.06, 1], horizon: 0.5 })}${ridge(W, H, H * 0.6, H * 0.03, seed + 4, "#6F8A78")}</g>`;
  b += `<rect x="${W * 0.18}" y="${H * 0.12}" width="${W * 0.64}" height="${H * 0.56}" fill="none" stroke="#2B2F2D" stroke-width="14"/>`;
  b += `<rect x="${W * 0.5 - 5}" y="${H * 0.12}" width="10" height="${H * 0.56}" fill="#2B2F2D"/>`;
  b += `<rect y="${H * 0.72}" width="${W}" height="${H * 0.28}" fill="#C7B595"/>`;
  for (let k = 0; k < 10; k++) b += `<rect x="${k * 160}" y="${H * 0.72}" width="2" height="${H * 0.28}" fill="#B09D7C"/>`;
  b += `<ellipse cx="${W * 0.5}" cy="${H * 0.88}" rx="${W * 0.32}" ry="${H * 0.07}" fill="#E6DED0"/>`;
  b += `<rect x="${W * 0.28}" y="${H * 0.7}" width="${W * 0.44}" height="${H * 0.12}" rx="18" fill="${sofa}"/><rect x="${W * 0.28}" y="${H * 0.64}" width="${W * 0.44}" height="${H * 0.09}" rx="18" fill="${sofa}" opacity=".85"/>`;
  b += `<rect x="${W * 0.82}" y="${H * 0.4}" width="6" height="${H * 0.36}" fill="#2B2F2D"/><path d="M${W * 0.79} ${H * 0.4} L ${W * 0.85} ${H * 0.4} L ${W * 0.835} ${H * 0.33} L ${W * 0.805} ${H * 0.33}Z" fill="#A88648"/>`;
  b += `<rect x="${W * 0.08}" y="${H * 0.56}" width="${W * 0.06}" height="${H * 0.2}" fill="#8E6E35"/>` + trees(seed, W * 0.1, W * 0.12, H * 0.57, 1, 180, "#4C6656");
  files[`interior-${i + 1}.svg`] = svg(W, H, b, "Living room with ridge view");
});

// PANORAMA (360 placeholder)
{
  const PW = 3600, PH = 900;
  const pal = PALETTES.day;
  let b = defs("a", pal);
  b += landscape(PW, PH, pal, 101, { monasteryAt: [0.3, 0.06, 1], horizon: 0.5 });
  for (let i = 0; i < 26; i++) b += `<rect x="${2600 + i * 22}" y="${PH * 0.43 - (i % 5) * 10}" width="16" height="${30 + (i % 5) * 10}" fill="#9FAAA6"/>`;
  b += trees(102, 0, PW, PH * 0.64, 60, 50, "#4C6656");
  b += `<rect y="${PH * 0.64}" width="${PW}" height="${PH * 0.36}" fill="#8FAE76"/>`;
  b += villa(900, PH * 0.7, 0.8, false) + villa(1900, PH * 0.68, 0.6, false) + apartmentBlock(3100, PH * 0.7, 120, 5, 30) + apartmentBlock(3260, PH * 0.7, 100, 4, 30);
  b += `<rect y="${PH * 0.86}" width="${PW}" height="${PH * 0.14}" fill="#B79E74"/>`;
  b += `<rect y="${PH * 0.85}" width="${PW}" height="8" fill="#2B2F2D"/>`;
  files["panorama-1.svg"] = svg(PW, PH, b, "360 degree terrace panorama");
}

for (const [name, content] of Object.entries(files)) writeFileSync(join(OUT, name), content);
console.log(`Wrote ${Object.keys(files).length} files to ${OUT}`);
