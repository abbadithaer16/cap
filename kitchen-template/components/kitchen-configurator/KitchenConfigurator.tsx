"use client";

import { Camera, Check, ChevronDown, ChevronUp, Download, ImageIcon, LoaderCircle, Moon, RotateCcw, Ruler, Sparkles, Sun, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { CabinetPanel } from "./CabinetPanel";
import { normalizeState, resolveDimensions, sanitizeState, startState } from "./defaults";
import { hasWebGL, isLowPowerDevice, isMobileDevice, prefersReducedMotion } from "./device";
import { fridgeFit, islandSlot } from "./fit";
import { WhatsAppGlyph } from "./icons";
import type { KitchenCanvasHandle } from "./KitchenCanvas";
import {
  addInSpace,
  applyPlannerStyle,
  editUnit,
  hasOpenShelves as openShelves,
  normalizeCabinets,
  parseSelection,
  removeUnit,
  runDefs,
  selectableKeys,
  selectedInfo,
  widthForSpace,
} from "./layout";
import { designInHash, packDesign, unpackDesign } from "./link";
import { buildMessage, makeReference, runName, summarize, whatsappUrl } from "./message";
import { RoomStep } from "./RoomStep";
import { sketchPng, sketchSvg } from "./sketch";
import { composeSnapshot, downloadBlob } from "./snapshot";
import { MEASURED_STEP_KEYS, STEP_KEYS, StepContent } from "./Steps";
import type { TargetChoice } from "./Steps";
import type { BrandInfo, Dimensions, KitchenConfiguratorConfig, KitchenState, MeasureText, SendImageText, StartKitchen, Unit, WhatsAppTarget } from "./types";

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
  /** Show the kitchens strip above the 3D view (off when the page shows the kitchens itself). Default true. */
  kitchenStrip?: boolean;
  /** Heading level of the configurator title (h2 when the page already has an h1). Default "h1". */
  titleTag?: "h1" | "h2";
  /** Send window in two steps: the message, then the picture of the design (see SendImageText). */
  sendImage?: SendImageText;
}

/**
 * The pictures for the send window, made when it opens: the design, and with
 * real measurements the top-view sketch first. The visitor's own photo is
 * added in front of them when they attach one.
 */
type Shot = { state: "busy" } | { state: "none" } | { state: "ready"; files: File[] };

type Support = "checking" | "ok" | "none";
type Quality = "high" | "low";

/** `?quality=high|low` forces a quality level (handy on a slow demo laptop). */
function forcedQuality(): Quality | null {
  const q = new URLSearchParams(window.location.search).get("quality");
  return q === "high" || q === "low" ? q : null;
}

const fill = (s: string, name: string) => s.replace("{name}", name);
const fillVars = (s: string, vars: Record<string, string>) => s.replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);
const fmt = (n: number) => String(Math.round(n * 10) / 10);
/** Edits that can be undone, at most. */
const HISTORY = 40;

/**
 * Apply a kitchen's options on top of the current design (layout and walls
 * stay, unless the kitchen has a shape of its own). Cabinets start again
 * from the automatic layout plus the kitchen's cabinet options.
 *
 * With real measurements the kitchen is a style only: its colours, doors,
 * worktop, handles, appliances and lights go on the visitor's own room,
 * whose shape, walls, island and fixed points never change.
 */
function withKitchen(s: KitchenState, k: StartKitchen, config: KitchenConfiguratorConfig, dims: Dimensions) {
  const { layout: _layout, walls: _walls, ...look } = k.state;
  if (s.room) {
    const { island: _island, islandTop: _top, room: _room, cabinets: _cabinets, fridgePosition: _pos, seating: _seating, table: _table, ...style } = look;
    // A fridge point means the visitor has a fridge: a style without one keeps theirs.
    if (s.room.fridge && style.fridge === "none" && s.fridge !== "none") delete style.fridge;
    const next = normalizeState({ ...s, ...style, colors: { ...s.colors, ...(style.colors ?? {}) }, cabinets: undefined }, config);
    return config.planner ? applyPlannerStyle(next, dims, k.planner, config.planner) : next;
  }
  const shape = k.shape ? { layout: k.shape.layout, walls: [...k.shape.walls] as KitchenState["walls"] } : {};
  const next = normalizeState({ ...s, ...look, ...shape, colors: { ...s.colors, ...(look.colors ?? {}) }, cabinets: undefined }, config);
  return config.planner ? applyPlannerStyle(next, dims, k.planner, config.planner) : next;
}

