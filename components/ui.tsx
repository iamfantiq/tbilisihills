import type { Availability, Property } from "@/lib/inventory";
import { formatUSD } from "@/lib/inventory";
import type { Dict } from "@/lib/dict";

const statusStyles: Record<Availability, string> = {
  available: "bg-available text-white",
  reserved: "bg-reserved text-[#1A1206]",
  sold: "bg-sold text-white",
};

export function StatusBadge({ status, t, className = "" }: { status: Availability; t: Dict; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold leading-none ${statusStyles[status]} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" aria-hidden />
      {t.status[status]}
    </span>
  );
}

export function PriceTag({ p, t, className = "" }: { p: Property; t: Dict; className?: string }) {
  return (
    <span className={`tnum ${className}`}>
      {p.priceFrom && <span className="mr-1 text-[0.8em] font-medium text-muted">{t.common.fromCap}</span>}
      {formatUSD(p.price)}
    </span>
  );
}

export function SampleNote({ t, className = "" }: { t: Dict; className?: string }) {
  return (
    <p className={`inline-flex items-start gap-2 rounded-lg bg-stone px-3 py-2 text-xs text-muted ${className}`}>
      <span className="mt-0.5 inline-block rounded bg-brass/25 px-1.5 py-0.5 text-[10px] font-bold text-brass-ink">
        {t.common.sample}
      </span>
      <span>{t.common.sampleNote}</span>
    </p>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  body,
  id,
  className = "",
  as: Tag = "h2",
}: {
  eyebrow?: string;
  title: string;
  body?: string;
  id?: string;
  className?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className={`max-w-2xl ${className}`}>
      {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
      <Tag id={id} className="font-display text-[2rem] leading-[1.1] md:text-[2.75rem]">
        {title}
      </Tag>
      {body && <p className="mt-4 text-base leading-relaxed text-muted md:text-lg">{body}</p>}
    </div>
  );
}
