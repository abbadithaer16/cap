"use client";

/**
 * First step with config.realMeasurements: "Your kitchen's measurements".
 * Shape, a live top-view sketch (tap a wall to pick it), wall lengths,
 * ceiling, island size, windows and doors, the water / gas / fridge points,
 * and checks in plain words. "I don't know my sizes" loads typical sizes
 * and asks for a measurement visit when the design is sent.
 */
import { AlertTriangle, CheckCircle2, DoorOpen, Plus, Ruler, X } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { islandSlot } from "./fit";
import { LayoutIcon } from "./icons";
import { DOOR_DEFAULT, ROOM_LIMITS, WALLS_OF, WINDOW_DEFAULT, defaultRoom, fromCorner, islandSize, roomGap, roomIssues, wallFrames } from "./room";
import type { PointKey, RoomIssue } from "./room";
import { sketchSvg } from "./sketch";
import { SectionTitle, Switch } from "./Steps";
import type { Dimensions, KitchenConfiguratorConfig, KitchenState, LayoutId, MeasureText, RoomOpening, RoomSpec, WallIndex } from "./types";

const SHAPES: LayoutId[] = ["I", "L", "U", "P"];

export interface RoomStepProps {
  state: KitchenState;
  config: KitchenConfiguratorConfig;
  dims: Dimensions;
  accent: string;
  update: (patch: Partial<KitchenState>) => void;
  idPrefix: string;
}

const fillIn = (s: string, vars: Record<string, string | number | undefined>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => (vars[k] === undefined ? m : String(vars[k])));

/** Display names of the openings: "Window", or "Window 2" when there are several. */
export function openingNames(openings: RoomOpening[], t: MeasureText): Record<string, string> {
  const out: Record<string, string> = {};
  for (const kind of ["window", "door"] as const) {
    const list = openings.filter((o) => o.kind === kind);
    list.forEach((o, i) => (out[o.id] = list.length > 1 ? `${t[kind]} ${i + 1}` : t[kind]));
  }
  return out;
}

/** One check, in the visitor's words. */
export function issueText(issue: RoomIssue, t: MeasureText) {
  const v = issue.vars;
  return fillIn(t.errors[issue.key], { ...v, w: v.w === undefined ? undefined : t.wallNames[v.w] });
}

/** Number input that keeps what is being typed and commits values inside [min, max] (clamped on leaving it). */
function NumField({
  id,
  label,
  value,
  min,
  max,
  unit,
  onChange,
  onFocus,
  highlight,
}: {
  id: string;
  label: ReactNode;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (v: number) => void;
  onFocus?: () => void;
  highlight?: boolean;
}) {
  const [text, setText] = useState(String(value));
  useEffect(() => {
    setText((t) => (Number(t) === value ? t : String(value)));
  }, [value]);
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs text-muted">
        {label}
      </label>
      <div
        className={`flex min-h-11 items-center rounded-md border bg-white pe-3 focus-within:border-accent ${highlight ? "border-accent ring-1 ring-accent" : "border-line/60"}`}
      >
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          step={1}
          value={text}
          onFocus={onFocus}
          onChange={(e) => {
            setText(e.target.value);
            const n = Number(e.target.value);
            if (e.target.value !== "" && Number.isFinite(n) && n >= min && n <= max) onChange(Math.round(n));
          }}
          onBlur={() => {
            const n = Number(text);
            const v = Number.isFinite(n) && text !== "" ? Math.min(max, Math.max(min, Math.round(n))) : value;
            setText(String(v));
            if (v !== value) onChange(v);
          }}
          className="w-full min-w-0 bg-transparent px-3 text-base font-bold tabular-nums text-ink outline-none"
        />
        <span className="shrink-0 text-xs text-muted">{unit}</span>
      </div>
    </div>
  );
}

