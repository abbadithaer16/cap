/** Shared class lists so every button on the site has the same size, radius and states. */
export const btn = {
  /** Main action: brand accent with white text. */
  primary:
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-accent px-5 text-base font-bold text-white transition-colors hover:bg-accent-hover",
  secondary:
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-ink/25 bg-transparent px-5 text-base font-bold text-ink transition-colors hover:border-ink hover:bg-soft",
  /** Secondary action on a dark background. */
  secondaryOnDark:
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-white/35 bg-transparent px-5 text-base font-bold text-white transition-colors hover:border-accent hover:text-accent",
};

export const container = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";
