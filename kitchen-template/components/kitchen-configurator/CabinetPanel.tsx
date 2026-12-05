"use client";

import { ChevronLeft, ChevronRight, DoorClosed, DoorOpen, Plus, Trash2, Undo2 } from "lucide-react";
import type { ReactNode } from "react";

import { END_ID, accessoryTargets, canOpen, widthForSpace } from "./layout";
import type { SelectedInfo } from "./layout";
import { Chips, Note, SectionTitle, Swatch, Switch } from "./Steps";
import { DEFAULT_SINK } from "./layout";
import type { ConfiguratorText, GlassSpec, KitchenConfiguratorConfig, KitchenState, PlannerConfig, SinkSpec, Unit } from "./types";

export interface CabinetPanelProps {
  info: SelectedInfo;
  state: KitchenState;
  config: KitchenConfiguratorConfig;
  planner: PlannerConfig;
  text: ConfiguratorText;
  /** Name of the wall (or island) the cabinet is on. */
  where: string;
  error: string | null;
  idPrefix: string;
  onEdit: (change: (u: Unit) => Unit) => void;
  onRemove: () => void;
  onAddHere: () => void;
  onFridge: (kind: "integrated" | "steel") => void;
  onUndo: () => void;
  canUndo: boolean;
  onDone: () => void;
  onPrev: () => void;
  onNext: () => void;
  /** Whether the cabinet is shown open in 3D, and the toggle. */
  isOpen: boolean;
  onToggleOpen: () => void;
}

const fmt = (n: number) => String(Math.round(n * 10) / 10);

