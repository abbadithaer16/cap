import brand from "@/brand.config";
import { picture } from "@/lib/assets";
import type { Lang } from "@/lib/site";

interface Props {
  lang: Lang;
  /** Which logo file: light artwork for dark backgrounds, or the other way round. */
  variant: "onDark" | "onLight";
  /** Logo height in CSS px on phones and on desktop; set the same heights in `className`. */
  height: { mobile: number; desktop: number };
  /** Height classes for the image, e.g. "h-9 lg:h-10". */
  className?: string;
  /** "lazy" for logos far down the page (also stops React from preloading them). */
  loading?: "eager" | "lazy";
}

/**
 * The brand logo from brand.config.ts. While the file is missing, the brand
 * name is set as text in an elegant display face instead.
 */
export function Logo({ lang, variant, height, className = "", loading = "eager" }: Props) {
  const pic = picture(brand.logo[variant]);
  const name = brand.name[lang];
  if (pic) {
    const ratio = pic.width && pic.height ? pic.width / pic.height : 4;
    return (
      <img
        src={pic.src}
        srcSet={pic.srcSet}
        sizes={`(min-width: 1024px) ${Math.ceil(height.desktop * ratio)}px, ${Math.ceil(height.mobile * ratio)}px`}
        width={pic.width}
        height={pic.height}
        alt={name}
        loading={loading}
        decoding="async"
        className={`w-auto max-w-none ${className}`}
      />
    );
  }
  return (
    <span
      className={`block font-brand leading-[1.05] font-semibold whitespace-normal ${lang === "en" ? "text-[1.3rem] tracking-[0.08em] uppercase" : "text-lg"} ${
        variant === "onDark" ? "text-white" : "text-ink"
      } ${className}`}
      style={{ maxWidth: "9rem", overflowWrap: "anywhere" }}
    >
      {name}
    </span>
  );
}
