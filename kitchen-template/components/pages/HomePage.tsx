import { createElement } from "react";

import brand from "@/brand.config";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { Location } from "@/components/Location";
import { Partners } from "@/components/Partners";
import { Process } from "@/components/Process";
import { Projects } from "@/components/Projects";
import { Services } from "@/components/Services";
import { KitchensSection } from "@/components/sections/KitchensSection";
import { PlannerSection } from "@/components/sections/PlannerSection";
import { Showrooms } from "@/components/sections/Showrooms";
import type { HomeSection } from "@/lib/brand-types";
import { dirOf } from "@/lib/site";
import type { Lang } from "@/lib/site";

const SECTIONS: Record<HomeSection, (props: { lang: Lang }) => React.ReactNode> = {
  hero: Hero,
  partners: Partners,
  projects: Projects,
  services: Services,
  process: Process,
  location: Location,
  kitchens: KitchensSection,
  planner: PlannerSection,
  showrooms: Showrooms,
};

const DEFAULT_HOME: HomeSection[] = ["hero", "partners", "projects", "services", "process", "location"];

export function HomePage({ lang }: { lang: Lang }) {
  const sections = (brand.home ?? DEFAULT_HOME).map((id) => {
    const Section = SECTIONS[id];
    return <Section lang={lang} />;
  });
  return (
    <div lang={lang} dir={dirOf(lang)} className="lang-root">
      <Header lang={lang} switchPath="/" />
      {/* Sections as separate children, like written out in JSX: a fixed list, so no keys. */}
      {createElement("main", { id: "main" }, ...sections)}
      <Footer lang={lang} />
    </div>
  );
}