/** Wall letter chips (radio group). */
function WallChips({ name, count, value, onChange, t, legend }: { name: string; count: number; value: number; onChange: (w: WallIndex) => void; t: MeasureText; legend: string }) {
  return (
    <fieldset>
      <legend className="mb-1 text-xs text-muted">{legend}</legend>
      <div className="flex gap-1.5">
        {Array.from({ length: count }, (_, i) => (
          <label
            key={i}
            className="relative inline-flex min-h-10 min-w-12 cursor-pointer select-none items-center justify-center rounded-full border border-line/45 bg-white px-3 text-sm text-ink transition-colors has-checked:border-accent has-checked:bg-accent has-checked:font-bold has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
          >
            <input type="radio" name={name} checked={value === i} onChange={() => onChange(i as WallIndex)} className="sr-only" />
            {fillIn(t.wall, { w: t.wallNames[i] })}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Issues({ list, t }: { list: RoomIssue[]; t: MeasureText }) {
  if (!list.length) return null;
  return (
    <ul className="space-y-1.5" aria-live="polite">
      {list.map((issue, i) => (
        <li
          key={`${issue.key}-${i}`}
          className={`flex items-start gap-2 rounded-md px-3 py-2 text-xs leading-relaxed ${issue.warning ? "bg-page text-muted" : "bg-[#fdecea] text-[#8a1f11]"}`}
        >
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {issueText(issue, t)}
        </li>
      ))}
    </ul>
  );
}

export function RoomStep({ state, config, dims, accent, update, idPrefix }: RoomStepProps) {
  const text = config.text;
  const t = text.measure;
  const room: RoomSpec = state.room ?? defaultRoom();
  const count = WALLS_OF[state.layout];
  const frames = wallFrames(state);
  const [selected, setSelected] = useState(0);
  const wallSel = Math.min(selected, count - 1);
  const uid = useId().replace(/:/g, "");
  const islandFits = islandSlot(state, dims) !== null;

  const setRoom = (patch: Partial<RoomSpec>, more: Partial<KitchenState> = {}) => {
    const next: RoomSpec = { ...room, ...patch };
    delete next.unknown;
    update({ ...more, room: next });
  };

  const names = useMemo(() => openingNames(room.openings, t), [room.openings, t]);
  const pointNames: Record<PointKey, string> = { water: t.water, gas: t.gas, fridge: t.fridge };
  const issues = roomIssues(state, dims, names, pointNames);
  const about = (key: string) => issues.filter((i) => i.about === key);
  const general = issues.filter((i) => !i.about || i.about === "island" || i.about === "fridge");

  const sketch = useMemo(
    () =>
      sketchSvg(state, dims, {
        selected: wallSel,
        accent,
        ink: "#2b2925",
        wallNames: t.wallNames,
        cm: t.cm,
        pointLetters: t.sketchLetters,
      }).svg,
    [state, dims, wallSel, accent, t],
  );
  const summary = frames.map((f) => `${fillIn(t.wall, { w: t.wallNames[f.index] })} ${f.length} ${t.cm}`).join(text.separator);

  const changeShape = (layout: LayoutId) => {
    // Openings and points on walls the new shape doesn't have are dropped.
    const n = WALLS_OF[layout];
    const keep = <T extends { wall: number } | undefined>(p: T) => (p && p.wall < n ? p : undefined);
    setRoom(
      {
        openings: room.openings.filter((o) => o.wall < n),
        water: keep(room.water),
        gas: keep(room.gas),
        fridge: keep(room.fridge),
        ...(layout === "P" && room.gap === undefined ? { gap: roomGap(state) } : {}),
      },
      { layout },
    );
  };

  const addOpening = (kind: RoomOpening["kind"]) => {
    const f = frames[wallSel] ?? frames[0];
    const width = kind === "window" ? WINDOW_DEFAULT.width : DOOR_DEFAULT.width;
    const o: RoomOpening = {
      id: `o${Date.now().toString(36)}`,
      kind,
      wall: f.index,
      at: Math.max(0, Math.round((f.length - width) / 2)),
      width,
      ...(kind === "window" ? { sill: WINDOW_DEFAULT.sill, height: WINDOW_DEFAULT.height } : {}),
    };
    setRoom({ openings: [...room.openings, o] });
  };
  const editOpening = (id: string, patch: Partial<RoomOpening>) => setRoom({ openings: room.openings.map((o) => (o.id === id ? { ...o, ...patch } : o)) });
  const removeOpening = (id: string) => setRoom({ openings: room.openings.filter((o) => o.id !== id) });

  const unknown = () => {
    const d = config.defaultState;
    update({ layout: d.layout, walls: [...d.walls] as KitchenState["walls"], island: d.island, room: { ...defaultRoom(), unknown: true } });
    setSelected(0);
  };

  const distLabel = fromCorner(state.layout) ? t.fromCorner : t.fromStart;
  const pointLabel = fromCorner(state.layout) ? t.pointAt : t.pointAtStart;
  const [wl, wh] = ROOM_LIMITS.wall;
  const [cl, ch] = ROOM_LIMITS.ceiling;
  const errors = issues.filter((i) => !i.warning);

  return (
    <div className="space-y-6">
      {/* I don't know my sizes */}
      <div>
        <button
          type="button"
          onClick={unknown}
          aria-pressed={!!room.unknown}
          className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-md border px-3 text-sm font-bold transition-colors ${room.unknown ? "border-accent bg-accent/15 text-ink" : "border-line/60 text-ink hover:border-accent"}`}
        >
          <Ruler className="size-4 shrink-0" aria-hidden="true" />
          {t.unknown}
        </button>
        {room.unknown && <p className="mt-2 rounded-md bg-page px-3 py-2 text-xs leading-relaxed text-muted">{t.unknownNote}</p>}
      </div>

      {/* Shape */}
      <fieldset>
        <legend className="mb-2.5 font-display text-sm font-bold text-ink">{t.shape}</legend>
        <div className="grid grid-cols-4 gap-1.5">
          {SHAPES.map((id) => (
            <label
              key={id}
              className="relative flex min-h-11 cursor-pointer select-none flex-col items-center justify-center gap-1 rounded-md border border-line/45 bg-white px-1 py-2 text-center text-ink transition-colors has-checked:border-accent has-checked:bg-accent has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
            >
              <input type="radio" name={`${idPrefix}-shape`} checked={state.layout === id} onChange={() => changeShape(id)} className="sr-only" />
              <LayoutIcon id={id} />
              <span className="text-xs font-bold leading-tight">{t.shapes[id].label}</span>
              <span className="text-[10px] leading-tight opacity-75">{t.shapes[id].hint}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Switch label={t.withIsland} checked={state.island} onChange={(v) => update({ island: v })} />

      {/* Sketch */}
      <div>
        <div
          role="img"
          aria-label={fillIn(t.sketch, { summary })}
          className="rounded-md border border-line/40 bg-white p-2 [&>svg]:mx-auto [&>svg]:block [&>svg]:h-52 [&>svg]:w-full"
          onClick={(e) => {
            const w = (e.target as Element).closest("[data-wall]")?.getAttribute("data-wall");
            if (w !== null && w !== undefined) setSelected(Number(w));
          }}
          dangerouslySetInnerHTML={{ __html: sketch }}
        />
        <p className="mt-1.5 text-center text-xs text-muted">{t.sketchHint}</p>
      </div>

      {/* Walls, gap, ceiling, island */}
      <div className="space-y-3">
        <SectionTitle>{t.wallLengths}</SectionTitle>
        <div className={`grid gap-2 ${count === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
          {frames.map((f) => (
            <NumField
              key={f.index}
              id={`${uid}-wall-${f.index}`}
              label={fillIn(t.wall, { w: t.wallNames[f.index] })}
              value={state.walls[f.index]}
              min={wl}
              max={wh}
              unit={t.cm}
              highlight={wallSel === f.index}
              onFocus={() => setSelected(f.index)}
              onChange={(v) => {
                const walls = [...state.walls] as KitchenState["walls"];
                walls[f.index] = v;
                setRoom({}, { walls });
              }}
            />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {state.layout === "P" && (
            <NumField
              id={`${uid}-gap`}
              label={t.gap}
              value={roomGap(state)}
              min={ROOM_LIMITS.gap[0]}
              max={ROOM_LIMITS.gap[1]}
              unit={t.cm}
              onChange={(gap) => setRoom({ gap })}
            />
          )}
          <NumField id={`${uid}-ceiling`} label={t.ceiling} value={room.ceiling} min={cl} max={ch} unit={t.cm} onChange={(ceiling) => setRoom({ ceiling })} />
        </div>
        {state.island && (
          <div>
            <p className="mb-1.5 text-sm font-bold text-ink">{t.island}</p>
            <div className="grid grid-cols-2 gap-2">
              <NumField
                id={`${uid}-island-l`}
                label={t.islandLength}
                value={islandSize(state)[0]}
                min={ROOM_LIMITS.islandLength[0]}
                max={ROOM_LIMITS.islandLength[1]}
                unit={t.cm}
                onChange={(v) => setRoom({ islandSize: [v, islandSize(state)[1]] })}
              />
              <NumField
                id={`${uid}-island-w`}
                label={t.islandWidth}
                value={islandSize(state)[1]}
                min={ROOM_LIMITS.islandWidth[0]}
                max={ROOM_LIMITS.islandWidth[1]}
                unit={t.cm}
                onChange={(v) => setRoom({ islandSize: [islandSize(state)[0], v] })}
              />
            </div>
            {!islandFits && <p className="sr-only">{text.islandNoSpace}</p>}
          </div>
        )}
      </div>

      {/* Windows and doors */}
      <div className="space-y-3">
        <div>
          <SectionTitle>{t.openings}</SectionTitle>
          <p className="-mt-1.5 text-xs leading-relaxed text-muted">{t.openingsHint}</p>
        </div>
        {room.openings.map((o) => {
          const f = frames[o.wall];
          const name = names[o.id];
          const mine = about(o.id);
          return (
            <div key={o.id} className={`space-y-2.5 rounded-md border p-3 ${mine.some((i) => !i.warning) ? "border-[#d9534f]" : "border-line/45"}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-sm font-bold text-ink">
                  {o.kind === "door" ? <DoorOpen className="size-4" aria-hidden="true" /> : <span className="grid size-4 grid-cols-2 gap-px rounded-[2px] border border-current p-px" aria-hidden="true" />}
                  {name}
                </p>
                <button
                  type="button"
                  onClick={() => removeOpening(o.id)}
                  aria-label={fillIn(t.remove, { name })}
                  className="-me-2 grid size-10 place-items-center rounded-full text-muted hover:text-ink"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
              {count > 1 && (
                <WallChips
                  name={`${uid}-${o.id}-wall`}
                  count={count}
                  value={o.wall}
                  t={t}
                  legend={t.onWall}
                  onChange={(wall) => {
                    setSelected(wall);
                    editOpening(o.id, { wall });
                  }}
                />
              )}
              <div className="grid grid-cols-2 gap-2">
                <NumField
                  id={`${uid}-${o.id}-at`}
                  label={distLabel}
                  value={o.at}
                  min={0}
                  max={f ? f.length : 800}
                  unit={t.cm}
                  onFocus={() => setSelected(o.wall)}
                  onChange={(at) => editOpening(o.id, { at })}
                />
                <NumField
                  id={`${uid}-${o.id}-w`}
                  label={t.width}
                  value={o.width}
                  min={ROOM_LIMITS.opening[0]}
                  max={ROOM_LIMITS.opening[1]}
                  unit={t.cm}
                  onFocus={() => setSelected(o.wall)}
                  onChange={(width) => editOpening(o.id, { width })}
                />
                {o.kind === "window" && (
                  <>
                    <NumField
                      id={`${uid}-${o.id}-sill`}
                      label={t.sill}
                      value={o.sill ?? WINDOW_DEFAULT.sill}
                      min={ROOM_LIMITS.sill[0]}
                      max={ROOM_LIMITS.sill[1]}
                      unit={t.cm}
                      onChange={(sill) => editOpening(o.id, { sill })}
                    />
                    <NumField
                      id={`${uid}-${o.id}-h`}
                      label={t.windowHeight}
                      value={o.height ?? WINDOW_DEFAULT.height}
                      min={ROOM_LIMITS.windowHeight[0]}
                      max={ROOM_LIMITS.windowHeight[1]}
                      unit={t.cm}
                      onChange={(height) => editOpening(o.id, { height })}
                    />
                  </>
                )}
              </div>
              <Issues list={mine} t={t} />
            </div>
          );
        })}
        <div className="grid grid-cols-2 gap-2">
          {(["window", "door"] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              onClick={() => addOpening(kind)}
              className="flex min-h-11 items-center justify-center gap-1.5 rounded-md border border-dashed border-line px-3 text-sm font-bold text-ink hover:border-accent"
            >
              <Plus className="size-4" aria-hidden="true" />
              {kind === "window" ? t.addWindow : t.addDoor}
            </button>
          ))}
        </div>
      </div>

      {/* Fixed points */}
      <div className="space-y-3">
        <div>
          <SectionTitle>{t.points}</SectionTitle>
          <p className="-mt-1.5 text-xs leading-relaxed text-muted">{t.pointsHint}</p>
        </div>
        {(["water", "gas", "fridge"] as PointKey[]).map((key) => {
          const p = room[key];
          const f = p && frames[p.wall];
          return (
            <div key={key} className="rounded-md border border-line/45 p-3">
              <div className="flex min-h-10 items-center justify-between gap-2">
                <p className="text-sm font-bold text-ink">{pointNames[key]}</p>
                {p ? (
                  <button type="button" onClick={() => setRoom({ [key]: undefined })} className="min-h-10 rounded-md px-2 text-sm text-muted hover:text-ink">
                    {t.clear}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const w = frames[wallSel] ?? frames[0];
                      setRoom({ [key]: { wall: w.index, at: Math.round(w.length / 2) } });
                    }}
                    className="min-h-10 rounded-md border border-accent px-3 text-sm font-bold text-ink hover:bg-accent/15"
                  >
                    {t.set}
                  </button>
                )}
              </div>
              {p && (
                <div className="mt-2 space-y-2.5">
                  {count > 1 && (
                    <WallChips
                      name={`${uid}-${key}-wall`}
                      count={count}
                      value={p.wall}
                      t={t}
                      legend={t.onWall}
                      onChange={(wall) => {
                        setSelected(wall);
                        setRoom({ [key]: { ...p, wall } });
                      }}
                    />
                  )}
                  <NumField
                    id={`${uid}-${key}-at`}
                    label={pointLabel}
                    value={p.at}
                    min={0}
                    max={f ? f.length : 800}
                    unit={t.cm}
                    onFocus={() => setSelected(p.wall)}
                    onChange={(at) => setRoom({ [key]: { ...p, at } })}
                  />
                  <Issues list={about(key).filter((i) => i.key !== "fridgeNoRoom")} t={t} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {general.length > 0 ? (
        <Issues list={general} t={t} />
      ) : (
        errors.length === 0 && (
          <p className="flex items-start gap-2 rounded-md bg-page px-3 py-2 text-xs leading-relaxed text-muted" aria-live="polite">
            <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden="true" />
            {t.allGood}
          </p>
        )
      )}
    </div>
  );
}
