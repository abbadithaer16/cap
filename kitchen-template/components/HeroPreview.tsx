"use client";

import { ArrowRight, Move3d } from "lucide-react";

import { KitchenPreview } from "@/components/kitchen-configurator/KitchenPreview";
import type { KitchenConfiguratorConfig } from "@/components/kitchen-configurator/types";

interface Props {
  config: KitchenConfiguratorConfig;
  poster: { src: string; srcSet?: string; width?: number; height?: number } | null;
  labels: { alt: string; caption: string; hint: string; link: string };
  designHref: string;
}

/** Hero picture: a render of the 3D designer, replaced by the live 3D preview once the page is idle. */
export function HeroPreview({ config, poster, labels, designHref }: Props) {
  return (
    <KitchenPreview
      config={config}
      className="aspect-[4/3] w-full rounded-lg bg-[#e9e6e0]"
      poster={
        poster && (
          <img
            src={poster.src}
            srcSet={poster.srcSet}
            sizes="(min-width: 1024px) 560px, 100vw"
            width={poster.width}
            height={poster.height}
            alt={labels.alt}
            fetchPriority="high"
            className="h-full w-full object-cover"
          />
        )
      }
      posterLabel={<p className="absolute start-3 bottom-3 rounded-sm bg-ink/85 px-2.5 py-1 text-xs text-white">{labels.caption}</p>}
      liveLabel={
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-white/90 px-2.5 py-1 text-xs text-ink">
            <Move3d className="size-3.5" aria-hidden="true" />
            {labels.hint}
          </span>
          <a
            href={designHref}
            className="pointer-events-auto inline-flex min-h-10 items-center gap-1.5 rounded-sm bg-ink px-3 text-xs font-bold text-white hover:bg-black"
          >
            {labels.link}
            <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
          </a>
        </div>
      }
    />
  );
}
