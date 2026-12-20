import type { Locale } from "@/lib/i18n";

// Official Tbilisi Hills artwork, extracted as vectors from the Branding Identity
// Guideline (2018). Never redraw or recolour it: the guide allows only the official
// file, in golden (#B99653), keeping its proportions and a clear "security area".
const FILES = {
  horizontal: { en: "/brand/horizontal-en.svg", ka: "/brand/horizontal-ka.svg", w: 275.5, h: 91.85 },
  vertical: { en: "/brand/vertical-en.svg", ka: "/brand/vertical-ka.svg", w: 145.67, h: 275.5 },
} as const;

export function BrandLogo({
  locale,
  alt,
  variant = "horizontal",
  className = "",
}: {
  locale: Locale;
  alt: string;
  variant?: keyof typeof FILES;
  className?: string;
}) {
  const f = FILES[variant];
  // The Georgian vertical lockup is wider, so its intrinsic width differs.
  const w = variant === "vertical" && locale === "ka" ? 171.71 : f.w;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static vector artwork, nothing to optimise
    <img src={f[locale]} alt={alt} width={Math.round(w)} height={Math.round(f.h)} className={`block w-auto ${className}`} decoding="async" />
  );
}
