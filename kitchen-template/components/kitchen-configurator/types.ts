/**
 * Public types for the kitchen configurator. Everything client-specific
 * (catalogue, labels, presets, default design) comes in through a
 * `KitchenConfiguratorConfig`, so the folder can be dropped into another
 * site unchanged.
 */

export type LayoutId = "I" | "L" | "U";
/**
 * Door fronts. "classic": raised panel with an arched top rail; "frame":
 * slim aluminium frame (in the handle colour) around back-painted glass in
 * the cabinet colour. A brand offers the ones listed in its `doorStyles`.
 */
export type DoorStyleId = "flat" | "shaker" | "classic" | "frame";
/** "slim": long thin bar; "curved": classic bow handle; "push": no handle (push to open). */
export type HandleTypeId = "bar" | "knob" | "gola" | "slim" | "curved" | "push";
export type PaintFinishId = "matte" | "gloss";
/** "panel": a stone or wood panel of its own (`surface`). */
export type BacksplashKind = "same" | "subway" | "glass" | "panel";
/** Island worktop: standard 3 cm, or a thick slab (8 cm). */
export type IslandTopId = "standard" | "thick";
export type FridgeId = "steel" | "integrated" | "none";
export type FridgePosition = "start" | "end";
export type SeatingId = "wood" | "metal" | "none";
export type TableShapeId = "round" | "rect";
export type PendantShapeId = "dome" | "cylinder";
export type ColorTarget = "upper" | "lower" | "island";

/**
 * A cabinet colour: the id of a catalogue colour, or a custom "#RRGGBB"
 * picked with the custom colour input. Catalogue ids never start with "#".
 */
export type ColorRef = string;

/** The design the visitor is building. Lengths are in centimetres. */
export interface KitchenState {
  layout: LayoutId;
  /** [main wall, side wall 1, side wall 2] in cm. I uses [0], L uses [0..1], U uses all three. */
  walls: [number, number, number];
  island: boolean;
  door: DoorStyleId;
  colors: Record<ColorTarget, ColorRef>;
  /** Painted colours only; wood always stays satin. */
  paint: PaintFinishId;
  /** id from `config.worktops` */
  worktop: string;
  /** id from `config.backsplashes` */
  backsplash: string;
  handle: HandleTypeId;
  /** id from `config.handleColors` */
  handleColor: string;
  fridge: FridgeId;
  fridgePosition: FridgePosition;
  /** id from `config.leds` */
  led: string;
  /** id from `config.pendants` ("none" = no pendants); only shown with an island */
  pendant: string;
  pendantShape: PendantShapeId;
  spots: boolean;
  night: boolean;
  seating: SeatingId;
  table: TableShapeId;
  plants: boolean;
  props: boolean;
  /** id from `config.wallPaints` */
  wallPaint: string;
  /** id from `config.floors` */
  floor: string;
  /** id from `config.islandTops`; missing = standard. */
  islandTop?: IslandTopId;
  /** id from `config.shelfColors` for open shelves; missing = the cabinet colour. */
  shelf?: string;
  /** Cabinets the visitor has edited, per run (see RunCabinets). */
  cabinets?: Partial<Record<RunKey, RunCabinets>>;
}

export interface Option<T extends string = string> {
  id: T;
  label: string;
}

export interface LayoutOption extends Option<LayoutId> {
  /** Short description under the label, e.g. "One wall". */
  hint: string;
}

/** Procedural wood: tint, grain darkness and how large one grain repeat is. */
export interface WoodParams {
  base: string;
  dark: string;
  light: string;
  /** Width in cm covered by one tile of grain (bigger = wider grain). */
  grainScale: number;
  seed: number;
}

