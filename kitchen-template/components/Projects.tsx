import { ImagePlus } from "lucide-react";

import brand from "@/brand.config";
import { Gallery } from "@/components/Gallery";
import { realMeasurements, startHref } from "@/components/pages/configurator";
import { container } from "@/components/ui";
import { dictionary } from "@/i18n";
import { folderPictures } from "@/lib/assets";
import { dirOf, fill, localePath } from "@/lib/site";
import type { Lang } from "@/lib/site";

/**
 * "Our Projects": every photo in the brand's gallery folder, as light WebP
 * copies. Photos linked to a kitchen in brand.config.ts get its title and a
 * "Start from this kitchen" link into the 3D designer. No photos yet:
 * "Your projects here" placeholders.
 */
export function Projects({ lang }: { lang: Lang }) {
  const d = dictionary(lang).projects;
  const photos = folderPictures(brand.gallery).map((p, i) => {
    const kitchen = brand.kitchens?.find((k) => k.photo === p.original || k.morePhotos?.includes(p.original));
    const caption = brand.galleryCaptions?.[p.original.split("/").pop() ?? ""];
    const title = caption ? caption[lang] : kitchen?.title[lang];
    return {
      src: p.src,
      srcSet: p.srcSet,
      large: p.large,
      width: p.width,
      height: p.height,
      alt: title ? `${brand.name[lang]}: ${title}` : fill(d.photoAlt, { brand: brand.name[lang], n: i + 1 }),
      title,
      startHref: kitchen ? startHref(localePath(lang, "/design/"), kitchen.id) : undefined,
    };
  });

  return (
    <section id="projects" aria-labelledby="projects-title" className="border-t border-line/30">
      <div className={`${container} py-14 lg:py-24`}>
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
          <h2 id="projects-title" className="text-3xl font-bold sm:text-4xl">
            {d.title}
          </h2>
          {photos.length > 0 && <p className="text-sm text-muted">{d.hint}</p>}
        </div>

        {photos.length > 0 ? (
          <Gallery
            photos={photos}
            dir={dirOf(lang)}
            labels={{ enlarge: d.enlarge, startFrom: realMeasurements ? d.applyStyle : d.startFrom, gallery: d.gallery, close: d.close, previous: d.previous, next: d.next }}
            {...(brand.galleryStart ? { startStyle: brand.galleryStart } : {})}
            {...(brand.galleryColumns ? { columns: brand.galleryColumns } : {})}
          />
        ) : (
          <ul className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-5">
            {[0, 1, 2].map((i) => (
              <li
                key={i}
                className={`grid place-items-center rounded-md border-2 border-dashed border-line/50 bg-soft p-4 text-center ${
                  i === 0 ? "col-span-2 aspect-[16/9] lg:col-span-1 lg:aspect-[4/3]" : "aspect-square lg:aspect-[4/3]"
                }`}
              >
                <span className="flex flex-col items-center gap-2 text-muted">
                  <ImagePlus className="size-7" strokeWidth={1.5} aria-hidden="true" />
                  <span className="font-display text-sm font-bold">{d.placeholder}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
