import type { Lang } from "@/lib/brand-types";

import { ar } from "./ar";
import { en } from "./en";
import type { Dictionary } from "./en";

export type { Dictionary } from "./en";

const dictionaries: Record<Lang, Dictionary> = { en, ar };

export function dictionary(lang: Lang): Dictionary {
  return dictionaries[lang];
}