export type CabinetColor =
  | (Option & {
      kind: "paint";
      color: string;
      /** A finish that belongs to the colour (e.g. "White gloss"): the matte/gloss choice does not apply to it. */
      finish?: PaintFinishId;
      /** Metallic sheen (anodised aluminium, champagne). */
      metallic?: boolean;
    })
  | (Option & { kind: "wood"; color: string; wood: WoodParams })
  /**
   * A stone, concrete or metal look on the fronts (marble-look gloss,
   * concrete, oxidised metal), drawn like a worktop from `surface`. Its
   * `finish` is part of the colour (default matte): the matte/gloss choice
   * does not apply to it.
   */
  | (Option & {
      kind: "surface";
      color: string;
      surface: Omit<WorktopOption, "id" | "label">;
      finish?: PaintFinishId;
      /** Slight metal sheen (oxidised metal). */
      metallic?: boolean;
    });

export interface ColorGroup {
  id: string;
  label: string;
  colors: CabinetColor[];
}

/** "rust": oxidised metal, a rust and bronze patina. */
export type WorktopKind = "marble" | "granite" | "quartz" | "concrete" | "wood" | "terrazzo" | "rust";

export interface WorktopOption extends Option {
  kind: WorktopKind;
  /** Swatch colour for the UI and base colour of the texture. */
  color: string;
  /** Vein / speckle / chip colours used by the texture generator. */
  accents?: string[];
  /** Texture seed, so two marbles never look identical. */
  seed?: number;
  /** For kind "wood" */
  wood?: WoodParams;
  roughness?: number;
}

export interface BacksplashOption extends Option {
  kind: BacksplashKind;
  /** For kind "panel": the material, described like a worktop. */
  surface?: Omit<WorktopOption, "id" | "label">;
}

export interface HandleColorOption extends Option {
  color: string;
}

export interface LedOption extends Option {
  /** Light colour, or null for none. */
  color: string | null;
}

export interface PendantOption extends Option {
  /** Shade colour, or null for none. */
  color: string | null;
  metal: boolean;
}

export interface WallPaintOption extends Option {
  color: string;
}

export interface FloorOption extends Option {
  kind: "porcelain" | "parquet";
  color: string;
  /** Grout or plank-gap colour */
  line: string;
}

export interface KitchenPreset {
  id: string;
  label: string;
  /** Presets set every option, so they always look the same. */
  state: Partial<KitchenState>;
}

/** Colour for open shelves (wood or paint), chosen apart from the cabinets. */
export type ShelfColor = CabinetColor;

/** Real cabinet proportions, in centimetres. */
export interface Dimensions {
  baseHeight: number;
  baseDepth: number;
  plinth: number;
  worktop: number;
  wallHeight: number;
  wallDepth: number;
  wallBottom: number;
  tallHeight: number;
  module: number;
  shakerFrame: number;
  ceiling: number;
}

