"use client";

import { ArrowRight, ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

export interface GalleryPhoto {
  src: string;
  srcSet?: string;
  /** Largest light copy, for the lightbox. */
  large: string;
  width?: number;
  height?: number;
  alt: string;
  title?: string;
  /** Link into the 3D designer with this kitchen loaded. */
  startHref?: string;
}

interface Props {
  photos: GalleryPhoto[];
  dir: "ltr" | "rtl";
  labels: { enlarge: string; startFrom: string; gallery: string; close: string; previous: string; next: string };
  /** "Start from this kitchen" under each photo: a text link (default) or a small outlined button. */
  startStyle?: "link" | "button";
  /** Most columns on large screens (default 5). */
  columns?: number;
}

/**
 * Photo grid with a full-screen lightbox. Phones: two columns (an odd first
 * photo spans both). Desktop: up to five columns in one row.
 */
export function Gallery({ photos, dir, labels, startStyle = "link", columns = 5 }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const touchX = useRef<number | null>(null);
  const gridRef = useRef<HTMLUListElement>(null);
  // Chrome's native lazy-loading starts ~1250 px early, which on a phone
  // means during the first load. Mount the photos only when the grid is close.
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = gridRef.current;
    if (!el || !("IntersectionObserver" in window)) {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "400px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const open = (i: number) => {
    setIndex(i);
    dialogRef.current?.showModal();
    document.documentElement.style.overflow = "hidden";
  };
  const close = useCallback(() => dialogRef.current?.close(), []);
  const step = useCallback((d: number) => setIndex((i) => (i === null ? i : (i + d + photos.length) % photos.length)), [photos.length]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClose = () => {
      document.documentElement.style.overflow = "";
      setIndex(null);
    };
    // The next photo is to the right in LTR and to the left in RTL.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(dir === "rtl" ? -1 : 1);
      if (e.key === "ArrowLeft") step(dir === "rtl" ? 1 : -1);
    };
    dialog.addEventListener("close", onClose);
    dialog.addEventListener("keydown", onKey);
    return () => {
      dialog.removeEventListener("close", onClose);
      dialog.removeEventListener("keydown", onKey);
    };
  }, [step, dir]);

  const current = index === null ? null : photos[index];
  const odd = photos.length % 2 === 1;
  const cols = Math.min(photos.length, columns);

  return (
    <>
      <ul
        ref={gridRef}
        className="mt-8 grid grid-cols-2 gap-x-3 gap-y-6 lg:grid-cols-[repeat(var(--cols),minmax(0,1fr))] lg:gap-x-5"
        style={{ "--cols": cols } as React.CSSProperties}
      >
        {photos.map((p, i) => {
          const wide = odd && i === 0;
          return (
            <li key={p.src} className={`flex min-w-0 flex-col ${wide ? "col-span-2 lg:col-span-1" : ""}`}>
              <button
                type="button"
                onClick={() => open(i)}
                className={`group relative block w-full overflow-hidden rounded-md bg-line/15 ${wide ? "aspect-[4/3] lg:aspect-[4/5]" : "aspect-[4/5]"}`}
                aria-label={labels.enlarge.replace("{name}", p.title ?? p.alt)}
              >
                {near && (
                  <img
                    src={p.src}
                    srcSet={p.srcSet}
                    sizes={wide ? "(min-width: 1024px) 20vw, 100vw" : "(min-width: 1024px) 20vw, 50vw"}
                    width={p.width}
                    height={p.height}
                    alt={p.alt}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                )}
                <span className="absolute end-2 bottom-2 grid size-8 place-items-center rounded-full bg-white/90 text-ink" aria-hidden="true">
                  <Expand className="size-4" />
                </span>
              </button>
              {(p.title || p.startHref) && (
                <div className="mt-2.5">
                  {p.title && <p className="font-display text-[15px] leading-snug font-bold">{p.title}</p>}
                  {p.startHref && (
                    <a
                      href={p.startHref}
                      className={
                        startStyle === "button"
                          ? "mt-1.5 inline-flex min-h-10 items-center gap-1.5 rounded-full border border-accent px-3.5 text-sm font-bold text-ink transition-colors hover:bg-accent/15"
                          : "mt-0.5 inline-flex min-h-10 items-center gap-1 text-sm font-bold text-accent-ink underline-offset-4 hover:underline"
                      }
                    >
                      {labels.startFrom}
                      <ArrowRight className="size-3.5 shrink-0 rtl:rotate-180" aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <dialog
        ref={dialogRef}
        className="lightbox on-dark"
        aria-label={current ? (current.title ?? current.alt) : labels.gallery}
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          // Swiping towards the reading direction's start brings the next photo.
          if (Math.abs(dx) > 50) step((dx < 0) === (dir === "ltr") ? 1 : -1);
        }}
      >
        {current && index !== null && (
          <div
            className="flex h-full w-full flex-col"
            onClick={(e) => {
              if (e.target === e.currentTarget) close();
            }}
          >
            <div className="flex items-center justify-between px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
              <p className="text-sm text-white/70 tabular-nums" aria-live="polite" dir="ltr">
                {index + 1} / {photos.length}
              </p>
              <button
                type="button"
                onClick={close}
                autoFocus
                className="grid size-11 place-items-center rounded-full text-white hover:bg-white/10"
                aria-label={labels.close}
              >
                <X className="size-6" aria-hidden="true" />
              </button>
            </div>
            <div
              className="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-16"
              onClick={(e) => {
                if (e.target === e.currentTarget) close();
              }}
            >
              <img key={current.large} src={current.large} alt={current.alt} width={current.width} height={current.height} className="h-auto max-h-full w-auto max-w-full object-contain" />
              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    className="absolute start-2 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white hover:bg-black/70 sm:start-4"
                    aria-label={labels.previous}
                  >
                    <ChevronLeft className="size-6 rtl:rotate-180" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    className="absolute end-2 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white hover:bg-black/70 sm:end-4"
                    aria-label={labels.next}
                  >
                    <ChevronRight className="size-6 rtl:rotate-180" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
            <div className="px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] text-center">
              {current.title && <p className="font-display text-lg font-bold text-white">{current.title}</p>}
              {current.startHref && (
                <a
                  href={current.startHref}
                  onClick={() => {
                    if (current.startHref?.startsWith("#")) close();
                  }}
                  className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-md bg-accent px-4 text-sm font-bold text-white hover:bg-accent-hover">
                  {labels.startFrom}
                  <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