/** Cabinet editor: bottom sheet content on phones, side panel on desktop. */
export function CabinetPanel(props: CabinetPanelProps) {
  const { info, planner, text, error, idPrefix, onEdit } = props;
  const t = text.planner;
  const { unit, sel } = info;
  // Free space only exists in base / wall lists (the fridge panel has no cabinet of its own).
  const isFree = (sel.zone === "base" || sel.zone === "wall") && unit.kind === "filler";
  const zone = sel.run === "island" ? t.zones.island : isFree ? t.zones.free : sel.zone === "cornerStart" || sel.zone === "cornerEnd" ? t.zones.corner : t.zones[sel.zone as "base" | "wall" | "tall" | "fridge"];
  const inList = sel.zone === "base" || sel.zone === "wall";
  const base = sel.zone === "base";
  const title = inList ? `${zone} · ${fmt(unit.w)} ${t.cm}` : zone;
  const chimney = unit.hood === "chimney60" || unit.hood === "chimney90";
  const lockedWidth =
    unit.kind === "sink" ? t.widthFollowsSink : (base && unit.kind === "appliance") || (!base && unit.kind === "appliance" && chimney) ? t.widthFollowsAppliance : null;

  // Type change: keep the width, set the defaults a kind needs.
  const setKind = (kind: Unit["kind"]) =>
    onEdit((u) => {
      const next: Unit = { id: u.id, w: u.w, kind, hob: u.hob ?? null, accessory: null };
      if (kind === "sink") {
        next.sink = u.sink ?? { size: "single60", material: "steel", tap: "chrome" };
        next.w = planner.sinks.find((s) => s.id === next.sink!.size)?.w ?? 60;
        next.hob = null;
      }
      if (base && kind === "appliance") {
        next.appliance = u.appliance ?? "oven";
        next.w = planner.appliances.find((a) => a.id === next.appliance)?.w ?? 60;
      }
      if (!base && kind === "appliance") next.hood = u.hood ?? "hidden";
      if (kind === "glass") next.glass = u.glass ?? { type: "clear", frame: "black", led: true };
      return next;
    });

  const kinds = sel.zone === "wall" ? planner.wall : planner.base;
  const freeMin = Math.min(...planner.widths);

  let body: ReactNode = null;
  if (isFree) {
    const w = widthForSpace(unit.w, planner);
    body = (
      <div className="space-y-3">
        <p className="text-sm text-ink">{t.freeSpace.replace("{free}", fmt(unit.w))}</p>
        {w ? (
          <button
            type="button"
            onClick={props.onAddHere}
            className="inline-flex min-h-11 items-center gap-2 rounded-md bg-accent px-4 text-sm font-bold text-white hover:bg-accent-hover"
          >
            <Plus className="size-4" aria-hidden="true" />
            {t.addHere}
          </button>
        ) : (
          <Note>{t.tooNarrow.replace("{min}", String(freeMin))}</Note>
        )}
      </div>
    );
  } else if (sel.zone === "fridge") {
    const current = props.state.fridge === "integrated" ? "integrated" : "freestanding";
    body = (
      <div className="space-y-3">
        <Chips
          name={`${idPrefix}-fridge-kind`}
          options={planner.fridges}
          value={current}
          onChange={(v) => props.onFridge(v === "integrated" ? "integrated" : "steel")}
        />
        <Note>{t.fridgeNote}</Note>
      </div>
    );
  } else if (sel.zone === "cornerStart" || sel.zone === "cornerEnd") {
    body = (
      <div className="space-y-5">
        <Note>{t.cornerNote}</Note>
        <AccessoryOptions {...props} />
      </div>
    );
  } else if (sel.zone === "tall") {
    body = (
      <section className="space-y-2.5">
        <SectionTitle>{t.type}</SectionTitle>
        <Chips
          name={`${idPrefix}-tall`}
          options={planner.tall}
          value={unit.kind as "pantry"}
          onChange={(v) => onEdit((u) => ({ ...u, kind: v, accessory: null, ...(v === "glass" ? { glass: u.glass ?? DEFAULT_TALL_GLASS } : {}) }))}
        />
        {unit.kind === "glass" ? (
          <div className="pt-3">
            <GlassOptions {...props} />
          </div>
        ) : (
          <div className="pt-3">
            <AccessoryOptions {...props} />
          </div>
        )}
      </section>
    );
  } else {
    const narrow = planner.accessories.find((a) => a.id === unit.accessory)?.widths;
    const list = narrow?.length ? narrow : planner.widths;
    const widths = list.includes(Math.round(unit.w)) ? list : [...list, Math.round(unit.w)].sort((a, b) => a - b);
    body = (
      <div className="space-y-5">
        <section className="space-y-2.5">
          <SectionTitle>{t.type}</SectionTitle>
          <Chips name={`${idPrefix}-kind`} options={kinds as { id: Unit["kind"]; label: string }[]} value={unit.kind} onChange={setKind} />
        </section>
        <section className="space-y-2.5">
          <SectionTitle>{t.width}</SectionTitle>
          {lockedWidth ? (
            <Note>{lockedWidth}</Note>
          ) : (
            <Chips
              name={`${idPrefix}-width`}
              options={widths.map((w) => ({ id: String(w), label: `${w} ${t.cm}` }))}
              value={String(Math.round(unit.w))}
              onChange={(v) => onEdit((u) => ({ ...u, w: Number(v) }))}
            />
          )}
          {!lockedWidth && <FitMessage error={error} free={info.free} text={text} />}
        </section>
        {unit.kind === "glass" && <GlassOptions {...props} />}
        {unit.kind === "sink" && <SinkOptions {...props} />}
        {base && unit.kind === "appliance" && <ApplianceOptions {...props} />}
        {base && HOB_KINDS.has(unit.kind) && unit.appliance !== "cooker" && unit.appliance !== "dishwasher" && <HobOptions {...props} />}
        {sel.zone === "wall" && unit.kind === "appliance" && <HoodOptions {...props} />}
        <AccessoryOptions {...props} />
        {unit.id !== END_ID && (
          <button
            type="button"
            onClick={props.onRemove}
            className="inline-flex min-h-11 items-center gap-2 rounded-md px-1 text-sm font-bold text-muted hover:text-ink"
          >
            <Trash2 className="size-4" aria-hidden="true" />
            {t.remove}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-2 border-b border-line/25 px-4 py-2 lg:px-6 lg:py-4">
        <div className="min-w-0 flex-1">
          <h2 id={`${idPrefix}-cab-title`} className="truncate font-display text-base font-bold text-ink lg:text-lg">
            {title}
          </h2>
          <p className="truncate text-xs text-muted">{props.where}</p>
        </div>
        <button
          type="button"
          onClick={props.onUndo}
          disabled={!props.canUndo}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-ink/20 px-3 text-sm font-bold text-ink hover:border-ink disabled:opacity-40"
        >
          <Undo2 className="size-4 rtl:-scale-x-100" aria-hidden="true" />
          {t.undo}
        </button>
        <button type="button" onClick={props.onDone} className="inline-flex min-h-11 items-center rounded-md bg-accent px-4 text-sm font-bold text-white hover:bg-accent-hover">
          {t.done}
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-3 lg:px-6" aria-labelledby={`${idPrefix}-cab-title`} role="region">
        {canOpen(sel, unit) && (
          <button
            type="button"
            onClick={props.onToggleOpen}
            aria-pressed={props.isOpen}
            className={`mb-4 inline-flex min-h-11 items-center gap-2 rounded-md px-4 text-sm font-bold transition-colors ${
              props.isOpen ? "bg-ink text-white" : "border border-ink/25 text-ink hover:border-ink"
            }`}
          >
            {props.isOpen ? <DoorClosed className="size-4" aria-hidden="true" /> : <DoorOpen className="size-4 rtl:-scale-x-100" aria-hidden="true" />}
            {props.isOpen ? t.close : t.open}
          </button>
        )}
        {body}
        <div className="mt-5 flex items-center justify-between">
          <button type="button" onClick={props.onPrev} className="inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-sm text-muted hover:text-ink">
            <ChevronLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
            {t.previous}
          </button>
          <button type="button" onClick={props.onNext} className="inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-sm text-muted hover:text-ink">
            {t.next}
            <ChevronRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

const DEFAULT_GLASS: GlassSpec = { type: "clear", frame: "black", led: true };
const DEFAULT_TALL_GLASS: GlassSpec = { type: "smoked", frame: "black", led: true };

/** Glass door: glass type, frame colour, LED inside. */
function GlassOptions({ info, planner, text, idPrefix, onEdit }: CabinetPanelProps) {
  const t = text.planner;
  const g = info.unit.glass ?? DEFAULT_GLASS;
  const set = (patch: Partial<GlassSpec>) => onEdit((u) => ({ ...u, glass: { ...(u.glass ?? DEFAULT_GLASS), ...patch } }));
  return (
    <div className="space-y-5">
      <section className="space-y-2.5">
        <SectionTitle>{t.glass}</SectionTitle>
        <Chips name={`${idPrefix}-glass`} options={planner.glass} value={g.type} onChange={(v) => set({ type: v })} />
      </section>
      <fieldset>
        <legend className="mb-3 font-display text-sm font-bold text-ink">{t.frame}</legend>
        <div className="flex flex-wrap gap-x-2 gap-y-3">
          {planner.frames.map((f) => (
            <Swatch
              key={f.id}
              name={`${idPrefix}-frame`}
              checked={g.frame === f.id}
              onSelect={() => set({ frame: f.id })}
              style={{ backgroundColor: f.color }}
              label={f.label}
            />
          ))}
        </div>
      </fieldset>
      <Switch label={t.led} hint={t.ledHint} checked={g.led} onChange={(v) => set({ led: v })} />
    </div>
  );
}

/** "Doesn't fit" message after a rejected change, otherwise the free space on the wall. */
function FitMessage({ error, free, text }: { error: string | null; free: number; text: ConfiguratorText }) {
  if (error) {
    return (
      <p role="alert" className="rounded-md border border-accent/60 bg-accent/10 px-3 py-2 text-sm leading-relaxed text-ink">
        {error}
      </p>
    );
  }
  return free > 0.5 ? <p className="text-xs text-muted">{text.planner.freeSpace.replace("{free}", fmt(free))}</p> : null;
}

/** Sink: size (the cabinet takes its width), material, tap colour. */
function SinkOptions({ info, planner, text, idPrefix, onEdit, error }: CabinetPanelProps) {
  const t = text.planner;
  const s = info.unit.sink ?? DEFAULT_SINK;
  const set = (patch: Partial<SinkSpec>) =>
    onEdit((u) => {
      const sink = { ...(u.sink ?? DEFAULT_SINK), ...patch };
      return { ...u, sink, w: planner.sinks.find((x) => x.id === sink.size)?.w ?? u.w };
    });
  return (
    <div className="space-y-5">
      <section className="space-y-2.5">
        <SectionTitle>{t.sinkSize}</SectionTitle>
        <Chips name={`${idPrefix}-sink-size`} options={planner.sinks} value={s.size} onChange={(v) => set({ size: v })} />
        <FitMessage error={error} free={info.free} text={text} />
      </section>
      <section className="space-y-2.5">
        <SectionTitle>{t.sinkMaterial}</SectionTitle>
        <Chips name={`${idPrefix}-sink-mat`} options={planner.sinkMaterials} value={s.material} onChange={(v) => set({ material: v })} />
      </section>
      <fieldset>
        <legend className="mb-3 font-display text-sm font-bold text-ink">{t.tap}</legend>
        <div className="flex flex-wrap gap-x-2 gap-y-3">
          {planner.taps.map((tp) => (
            <Swatch key={tp.id} name={`${idPrefix}-tap`} checked={s.tap === tp.id} onSelect={() => set({ tap: tp.id })} style={{ backgroundColor: tp.color }} label={tp.label} />
          ))}
        </div>
      </fieldset>
    </div>
  );
}

/** Base cabinets that can carry a hob. */
const HOB_KINDS = new Set<Unit["kind"]>(["door", "door2", "drawer2", "drawer3", "drawer4", "open", "appliance"]);

/** Base "appliance space": oven, cooker, dishwasher or microwave; the cabinet takes its width. */
function ApplianceOptions({ info, planner, text, idPrefix, onEdit, error }: CabinetPanelProps) {
  const island = info.sel.run === "island";
  // A freestanding cooker has its own top, so it cannot stand under an island worktop.
  const options = planner.appliances.filter((a) => !(island && a.id === "cooker"));
  return (
    <section className="space-y-2.5">
      <SectionTitle>{text.planner.appliance}</SectionTitle>
      <Chips
        name={`${idPrefix}-appliance`}
        options={options}
        value={info.unit.appliance ?? "oven"}
        onChange={(v) =>
          onEdit((u) => ({
            ...u,
            appliance: v,
            w: planner.appliances.find((a) => a.id === v)?.w ?? u.w,
            hob: v === "cooker" || v === "dishwasher" ? null : u.hob,
          }))
        }
      />
      <FitMessage error={error} free={info.free} text={text} />
    </section>
  );
}

/** Hob on the worktop above this cabinet. A 90 cm hob needs a 90 cm cabinet. */
function HobOptions({ info, planner, text, idPrefix, onEdit }: CabinetPanelProps) {
  const t = text.planner;
  const island = info.sel.run === "island";
  const options = [{ id: "none", label: t.none }, ...planner.hobs];
  const hob = info.unit.hob;
  return (
    <div className="space-y-5">
      <section className="space-y-2.5">
        <SectionTitle>{t.hob}</SectionTitle>
        <Chips
          name={`${idPrefix}-hob`}
          options={options}
          value={hob ?? "none"}
          onChange={(v) =>
            onEdit((u) => {
              if (v === "none") return { ...u, hob: null };
              const need = planner.hobs.find((h) => h.id === v)?.w ?? 60;
              return { ...u, hob: v as Unit["hob"], w: Math.max(u.w, need), hood: island ? (u.hood ?? "island") : u.hood };
            })
          }
        />
      </section>
      {island && hob && planner.hoods.some((h) => h.id === "island") && (
        <section className="space-y-2.5">
          <SectionTitle>{t.hood}</SectionTitle>
          <Chips
            name={`${idPrefix}-island-hood`}
            options={[...planner.hoods.filter((h) => h.id === "island"), { id: "none", label: t.none }]}
            value={info.unit.hood === "island" ? "island" : "none"}
            onChange={(v) => onEdit((u) => ({ ...u, hood: v === "island" ? "island" : undefined }))}
          />
        </section>
      )}
    </div>
  );
}

/** Wall "hood space": chimney 60 / 90 (the cabinet takes its width) or hidden in a cabinet. */
function HoodOptions({ info, planner, text, idPrefix, onEdit, error }: CabinetPanelProps) {
  const options = planner.hoods.filter((h) => h.id !== "island");
  return (
    <section className="space-y-2.5">
      <SectionTitle>{text.planner.hood}</SectionTitle>
      <Chips
        name={`${idPrefix}-hood`}
        options={options}
        value={info.unit.hood ?? "hidden"}
        onChange={(v) => onEdit((u) => ({ ...u, hood: v, w: planner.hoods.find((h) => h.id === v)?.w ?? u.w }))}
      />
      <FitMessage error={error} free={info.free} text={text} />
    </section>
  );
}

/** One accessory per cabinet, from the ones that fit its type (catalog.ts `on`). */
function AccessoryOptions({ info, planner, text, idPrefix, onEdit }: CabinetPanelProps) {
  const targets = accessoryTargets(info.sel, info.unit);
  const options = planner.accessories.filter((a) => a.on.some((o) => targets.includes(o)));
  if (!options.length) return null;
  const current = info.unit.accessory ?? "none";
  return (
    <section className="space-y-2.5">
      <SectionTitle>{text.planner.accessory}</SectionTitle>
      <Chips
        name={`${idPrefix}-accessory`}
        options={[{ id: "none", label: text.planner.none }, ...options]}
        value={current}
        onChange={(v) =>
          onEdit((u) => {
            if (v === "none") return { ...u, accessory: null };
            const widths = options.find((a) => a.id === v)?.widths;
            // Narrow pull-outs (bottles, spices) take one of their widths.
            const w = widths?.length && !widths.includes(Math.round(u.w)) ? (widths.includes(20) ? 20 : widths[0]) : u.w;
            return { ...u, accessory: v as Unit["accessory"], w };
          })
        }
      />
    </section>
  );
}