export interface ConfiguratorText {
  title: string;
  steps: { layout: string; door: string; finish: string; worktop: string; handles: string; extras: string };
  wallLabels: [string, string, string];
  island: string;
  islandHint: string;
  islandNoSpace: string;
  /** Island worktop thickness (only with `config.islandTops`). */
  islandTop: string;
  /** Colour of open shelves (only with `config.shelfColors`). */
  shelfColor: string;
  shelfSame: string;
  colorTargets: { all: string; upper: string; lower: string; island: string };
  colorTargetsFull: { upper: string; lower: string; island: string };
  colorTargetsLegend: string;
  sameForAll: string;
  customColor: string;
  customColorLabel: string;
  selectedColor: string;
  paintFinish: string;
  woodFinishNote: string;
  worktopTitle: string;
  backsplashTitle: string;
  handleStyle: string;
  handleColor: string;
  handleColorHidden: string;
  fridge: string;
  fridgePosition: string;
  fridgeTooShort: string;
  lighting: string;
  led: string;
  pendants: string;
  pendantShape: string;
  pendantsNeedIsland: string;
  spots: string;
  night: string;
  nightButton: string;
  dayButton: string;
  seating: string;
  tableShape: string;
  plants: string;
  plantsHint: string;
  props: string;
  propsHint: string;
  room: string;
  wallPaint: string;
  floor: string;
  next: string;
  back: string;
  download: string;
  downloaded: string;
  send: string;
  attachHint: string;
  /** Accessible name of the 3D view; {summary} is replaced by the design summary. */
  viewLabel: string;
  resetView: string;
  dragHint: string;
  dragHintMouse: string;
  loading: string;
  noWebgl: string;
  meters: string;
  showOptions: string;
  hideOptions: string;
  yes: string;
  no: string;
  /** Between list items: ", " or "، ". */
  separator: string;
  /** Labels used in the WhatsApp message and on the downloaded image. */
  message: {
    title: string;
    layout: string;
    walls: string;
    island: string;
    door: string;
    color: string;
    colors: string;
    upper: string;
    lower: string;
    islandColor: string;
    shelves: string;
    worktop: string;
    backsplash: string;
    handles: string;
    fridge: string;
    lighting: string;
    night: string;
    seating: string;
    plants: string;
    props: string;
    wallPaint: string;
    floor: string;
    stools: string;
    chairs: string;
    table: string;
    pendants: string;
    spots: string;
    none: string;
    /** Prefix of LED light names, e.g. "LED". */
    led: string;
    ref: string;
    name: string;
    area: string;
    visit: string;
    visitYes: string;
  };
  /** Window shown before WhatsApp opens: optional name, area and visit request. */
  sendDialog: {
    title: string;
    lead: string;
    ref: string;
    name: string;
    area: string;
    visit: string;
    submit: string;
    cancel: string;
  };
  snapshotTitle: string;
  /** Cabinet-by-cabinet editing. {free}, {need}, {min}, {wall} are filled in. */
  planner: {
    /** Replaces the drag hint when the planner is on: touch, then mouse. */
    tapHint: string;
    tapHintMouse: string;
    zones: { base: string; wall: string; tall: string; corner: string; island: string; fridge: string; free: string };
    islandName: string;
    type: string;
    width: string;
    cm: string;
    undo: string;
    done: string;
    previous: string;
    next: string;
    remove: string;
    addHere: string;
    freeSpace: string;
    tooNarrow: string;
    noRoom: string;
    reset: string;
    widthFollowsSink: string;
    widthFollowsAppliance: string;
    cornerNote: string;
    fridgeNote: string;
    glass: string;
    frame: string;
    led: string;
    ledHint: string;
    sinkSize: string;
    sinkMaterial: string;
    tap: string;
    appliance: string;
    hob: string;
    hood: string;
    none: string;
    accessory: string;
    open: string;
    close: string;
    /** Short words for the WhatsApp summary. {n} = number of drawers. */
    msg: {
      cabinets: string;
      base: string;
      wall: string;
      tall: string;
      door: string;
      door2: string;
      drawers: string;
      open: string;
      sink: string;
      /** "{c} tap", {c} = tap colour. */
      tap: string;
      glass: string;
      /** "{c} frame", {c} = frame colour. */
      frame: string;
      lift: string;
      hood: string;
      oven: string;
      cooker: string;
      dishwasher: string;
      microwave: string;
      pantry: string;
      tower: string;
      tallGlass: string;
      fridge: string;
      glassTitle: string;
      appliances: string;
      accessories: string;
    };
  };
  /** "Start from one of our kitchens" strip above the 3D view. */
  startTitle: string;
  /** Toast after a kitchen is applied; {name} is its title. */
  startApplied: string;
  /** Accessible name of a kitchen button; {name} is its title. */
  startButton: string;
}

/* ------------------------------------------------------------------ */
/* Planner: individual cabinets, appliances and accessories           */
/* ------------------------------------------------------------------ */

