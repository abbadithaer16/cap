import { KitchenConfigurator } from "@/components/kitchen-configurator/KitchenConfigurator";
import { configuratorProps } from "@/components/pages/configurator";
import type { Lang } from "@/lib/site";

/**
 * The 3D designer on the home page (brand.home "planner"), one screen high
 * under the sticky header. Kitchen cards and gallery photos load a kitchen
 * into it with #start=<id> links.
 */
export function PlannerSection({ lang }: { lang: Lang }) {
  return (
    <section id="planner" className="border-t border-line/30 bg-page">
      <div className="h-[calc(100svh-4rem)] min-h-[560px] lg:h-[calc(100svh-4.5rem)] lg:min-h-[640px]">
        {/* The footer already carries the demo notice. */}
        <KitchenConfigurator className="h-full" {...configuratorProps(lang)} footnote={undefined} kitchenStrip={false} titleTag="h2" />
      </div>
    </section>
  );
}
