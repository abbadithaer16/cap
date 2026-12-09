"use client";

import { Info, Plus } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

import { colorName, findColor, isCustomColor } from "./defaults";
import { BacksplashSwatch, DoorIcon, HandleIcon, LayoutIcon, WorktopSwatch } from "./icons";
import { formatMeters } from "./message";
import { WALLS_OF } from "./room";
import type { CabinetColor, ColorTarget, ConfiguratorText, KitchenConfiguratorConfig, KitchenState } from "./types";

export const STEP_KEYS = ["layout", "door", "finish", "worktop", "handles", "extras"] as const;
/** With real measurements, the first step is the customer's own kitchen. */
export const MEASURED_STEP_KEYS = ["room", "door", "finish", "worktop", "handles", "extras"] as const;
export type StepKey = (typeof STEP_KEYS)[number] | (typeof MEASURED_STEP_KEYS)[number];
export type TargetChoice = "all" | ColorTarget;

interface StepProps {
  step: StepKey;
  state: KitchenState;
  config: KitchenConfiguratorConfig;
  text: ConfiguratorText;
  islandFits: boolean;
  fridgeNeededWall: number | null;
  /** The design has open-shelf units (for the shelf colour choice). */
  hasOpenShelves?: boolean;
  target: TargetChoice;
  setTarget: (t: TargetChoice) => void;
  update: (patch: Partial<KitchenState>) => void;
  idPrefix: string;
}


/** CSS-only swatch: flat paint, a few stripes suggesting the wood grain, or soft clouds for stone and metal looks. */
export function swatchStyle(c: CabinetColor): CSSProperties {
  if (c.kind === "surface") {
    const [a = c.color, b = a] = c.surface.accents ?? [];
    const layers = [
      `radial-gradient(circle at 28% 30%, ${a}aa 0 16%, transparent 44%)`,
      `radial-gradient(circle at 74% 72%, ${b}99 0 14%, transparent 42%)`,
    ];
    if (c.surface.kind === "marble") layers.unshift(`linear-gradient(118deg, transparent 44%, ${a} 47%, transparent 52%)`);
    if (c.finish === "gloss") layers.unshift("linear-gradient(135deg, rgb(255 255 255 / 0.45), transparent 40%)");
    return { backgroundColor: c.color, backgroundImage: layers.join(", ") };
  }
  if (c.kind === "wood") {
    const { base, dark, light } = c.wood;
    return {
      backgroundColor: base,
      backgroundImage: `repeating-linear-gradient(96deg, ${base} 0 3px, ${dark} 3px 4px, ${base} 4px 7px, ${light} 7px 8px)`,
    };
  }
  if (c.metallic) {
    return { backgroundColor: c.color, backgroundImage: "linear-gradient(135deg, rgb(255 255 255 / 0.5), transparent 45%, rgb(0 0 0 / 0.18))" };
  }
  return { backgroundColor: c.color };
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h3 className="mb-2.5 font-display text-sm font-bold text-ink">{children}</h3>;
}

/** Selectable tile: a real radio input, so arrow keys and screen readers work. */
function Tile({ name, checked, onSelect, children }: { name: string; checked: boolean; onSelect: () => void; children: ReactNode }) {
  return (
    <label className="relative flex min-h-11 cursor-pointer select-none flex-col items-center justify-center gap-1 rounded-md border border-line/45 bg-white px-2 py-2.5 text-center text-ink transition-colors has-checked:border-accent has-checked:bg-accent has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink">
      <input type="radio" name={name} checked={checked} onChange={onSelect} className="sr-only" />
      {children}
    </label>
  );
}

