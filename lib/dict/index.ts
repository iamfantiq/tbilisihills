import type { Locale } from "../i18n";
import { en, type Dict } from "./en";
import { ka } from "./ka";

export type { Dict };
export const dictionaries: Record<Locale, Dict> = { en, ka };
export const getDict = (locale: Locale): Dict => dictionaries[locale];

/** Replace {name} placeholders. */
export function fmt(template: string, vars: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
}