/** Cabinet runs: main wall, first and second side walls, island. */
export type RunKey = "main" | "side" | "side2" | "island";
export type BaseKind = "door" | "door2" | "drawer2" | "drawer3" | "drawer4" | "open" | "sink" | "appliance";
export type WallKind = "door" | "door2" | "glass" | "open" | "lift" | "appliance";
/** "glass": tall display cabinet with framed glass doors (shelves and light inside). */
export type TallKind = "pantry" | "ovenTower" | "glass";
/** Appliances that go in a base "appliance space". */
export type BaseApplianceId = "oven" | "cooker" | "dishwasher" | "microwave";
export type HobId = "gas60" | "gas90" | "induction60" | "induction90";
export type HoodId = "chimney60" | "chimney90" | "hidden" | "island";
export type PlannerFridgeId = "integrated" | "freestanding";
/** "decorative": frosted glass with a clear ornamental pattern. "black": black smoked glass, darker than "smoked". */
export type GlassType = "clear" | "frosted" | "fluted" | "smoked" | "decorative" | "black";
export type FrameId = "black" | "bronze" | "gold" | "silver" | "champagne";
export type SinkSize = "single60" | "single80" | "double100" | "double120";
export type SinkMaterial = "steel" | "granite";
export type TapId = "chrome" | "black" | "gold";
export type AccessoryId = "pantryPullout" | "bottle" | "magicCorner" | "spice" | "plateRack" | "plateDrawer" | "cutlery" | "bin";
/** Where an accessory can go. "drawers" = base units with 2-4 drawers. */
export type AccessoryTarget = "base" | "drawers" | "sink" | "wall" | "pantry" | "corner";

export interface SinkSpec {
  size: SinkSize;
  material: SinkMaterial;
  tap: TapId;
}

export interface GlassSpec {
  type: GlassType;
  frame: FrameId;
  led: boolean;
}

/** One cabinet. Widths in cm. Fields that do not apply to its kind are ignored. */
export interface Unit {
  /** Stable within its run, e.g. "a3" (from the automatic layout) or "u1700000000". */
  id: string;
  w: number;
  /** "filler": a plain panel / free space between cabinets. */
  kind: BaseKind | WallKind | TallKind | "corner" | "filler";
  /** Base "appliance space". */
  appliance?: BaseApplianceId;
  /** Hob on the worktop above this base unit. */
  hob?: HobId | null;
  /** Wall "appliance space" (extractor hood), or the island hood. */
  hood?: HoodId;
  sink?: SinkSpec;
  glass?: GlassSpec;
  accessory?: AccessoryId | null;
}

/**
 * Cabinets of one run, once the visitor has edited it. Missing lists use
 * the automatic layout. `tall` and the corners carry options only.
 */
export interface RunCabinets {
  base?: Unit[];
  wall?: Unit[];
  tall?: Unit;
  cornerStart?: Unit;
  cornerEnd?: Unit;
}

/** What the planner offers, in one language (see catalog.ts). */
export interface PlannerConfig {
  /** Standard cabinet widths, cm. */
  widths: number[];
  /** Widths for narrow pull-outs (bottles, spices), cm. */
  narrowWidths: number[];
  base: Option<BaseKind>[];
  wall: Option<WallKind>[];
  tall: Option<TallKind>[];
  appliances: (Option<BaseApplianceId> & { w: number })[];
  hobs: (Option<HobId> & { w: number; type: "gas" | "induction" })[];
  hoods: (Option<HoodId> & { w?: number })[];
  fridges: Option<PlannerFridgeId>[];
  glass: Option<GlassType>[];
  frames: (Option<FrameId> & { color: string })[];
  sinks: (Option<SinkSize> & { w: number; bowls: 1 | 2 })[];
  sinkMaterials: Option<SinkMaterial>[];
  taps: (Option<TapId> & { color: string })[];
  accessories: (Option<AccessoryId> & { on: AccessoryTarget[]; widths?: number[] })[];
}

