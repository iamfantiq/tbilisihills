"use client";

import { plotList, plotShapes, properties, type Availability, type Property } from "@/lib/inventory";
import { useLocale } from "./providers";

const FILL: Record<Availability, string> = { available: "#2D6A4F", reserved: "#B7791F", sold: "#7A2E2E" };

type Mode = "full" | "teaser" | "mini";

export function Masterplan({
  mode = "full",
  isMatch,
  selectedId,
  onSelectPlot,
  highlightId,
  markers,
  onSelectMarker,
  className = "",
}: {
  mode?: Mode;
  isMatch?: (p: Property) => boolean;
  selectedId?: string | null;
  onSelectPlot?: (id: string) => void;
  highlightId?: string;
  markers?: Property[];
  onSelectMarker?: (p: Property) => void;
  className?: string;
}) {
  const { t, locale } = useLocale();
  const L = t.plots;
  const interactive = mode === "full" && !!onSelectPlot;
  const builtMarkers = markers ?? [];
  const highlight = highlightId ? properties.find((p) => p.id === highlightId) : undefined;

  const keyActivate = (fn: () => void) => (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fn();
    }
  };

  return (
    <svg
      viewBox="0 0 1200 800"
      className={`block h-auto w-full select-none ${className}`}
      role={interactive || builtMarkers.length ? "group" : "img"}
      aria-label={L.mapLabel}
    >
      <defs>
        <pattern id="mp-contours" width="60" height="60" patternUnits="userSpaceOnUse">
          <path d="M0 30 Q15 20 30 30 T60 30" fill="none" stroke="#D9D1BF" strokeWidth="1" />
        </pattern>
        <linearGradient id="mp-land" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#EFEADF" />
          <stop offset="1" stopColor="#E6DFCF" />
        </linearGradient>
        <filter id="mp-shadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#1A2B25" floodOpacity=".25" />
        </filter>
      </defs>

      {/* terrain */}
      <rect width="1200" height="800" fill="url(#mp-land)" />
      <rect width="1200" height="800" fill="url(#mp-contours)" opacity=".7" />
      <path d="M0 0H1200V40C1000 70 820 30 640 52S260 30 0 60Z" fill="#DCD4C1" opacity=".6" />

      {/* golf course */}
      <g fill="none" stroke="#B5CB9C" strokeLinecap="round" strokeWidth="38">
        <path d="M520 335C600 305 700 325 780 305" />
        <path d="M830 335C900 365 980 335 1060 365" />
        <path d="M1110 410C1030 440 910 430 830 455" />
        <path d="M760 475C700 505 640 485 570 520" />
        <path d="M480 325C470 385 500 430 540 470" />
        <path d="M690 560C668 620 700 680 668 750" />
      </g>
      <g fill="#9EBD84">
        {[
          [780, 305], [1060, 365], [830, 455], [570, 520], [540, 470], [668, 750],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="16" />
        ))}
      </g>
      <g stroke="#1A2B25" strokeWidth="1.5">
        {[
          [780, 305], [1060, 365], [830, 455], [570, 520],
        ].map(([x, y], i) => (
          <g key={i}>
            <line x1={x} y1={y} x2={x} y2={y - 20} />
            <path d={`M${x} ${y - 20}l11 4-11 4z`} fill="#A88648" stroke="none" />
          </g>
        ))}
      </g>
      <ellipse cx="955" cy="400" rx="42" ry="17" fill="#A9CBD2" />
      <ellipse cx="690" cy="330" rx="26" ry="9" fill="#EADDB6" />

      {/* roads */}
      <path d="M-10 770C150 750 300 720 440 665S600 520 640 455C700 380 760 360 860 300" fill="none" stroke="#FFFFFF" strokeWidth="14" strokeLinecap="round" />
      <path d="M-10 770C150 750 300 720 440 665S600 520 640 455C700 380 760 360 860 300" fill="none" stroke="#CFC6B2" strokeWidth="2" strokeDasharray="10 10" />
      <g fill="none" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round">
        <path d="M60 310H480" />
        <path d="M690 280H1140" />
        <path d="M710 505H1140" />
        <path d="M100 460H480" />
        <path d="M640 455C620 520 600 580 560 760" />
        <path d="M860 300L900 280" />
        <path d="M860 300C900 360 860 430 910 505" />
      </g>

      {/* delivered homes: AB1–AB5, semi-detached row, villas */}
      <g aria-hidden={builtMarkers.length ? undefined : true}>
        {["AB1", "AB2", "AB3", "AB4", "AB5"].map((b, i) => (
          <g key={b}>
            <rect x={100 + i * 70} y={500} width="50" height="80" rx="3" fill="#8C968F" filter="url(#mp-shadow)" />
            <text x={125 + i * 70} y={598} textAnchor="middle" fontSize="13" fontWeight="600" fill="#1E2220">
              {b}
            </text>
          </g>
        ))}
        {Array.from({ length: 6 }, (_, i) => (
          <rect key={i} x={120 + i * 56} y={390} width="46" height="34" rx="3" fill="#A59F8F" filter="url(#mp-shadow)" />
        ))}
        {[
          [505, 600], [565, 650], [630, 605], [520, 715], [600, 725], [675, 670],
        ].map(([x, y], i) => (
          <rect key={i} x={x - 20} y={y - 14} width="40" height="28" rx="4" fill="#B6AE9B" filter="url(#mp-shadow)" />
        ))}
        {mode !== "mini" && (
          <text x="260" y="630" textAnchor="middle" fontSize="14" fill="#545B57" fontStyle="italic">
            {L.built}
          </text>
        )}
      </g>

      {/* clubhouse & restaurant */}
      <g>
        <rect x="612" y="398" width="44" height="26" rx="4" fill="#1A2B25" />
        <path d="M606 400l28-14 28 14z" fill="#1A2B25" />
        {mode !== "mini" && (
          <text x="634" y="444" textAnchor="middle" fontSize="13" fontWeight="600" fill="#1A2B25">
            {L.clubhouse}
          </text>
        )}
      </g>
      {mode === "full" && (
        <text x="905" y="337" textAnchor="middle" fontSize="13" fill="#3D6B45" fontStyle="italic">
          {L.golf}
        </text>
      )}

      {/* sector labels */}
      {mode !== "mini" && (
        <g fontFamily="var(--font-display)" fontWeight="600" fill="#1A2B25">
          <text x="270" y="68" textAnchor="middle" fontSize="26">
            {t.common.sector} C2
          </text>
          <text x="911" y="86" textAnchor="middle" fontSize="26">
            {t.common.sector} C
          </text>
          <text x="924" y="508" textAnchor="middle" fontSize="26">
            {t.common.sector} I
          </text>
        </g>
      )}

      {/* plots */}
      <g>
        {plotList.map((p) => {
          const s = plotShapes[p.id];
          const match = isMatch ? isMatch(p) : true;
          const selected = selectedId === p.id || highlightId === p.id;
          const label = `${p.name[locale]}, ${p.land?.toLocaleString("en-US")} m², ${t.status[p.status]}, ${t.viewShort[p.view]}`;
          const common = {
            points: s.points,
            fill: FILL[p.status],
            fillOpacity: match ? (selected ? 1 : 0.78) : 0.14,
            stroke: selected ? "#A88648" : "#FFFFFF",
            strokeWidth: selected ? 5 : 2,
          };
          return interactive ? (
            <g
              key={p.id}
              role="button"
              tabIndex={match ? 0 : -1}
              aria-label={label}
              aria-pressed={selected}
              data-plot={p.id}
              className="cursor-pointer outline-none [&:focus-visible>polygon]:stroke-[#1A2B25] [&:focus-visible>polygon]:[stroke-width:5] [&:hover>polygon]:[fill-opacity:1]"
              onClick={() => onSelectPlot!(p.id)}
              onKeyDown={keyActivate(() => onSelectPlot!(p.id))}
            >
              <polygon {...common} style={{ transition: "fill-opacity 200ms ease-out" }} />
              <text x={s.cx} y={s.cy + 5} textAnchor="middle" fontSize="15" fontWeight="700" fill="#FFFFFF" opacity={match ? 1 : 0.5} pointerEvents="none">
                {p.id.split("-")[1]}
              </text>
            </g>
          ) : (
            <g key={p.id} aria-hidden>
              <polygon {...common} />
              {mode !== "mini" && (
                <text x={s.cx} y={s.cy + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill="#FFFFFF" opacity={match ? 1 : 0.5}>
                  {p.id.split("-")[1]}
                </text>
              )}
            </g>
          );
        })}
      </g>

      {/* property markers (non-plot) */}
      {builtMarkers.map((p) => (
        <g
          key={p.id}
          role="button"
          tabIndex={0}
          aria-label={`${p.name[locale]}, ${t.status[p.status]}`}
          className="cursor-pointer outline-none [&:focus-visible>circle:first-child]:stroke-[#1A2B25] [&:hover>circle:first-child]:[r:17]"
          onClick={() => onSelectMarker?.(p)}
          onKeyDown={keyActivate(() => onSelectMarker?.(p))}
        >
          <circle cx={p.map.x} cy={p.map.y} r="14" fill={FILL[p.status]} stroke="#FFFFFF" strokeWidth="3" style={{ transition: "r 200ms ease-out" }} />
          <circle cx={p.map.x} cy={p.map.y} r="4" fill="#FFFFFF" />
        </g>
      ))}

      {/* highlighted (non-plot) property for mini-map */}
      {highlight && highlight.category !== "plot" && (
        <g aria-hidden>
          <circle cx={highlight.map.x} cy={highlight.map.y} r="34" fill="#A88648" opacity=".25" />
          <circle cx={highlight.map.x} cy={highlight.map.y} r="15" fill="#A88648" stroke="#FFFFFF" strokeWidth="4" />
        </g>
      )}

      {/* orientation & context */}
      <g aria-hidden>
        <g transform="translate(1150 50)">
          <circle r="26" fill="#FFFFFF" stroke="#DDD7CA" />
          <path d="M0-20 6 0H-6Z" fill="#1A2B25" />
          <path d="M0 20 6 0H-6Z" fill="#DDD7CA" />
          <text y="-30" textAnchor="middle" fontSize="13" fontWeight="700" fill="#1A2B25">
            N
          </text>
        </g>
        {mode !== "mini" && (
          <>
            <g transform="translate(1168 430)">
              <circle r="11" fill="#E7B556" />
              <text x="-16" y="32" textAnchor="end" fontSize="12" fill="#545B57">
                {L.sunrise} · E
              </text>
            </g>
            <g transform="translate(30 430)">
              <circle r="11" fill="#D9824E" />
              <text x="0" y="32" fontSize="12" fill="#545B57">
                W · {L.sunset}
              </text>
            </g>
            <g transform="translate(560 26)">
              <path d="M-8 6h16v-8h-16zM-10-2 0-8 10-2M-3-8v-6h6v6M0-14v-6" fill="#1A2B25" stroke="#1A2B25" strokeWidth="1" />
              <text x="16" y="6" fontSize="13" fontWeight="600" fill="#1A2B25">
                ↑ {L.monastery}
              </text>
            </g>
            <g transform="translate(18 742)">
              <rect x="-6" y="-20" width={locale === "ka" ? 200 : 178} height="30" rx="15" fill="#1A2B25" />
              <text x="10" y="0" fontSize="13" fontWeight="600" fill="#FFFFFF">
                ← {L.tbilisi}
              </text>
            </g>
          </>
        )}
      </g>
    </svg>
  );
}
