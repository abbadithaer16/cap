"use client";

import { ChevronDown, ChevronUp, Download, LoaderCircle, Moon, RotateCcw, Sparkles, Sun, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { normalizeState, resolveDimensions, sanitizeState } from "./defaults";
import { hasWebGL, isLowPowerDevice, isMobileDevice, prefersReducedMotion } from "./device";
import { fridgeFit, islandSlot } from "./fit";
import { WhatsAppGlyph } from "./icons";
import type { KitchenCanvasHandle } from "./KitchenCanvas";
import { buildMessage, makeReference, summarize, whatsappUrl } from "./message";
import { composeSnapshot, downloadBlob } from "./snapshot";
import { STEP_KEYS, StepContent } from "./Steps";
import type { TargetChoice } from "./Steps";
import type { BrandInfo, KitchenConfiguratorConfig, KitchenState, StartKitchen, WhatsAppTarget } from "./types";

const KitchenCanvas = dynamic(() => import("./KitchenCanvas"), { ssr: false, loading: () => null });

/** The design survives a reload or a language switch (same tab only). */
const STORAGE_KEY = "kitchen-design-v1";

export interface KitchenConfiguratorProps {
  config: KitchenConfiguratorConfig;
  whatsapp: WhatsAppTarget;
  brand: BrandInfo;
  /** Text direction of the page; decides arrow-key order and the image layout. */
  dir?: "ltr" | "rtl";
  /** Finished kitchens shown above the 3D view ("Start from one of our kitchens"). */
  kitchens?: StartKitchen[];
  /** Small line under the 3D view. */
  footnote?: ReactNode;
  className?: string;
}

type Support = "checking" | "ok" | "none";
type Quality = "high" | "low";

/** `?quality=high|low` forces a quality level (handy on a slow demo laptop). */
function forcedQuality(): Quality | null {
  const q = new URLSearchParams(window.location.search).get("quality");
  return q === "high" || q === "low" ? q : null;
}

const fill = (s: string, name: string) => s.replace("{name}", name);

/** Apply a kitchen's options on top of the current design (layout and walls stay). */
function withKitchen(s: KitchenState, k: StartKitchen, config: KitchenConfiguratorConfig) {
  const { layout: _layout, walls: _walls, ...look } = k.state;
  return normalizeState({ ...s, ...look, colors: { ...s.colors, ...(look.colors ?? {}) } }, config);
}

export function KitchenConfigurator({ config, whatsapp, brand, dir = "ltr", kitchens = [], footnote, className = "" }: KitchenConfiguratorProps) {
  const text = config.text;
  const dims = useMemo(() => resolveDimensions(config), [config]);
  const idPrefix = useId().replace(/:/g, "");

  const [state, setState] = useState<KitchenState>(() => normalizeState(config.defaultState, config));
  const [step, setStep] = useState(0);
  const [target, setTarget] = useState<TargetChoice>("all");
  const [expanded, setExpanded] = useState(true);
  const [support, setSupport] = useState<Support>("checking");
  const [quality, setQuality] = useState<Quality>("high");
  const [mobile, setMobile] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [activeKitchen, setActiveKitchen] = useState<string | null>(null);
  // Bumped when a kitchen is chosen, so the 3D view re-frames from the default angle.
  const [fitToken, setFitToken] = useState(0);
  const handleRef = useRef<KitchenCanvasHandle | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // Send window: optional name, area and visit request, plus a reference number.
  const sendRef = useRef<HTMLDialogElement>(null);
  const [reference, setReference] = useState("");
  const [sendName, setSendName] = useState("");
  const [sendArea, setSendArea] = useState("");
  const [sendVisit, setSendVisit] = useState(false);

  useEffect(() => {
    // Client-only, once after mount: restore the design, then capability checks.
    // A link like /design/#start=<kitchen id> wins over the saved design.
    const start = /^#start=([\w-]+)$/.exec(window.location.hash)?.[1];
    const kitchen = start ? kitchens.find((k) => k.id === start) : undefined;
    let saved: KitchenState | null = null;
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      saved = raw ? sanitizeState(JSON.parse(raw), config) : null;
    } catch {
      saved = null;
    }
    const base = saved ?? normalizeState(config.defaultState, config);
    if (kitchen) {
      setState(withKitchen(base, kitchen, config));
      setActiveKitchen(kitchen.id);
      setFitToken((t) => t + 1);
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    } else if (saved) {
      setState(saved);
    }
    setSupport(hasWebGL() ? "ok" : "none");
    setQuality(forcedQuality() ?? (isLowPowerDevice() ? "low" : "high"));
    setMobile(isMobileDevice());
    setReducedMotion(prefersReducedMotion());
    // Runs once: the catalogue and kitchens do not change while the page is open.
  }, []);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Private mode or storage disabled: the design just isn't remembered.
    }
  }, [state]);

  const onWeak = useCallback(() => {
    if (!forcedQuality()) setQuality("low");
  }, []);

  const islandFits = islandSlot(state, dims) !== null;
  const fridge = fridgeFit(state, dims);
  // The island and fridge only count when they fit the chosen walls.
  const effective = useMemo<KitchenState>(
    () => ({ ...state, island: state.island && islandFits, fridge: fridge.slot ? state.fridge : "none" }),
    [state, islandFits, fridge.slot],
  );
  // Dragging a wall slider fires many events; let React skip stale rebuilds.
  // The fit request travels with the design so the camera frames the right one.
  const view = useMemo(() => ({ state, fitToken }), [state, fitToken]);
  const deferred = useDeferredValue(view);

  const update = useCallback((patch: Partial<KitchenState>) => {
    setState((s) => ({ ...s, ...patch }));
    setActiveKitchen(null);
  }, []);

  const applyKitchen = (k: StartKitchen) => {
    setState((s) => withKitchen(s, k, config));
    setActiveKitchen(k.id);
    setFitToken((t) => t + 1);
    setToast(fill(text.startApplied, k.title));
  };

  const summary = summarize(effective, config, text, dims);
  const waHref = whatsappUrl(
    whatsapp.number,
    buildMessage(effective, config, text, whatsapp, dims, { ref: reference, name: sendName, area: sendArea, visit: sendVisit }),
  );
  const openSend = () => {
    setReference(makeReference(whatsapp.refPrefix));
    sendRef.current?.showModal();
  };
  const closeSend = () => sendRef.current?.close();
  const sd = text.sendDialog;
  const field =
    "mt-1 block min-h-12 w-full rounded-md border border-line/60 bg-white px-3 text-base text-ink placeholder:text-muted/70 focus:border-accent";

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  const download = async () => {
    const view = handleRef.current?.snapshot();
    const root = rootRef.current;
    if (!view || !root || busy) return;
    setBusy(true);
    try {
      const css = getComputedStyle(root);
      const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
      const blob = await composeSnapshot(view, brand, text.snapshotTitle, summary, {
        dir,
        displayFont: v("--font-display", "sans-serif"),
        bodyFont: v("--font-sans", "sans-serif"),
        background: v("--brand-light", "#ffffff"),
        ink: v("--brand-ink", "#141414"),
        accent: v("--brand-accent", "#141414"),
        separator: text.separator,
      });
      if (blob) {
        downloadBlob(blob, "kitchen-design.png");
        setToast(text.downloaded);
      }
    } finally {
      setBusy(false);
    }
  };

  const stepKey = STEP_KEYS[step];
  const panelId = `${idPrefix}-panel`;
  const chip =
    "inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white/95 px-3.5 text-sm font-bold text-ink shadow-sm ring-1 ring-ink/10 hover:bg-white";
  const round = "grid size-11 place-items-center rounded-full shadow-sm ring-1 ring-ink/10";

  return (
    <div ref={rootRef} className={`flex flex-col lg:flex-row-reverse ${className}`}>
      {/* Kitchens strip + 3D view */}
      <div className="flex min-h-0 flex-1 flex-col">
        {kitchens.length > 0 && (
          <div className="border-b border-line/25 bg-page px-4 py-2 lg:flex lg:items-center lg:gap-5 lg:px-5 lg:py-3">
            <h2 id={`${idPrefix}-start`} className="font-display text-xs font-bold text-ink lg:shrink-0 lg:text-sm">
              {text.startTitle}
            </h2>
            <ul
              aria-labelledby={`${idPrefix}-start`}
              className="-mx-1 mt-1.5 flex gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none] lg:mt-0 [&::-webkit-scrollbar]:hidden"
            >
              {kitchens.map((k) => {
                const on = activeKitchen === k.id;
                return (
                  <li key={k.id} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => applyKitchen(k)}
                      aria-pressed={on}
                      aria-label={fill(text.startButton, k.title)}
                      title={k.title}
                      className={`block aspect-[5/4] w-15 overflow-hidden rounded-md bg-line/20 ring-offset-2 ring-offset-page transition-shadow lg:w-20 ${
                        on ? "ring-2 ring-accent" : "ring-1 ring-ink/10 hover:ring-ink/40"
                      }`}
                    >
                      <img src={k.thumb.src} srcSet={k.thumb.srcSet} sizes="80px" alt="" width={80} height={64} fetchPriority="low" className="size-full object-cover" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="relative min-h-[220px] flex-1 overflow-hidden bg-[#e9e6e0]">
          {support === "ok" && (
            <div
              className={`absolute inset-0 transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`}
              role="img"
              aria-label={text.viewLabel.replace("{summary}", summary.map(([k, v]) => `${k}: ${v}`).join(text.separator))}
            >
              <KitchenCanvas
                state={deferred.state}
                fitToken={deferred.fitToken}
                config={config}
                quality={quality}
                mobile={mobile}
                reducedMotion={reducedMotion}
                intro
                onReady={() => setReady(true)}
                onWeak={onWeak}
                handleRef={handleRef}
              />
            </div>
          )}
          {support !== "none" && !ready && (
            <div className="absolute inset-0 grid place-items-center" role="status">
              <span className="flex items-center gap-2 text-sm text-muted">
                <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                {text.loading}
              </span>
            </div>
          )}
          {support === "none" && (
            <div className="absolute inset-0 grid place-items-center p-6">
              <p className="max-w-sm text-center text-sm text-muted">{text.noWebgl}</p>
            </div>
          )}

          {/* Presets (only without brand kitchens) at the start, view buttons stacked at the end. */}
          <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
            <div className="pointer-events-auto flex flex-wrap gap-2">
              {kitchens.length === 0 &&
                config.presets.map((p) => (
                  <button key={p.id} type="button" onClick={() => update(p.state)} className={chip}>
                    <Sparkles className="size-4 text-accent" aria-hidden="true" />
                    {p.label}
                  </button>
                ))}
            </div>
            <div className="pointer-events-auto flex flex-col gap-2">
              {support === "ok" && (
                <button
                  type="button"
                  onClick={() => handleRef.current?.resetView()}
                  className={`${round} bg-white/95 text-ink hover:bg-white`}
                  aria-label={text.resetView}
                  title={text.resetView}
                >
                  <RotateCcw className="size-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => update({ night: !state.night })}
                aria-pressed={state.night}
                className={`${round} ${state.night ? "bg-ink text-[#ffcf96]" : "bg-white/95 text-ink hover:bg-white"}`}
                aria-label={text.nightButton}
                title={state.night ? text.dayButton : text.nightButton}
              >
                {state.night ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
              </button>
              {support === "ok" && (
                <button
                  type="button"
                  onClick={download}
                  disabled={!ready || busy}
                  className={`${round} bg-white/95 text-ink hover:bg-white disabled:opacity-50`}
                  aria-label={text.download}
                  title={text.download}
                >
                  <Download className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {ready && (
            <p className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center px-14" aria-hidden="true">
              <span className="rounded-full bg-white/85 px-3 py-0.5 text-center text-xs text-muted">
                <span className="pointer-fine:hidden">{text.dragHint}</span>
                <span className="hidden pointer-fine:inline">{text.dragHintMouse}</span>
              </span>
            </p>
          )}

          <div aria-live="polite" className="pointer-events-none absolute inset-x-3 bottom-9 flex justify-center">
            {toast && <p className="rounded-md bg-ink px-4 py-2.5 text-center text-sm text-page shadow-lg">{toast}</p>}
          </div>
        </div>
        {footnote && <p className="border-t border-line/30 bg-page px-4 py-1.5 text-center text-xs text-muted">{footnote}</p>}
      </div>

      {/* Steps: bottom sheet on phones, side panel on desktop */}
      <section
        aria-labelledby={`${idPrefix}-title`}
        className="relative z-10 flex max-h-[46dvh] flex-col rounded-t-lg border-t border-line/30 bg-white shadow-[0_-8px_24px_rgb(20_20_20/0.08)] lg:max-h-none lg:w-[420px] lg:rounded-none lg:border-t-0 lg:border-e lg:shadow-none"
      >
        <button
          type="button"
          className="flex min-h-10 w-full flex-col items-center pt-2 pb-1 lg:hidden"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => setExpanded((v) => !v)}
        >
          <span className="h-1 w-10 rounded-full bg-line/50" aria-hidden="true" />
          <span className="mt-1 inline-flex items-center gap-1 text-xs text-muted">
            {expanded ? text.hideOptions : text.showOptions}
            {expanded ? <ChevronDown className="size-3.5" aria-hidden="true" /> : <ChevronUp className="size-3.5" aria-hidden="true" />}
          </span>
        </button>

        <h1
          id={`${idPrefix}-title`}
          className="sr-only lg:not-sr-only lg:px-6 lg:pt-6 lg:pb-4 lg:font-display lg:text-2xl lg:font-bold lg:text-ink"
        >
          {text.title}
        </h1>

        <div
          role="tablist"
          aria-label={text.title}
          className="grid grid-cols-6 gap-0.5 px-2 lg:px-4"
          onKeyDown={(e) => {
            // Arrow keys move between steps; the next step is to the right in LTR, to the left in RTL.
            const last = STEP_KEYS.length - 1;
            const forward = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
            const backward = dir === "rtl" ? "ArrowRight" : "ArrowLeft";
            const map: Record<string, number> = { [forward]: step + 1, [backward]: step - 1, Home: 0, End: last };
            if (!(e.key in map)) return;
            e.preventDefault();
            const next = Math.min(last, Math.max(0, map[e.key]));
            setStep(next);
            setExpanded(true);
            document.getElementById(`${idPrefix}-tab-${STEP_KEYS[next]}`)?.focus();
          }}
        >
          {STEP_KEYS.map((key, i) => {
            const active = i === step;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                id={`${idPrefix}-tab-${key}`}
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                aria-controls={panelId}
                onClick={() => {
                  setStep(i);
                  setExpanded(true);
                }}
                className={`flex min-h-12 min-w-0 flex-col items-center justify-center gap-0.5 border-b-2 pb-1.5 pt-1 text-[11px] transition-colors sm:text-xs ${
                  active ? "border-accent font-bold text-ink" : "border-transparent text-muted hover:text-ink"
                }`}
              >
                <span
                  className={`grid size-5 place-items-center rounded-full text-[11px] font-bold tabular-nums ${
                    active ? "bg-accent text-white" : "bg-line/20 text-ink"
                  }`}
                  aria-hidden="true"
                >
                  {i + 1}
                </span>
                <span className="max-w-full truncate">{text.steps[key]}</span>
              </button>
            );
          })}
        </div>

        <div
          id={panelId}
          role="tabpanel"
          aria-labelledby={`${idPrefix}-tab-${stepKey}`}
          className={`relative min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-line/25 px-4 pt-4 pb-3 lg:block lg:px-6 lg:pt-6 ${expanded ? "" : "hidden"}`}
        >
          <StepContent
            step={stepKey}
            state={state}
            config={config}
            text={text}
            islandFits={islandFits}
            fridgeNeededWall={fridge.neededWall}
            target={target}
            setTarget={setTarget}
            update={update}
            idPrefix={idPrefix}
          />
          <div className="mt-5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              className="min-h-11 rounded-md px-3 text-sm text-muted hover:text-ink disabled:invisible"
            >
              {text.back}
            </button>
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(STEP_KEYS.length - 1, s + 1))}
              disabled={step === STEP_KEYS.length - 1}
              className="min-h-11 rounded-md bg-accent px-5 text-sm font-bold text-white hover:bg-accent-hover disabled:invisible"
            >
              {text.next}
            </button>
          </div>
        </div>

        <div className="border-t border-line/25 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:px-6 lg:pb-6">
          <button
            type="button"
            onClick={openSend}
            aria-haspopup="dialog"
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-accent px-3 text-center text-[15px] font-bold text-white transition-colors hover:bg-accent-hover"
          >
            <WhatsAppGlyph className="size-5 shrink-0" />
            {text.send}
          </button>
          {/* Phones: the toast after downloading says the same, and the options need the room. */}
          {support === "ok" && <p className="mt-2 hidden text-xs leading-relaxed text-muted lg:block">{text.attachHint}</p>}
        </div>
      </section>

      {/* Send window: bottom sheet on phones, centred box on larger screens. */}
      <dialog
        ref={sendRef}
        aria-labelledby={`${idPrefix}-send-title`}
        className="m-0 mt-auto max-h-[100dvh] w-full max-w-none overflow-y-auto rounded-t-lg bg-white p-0 text-ink backdrop:bg-black/55 sm:m-auto sm:max-w-md sm:rounded-lg"
        onClick={(e) => {
          if (e.target === e.currentTarget) closeSend();
        }}
      >
        <div className="px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pt-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 pt-1">
              <h2 id={`${idPrefix}-send-title`} className="font-display text-xl font-bold">
                {sd.title}
              </h2>
              <p className="text-sm text-muted">{sd.lead}</p>
            </div>
            <button
              type="button"
              onClick={closeSend}
              aria-label={sd.cancel}
              className="-me-2 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:text-ink"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-3 inline-flex items-center gap-2 rounded-md bg-soft px-3 py-1.5 text-sm">
            <span className="text-muted">{sd.ref}:</span>
            <bdi className="font-bold tabular-nums">{reference}</bdi>
          </p>
          <div className="mt-4 space-y-3">
            <label className="block text-sm font-bold">
              {sd.name}
              <input type="text" autoComplete="name" maxLength={60} value={sendName} onChange={(e) => setSendName(e.target.value)} className={field} />
            </label>
            <label className="block text-sm font-bold">
              {sd.area}
              <input type="text" autoComplete="address-level2" maxLength={60} value={sendArea} onChange={(e) => setSendArea(e.target.value)} className={field} />
            </label>
            <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-line/60 px-3 text-[15px] font-bold has-checked:border-accent">
              <input
                type="checkbox"
                checked={sendVisit}
                onChange={(e) => setSendVisit(e.target.checked)}
                className="size-5 shrink-0"
                style={{ accentColor: "var(--brand-accent)" }}
              />
              {sd.visit}
            </label>
          </div>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setTimeout(closeSend, 0)}
            className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-accent px-3 text-[15px] font-bold text-white transition-colors hover:bg-accent-hover"
          >
            <WhatsAppGlyph className="size-5 shrink-0" />
            {sd.submit}
          </a>
          <button type="button" onClick={closeSend} className="mt-2 flex min-h-11 w-full items-center justify-center rounded-md text-sm font-bold text-muted hover:text-ink">
            {sd.cancel}
          </button>
        </div>
      </dialog>
    </div>
  );
}