export interface KitchenConfiguratorConfig {
  layouts: LayoutOption[];
  wallLength: { min: number; max: number; step: number };
  doorStyles: Option<DoorStyleId>[];
  colorGroups: ColorGroup[];
  paintFinishes: Option<PaintFinishId>[];
  worktops: WorktopOption[];
  backsplashes: BacksplashOption[];
  handleTypes: Option<HandleTypeId>[];
  handleColors: HandleColorOption[];
  fridges: Option<FridgeId>[];
  fridgePositions: Option<FridgePosition>[];
  leds: LedOption[];
  pendants: PendantOption[];
  pendantShapes: Option<PendantShapeId>[];
  seatings: Option<SeatingId>[];
  tableShapes: Option<TableShapeId>[];
  wallPaints: WallPaintOption[];
  floors: FloorOption[];
  /** Island worktop choices; missing = no choice (standard). */
  islandTops?: Option<IslandTopId>[];
  /** Open-shelf colours; missing = open shelves take the cabinet colour. */
  shelfColors?: ShelfColor[];
  presets: KitchenPreset[];
  defaultState: KitchenState;
  /** Design shown in small previews (e.g. the home-page hero). */
  previewState: KitchenState;
  dimensions?: Partial<Dimensions>;
  /** Every interface string, in the page language. */
  text: ConfiguratorText;
  /** Cabinet-by-cabinet planner options. Without it the planner is off. */
  planner?: PlannerConfig;
}

/** What the configurator needs to send a design to WhatsApp. */
export interface WhatsAppTarget {
  /** International number, digits only, without + or leading zeros. */
  number: string;
  /** Opening lines of the message, before the design summary. */
  intro: string;
  /** Letters of the reference number, e.g. "AK" for AK-4821. */
  refPrefix?: string;
}

/**
 * Send window, second step: the picture of the design, shared through the
 * phone's share menu (or saved where files can't be shared), because a
 * WhatsApp link carries text only.
 */
export interface SendImageText {
  /** Step labels: the message, then the picture. */
  textStep: string;
  imageStep: string;
  /** Button: share the picture / save it (no file sharing on this device). */
  share: string;
  save: string;
  /** Under the button, for share / save. */
  shareHint: string;
  saveHint: string;
  preparing: string;
  /** Closes the window once the message is sent. */
  done: string;
}

export interface BrandInfo {
  name: string;
  /** Logo for light backgrounds, drawn on the strip of the downloaded image (optional). */
  logo?: string;
}

/**
 * Cabinet options a brand kitchen starts with, on top of the automatic
 * layout. Only choices that keep every cabinet's width are offered.
 */
export interface PlannerStyle {
  /** Glass doors on wall cabinets: the two ends of each wall, every wall cabinet on the main wall, or all. */
  glassUppers?: { where: "ends" | "main" | "all"; glass: GlassSpec };
  /** Hood above the hob ("chimney60" or "hidden"; the hood space is 60 cm). */
  hood?: Extract<HoodId, "chimney60" | "hidden">;
  /** Sink material and tap colour (the sink size and width stay). */
  sink?: { material?: SinkMaterial; tap?: TapId };
  /** What the tall cabinet holds, where the layout has one. */
  tall?: TallKind;
  /** Glass of a tall "glass" cabinet. */
  tallGlass?: GlassSpec;
  /** Open shelves instead of doors on wall cabinets: at each free (exposed) end of a run. */
  openUppers?: "exposed";
}

/** A layout with its wall lengths (cm), for kitchens that set the shape too. */
export interface KitchenShape {
  layout: LayoutId;
  walls: [number, number, number];
}

/** A finished kitchen the visitor can start from (photo + closest design). */
export interface StartKitchen {
  id: string;
  title: string;
  thumb: { src: string; srcSet?: string };
  /** Options to apply; layout and wall lengths are kept unless `shape` is given. */
  state: Partial<KitchenState>;
  /** Layout and wall lengths to switch to (optional). */
  shape?: KitchenShape;
  /** Cabinet options (glass, hood, sink, tall cabinet). */
  planner?: PlannerStyle;
}
