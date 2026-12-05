import { Header } from "@/components/Header";
import { KitchenConfigurator } from "@/components/kitchen-configurator/KitchenConfigurator";
import { configuratorProps } from "@/components/pages/configurator";
import { dirOf } from "@/lib/site";
import type { Lang } from "@/lib/site";

export function DesignPage({ lang }: { lang: Lang }) {
  return (
    <div lang={lang} dir={dirOf(lang)} className="lang-root flex h-dvh flex-col overflow-hidden">
      <Header lang={lang} switchPath="/design/" compact />
      <main id="main" className="min-h-0 flex-1">
        <KitchenConfigurator className="h-full" {...configuratorProps(lang)} />
      </main>
    </div>
  );
}
