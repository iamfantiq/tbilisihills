// Locale helpers shared by server and client code.
// EN lives at the root (/properties), KA under a prefix (/ka/properties).
// The proxy rewrites un-prefixed paths to /en internally.

export const locales = ["en", "ka"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export const isLocale = (value: string): value is Locale =>
  (locales as readonly string[]).includes(value);

/** Strip any locale prefix and return the locale-neutral path. */
export function basePath(pathname: string): string {
  const stripped = pathname.replace(/^\/(en|ka)(?=\/|$)/, "");
  return stripped === "" ? "/" : stripped;
}

/** Build a public URL for a locale-neutral path. */
export function localizePath(locale: Locale, path: string): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (locale === "en") return clean;
  return clean === "/" ? "/ka" : `/ka${clean}`;
}

/** Switch the current URL to another locale, keeping path, query and hash. */
export function switchLocaleHref(
  target: Locale,
  pathname: string,
  search: string,
  hash = "",
): string {
  const base = basePath(pathname);
  const q = search && search !== "?" ? (search.startsWith("?") ? search : `?${search}`) : "";
  return `${localizePath(target, base)}${q}${hash}`;
}

export type Localized = { en: string; ka: string };
export const pick = (value: Localized, locale: Locale) => value[locale];