/** The visitor's photo, at most 1600 px on its long side, as JPEG (the original if it can't be read). */
async function compressPhoto(file: File, name: string): Promise<File> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    return blob ? new File([blob], name, { type: "image/jpeg" }) : file;
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const canShareFiles = (files: File[]) =>
  files.length > 0 && typeof navigator !== "undefined" && typeof navigator.canShare === "function" && navigator.canShare({ files });

export function KitchenConfigurator({
  config,
  whatsapp,
  brand,
  dir = "ltr",
  kitchens = [],
  footnote,
  className = "",
  kitchenStrip = true,
  titleTag: Title = "h1",
  sendImage,
}: KitchenConfiguratorProps) {
  const text = config.text;
  const dims = useMemo(() => resolveDimensions(config), [config]);
  const idPrefix = useId().replace(/:/g, "");
  // Real measurements: the first step is the visitor's own kitchen, brand kitchens are styles.
  const measured = Boolean(config.realMeasurements);
  const mt: MeasureText = text.measure;
  const stepKeys: readonly (typeof STEP_KEYS[number] | typeof MEASURED_STEP_KEYS[number])[] = measured ? MEASURED_STEP_KEYS : STEP_KEYS;

  const [state, setState] = useState<KitchenState>(() => startState(config));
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
  // The brand kitchen whose style was applied last (named in the message; its cabinet options come back after a size change).
  const [style, setStyle] = useState<StartKitchen | null>(null);
  const styleRef = useRef(style);
  styleRef.current = style;
  // Dimension lines and labels in the 3D view (real measurements only).
  const [showDims, setShowDims] = useState(true);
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
  // Two-step send (sendImage): message sent, picture ready, picture shared.
  const [sentText, setSentText] = useState(false);
  const [shot, setShot] = useState<Shot>({ state: "busy" });
  const [shared, setShared] = useState(false);
  const shotRun = useRef(0);
  // Real measurements: the visitor's photo and the link that opens this design.
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [designLink, setDesignLink] = useState("");
  // Cabinet planner: selected cabinet ("run|zone|id"), error message, undo history.
  const [selected, setSelected] = useState<string | null>(null);
  /** Selected cabinet shown open in 3D (doors / drawers out). */
  const [openSel, setOpenSel] = useState<string | null>(null);
  const [panelError, setPanelError] = useState<string | null>(null);
  const history = useRef<KitchenState[]>([]);
  const [historySize, setHistorySize] = useState(0);
  const stateRef = useRef(state);
  stateRef.current = state;
  const [accent, setAccent] = useState("#F5821F");

  /** Open a design sent as a link (#d=...): the exact kitchen, measurements included. */
  const openDesignLink = useCallback(
    (code: string) => {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      unpackDesign(code)
        .then((raw) => {
          const loaded = sanitizeState(raw, config);
          if (!loaded) return;
          stateRef.current = loaded;
          setState(loaded);
          setActiveKitchen(null);
          setStyle(null);
          setFitToken((t) => t + 1);
        })
        .catch(() => undefined);
    },
    [config],
  );

  useEffect(() => {
    // Client-only, once after mount: restore the design, then capability checks.
    // A link like /design/#start=<kitchen id> wins over the saved design,
    // and a design link (#d=...) over both.
    const start = /^#start=([\w-]+)$/.exec(window.location.hash)?.[1];
    const kitchen = start ? kitchens.find((k) => k.id === start) : undefined;
    const link = designInHash(window.location.hash);
    let saved: KitchenState | null = null;
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      saved = raw ? sanitizeState(JSON.parse(raw), config) : null;
    } catch {
      saved = null;
    }
    const base = saved ?? startState(config);
    if (link) {
      openDesignLink(link);
    } else if (kitchen) {
      setState(withKitchen(base, kitchen, config, resolveDimensions(config)));
      setActiveKitchen(kitchen.id);
      setStyle(kitchen);
      setFitToken((t) => t + 1);
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    } else if (saved) {
      setState(saved);
    }
    const brandAccent = rootRef.current && getComputedStyle(rootRef.current).getPropertyValue("--brand-accent").trim();
    if (brandAccent) setAccent(brandAccent);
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

  const wallName = useCallback(
    (run: string) => {
      if (run === "island") return text.planner.islandName;
      const s = stateRef.current;
      const index = run === "main" ? 0 : run === "side" ? 1 : 2;
      // Measured rooms name the real walls (Wall A, B, C).
      const wall = s.room ? runDefs(s, dims).find((r) => r.key === run)?.wallIndex : undefined;
      return runName(s, text, wall ?? index);
    },
    [text, dims],
  );

  /** Set a new design, keeping edited cabinet runs valid (and saying when one had to be reset). */
  const commit = useCallback(
    (next: KitchenState) => {
      const { state: fixed, reset } = normalizeCabinets(next, dims);
      stateRef.current = fixed;
      setState(fixed);
      if (reset.length) setToast(reset.map((r) => text.planner.reset.replace("{wall}", wallName(r))).join(" "));
    },
    [dims, text, wallName],
  );

  const update = useCallback(
    (patch: Partial<KitchenState>) => {
      commit({ ...stateRef.current, ...patch });
      setActiveKitchen(null);
    },
    [commit],
  );

  /* Cabinet planner ------------------------------------------------ */
  const planner = config.planner;
  const sel = selected ? parseSelection(selected) : null;
  const info = sel ? selectedInfo(state, sel, dims) : null;
  useEffect(() => {
    if (selected && !info) setSelected(null);
  }, [selected, info]);

  const remember = (s: KitchenState) => {
    history.current.push(s);
    if (history.current.length > HISTORY) history.current.shift();
    setHistorySize(history.current.length);
  };
  const pick = useCallback((key: string) => {
    setOpenSel(null);
    setSelected(key);
    setPanelError(null);
    setExpanded(true);
  }, []);
  const editSelected = (change: (u: Unit) => Unit) => {
    if (!sel) return;
    const before = stateRef.current;
    const res = editUnit(before, sel, dims, change);
    if ("error" in res) {
      setPanelError(text.planner.noRoom.replace("{free}", fmt(res.error.free)).replace("{need}", fmt(res.error.need)));
      return;
    }
    remember(before);
    setPanelError(null);
    commit(res.state);
    setActiveKitchen(null);
    if (res.id && res.id !== sel.id) setSelected(`${sel.run}|${sel.zone}|${res.id}`);
  };
  const removeSelected = () => {
    if (!sel) return;
    remember(stateRef.current);
    setPanelError(null);
    commit(removeUnit(stateRef.current, sel, dims));
  };
  const addHere = () => {
    if (!sel || !info || !planner) return;
    const w = widthForSpace(info.unit.w, planner);
    const added = w ? addInSpace(stateRef.current, sel, dims, w, "door") : null;
    if (!added) return;
    remember(stateRef.current);
    setPanelError(null);
    commit(added.state);
    setSelected(`${sel.run}|${sel.zone}|${added.id}`);
  };
  const undo = () => {
    const prev = history.current.pop();
    setHistorySize(history.current.length);
    if (!prev) return;
    setPanelError(null);
    commit(prev);
  };
  const stepSelection = (d: 1 | -1) => {
    const keys = selectableKeys(stateRef.current, dims);
    if (!keys.length) return;
    const i = selected ? keys.indexOf(selected) : -1;
    setOpenSel(null);
    setSelected(keys[(i + d + keys.length) % keys.length]);
    setPanelError(null);
  };
  const closePanel = () => {
    setOpenSel(null);
    setSelected(null);
    setPanelError(null);
  };

  /**
   * A change to the measured room (shape, walls, openings, points, island):
   * the cabinets are fitted again (undoable when they had been edited), with
   * the applied style's cabinet options.
   */
  const updateRoom = (patch: Partial<KitchenState>) => {
    const before = stateRef.current;
    if (before.cabinets) remember(before);
    let next = normalizeState({ ...before, ...patch, cabinets: undefined }, config);
    const k = styleRef.current;
    if (k && config.planner) next = applyPlannerStyle(next, dims, k.planner, config.planner);
    commit(next);
  };

  const applyKitchen = (k: StartKitchen) => {
    // Undoable: it replaces the visitor's cabinet edits.
    remember(stateRef.current);
    setState((s) => withKitchen(s, k, config, dims));
    setActiveKitchen(k.id);
    setStyle(k);
    setFitToken((t) => t + 1);
    setToast(fill(measured ? mt.styleApplied : text.startApplied, k.title));
  };
  const applyRef = useRef(applyKitchen);
  applyRef.current = applyKitchen;

  // Links to #start=<kitchen id> on the same page (e.g. kitchen cards above
  // the configurator) load that kitchen and bring the configurator into view.
  // A design link (#d=...) opened on the same page loads that design.
  useEffect(() => {
    const onHash = () => {
      const link = designInHash(window.location.hash);
      if (link) {
        openDesignLink(link);
        rootRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
        return;
      }
      const id = /^#start=([\w-]+)$/.exec(window.location.hash)?.[1];
      const kitchen = id ? kitchens.find((k) => k.id === id) : undefined;
      if (!kitchen) return;
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      applyRef.current(kitchen);
      rootRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [kitchens, openDesignLink]);

  const summary = summarize(effective, config, text, dims);
  // Only with shelf colours in the catalogue: does the design have open shelves to colour?
  const hasOpenShelves = useMemo(
    () => Boolean(config.shelfColors?.length) && openShelves(effective, dims),
    [config.shelfColors, effective, dims],
  );
  const waHref = whatsappUrl(
    whatsapp.number,
    buildMessage(effective, config, text, whatsapp, dims, {
      ref: reference,
      name: sendName,
      area: sendArea,
      visit: sendVisit,
      ...(measured ? { style: style?.title, link: designLink || undefined, photo: Boolean(photo) } : {}),
    }),
  );
  const openSend = () => {
    const ref = makeReference(whatsapp.refPrefix);
    setReference(ref);
    // "I don't know my sizes" asks for a measurement visit.
    if (stateRef.current.room?.unknown) setSendVisit(true);
    sendRef.current?.showModal();
    if (measured) {
      setDesignLink("");
      packDesign(stateRef.current, startState(config))
        .then((code) => setDesignLink(`${window.location.origin}${window.location.pathname}#d=${code}`))
        .catch(() => undefined);
    }
    if (sendImage) void prepareShot(ref);
  };
  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    setPhotoBusy(true);
    try {
      setPhoto(await compressPhoto(file, `my-kitchen-${reference || "photo"}.jpg`));
      setShared(false);
    } finally {
      setPhotoBusy(false);
    }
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

  /** The current 3D view with the brand and the chosen options underneath, as a PNG. */
  const makeImage = async (title: string) => {
    const view = handleRef.current?.snapshot();
    const root = rootRef.current;
    if (!view || !root) return null;
    const css = getComputedStyle(root);
    const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
    return composeSnapshot(view, brand, title, summary, {
      dir,
      displayFont: v("--font-display", "sans-serif"),
      bodyFont: v("--font-sans", "sans-serif"),
      background: v("--brand-light", "#ffffff"),
      ink: v("--brand-ink", "#141414"),
      accent: v("--brand-accent", "#141414"),
      separator: text.separator,
    });
  };

  const download = async () => {
    if (busy || !handleRef.current || !rootRef.current) return;
    setBusy(true);
    try {
      const blob = await makeImage(text.snapshotTitle);
      if (blob) {
        downloadBlob(blob, "kitchen-design.png");
        setToast(text.downloaded);
      }
    } finally {
      setBusy(false);
    }
  };

  /** The top-view sketch with every wall length, as a PNG (real measurements). */
  const makeSketch = async (ref: string) => {
    const s = stateRef.current;
    if (!s.room) return null;
    const css = rootRef.current ? getComputedStyle(rootRef.current) : null;
    const font = css?.getPropertyValue("--font-sans").trim() || "sans-serif";
    const sk = sketchSvg(s, dims, {
      accent,
      ink: "#2b2925",
      wallNames: mt.wallNames,
      cm: mt.cm,
      pointLetters: mt.sketchLetters,
      title: `${brand.name} · ${mt.sketchTitle} · ${ref}`,
      font,
    });
    return sketchPng(sk.svg, sk.width, sk.height, 1400);
  };

  // The pictures are made when the send window opens: phones share files
  // only straight from a tap, with nothing to wait for in between.
  const prepareShot = async (ref: string) => {
    const run = ++shotRun.current;
    setSentText(false);
    setShared(false);
    if (support !== "ok" && !measured) {
      setShot({ state: "none" });
      return;
    }
    setShot({ state: "busy" });
    const files: File[] = [];
    try {
      const sketch = measured ? await makeSketch(ref) : null;
      if (sketch) files.push(new File([sketch], `kitchen-sizes-${ref}.png`, { type: "image/png" }));
    } catch {
      // No sketch: the measurements are in the message anyway.
    }
    try {
      const blob = support === "ok" ? await makeImage(`${text.snapshotTitle} · ${ref}`) : null;
      if (blob) files.push(new File([blob], `kitchen-design-${ref}.png`, { type: "image/png" }));
    } catch {
      // No picture: the window falls back to the message alone.
    }
    if (run === shotRun.current) setShot(files.length ? { state: "ready", files } : { state: "none" });
  };

  /** Everything to share: the visitor's photo first, then the sketch and the design. */
  const shareFiles = useMemo(() => (shot.state === "ready" ? [...(photo ? [photo] : []), ...shot.files] : []), [shot, photo]);
  const canShare = useMemo(() => canShareFiles(shareFiles), [shareFiles]);

  const shareShot = async () => {
    if (!shareFiles.length) return;
    if (canShare) {
      try {
        await navigator.share({ files: shareFiles });
        setShared(true);
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    for (const f of shareFiles) downloadBlob(f, f.name);
    setShared(true);
  };
  /** Name of a picture in the send window ("your kitchen photo", "the sizes sketch", "the design"). */
  const imageName = (f: File) => (f === photo ? mt.images.photo : f.name.startsWith("kitchen-sizes") ? mt.images.sketch : mt.images.view);

  const stepKey = stepKeys[step];
  const panelId = `${idPrefix}-panel`;
  const chip =
    "inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white/95 px-3.5 text-sm font-bold text-ink shadow-sm ring-1 ring-ink/10 hover:bg-white";
  const round = "grid size-11 place-items-center rounded-full shadow-sm ring-1 ring-ink/10";

  return (
    <div ref={rootRef} className={`flex flex-col lg:flex-row-reverse ${className}`}>
      {/* Kitchens strip + 3D view */}
      <div className="flex min-h-0 flex-1 flex-col">
        {kitchens.length > 0 && kitchenStrip && (
          <div className="border-b border-line/25 bg-page px-4 py-2 lg:flex lg:items-center lg:gap-5 lg:px-5 lg:py-3">
            <h2 id={`${idPrefix}-start`} className="font-display text-xs font-bold text-ink lg:shrink-0 lg:text-sm">
              {measured ? mt.styleTitle : text.startTitle}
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
                      aria-label={fill(measured ? mt.styleButton : text.startButton, k.title)}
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
                showDims={measured && showDims}
                fitToken={deferred.fitToken}
                selectedKey={planner ? selected : null}
                openKey={planner && openSel === selected ? openSel : null}
                onPick={planner ? pick : undefined}
                accent={accent}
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
          <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex items-start justify-between gap-2">
            <div className="pointer-events-auto flex flex-wrap gap-2">
              {measured && support === "ok" && (
                <button type="button" onClick={() => setShowDims((v) => !v)} aria-pressed={showDims} className={`${chip} ${showDims ? "ring-2 ring-accent" : ""}`}>
                  <Ruler className="size-4 text-accent" aria-hidden="true" />
                  {mt.showDims}
                </button>
              )}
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
            <p className="pointer-events-none absolute inset-x-0 bottom-2 z-10 flex justify-center px-14" aria-hidden="true">
              <span className="rounded-full bg-white/85 px-3 py-0.5 text-center text-xs text-muted">
                <span className="pointer-fine:hidden">{planner ? text.planner.tapHint : text.dragHint}</span>
                <span className="hidden pointer-fine:inline">{planner ? text.planner.tapHintMouse : text.dragHintMouse}</span>
              </span>
            </p>
          )}

          <div aria-live="polite" className="pointer-events-none absolute inset-x-3 bottom-9 z-10 flex justify-center">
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
          aria-controls={info ? `${panelId}-cabinet` : panelId}
          onClick={() => setExpanded((v) => !v)}
        >
          <span className="h-1 w-10 rounded-full bg-line/50" aria-hidden="true" />
          <span className="mt-1 inline-flex items-center gap-1 text-xs text-muted">
            {expanded ? text.hideOptions : text.showOptions}
            {expanded ? <ChevronDown className="size-3.5" aria-hidden="true" /> : <ChevronUp className="size-3.5" aria-hidden="true" />}
          </span>
        </button>

        <Title
          id={`${idPrefix}-title`}
          className={info ? "sr-only" : "sr-only lg:not-sr-only lg:px-6 lg:pt-6 lg:pb-4 lg:font-display lg:text-2xl lg:font-bold lg:text-ink"}
        >
          {text.title}
        </Title>

        {info && planner && (
          <div id={`${panelId}-cabinet`} className={`min-h-0 flex-1 flex-col ${expanded ? "flex" : "hidden"} lg:flex`}>
            <CabinetPanel
              info={info}
              state={state}
              config={config}
              planner={planner}
              text={text}
              where={wallName(info.sel.run)}
              error={panelError}
              idPrefix={idPrefix}
              onEdit={editSelected}
              onRemove={removeSelected}
              onAddHere={addHere}
              onFridge={(kind) => {
                remember(stateRef.current);
                update({ fridge: kind });
              }}
              onUndo={undo}
              canUndo={historySize > 0}
              onDone={closePanel}
              onPrev={() => stepSelection(-1)}
              onNext={() => stepSelection(1)}
              isOpen={openSel === selected}
              onToggleOpen={() => setOpenSel((o) => (o === selected ? null : selected))}
            />
          </div>
        )}

        <div
          role="tablist"
          aria-label={text.title}
          hidden={!!info}
          className="grid grid-cols-6 gap-0.5 px-2 lg:px-4"
          onKeyDown={(e) => {
            // Arrow keys move between steps; the next step is to the right in LTR, to the left in RTL.
            const last = stepKeys.length - 1;
            const forward = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
            const backward = dir === "rtl" ? "ArrowRight" : "ArrowLeft";
            const map: Record<string, number> = { [forward]: step + 1, [backward]: step - 1, Home: 0, End: last };
            if (!(e.key in map)) return;
            e.preventDefault();
            const next = Math.min(last, Math.max(0, map[e.key]));
            setStep(next);
            setExpanded(true);
            document.getElementById(`${idPrefix}-tab-${stepKeys[next]}`)?.focus();
          }}
        >
          {stepKeys.map((key, i) => {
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
                <span className="line-clamp-2 max-w-full text-center leading-tight">{text.steps[key]}</span>
              </button>
            );
          })}
        </div>

        <div
          id={panelId}
          role="tabpanel"
          aria-labelledby={`${idPrefix}-tab-${stepKey}`}
          hidden={!!info}
          className={`relative min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-line/25 px-4 pt-4 pb-3 lg:block lg:px-6 lg:pt-6 ${expanded ? "" : "hidden"}`}
        >
          {stepKey === "room" ? (
            <RoomStep state={state} config={config} dims={dims} accent={accent} update={updateRoom} idPrefix={idPrefix} />
          ) : (
            <StepContent
              step={stepKey}
              state={state}
              config={config}
              text={text}
              islandFits={islandFits}
              fridgeNeededWall={fridge.neededWall}
              hasOpenShelves={hasOpenShelves}
              target={target}
              setTarget={setTarget}
              update={update}
              idPrefix={idPrefix}
            />
          )}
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
              onClick={() => setStep((s) => Math.min(stepKeys.length - 1, s + 1))}
              disabled={step === stepKeys.length - 1}
              className="min-h-11 rounded-md bg-accent px-5 text-sm font-bold text-white hover:bg-accent-hover disabled:invisible"
            >
              {text.next}
            </button>
          </div>
        </div>

        <div hidden={!!info} className="border-t border-line/25 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:px-6 lg:pb-6">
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
          {support === "ok" && !sendImage && <p className="mt-2 hidden text-xs leading-relaxed text-muted lg:block">{text.attachHint}</p>}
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
            {measured && (
              <PhotoField
                text={mt}
                photo={photo}
                busy={photoBusy}
                onPick={(f) => void pickPhoto(f)}
                onRemove={() => {
                  setPhoto(null);
                  setShared(false);
                }}
              />
            )}
          </div>
          {sendImage && shot.state !== "none" ? (
            <SendSteps
              text={
                measured
                  ? {
                      ...sendImage,
                      imageStep: mt.shareStep,
                      share: mt.share,
                      shareHint: fillVars(mt.shareHint, { brand: brand.name }),
                      saveHint: mt.shareFallback,
                    }
                  : sendImage
              }
              waHref={waHref}
              submit={sd.submit}
              sentText={sentText}
              onSentText={() => setSentText(true)}
              ready={shot.state === "ready" && !photoBusy}
              canShare={canShare}
              shared={shared}
              onShare={shareShot}
              saves={
                measured && !canShare
                  ? shareFiles.map((f) => ({
                      label: fill(mt.save, imageName(f)),
                      onSave: () => {
                        downloadBlob(f, f.name);
                        setShared(true);
                      },
                    }))
                  : undefined
              }
            />
          ) : (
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
          )}
          <button type="button" onClick={closeSend} className="mt-2 flex min-h-11 w-full items-center justify-center rounded-md text-sm font-bold text-muted hover:text-ink">
            {sendImage && sentText ? sendImage.done : sd.cancel}
          </button>
        </div>
      </dialog>
    </div>
  );
}

const sendButton = "mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-md px-3 text-center text-[15px] font-bold transition-colors";
const sendMain = "bg-accent text-white hover:bg-accent-hover";
const sendOther = "border border-accent text-ink hover:bg-accent/15";

/** Number of a send step, or a tick once it is done. */
function StepMark({ n, done }: { n: number; done: boolean }) {
  return (
    <span
      className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold tabular-nums ${done ? "bg-accent text-white" : "border border-line text-muted"}`}
      aria-hidden="true"
    >
      {done ? <Check className="size-3.5" strokeWidth={3} /> : n}
    </span>
  );
}

/** "Attach a photo of your kitchen": camera or gallery, optional. */
function PhotoField({
  text,
  photo,
  busy,
  onPick,
  onRemove,
}: {
  text: MeasureText;
  photo: File | null;
  busy: boolean;
  onPick: (file: File | undefined) => void;
  onRemove: () => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!photo) {
      setUrl(null);
      return;
    }
    const u = URL.createObjectURL(photo);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [photo]);
  const input = (
    <input
      type="file"
      accept="image/*"
      className="sr-only"
      onChange={(e) => {
        onPick(e.target.files?.[0]);
        e.target.value = "";
      }}
    />
  );
  const small = "inline-flex min-h-10 cursor-pointer items-center rounded-md border border-line/60 px-3 text-sm font-bold has-focus-visible:ring-2 has-focus-visible:ring-accent";
  if (busy) {
    return (
      <p className="flex min-h-14 items-center gap-2 rounded-md border border-dashed border-line/70 px-3 text-sm text-muted" role="status">
        <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
        {text.photoBusy}
      </p>
    );
  }
  if (photo && url) {
    return (
      <div className="flex items-center gap-3 rounded-md border border-accent/60 p-2">
        <img src={url} alt={text.images.photo} className="size-16 shrink-0 rounded object-cover" />
        <div className="flex min-w-0 flex-1 flex-wrap gap-2">
          <label className={small}>
            {text.photoChange}
            {input}
          </label>
          <button type="button" onClick={onRemove} className={`${small} text-muted hover:text-ink`}>
            {text.photoRemove}
          </button>
        </div>
      </div>
    );
  }
  return (
    <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-md border border-dashed border-line/70 px-3 py-2 hover:border-accent has-focus-visible:ring-2 has-focus-visible:ring-accent">
      <Camera className="size-5 shrink-0 text-accent" aria-hidden="true" />
      <span className="min-w-0">
        <span className="block text-[15px] font-bold">{text.photo}</span>
        <span className="block text-xs text-muted">{text.photoHint}</span>
      </span>
      {input}
    </label>
  );
}

/**
 * Send window in two steps: 1. the message (a WhatsApp link: text only),
 * 2. the pictures, through the share menu, where the chat just opened in
 * step 1 comes first, or as downloads to attach.
 */
function SendSteps({
  text,
  waHref,
  submit,
  sentText,
  onSentText,
  ready,
  canShare,
  shared,
  onShare,
  saves,
}: {
  text: SendImageText;
  waHref: string;
  submit: string;
  sentText: boolean;
  onSentText: () => void;
  ready: boolean;
  canShare: boolean;
  shared: boolean;
  onShare: () => void;
  /** Without file sharing: one download button per picture (instead of one button). */
  saves?: { label: string; onSave: () => void }[];
}) {
  const share = ready && canShare;
  return (
    <ol className="mt-5 space-y-4">
      <li>
        <p className="flex items-center gap-2 text-sm font-bold">
          <StepMark n={1} done={sentText} />
          {text.textStep}
        </p>
        <a href={waHref} target="_blank" rel="noopener noreferrer" onClick={onSentText} className={`${sendButton} ${sentText ? sendOther : sendMain}`}>
          <WhatsAppGlyph className="size-5 shrink-0" />
          {submit}
        </a>
      </li>
      <li>
        <p className="flex items-center gap-2 text-sm font-bold">
          <StepMark n={2} done={shared} />
          {text.imageStep}
        </p>
        {ready && !share && saves?.length ? (
          <>
            <p className="mt-1.5 text-sm leading-relaxed">{text.saveHint}</p>
            {saves.map((s) => (
              <button key={s.label} type="button" onClick={s.onSave} className={`${sendButton} ${sendOther}`}>
                <Download className="size-5 shrink-0" aria-hidden="true" />
                {s.label}
              </button>
            ))}
          </>
        ) : (
          <>
            <button type="button" onClick={onShare} disabled={!ready} aria-busy={!ready} className={`${sendButton} ${sentText && !shared ? sendMain : sendOther} disabled:opacity-60`}>
              {ready ? <ImageIcon className="size-5 shrink-0" aria-hidden="true" /> : <LoaderCircle className="size-5 shrink-0 animate-spin" aria-hidden="true" />}
              {ready ? (share ? text.share : text.save) : text.preparing}
            </button>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">{ready && !share ? text.saveHint : text.shareHint}</p>
          </>
        )}
      </li>
    </ol>
  );
}
