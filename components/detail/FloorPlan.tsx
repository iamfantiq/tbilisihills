"use client";

import { useId, useState } from "react";
import { fmt } from "@/lib/dict";
import { PLANS, planScale } from "@/lib/plans";
import { SECTOR_GRID, plotShapes, type Property, type Sector } from "@/lib/inventory";
import { useLocale } from "../providers";

const PX = 40;

export function FloorPlan({ p, interactive = false }: { p: Property; interactive?: boolean }) {
  const { t, locale } = useLocale();
  const uid = useId();
  const levels = p.plan ? PLANS[p.plan] : [];
  const [li, setLi] = useState(0);
  const [sel, setSel] = useState<string | null>(null);
  if (!levels.length) return null;
  const level = levels[li];
  const s = planScale(p);
  const dims = (w: number, h: number) => `${(w * s).toFixed(1)} × ${(h * s).toFixed(1)} m`;
  const area = (w: number, h: number) => `${(w * h * s * s).toFixed(1)} m²`;
  const W = level.w * PX;
  const H = level.h * PX;

  return (
    <div>
      {levels.length > 1 && (
        <div role="group" aria-label={t.detail.floorPlans} className="mb-4 flex flex-wrap gap-2">
          {levels.map((l, i) => (
            <button key={l.key} type="button" className="chip" aria-pressed={li === i} onClick={() => { setLi(i); setSel(null); }}>
              {t.detail.level[l.key]}
            </button>
          ))}
        </div>
      )}
      <div className={interactive ? "grid gap-6 lg:grid-cols-[1.2fr_1fr]" : ""}>
        <figure className="rounded-2xl border border-line bg-white p-4">
          <svg viewBox={`-20 -20 ${W + 40} ${H + 60}`} className="mx-auto block h-auto w-full max-w-[640px]" role="img" aria-label={fmt(t.detail.planAlt, { name: `${p.name[locale]} — ${t.detail.level[level.key]}` })}>
            <defs>
              <pattern id={`${uid}-hatch`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="8" stroke="#C8D3BC" strokeWidth="2" />
              </pattern>
            </defs>
            {level.rooms.map((room) => {
              const active = sel === room.id;
              const fs = Math.min(13, (room.w * PX) / 7);
              return (
                <g
                  key={room.id}
                  onClick={interactive ? () => setSel(active ? null : room.id) : undefined}
                  className={interactive ? "cursor-pointer" : undefined}
                  aria-hidden
                >
                  <rect
                    x={room.x * PX}
                    y={room.y * PX}
                    width={room.w * PX}
                    height={room.h * PX}
                    fill={active ? "#EFE2C4" : room.outdoor ? `url(#${uid}-hatch)` : room.key === "stairs" ? "#F1EEE8" : "#FFFFFF"}
                    stroke="#1A2B25"
                    strokeWidth={room.outdoor ? 1.5 : 4}
                    strokeDasharray={room.outdoor ? "6 4" : undefined}
                    style={{ transition: "fill 200ms ease-out" }}
                  />
                  {room.key === "stairs" &&
                    Array.from({ length: 6 }, (_, i) => (
                      <line key={i} x1={room.x * PX + 4} x2={(room.x + room.w) * PX - 4} y1={room.y * PX + ((i + 1) * room.h * PX) / 7} y2={room.y * PX + ((i + 1) * room.h * PX) / 7} stroke="#B9B2A3" strokeWidth="1.5" />
                    ))}
                  <text x={(room.x + room.w / 2) * PX} y={(room.y + room.h / 2) * PX - 2} textAnchor="middle" fontSize={fs} fontWeight="600" fill="#1A2B25">
                    {t.rooms[room.key].length > 14 && room.w < 3 ? t.rooms[room.key].slice(0, 10) + "…" : t.rooms[room.key]}
                  </text>
                  <text x={(room.x + room.w / 2) * PX} y={(room.y + room.h / 2) * PX + fs + 2} textAnchor="middle" fontSize={fs - 2} fill="#545B57">
                    {dims(room.w, room.h)}
                  </text>
                </g>
              );
            })}
            <g fontSize="12" fill="#545B57">
              <line x1="0" x2={W} y1={H + 22} y2={H + 22} stroke="#545B57" />
              <line x1="0" x2="0" y1={H + 16} y2={H + 28} stroke="#545B57" />
              <line x1={W} x2={W} y1={H + 16} y2={H + 28} stroke="#545B57" />
              <text x={W / 2} y={H + 40} textAnchor="middle">
                {(level.w * s).toFixed(1)} m
              </text>
            </g>
          </svg>
          <figcaption className="mt-2 text-center text-xs text-muted">
            {t.detail.level[level.key]} · {t.common.sample}
          </figcaption>
        </figure>

        {interactive && (
          <div>
            <p className="mb-3 text-sm text-muted">{t.detail.planHint}</p>
            <table className="tnum w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  <th scope="col" className="py-2 font-semibold">{t.detail.room}</th>
                  <th scope="col" className="py-2 font-semibold">{t.detail.size}</th>
                  <th scope="col" className="py-2 text-right font-semibold">{t.detail.areaCol}</th>
                </tr>
              </thead>
              <tbody>
                {level.rooms.filter((x) => x.key !== "stairs").map((room) => (
                  <tr key={room.id} className={`border-b border-line/70 ${sel === room.id ? "bg-[#EFE2C4]" : ""}`}>
                    <th scope="row" className="py-0 text-left font-medium">
                      <button type="button" aria-pressed={sel === room.id} onClick={() => setSel(sel === room.id ? null : room.id)} className="min-h-[44px] w-full text-left hover:underline">
                        {t.rooms[room.key]}
                      </button>
                    </th>
                    <td className="py-2 text-muted">{dims(room.w, room.h)}</td>
                    <td className="py-2 text-right font-semibold">{area(room.w, room.h)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function SitePlan({ p }: { p: Property }) {
  const { t, locale } = useLocale();
  const shape = plotShapes[p.id];
  const g = SECTOR_GRID[p.sector as Sector];
  if (!shape || !g) return null;
  const aspect = g.w / g.h;
  const land = p.land ?? 1000;
  const wm = Math.sqrt(land * aspect);
  const hm = land / wm;
  // normalise the surveyed polygon into a 400px-wide drawing
  const pts = shape.points.split(" ").map((s) => s.split(",").map(Number));
  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  const k = 400 / (Math.max(...xs) - minX);
  const poly = pts.map(([x, y]) => `${((x - minX) * k).toFixed(1)},${((y - minY) * k).toFixed(1)}`).join(" ");
  const H = (Math.max(...ys) - minY) * k;
  return (
    <figure className="rounded-2xl border border-line bg-white p-4">
      <svg viewBox={`-70 -50 560 ${H + 130}`} className="mx-auto block h-auto w-full max-w-[560px]" role="img" aria-label={`${t.detail.siteTitle}: ${p.name[locale]}, ${wm.toFixed(0)} × ${hm.toFixed(0)} m, ${land} m²`}>
        <rect x="-70" y="-50" width="560" height={H + 130} fill="#F3EFE5" />
        <polygon points={poly} fill="#DCE6CF" stroke="#1A2B25" strokeWidth="3" strokeDasharray="10 6" />
        <text x="200" y={H / 2} textAnchor="middle" fontSize="28" fontWeight="700" fill="#1A2B25">{p.id}</text>
        <text x="200" y={H / 2 + 28} textAnchor="middle" fontSize="18" fill="#545B57">{land.toLocaleString("en-US")} m²</text>
        <text x="200" y="-16" textAnchor="middle" fontSize="16" fill="#545B57">≈ {wm.toFixed(1)} m</text>
        <text x="-16" y={H / 2} textAnchor="middle" fontSize="16" fill="#545B57" transform={`rotate(-90 -16 ${H / 2})`}>≈ {hm.toFixed(1)} m</text>
        <rect x="-70" y={H + 26} width="560" height="30" fill="#FFFFFF" stroke="#DDD7CA" />
        <text x="200" y={H + 46} textAnchor="middle" fontSize="14" fontWeight="600" fill="#1A2B25">{t.road[p.road ?? "internal"]}</text>
        <g transform="translate(450 -10)">
          <path d="M0-18 7 4H-7Z" fill="#1A2B25" />
          <text y="22" textAnchor="middle" fontSize="13" fontWeight="700" fill="#1A2B25">N</text>
        </g>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">{p.orientation[locale]} · {t.common.sample}</figcaption>
    </figure>
  );
}
