import type { Lang } from "@/lib/site";

/**
 * Stand-in for PlannerSection in builds whose brand.home has no "planner"
 * (next.config.ts points the import here), so their home page does not
 * load the 3D designer's code.
 */
export function PlannerSection(_props: { lang: Lang }) {
  return null;
}
