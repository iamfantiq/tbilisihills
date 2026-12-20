// Where the assistant's facts come from. The public prototype runs on labelled sample
// inventory; this flag travels with every tool result, card and comparison.
//
// To connect authoritative inventory later, replace `properties` in lib/inventory.ts (or
// load it here) and set DATA_STATUS to "live" only when the source is current. If the source
// is unavailable or stale, tools must return an error so the assistant says what it cannot
// confirm and offers sales assistance.

import { COMPARE_MAX } from "../compare";

export const DATA_STATUS = "sample" as const;
export type DataStatus = typeof DATA_STATUS;

export const COMPARE_MAX_ITEMS = COMPARE_MAX;