/** Pill-shaped radio group for short text options. */
export function Chips<T extends string>({
  name,
  options,
  value,
  onChange,
  legend,
}: {
  name: string;
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  legend?: string;
}) {
  return (
    <fieldset>
      {legend && <legend className="mb-2 text-xs text-muted">{legend}</legend>}
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o.id}
            className="relative inline-flex min-h-11 cursor-pointer select-none items-center rounded-full border border-line/45 bg-white px-4 text-sm text-ink transition-colors has-checked:border-accent has-checked:bg-accent has-checked:font-bold has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
          >
            <input type="radio" name={name} checked={value === o.id} onChange={() => onChange(o.id)} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Switch({ label, hint, checked, disabled, onChange }: { label: string; hint?: string; checked: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 rounded-md border border-line/45 bg-white p-3 text-start disabled:cursor-not-allowed"
    >
      <span>
        <span className="block text-sm font-bold text-ink">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
      <span
        className={`flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors ${checked ? "justify-end bg-accent" : "justify-start bg-line/45"}`}
        aria-hidden="true"
      >
        <span className="size-5 rounded-full bg-white shadow-sm" />
      </span>
    </button>
  );
}

export function Swatch({
  name,
  checked,
  onSelect,
  style,
  label,
}: {
  name: string;
  checked: boolean;
  onSelect: () => void;
  style: CSSProperties;
  label: string;
}) {
  return (
    <label className="relative flex w-14 shrink-0 cursor-pointer select-none flex-col items-center gap-1.5 text-center">
      <input type="radio" name={name} checked={checked} onChange={onSelect} className="peer sr-only" />
      <span
        className="size-11 rounded-full border border-ink/15 ring-offset-2 ring-offset-white transition-shadow peer-checked:ring-[3px] peer-checked:ring-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ink"
        style={style}
      />
      <span className="text-[11px] leading-tight text-ink peer-checked:font-bold">{label}</span>
    </label>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-md bg-page px-3 py-2 text-xs leading-relaxed text-muted">
      <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      {children}
    </p>
  );
}

export function StepContent(props: StepProps) {
  const { step, state, config, text, islandFits, update, idPrefix } = props;

  if (step === "layout") {
    const count = WALLS_OF[state.layout];
    const { min, max, step: inc } = config.wallLength;
    return (
      <div className="space-y-5">
        <fieldset>
          <legend className="sr-only">{text.steps.layout}</legend>
          <div className="grid grid-cols-3 gap-2">
            {config.layouts.map((l) => (
              <Tile key={l.id} name={`${idPrefix}-layout`} checked={state.layout === l.id} onSelect={() => update({ layout: l.id })}>
                <LayoutIcon id={l.id} />
                <span className="text-sm font-bold">{l.label}</span>
                <span className="text-xs opacity-75">{l.hint}</span>
              </Tile>
            ))}
          </div>
        </fieldset>
        <div className="space-y-4">
          {Array.from({ length: count }, (_, i) => {
            const id = `${idPrefix}-wall-${i}`;
            return (
              <div key={i}>
                <div className="mb-1.5 flex items-baseline justify-between gap-3">
                  <label htmlFor={id} className="text-sm text-ink">
                    {text.wallLabels[i]}
                  </label>
                  <output htmlFor={id} className="font-display text-sm font-bold tabular-nums text-ink">
                    {formatMeters(state.walls[i])} {text.meters}
                  </output>
                </div>
                <input
                  id={id}
                  type="range"
                  className="range"
                  min={min}
                  max={max}
                  step={inc}
                  value={state.walls[i]}
                  aria-valuetext={`${formatMeters(state.walls[i])} ${text.meters}`}
                  onChange={(e) => {
                    const walls = [...state.walls] as KitchenState["walls"];
                    walls[i] = Number(e.target.value);
                    update({ walls });
                  }}
                />
              </div>
            );
          })}
        </div>
        <Switch
          label={text.island}
          hint={islandFits ? text.islandHint : text.islandNoSpace}
          checked={state.island && islandFits}
          disabled={!islandFits}
          onChange={(v) => update({ island: v })}
        />
        {config.islandTops && config.islandTops.length > 1 && state.island && islandFits && (
          <Chips
            legend={text.islandTop}
            name={`${idPrefix}-island-top`}
            options={config.islandTops}
            value={state.islandTop ?? "standard"}
            onChange={(v) => update({ islandTop: v })}
          />
        )}
      </div>
    );
  }

  if (step === "door") {
    return (
      <fieldset>
        <legend className="sr-only">{text.steps.door}</legend>
        <div className="grid grid-cols-2 gap-2">
          {config.doorStyles.map((d) => (
            <Tile key={d.id} name={`${idPrefix}-door`} checked={state.door === d.id} onSelect={() => update({ door: d.id })}>
              <DoorIcon id={d.id} />
              <span className="text-sm font-bold">{d.label}</span>
            </Tile>
          ))}
        </div>
      </fieldset>
    );
  }

  if (step === "finish") return <ColorStep {...props} />;

  if (step === "worktop") {
    const glass = findColor(config, state.colors.lower).color;
    const top = config.worktops.find((w) => w.id === state.worktop) ?? config.worktops[0];
    return (
      <div className="space-y-6">
        <fieldset>
          <legend className="mb-2.5 font-display text-sm font-bold text-ink">{text.worktopTitle}</legend>
          <div className="grid grid-cols-2 gap-2">
            {config.worktops.map((w) => (
              <Tile key={w.id} name={`${idPrefix}-worktop`} checked={state.worktop === w.id} onSelect={() => update({ worktop: w.id })}>
                <WorktopSwatch kind={w.kind} color={w.color} accents={w.accents} />
                <span className="text-[13px] font-bold leading-snug">{w.label}</span>
              </Tile>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2.5 font-display text-sm font-bold text-ink">{text.backsplashTitle}</legend>
          <div className="grid grid-cols-3 gap-2">
            {config.backsplashes.map((b) => (
              <Tile key={b.id} name={`${idPrefix}-splash`} checked={state.backsplash === b.id} onSelect={() => update({ backsplash: b.id })}>
                <BacksplashSwatch
                  kind={b.kind}
                  glass={glass}
                  worktop={<WorktopSwatch kind={top.kind} color={top.color} accents={top.accents} />}
                  panel={b.surface && <WorktopSwatch kind={b.surface.kind} color={b.surface.color} accents={b.surface.accents} />}
                />
                <span className="text-xs font-bold leading-snug">{b.label}</span>
              </Tile>
            ))}
          </div>
        </fieldset>
      </div>
    );
  }

  if (step === "handles") {
    return (
      <div className="space-y-5">
        <fieldset>
          <legend className="mb-2.5 font-display text-sm font-bold text-ink">{text.handleStyle}</legend>
          <div className="grid grid-cols-3 gap-2">
            {config.handleTypes.map((h) => (
              <Tile key={h.id} name={`${idPrefix}-handle`} checked={state.handle === h.id} onSelect={() => update({ handle: h.id })}>
                <HandleIcon id={h.id} />
                <span className="text-sm font-bold">{h.label}</span>
              </Tile>
            ))}
          </div>
        </fieldset>
        {/* Gola and push-to-open show no handle; aluminium frame doors still use the colour. */}
        {/* One handle colour only: it is part of the handle's name, nothing to choose. */}
        {(state.handle === "gola" || state.handle === "push") && state.door !== "frame" ? (
          <Note>{text.handleColorHidden}</Note>
        ) : config.handleColors.length < 2 ? null : (
          <fieldset>
            <legend className="mb-3 font-display text-sm font-bold text-ink">{text.handleColor}</legend>
            <div className="flex flex-wrap gap-x-2 gap-y-3">
              {config.handleColors.map((c) => (
                <Swatch
                  key={c.id}
                  name={`${idPrefix}-handle-color`}
                  checked={state.handleColor === c.id}
                  onSelect={() => update({ handleColor: c.id })}
                  style={{ backgroundColor: c.color }}
                  label={c.label}
                />
              ))}
            </div>
          </fieldset>
        )}
      </div>
    );
  }

  return <ExtrasStep {...props} />;
}

/* ------------------------------------------------------------------ */

function ColorStep({ state, config, text, target, setTarget, update, idPrefix, hasOpenShelves }: StepProps) {
  const targets: TargetChoice[] = state.island ? ["all", "upper", "lower", "island"] : ["all", "upper", "lower"];
  const active: ColorTarget[] = target === "all" ? (state.island ? ["upper", "lower", "island"] : ["upper", "lower"]) : [target];
  const current = state.colors[active[0]];
  const allSame = active.every((k) => state.colors[k] === current);
  const differ = (state.island ? ["upper", "lower", "island"] : ["upper", "lower"]).some(
    (k) => state.colors[k as ColorTarget] !== state.colors.upper,
  );
  const setColor = (ref: string) => {
    const colors = { ...state.colors };
    for (const k of target === "all" ? (["upper", "lower", "island"] as ColorTarget[]) : active) colors[k] = ref;
    update({ colors });
  };
  const isChecked = (id: string) => allSame && current === id;
  const activeColors = active.map((k) => findColor(config, state.colors[k]));
  // Colours with a finish of their own ("White gloss") take no matte/gloss choice.
  const anyPaint = activeColors.some((c) => c.kind === "paint" && !c.finish);
  const anyFixed = activeColors.some((c) => (c.kind === "paint" && !!c.finish) || c.kind === "surface");
  const custom = allSame && isCustomColor(current) ? current : null;
  const targetLabel = (t: TargetChoice) => text.colorTargets[t];
  const selected =
    allSame
      ? colorName(config, current, text)
      : active.map((k) => `${text.colorTargetsFull[k]}: ${colorName(config, state.colors[k], text)}`).join(" · ");

  return (
    <div className="space-y-5">
      <div>
        <Chips
          legend={text.colorTargetsLegend}
          name={`${idPrefix}-target`}
          options={targets.map((t) => ({ id: t, label: targetLabel(t) }))}
          value={target}
          onChange={setTarget}
        />
        {differ && (
          <button
            type="button"
            onClick={() => update({ colors: { upper: current, lower: current, island: current } })}
            className="mt-1 inline-flex min-h-10 items-center text-sm font-bold text-accent-ink underline underline-offset-4"
          >
            {text.sameForAll}
          </button>
        )}
      </div>

      <div className="space-y-4">
        {config.colorGroups.map((g) => (
          <fieldset key={g.id}>
            <legend className="mb-2 text-xs font-bold text-muted">{g.label}</legend>
            <div className="-mx-4 flex snap-x gap-2 overflow-x-auto overscroll-x-contain px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
              {g.colors.map((c) => (
                <div key={c.id} className="snap-start">
                  <Swatch
                    name={`${idPrefix}-color-${target}`}
                    checked={isChecked(c.id)}
                    onSelect={() => setColor(c.id)}
                    style={swatchStyle(c)}
                    label={c.label}
                  />
                </div>
              ))}
            </div>
          </fieldset>
        ))}
        <div className="flex items-center gap-3">
          <label className="relative flex cursor-pointer items-center gap-3">
            <span
              className="relative grid size-11 place-items-center rounded-full border border-dashed border-ink/40"
              style={custom ? { backgroundColor: custom, borderStyle: "solid" } : undefined}
            >
              {!custom && <Plus className="size-4 text-ink" aria-hidden="true" />}
            </span>
            <span className="text-sm text-ink">
              {text.customColor}
              {custom && (
                <>
                  {" "}
                  <bdi className="font-bold tabular-nums">{custom.toUpperCase()}</bdi>
                </>
              )}
            </span>
            <input
              type="color"
              value={custom ?? "#9CAF94"}
              onChange={(e) => setColor(e.target.value)}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
              aria-label={text.customColor}
            />
          </label>
        </div>
      </div>

      <p className="rounded-md bg-page px-3 py-2 text-sm text-ink" aria-live="polite">
        <span className="text-muted">{text.selectedColor}: </span>
        <span className="font-bold">{selected}</span>
      </p>

      {anyPaint ? (
        <Chips
          legend={text.paintFinish}
          name={`${idPrefix}-paint`}
          options={config.paintFinishes}
          value={state.paint}
          onChange={(v) => update({ paint: v })}
        />
      ) : anyFixed ? null : (
        <Note>{text.woodFinishNote}</Note>
      )}

      {config.shelfColors && config.shelfColors.length > 0 && hasOpenShelves && (
        <fieldset>
          <legend className="mb-3 font-display text-sm font-bold text-ink">{text.shelfColor}</legend>
          <div className="flex flex-wrap gap-x-2 gap-y-3">
            <Swatch
              name={`${idPrefix}-shelf`}
              checked={!state.shelf}
              onSelect={() => update({ shelf: undefined })}
              style={swatchStyle(findColor(config, state.colors.upper))}
              label={text.shelfSame}
            />
            {config.shelfColors.map((c) => (
              <Swatch
                key={c.id}
                name={`${idPrefix}-shelf`}
                checked={state.shelf === c.id}
                onSelect={() => update({ shelf: c.id })}
                style={swatchStyle(c)}
                label={c.label}
              />
            ))}
          </div>
        </fieldset>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function ExtrasStep({ state, config, text, update, idPrefix, fridgeNeededWall, islandFits }: StepProps) {
  const island = state.island && islandFits;
  const floorOpt = (id: string) => config.floors.find((f) => f.id === id);
  return (
    <div className="space-y-7">
      <section className="space-y-3">
        <SectionTitle>{text.fridge}</SectionTitle>
        <Chips name={`${idPrefix}-fridge`} options={config.fridges} value={state.fridge} onChange={(v) => update({ fridge: v })} />
        {state.fridge !== "none" && !state.room?.fridge && (
          <Chips
            legend={text.fridgePosition}
            name={`${idPrefix}-fridge-pos`}
            options={config.fridgePositions}
            value={state.fridgePosition}
            onChange={(v) => update({ fridgePosition: v })}
          />
        )}
        {fridgeNeededWall !== null && <Note>{text.fridgeTooShort.replace("{length}", formatMeters(fridgeNeededWall))}</Note>}
      </section>

      <section className="space-y-3">
        <SectionTitle>{text.lighting}</SectionTitle>
        <Chips legend={text.led} name={`${idPrefix}-led`} options={config.leds} value={state.led} onChange={(v) => update({ led: v })} />
        {island ? (
          <>
            <Chips legend={text.pendants} name={`${idPrefix}-pendant`} options={config.pendants} value={state.pendant} onChange={(v) => update({ pendant: v })} />
            {state.pendant !== "none" && (
              <Chips
                legend={text.pendantShape}
                name={`${idPrefix}-pendant-shape`}
                options={config.pendantShapes}
                value={state.pendantShape}
                onChange={(v) => update({ pendantShape: v })}
              />
            )}
          </>
        ) : (
          <Note>{text.pendantsNeedIsland}</Note>
        )}
        <Switch label={text.spots} checked={state.spots} onChange={(v) => update({ spots: v })} />
        <Switch label={text.night} checked={state.night} onChange={(v) => update({ night: v })} />
      </section>

      <section className="space-y-3">
        <SectionTitle>{text.seating}</SectionTitle>
        <Chips name={`${idPrefix}-seating`} options={config.seatings} value={state.seating} onChange={(v) => update({ seating: v })} />
        {!island && state.seating !== "none" && (
          <Chips legend={text.tableShape} name={`${idPrefix}-table`} options={config.tableShapes} value={state.table} onChange={(v) => update({ table: v })} />
        )}
      </section>

      <section className="space-y-3">
        <Switch label={text.plants} hint={text.plantsHint} checked={state.plants} onChange={(v) => update({ plants: v })} />
        <Switch label={text.props} hint={text.propsHint} checked={state.props} onChange={(v) => update({ props: v })} />
      </section>

      <section className="space-y-4">
        <SectionTitle>{text.room}</SectionTitle>
        <fieldset>
          <legend className="mb-2 text-xs text-muted">{text.wallPaint}</legend>
          <div className="flex flex-wrap gap-x-2 gap-y-3">
            {config.wallPaints.map((w) => (
              <Swatch
                key={w.id}
                name={`${idPrefix}-paint-wall`}
                checked={state.wallPaint === w.id}
                onSelect={() => update({ wallPaint: w.id })}
                style={{ backgroundColor: w.color }}
                label={w.label}
              />
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-xs text-muted">{text.floor}</legend>
          <div className="flex flex-wrap gap-x-2 gap-y-3">
            {config.floors.map((f) => {
              const o = floorOpt(f.id)!;
              const style: CSSProperties =
                o.kind === "parquet"
                  ? { backgroundColor: o.color, backgroundImage: `repeating-linear-gradient(90deg, ${o.color} 0 9px, ${o.line} 9px 10px)` }
                  : { backgroundColor: o.color, backgroundImage: `linear-gradient(${o.line} 0 0), linear-gradient(${o.line} 0 0)`, backgroundSize: "1px 100%, 100% 1px", backgroundPosition: "50% 0, 0 50%", backgroundRepeat: "no-repeat" };
              return (
                <Swatch
                  key={f.id}
                  name={`${idPrefix}-floor`}
                  checked={state.floor === f.id}
                  onSelect={() => update({ floor: f.id })}
                  style={style}
                  label={f.label}
                />
              );
            })}
          </div>
        </fieldset>
      </section>
    </div>
  );
}
