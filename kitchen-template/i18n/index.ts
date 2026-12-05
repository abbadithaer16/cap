import brand from "@/brand.config";
import type { Lang } from "@/lib/brand-types";

import { ar } from "./ar";
import { en } from "./en";
import type { Dictionary } from "./en";

export type { Dictionary } from "./en";

/** `over` merged into `base`: objects key by key, anything else replaced. */
function merge<T>(base: T, over: unknown): T {
  if (over === undefined) return base;
  if (!base || typeof base !== "object" || Array.isArray(base) || !over || typeof over !== "object") return over as T;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(over)) out[k] = merge(out[k], v);
  return out as T;
}

/** The interface text, with the brand's own wording (brand.copy) where it has some. */
const dictionaries: Record<Lang, Dictionary> = {
  en: merge(en, brand.copy?.en),
  ar: merge(ar, brand.copy?.ar),
};

export function dictionary(lang: Lang): Dictionary {
  return dictionaries[lang];
}
