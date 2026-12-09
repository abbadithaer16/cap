"use client";

/**
 * The 3D view. Loaded only on the client through next/dynamic, so three.js
 * never ships in the first page load.
 *
 * Rendering is on demand (frameloop="demand"): a frame is drawn only when the
 * design, the camera, the night-mode fade or the canvas size changes, so an
 * idle configurator costs nothing on a phone.
 *
 * Lighting: ACES filmic tone mapping, a procedural environment made of
 * Lightformer panels (no HDR download), a hemisphere fill and one "window"
 * directional light with soft shadows (quality "high"). Night mode fades the day
 * light down and the LEDs, pendants and spots up. The light count never
 * changes, so toggling options never recompiles shaders.
 */
import { ContactShadows, Edges, Environment, Html, Lightformer, OrbitControls } from "@react-three/drei";
import { Disc, FlaskConical, Layers, RefreshCw, Trash2, Utensils, Wine } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  Fog,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PointLight,
  Quaternion,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
} from "three";
import type { BufferGeometry, Material } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";

import { findColor, resolveDimensions } from "./defaults";
import {
  buildPlants,
  buildProps,
  chairGeometry,
  cordGeometry,
  leafGeometry,
  pendantGeometry,
  placeMatrix,
  poolGeometry,
  spotGeometry,
  stoolGeometry,
  tableGeometry,
} from "./extras";
import {
  cabinetMaterials,
  disposeLater,
  handleMaterial,
  ledMaterials,
  staticMaterials,
  surfaceMaterials,
  wallMaterial,
} from "./materials";
import { buildKitchen } from "./plan";
import type { KitchenAnchors, KitchenPlan, MatKey, OpenPart, PickBox, Placement, RoomDimensions } from "./plan";
import { roomDims } from "./room";
import { floorTexture, rampTexture, woodTexture } from "./textures";
import type { AccessoryId, KitchenConfiguratorConfig, KitchenState, LayoutId } from "./types";

export interface KitchenCanvasHandle {
  /** Renders the current view at up to 2x and returns it on a 2D canvas. */
  snapshot: () => HTMLCanvasElement | null;
  resetView: () => void;
}

export interface KitchenCanvasProps {
  state: KitchenState;
  config: KitchenConfiguratorConfig;
  /** "preview": fixed height, horizontal drag only, no zoom, page keeps scrolling. */
  mode?: "full" | "preview";
  /** "low": no shadows, simpler plants, DPR capped at 1.25. */
  quality?: "high" | "low";
  /** Phones and tablets. Shadows follow `quality` ("low" = none). */
  mobile?: boolean;
  reducedMotion?: boolean;
  /** One slow camera glide on first load. */
  intro?: boolean;
  /** Change it to re-frame the kitchen from the default angle (e.g. after a kitchen is chosen). */
  fitToken?: number;
  /** Planner: the selected cabinet key (orange frame) and the tap handler. */
  selectedKey?: string | null;
  onPick?: (key: string) => void;
  /** Colour of the selection frame. */
  accent?: string;
  /** Planner: key of the cabinet to show open (animated); null closes it. */
  openKey?: string | null;
  /** Measured room: dimension lines and labels (wall lengths, ceiling, openings). */
  showDims?: boolean;
  onReady?: () => void;
  /** Called once if the first two seconds run below 30 fps. */
  onWeak?: () => void;
  handleRef?: RefObject<KitchenCanvasHandle | null>;
}

const DAY_BG = new Color("#e9e6e0");
const NIGHT_BG = new Color("#15171b");
const DAY_SKY = new Color("#f4f7fb");
const NIGHT_SKY = new Color("#1b2333");
const WARM = new Color("#ffcf96");
const UP = new Vector3(0, 1, 0);
const SHADOWS_OFF = { enabled: false };

interface View {
  az: number;
  polar: number;
  azRange: [number, number];
}

const VIEWS: Record<LayoutId, View> = {
  I: { az: 0.22, polar: 1.12, azRange: [-1.05, 1.05] },
  L: { az: 0.5, polar: 1.08, azRange: [-0.3, 1.35] },
  U: { az: 0.12, polar: 1.02, azRange: [-0.85, 0.85] },
  // Parallel: looking down the aisle from its open end.
  P: { az: 1.571, polar: 0.92, azRange: [1.0, 2.14] },
};

export default function KitchenCanvas(props: KitchenCanvasProps) {
  const { mode = "full", quality = "high" } = props;
  // Soft shadows wherever quality is "high"; weak devices are switched to "low" by the FPS probe.
  const shadows = quality === "high";
  return (
    <Canvas
      frameloop="demand"
      shadows={shadows ? "percentage" : SHADOWS_OFF}
      dpr={quality === "low" ? [1, 1.25] : [1, 1.5]}
      gl={{ antialias: true, preserveDrawingBuffer: mode === "full", powerPreference: "default" }}
      camera={{ fov: mode === "preview" ? 30 : 36, near: 0.1, far: 80, position: [4, 3, 7] }}
      onCreated={({ gl }) => {
        gl.toneMapping = ACESFilmicToneMapping;
        gl.toneMappingExposure = 0.97;
      }}
    >
      <Scene {...props} mode={mode} quality={quality} shadows={shadows} />
    </Canvas>
  );
}

/* ------------------------------------------------------------------ */

interface NightTargets {
  hemi: HemisphereLight | null;
  sun: DirectionalLight | null;
  ledLight: PointLight | null;
  pendantLight: PointLight | null;
  spotLight: PointLight | null;
}

function Scene({
  state,
  config,
  mode = "full",
  quality = "high",
  shadows,
  reducedMotion,
  intro,
  fitToken = 0,
  selectedKey,
  onPick,
  accent = "#F5821F",
  openKey = null,
  showDims = false,
  onReady,
  onWeak,
  handleRef,
}: KitchenCanvasProps & { shadows: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  const scene = useThree((s) => s.scene);
  // A measured room has its own ceiling height (and cabinet heights to match).
  const baseDims = useMemo(() => resolveDimensions(config), [config]);
  const ceiling = state.room?.ceiling;
  const dims = useMemo(() => roomDims(baseDims, { room: ceiling ? { ceiling, openings: [] } : undefined }), [baseDims, ceiling]);
  const simple = quality === "low";
  const [w0, w1, w2] = state.walls;

  // Geometry depends only on what changes the build; colours never rebuild it.
  // The opened cabinet stays built open until its closing animation has finished.
  const [shownOpen, setShownOpen] = useState<string | null>(null);
  const openT = useRef(0);
  useEffect(() => {
    if (openKey && openKey !== shownOpen) {
      openT.current = 0;
      setShownOpen(openKey);
    }
    invalidate();
  }, [openKey, shownOpen, invalidate]);
  useFrame((_, delta) => {
    if (!shownOpen) return;
    const target = openKey === shownOpen ? 1 : 0;
    if (openT.current === target) {
      if (target === 0) setShownOpen(null);
      return;
    }
    const step = reducedMotion ? 1 : Math.min(delta, 0.05) / 0.7;
    openT.current = target > openT.current ? Math.min(1, openT.current + step) : Math.max(0, openT.current - step);
    invalidate();
  });

  const plan = useMemo(
    () => buildKitchen({ ...state, walls: [w0, w1, w2] }, baseDims, { simple, open: shownOpen }),
    [
      state.layout, w0, w1, w2, state.island, state.door, state.handle, state.fridge, state.fridgePosition,
      state.led === "none", state.spots, state.pendant === "none", state.seating, state.table, state.plants, state.props,
      state.cabinets, state.islandTop, !!state.shelf, state.room, baseDims, simple, shownOpen,
    ],
  );
  useEffect(() => {
    invalidate();
    return () => disposeLater([...Object.values(plan.geometries), ...plan.openParts.flatMap((p) => Object.values(p.geometries))]);
  }, [plan, invalidate]);

  /* Materials, in small groups so a change only replaces what it affects. */
  const { colors, paint } = state;
  const upper = useMemo(() => cabinetMaterials(findColor(config, colors.upper), paint), [config, colors.upper, paint]);
  const lower = useMemo(() => cabinetMaterials(findColor(config, colors.lower), paint), [config, colors.lower, paint]);
  const islandM = useMemo(() => cabinetMaterials(findColor(config, colors.island), paint), [config, colors.island, paint]);
  const worktopOpt = config.worktops.find((w) => w.id === state.worktop) ?? config.worktops[0];
  const splashOpt = config.backsplashes.find((b) => b.id === state.backsplash) ?? config.backsplashes[0];
  const surfaces = useMemo(
    () => surfaceMaterials(worktopOpt, splashOpt, findColor(config, colors.lower)),
    [worktopOpt, splashOpt, config, colors.lower],
  );
  const handleOpt = config.handleColors.find((h) => h.id === state.handleColor);
  const handle = useMemo(() => handleMaterial(handleOpt), [handleOpt]);
  const ledOpt = config.leds.find((l) => l.id === state.led);
  const leds = useMemo(() => ledMaterials(ledOpt?.color ?? null), [ledOpt]);
  const wallPaint = config.wallPaints.find((w) => w.id === state.wallPaint)?.color ?? "#EEEBE5";
  const wall = useMemo(() => wallMaterial(wallPaint), [wallPaint]);
  const statics = useMemo(() => staticMaterials(), []);
  // Open shelves in a colour of their own (only when the catalogue offers shelf colours).
  const shelfOpt = state.shelf ? config.shelfColors?.find((c) => c.id === state.shelf) : undefined;
  const shelf = useMemo(() => (shelfOpt ? cabinetMaterials(shelfOpt, paint).front : null), [shelfOpt, paint]);

  useEffect(() => () => disposeLater([upper.front, upper.carcass]), [upper]);
  useEffect(() => () => disposeLater([lower.front, lower.carcass]), [lower]);
  useEffect(() => () => disposeLater([islandM.front, islandM.carcass]), [islandM]);
  useEffect(() => () => disposeLater(Object.values(surfaces)), [surfaces]);
  useEffect(() => () => disposeLater([handle]), [handle]);
  useEffect(() => () => disposeLater(Object.values(leds)), [leds]);
  useEffect(() => () => disposeLater([wall]), [wall]);
  useEffect(() => () => disposeLater(Object.values(statics)), [statics]);
  useEffect(() => () => disposeLater([shelf]), [shelf]);

  const materials: Record<MatKey, Material> = {
    frontUpper: upper.front,
    carcassUpper: upper.carcass,
    frontLower: lower.front,
    carcassLower: lower.carcass,
    frontIsland: islandM.front,
    carcassIsland: islandM.carcass,
    ...surfaces,
    handle,
    ...leds,
    wall,
    ...statics,
    shelf: shelf ?? lower.carcass,
  };

  // Furniture bounds in metres, keyed by value so a colour change never moves the camera.
  const boundsKey = [...plan.bounds.min, ...plan.bounds.max].join(",");
  const [min, max] = useMemo(() => {
    const n = boundsKey.split(",").map(Number);
    return [new Vector3(n[0], n[1], n[2]).multiplyScalar(0.01), new Vector3(n[3], n[4], n[5]).multiplyScalar(0.01)];
  }, [boundsKey]);
  const cx = (min.x + max.x) / 2;
  const cz = (min.z + max.z) / 2;
  // What the camera frames: the cabinets, island, appliances and seating (not the room).
  const fitPoints = useMemo(() => collectFitPoints(plan), [plan]);
  const dimMat = useMemo(() => new MeshBasicMaterial({ color: "#2b2925", toneMapped: false }), []);
  useEffect(() => () => disposeLater([dimMat]), [dimMat]);
  const fitKey = useMemo(() => pointsKey(fitPoints), [fitPoints]);
  const span = Math.max(max.x - min.x, max.z - min.z) / 2 + 1.4;

  /* Lights and night mode. */
  const lights = useRef<NightTargets>({ hemi: null, sun: null, ledLight: null, pendantLight: null, spotLight: null });
  const lightTarget = useMemo(() => new Object3D(), []);
  const glowMat = useMemo(() => new MeshBasicMaterial({ color: WARM, toneMapped: false }), []);
  const spotMat = useMemo(() => new MeshBasicMaterial({ color: "#fff4e2", toneMapped: false }), []);
  const poolMat = useMemo(
    () =>
      new MeshBasicMaterial({
        map: rampTexture("radial"),
        color: WARM,
        transparent: true,
        opacity: 0,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    [],
  );
  const spotPoolMat = useMemo(() => poolMat.clone(), [poolMat]);
  useEffect(
    () => () => disposeLater([glowMat, spotMat, poolMat, spotPoolMat]),
    [glowMat, spotMat, poolMat, spotPoolMat],
  );
  useLayoutEffect(() => {
    scene.fog = new Fog(DAY_BG.clone(), 16, 34);
    scene.background = DAY_BG.clone();
  }, [scene]);

  const night = useRef(state.night ? 1 : 0);
  const hasLed = state.led !== "none";
  const hasPendants = plan.anchors.pendants.length > 0;
  const hasSpots = plan.anchors.spots.length > 0;

  const applyNight = useCallback(
    (t: number) => {
      const L = lights.current;
      const mix = (a: number, b: number) => a + (b - a) * t;
      if (L.hemi) L.hemi.intensity = mix(0.58, 0.1);
      if (L.sun) L.sun.intensity = mix(3.1, 0.05);
      if (L.ledLight) L.ledLight.intensity = hasLed ? mix(0, 9) : 0;
      if (L.pendantLight) L.pendantLight.intensity = hasPendants ? mix(0, 7) : 0;
      if (L.spotLight) L.spotLight.intensity = hasSpots ? mix(0, 10) : 0;
      scene.environmentIntensity = mix(0.5, 0.1);
      (scene.background as Color).copy(DAY_BG).lerp(NIGHT_BG, t);
      (scene.fog as Fog).color.copy(scene.background as Color);
      (statics.sky as MeshBasicMaterial).color.copy(DAY_SKY).lerp(NIGHT_SKY, t);
      (leds.ledWash as MeshBasicMaterial).opacity = mix(0.16, 0.85);
      (statics.cabGlow as MeshBasicMaterial).opacity = mix(0.4, 1);
      glowMat.color.copy(WARM).multiplyScalar(mix(0.45, 1.6));
      spotMat.color.set("#fff4e2").multiplyScalar(mix(0.6, 1.6));
      poolMat.opacity = mix(0, 0.65);
      spotPoolMat.opacity = mix(0, 0.4);
    },
    [scene, statics, leds, glowMat, spotMat, poolMat, spotPoolMat, hasLed, hasPendants, hasSpots],
  );

  // Re-apply whenever materials or lights change, then let the frame loop fade.
  useLayoutEffect(() => {
    applyNight(night.current);
    invalidate();
  }, [applyNight, invalidate]);

  useFrame((_, delta) => {
    const target = state.night ? 1 : 0;
    if (night.current === target) return;
    const step = reducedMotion ? 1 : delta / 0.6;
    night.current = target > night.current ? Math.min(target, night.current + step) : Math.max(target, night.current - step);
    applyNight(night.current);
    invalidate();
  });
  useEffect(() => invalidate(), [state.night, invalidate]);

  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const cancelCamera = useRef<() => void>(() => undefined);
  const [resetToken, setResetToken] = useState(0);
  const onReset = useCallback(() => setResetToken((t) => t + 1), []);
  const view = VIEWS[state.layout];
  const preview = mode === "preview";
  const a = plan.anchors;
  const [lx, ly, lz] = plan.windowLight;
  const led = a.ledCenter;
  const pendantCenter = a.pendants.length ? a.pendants[Math.floor(a.pendants.length / 2)] : null;

  return (
    <>
      <hemisphereLight ref={(l) => void (lights.current.hemi = l)} args={["#fdfbf7", "#b9ad9b", 1]} />
      <primitive object={lightTarget} position={[cx, 0.4, cz]} />
      {/* Daylight through the window: the only shadow caster (desktop). */}
      <directionalLight
        ref={(l) => void (lights.current.sun = l)}
        position={[lx / 100, ly / 100, lz / 100]}
        target={lightTarget}
        color="#fff2df"
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-radius={6}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
        shadow-camera-left={-span}
        shadow-camera-right={span}
        shadow-camera-top={span}
        shadow-camera-bottom={-span}
        shadow-camera-near={0.5}
        shadow-camera-far={20}
      />
      {/* Night lights: always mounted (intensity 0 by day) so shaders never recompile. */}
      <pointLight
        ref={(l) => void (lights.current.ledLight = l)}
        position={led ? [led.x / 100, led.y / 100, led.z / 100] : [cx, 1.3, 0.3]}
        color={ledOpt?.color ?? "#ffb46b"}
        distance={3.6}
        decay={2}
        intensity={0}
      />
      <pointLight
        ref={(l) => void (lights.current.pendantLight = l)}
        position={pendantCenter ? [pendantCenter.x / 100, pendantCenter.y / 100 - 0.05, pendantCenter.z / 100] : [cx, 1.6, cz]}
        color="#ffc98a"
        distance={3}
        decay={2}
        intensity={0}
      />
      <pointLight
        ref={(l) => void (lights.current.spotLight = l)}
        position={[cx, (dims.ceiling - 25) / 100, cz * 0.7]}
        color="#ffe2bd"
        distance={6}
        decay={2}
        intensity={0}
      />
      <Env />

      <group scale={0.01}>
        <Room plan={plan} floorId={state.floor} config={config} />
        {(Object.keys(plan.geometries) as MatKey[]).map((key) => {
          const casts = !NO_SHADOW.has(key);
          const receives = !["led", "ledWash", "sky", "cabLed", "cabGlow"].includes(key);
          return (
            <mesh
              key={key}
              geometry={plan.geometries[key]}
              material={materials[key]}
              castShadow={casts}
              receiveShadow={receives}
              renderOrder={key === "ledWash" ? 2 : 0}
            />
          );
        })}
        <Pendants anchors={a} shape={state.pendantShape} option={config.pendants.find((p) => p.id === state.pendant)} glow={glowMat} ceiling={dims.ceiling} />
        <Spots anchors={a} material={spotMat} />
        <Pools items={a.pendantPools} size={95} material={poolMat} />
        <Pools items={a.spotPools} size={80} material={spotPoolMat} />
        <Seating anchors={a} style={state.seating} />
        <Plants anchors={a} simple={simple} />
        <Props anchors={a} />
        {plan.openParts.length > 0 && <OpenParts parts={plan.openParts} materials={materials} t={openT} />}
        {onPick && !preview && <PickTargets picks={plan.picks} onPick={onPick} />}
        {onPick && !preview && <AccessoryBadges picks={plan.picks} color={accent} />}
        {selectedKey && <SelectionFrame pick={plan.picks.find((p) => p.key === selectedKey)} color={accent} />}
      </group>
      {showDims && plan.measure && !preview && <RoomDims measure={plan.measure} material={dimMat} config={config} />}

      <ContactShadows
        key={`${plan.bounds.min.join()}-${plan.bounds.max.join()}-${state.seating}-${state.table}-${state.plants}-${state.props}-${state.fridge}-${state.fridgePosition}-${state.island}`}
        frames={1}
        position={[cx, 0.002, cz]}
        scale={[max.x - min.x + 1.6, max.z - min.z + 1.6]}
        resolution={quality === "low" ? 256 : 512}
        blur={2.1}
        far={1.6}
        opacity={0.72}
        color="#2a231b"
      />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableZoom={!preview}
        enableDamping
        dampingFactor={0.12}
        rotateSpeed={preview ? 0.5 : 0.7}
        zoomSpeed={0.8}
        minPolarAngle={preview ? view.polar : 0.38}
        maxPolarAngle={preview ? view.polar : Math.PI / 2 - 0.1}
        minAzimuthAngle={preview ? view.az - 0.5 : view.azRange[0]}
        maxAzimuthAngle={preview ? view.az + 0.5 : view.azRange[1]}
        onStart={() => cancelCamera.current()}
      />
      {preview && <PreviewTouch controlsRef={controlsRef} />}
      <Rig
        controlsRef={controlsRef}
        cancelRef={cancelCamera}
        points={fitPoints}
        pointsKey={fitKey}
        layout={state.layout}
        preview={preview}
        reducedMotion={!!reducedMotion}
        intro={!!intro && !reducedMotion && !preview}
        resetToken={resetToken}
        fitToken={fitToken}
      />
      <Ready onReady={onReady} />
      {onWeak && quality === "high" && <FpsProbe onWeak={onWeak} />}
      {handleRef && <Api handleRef={handleRef} onReset={onReset} />}
    </>
  );
}

/**
 * Procedural studio environment for reflections (no HDR file). Memoised: drei
 * re-renders the cube map whenever its children change identity.
 */
const Env = memo(function Env() {
  return (
    <Environment resolution={128} frames={1}>
      <color attach="background" args={["#a7a19a"]} />
      <Lightformer form="rect" intensity={2.2} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} />
      <Lightformer form="rect" intensity={1.6} position={[-7, 2.4, 2]} rotation-y={Math.PI / 2} scale={[4, 3, 1]} />
      <Lightformer form="rect" intensity={1} position={[0, 2.5, 8]} rotation-y={Math.PI} scale={[12, 3, 1]} />
      <Lightformer form="ring" intensity={1.2} position={[4, 4, 3]} scale={2} />
    </Environment>
  );
});

/* ------------------------------------------------------------------ */
/* Room                                                                 */
/* ------------------------------------------------------------------ */

function Room({ plan, floorId, config }: { plan: KitchenPlan; floorId: string; config: KitchenConfiguratorConfig }) {
  const size = 4000;
  const option = config.floors.find((f) => f.id === floorId) ?? config.floors[0];
  const floor = useMemo(
    () => new MeshStandardMaterial({ map: floorTexture(option, size), roughness: option.kind === "parquet" ? 0.55 : 0.35 }),
    [option],
  );
  useEffect(() => () => disposeLater([floor]), [floor]);
  const cx = (plan.room.minX + plan.room.maxX) / 2;
  return (
    <mesh rotation-x={-Math.PI / 2} position={[cx, 0, plan.room.maxZ / 2]} material={floor} receiveShadow>
      <planeGeometry args={[size, size]} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* Instanced extras                                                     */
/* ------------------------------------------------------------------ */

function useInstances(mesh: RefObject<InstancedMesh | null>, matrices: Matrix4[]) {
  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    matrices.forEach((mat, i) => m.setMatrixAt(i, mat));
    m.instanceMatrix.needsUpdate = true;
    invalidate();
  }, [mesh, matrices, invalidate]);
}

function Instanced({
  geometry,
  material,
  matrices,
  cast = true,
  colors,
}: {
  geometry: BufferGeometry;
  material: Material;
  matrices: Matrix4[];
  cast?: boolean;
  colors?: Color[];
}) {
  const ref = useRef<InstancedMesh>(null);
  useInstances(ref, matrices);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m || !colors) return;
    colors.forEach((c, i) => m.setColorAt(i, c));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [colors]);
  if (!matrices.length) return null;
  return (
    <instancedMesh
      key={matrices.length}
      ref={ref}
      args={[geometry, material, matrices.length]}
      castShadow={cast}
      receiveShadow
      frustumCulled={false}
    />
  );
}

function Pendants({
  anchors,
  shape,
  option,
  glow,
  ceiling,
}: {
  anchors: KitchenAnchors;
  shape: "dome" | "cylinder";
  option: { color: string | null; metal: boolean } | undefined;
  glow: Material;
  ceiling: number;
}) {
  const geo = useMemo(() => pendantGeometry(shape), [shape]);
  const cord = useMemo(() => cordGeometry(), []);
  const shadeMat = useMemo(
    () =>
      new MeshStandardMaterial({
        color: option?.color ?? "#1d1f21",
        metalness: option?.metal ? 1 : 0.2,
        roughness: option?.metal ? 0.28 : 0.55,
        side: DoubleSide,
      }),
    [option],
  );
  const cordMat = useMemo(() => new MeshStandardMaterial({ color: "#1d1f21", roughness: 0.6 }), []);
  useEffect(() => () => disposeLater([geo.shade, geo.glow]), [geo]);
  useEffect(() => () => disposeLater([shadeMat]), [shadeMat]);
  useEffect(() => () => disposeLater([cord, cordMat]), [cord, cordMat]);
  const shades = useMemo(() => anchors.pendants.map((p) => placeMatrix(p)), [anchors]);
  const cords = useMemo(
    () =>
      anchors.pendants.map((p) =>
        new Matrix4().makeScale(1, ceiling - (p.y + geo.height), 1).setPosition(p.x, p.y + geo.height, p.z),
      ),
    [anchors, ceiling, geo],
  );
  if (!option?.color || !anchors.pendants.length) return null;
  return (
    <>
      <Instanced geometry={geo.shade} material={shadeMat} matrices={shades} />
      <Instanced geometry={geo.glow} material={glow} matrices={shades} cast={false} />
      <Instanced geometry={cord} material={cordMat} matrices={cords} cast={false} />
    </>
  );
}

function Spots({ anchors, material }: { anchors: KitchenAnchors; material: Material }) {
  const geo = useMemo(() => spotGeometry(), []);
  useEffect(() => () => disposeLater([geo]), [geo]);
  const m = useMemo(() => anchors.spots.map((p) => placeMatrix(p)), [anchors]);
  return <Instanced geometry={geo} material={material} matrices={m} cast={false} />;
}

function Pools({ items, size, material }: { items: Placement[]; size: number; material: Material }) {
  const geo = useMemo(() => poolGeometry(), []);
  useEffect(() => () => disposeLater([geo]), [geo]);
  const m = useMemo(() => items.map((p) => placeMatrix(p, size)), [items, size]);
  return <Instanced geometry={geo} material={material} matrices={m} cast={false} />;
}

const SEAT_WOOD = { base: "#B88A5A", dark: "#7E5A36", light: "#D2A979", grainScale: 40, seed: 5 };

function Seating({ anchors, style }: { anchors: KitchenAnchors; style: string }) {
  const stool = useMemo(() => stoolGeometry(), []);
  const chair = useMemo(() => chairGeometry(), []);
  const table = useMemo(() => (anchors.table ? tableGeometry(anchors.table.shape) : null), [anchors.table]);
  const mats = useMemo(() => {
    const wood = new MeshStandardMaterial({ map: woodTexture(SEAT_WOOD), roughness: 0.6 });
    const black = new MeshStandardMaterial({ color: "#1d1f21", metalness: 0.55, roughness: 0.4 });
    const seatBlack = new MeshStandardMaterial({ color: "#26272a", roughness: 0.5 });
    return style === "metal" ? { seat: seatBlack, frame: black, top: wood } : { seat: wood, frame: wood, top: wood };
  }, [style]);
  useEffect(() => () => disposeLater([stool.seat, stool.frame, chair.seat, chair.frame]), [stool, chair]);
  useEffect(() => () => disposeLater([table?.top, table?.frame]), [table]);
  useEffect(() => () => disposeLater([mats.seat, mats.frame, mats.top]), [mats]);
  const stools = useMemo(() => anchors.stools.map((p) => placeMatrix(p)), [anchors]);
  const chairs = useMemo(() => anchors.chairs.map((p) => placeMatrix(p)), [anchors]);
  if (style === "none") return null;
  const t = anchors.table;
  return (
    <>
      <Instanced geometry={stool.seat} material={mats.seat} matrices={stools} />
      <Instanced geometry={stool.frame} material={mats.frame} matrices={stools} />
      <Instanced geometry={chair.seat} material={mats.seat} matrices={chairs} />
      <Instanced geometry={chair.frame} material={mats.frame} matrices={chairs} />
      {t && table && (
        <group position={[t.x, t.y, t.z]} rotation-y={t.rotY}>
          <mesh geometry={table.top} material={mats.top} castShadow receiveShadow />
          <mesh geometry={table.frame} material={mats.frame} castShadow receiveShadow />
        </group>
      )}
    </>
  );
}

function Plants({ anchors, simple }: { anchors: KitchenAnchors; simple: boolean }) {
  const leaf = useMemo(() => leafGeometry(), []);
  const leafMat = useMemo(() => new MeshStandardMaterial({ color: "#ffffff", roughness: 0.55, side: DoubleSide }), []);
  const potMat = useMemo(() => new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), []);
  const built = useMemo(() => buildPlants(anchors, simple), [anchors, simple]);
  useEffect(() => () => disposeLater([leaf, leafMat, potMat]), [leaf, leafMat, potMat]);
  useEffect(() => () => disposeLater([built.pots]), [built]);
  return (
    <>
      <Instanced geometry={leaf} material={leafMat} matrices={built.leaves.matrices} colors={built.leaves.colors} />
      {built.pots && <mesh geometry={built.pots} material={potMat} castShadow receiveShadow />}
    </>
  );
}

function Props({ anchors }: { anchors: KitchenAnchors }) {
  const built = useMemo(() => buildProps(anchors), [anchors]);
  const matte = useMemo(() => new MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), []);
  const metal = useMemo(() => new MeshStandardMaterial({ vertexColors: true, metalness: 0.95, roughness: 0.28 }), []);
  useEffect(() => () => disposeLater([built.matte, built.metal]), [built]);
  useEffect(() => () => disposeLater([matte, metal]), [matte, metal]);
  return (
    <>
      {built.matte && <mesh geometry={built.matte} material={matte} castShadow receiveShadow />}
      {built.metal && <mesh geometry={built.metal} material={metal} castShadow receiveShadow />}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Camera                                                               */
/* ------------------------------------------------------------------ */

/** In the hero preview, vertical swipes must keep scrolling the page. */
function PreviewTouch({ controlsRef }: { controlsRef: RefObject<OrbitControlsImpl | null> }) {
  useEffect(() => {
    const el = controlsRef.current?.domElement as HTMLElement | undefined;
    if (el) el.style.touchAction = "pan-y";
  });
  return null;
}

/* ------------------------------------------------------------------ */
/* Dimensions of a measured room ("show sizes")                         */
/* ------------------------------------------------------------------ */

type V3 = [number, number, number];

/** A thin dimension line from a to b (cm) with a tick at each end. */
function DimLine({ a, b, material }: { a: V3; b: V3; material: Material }) {
  const { pos, quat, len } = useMemo(() => {
    const va = new Vector3(...a);
    const vb = new Vector3(...b);
    const d = vb.clone().sub(va);
    const length = d.length();
    return {
      pos: va.clone().add(vb).multiplyScalar(0.5),
      quat: new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), d.normalize()),
      len: length,
    };
  }, [a, b]);
  if (len < 1) return null;
  return (
    <group position={pos} quaternion={quat}>
      <mesh material={material}>
        <boxGeometry args={[len, 0.9, 0.9]} />
      </mesh>
      <mesh material={material} position={[-len / 2, 0, 0]}>
        <boxGeometry args={[0.9, 12, 0.9]} />
      </mesh>
      <mesh material={material} position={[len / 2, 0, 0]}>
        <boxGeometry args={[0.9, 12, 0.9]} />
      </mesh>
    </group>
  );
}

/** Fonts of the page, once loaded (labels drawn on a canvas are drawn again then). */
function useFontsReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    document.fonts?.ready.then(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, []);
  return ready;
}

/**
 * A label in the 3D view, drawn on a canvas and shown as a sprite of fixed
 * screen size, on top of everything (so it is in the saved picture too).
 */
function DimLabel({ text, position, dark, fontsReady }: { text: string; position: V3; dark?: boolean; fontsReady: boolean }) {
  const height = useThree((s) => s.size.height);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const { material, aspect } = useMemo(() => {
    const k = 4;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    const family = getComputedStyle(document.body).fontFamily || "sans-serif";
    const font = `700 ${12 * k}px ${family}`;
    ctx.font = font;
    const w = Math.ceil(ctx.measureText(text).width + 18 * k);
    const h = 21 * k;
    canvas.width = w;
    canvas.height = h;
    ctx.font = font;
    ctx.direction = document.documentElement.dir === "rtl" ? "rtl" : "ltr";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.beginPath();
    ctx.roundRect(k, k, w - 2 * k, h - 2 * k, (h - 2 * k) / 2);
    ctx.fillStyle = dark ? "rgba(26, 24, 22, 0.9)" : "rgba(255, 255, 255, 0.96)";
    ctx.fill();
    if (!dark) {
      ctx.lineWidth = k;
      ctx.strokeStyle = "rgba(20, 20, 20, 0.18)";
      ctx.stroke();
    }
    ctx.fillStyle = dark ? "#ffffff" : "#1a1816";
    ctx.fillText(text, w / 2, h / 2 + k * 0.5);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    return {
      material: new SpriteMaterial({ map, depthTest: false, depthWrite: false, sizeAttenuation: false, transparent: true, toneMapped: false }),
      aspect: w / h,
    };
    // fontsReady: drawn again once the page font is there.
  }, [text, dark, fontsReady]);
  useEffect(() => () => disposeLater([material.map, material]), [material]);
  // Fixed height in CSS pixels: the sprite keeps its share of the view at any distance.
  const s = (21 / Math.max(1, height)) * 2 * Math.tan(((camera.fov ?? 36) * Math.PI) / 360);
  return <sprite position={position} scale={[s * aspect, s, 1]} material={material} renderOrder={20} />;
}

const m = (p: V3): V3 => [p[0] / 100, p[1] / 100, p[2] / 100];

/** Wall lengths, ceiling height and opening widths: lines (cm, in the room) and labels (metres). */
function RoomDims({ measure, material, config }: { measure: RoomDimensions; material: Material; config: KitchenConfiguratorConfig }) {
  const t = config.text.measure;
  const fontsReady = useFontsReady();
  return (
    <>
      <group scale={0.01}>
        {measure.walls.map((w) => (
          <DimLine key={`w${w.wall}`} a={w.a} b={w.b} material={material} />
        ))}
        {measure.height && <DimLine a={measure.height.a} b={measure.height.b} material={material} />}
      </group>
      {measure.walls.map((w) => (
        <DimLabel key={`w${w.wall}`} text={`${t.wallNames[w.wall]} · ${w.cm} ${t.cm}`} position={m(w.at)} dark fontsReady={fontsReady} />
      ))}
      {measure.height && <DimLabel text={`↕ ${measure.height.cm} ${t.cm}`} position={m(measure.height.at)} fontsReady={fontsReady} />}
      {measure.openings.map((o, i) => (
        <DimLabel key={`o${i}`} text={`↔ ${o.cm} ${t.cm}`} position={m(o.at)} fontsReady={fontsReady} />
      ))}
    </>
  );
}

/** Share of the canvas the kitchen should fill (the larger of width and height). */
const FILL = { full: 0.8, preview: 0.86 };
const FIT_KEYS: MatKey[] = ["frontUpper", "frontLower", "frontIsland", "carcassUpper", "carcassLower", "carcassIsland", "worktop", "splash", "steel"];

/** Points (metres, xyz) the camera should keep in frame: furniture vertices plus seating. */
function collectFitPoints(plan: KitchenPlan): Float32Array {
  const out: number[] = [];
  // Cabinets up to a high ceiling count; chimney stacks above them don't.
  const top = Math.max(235, plan.cabinetTop + 1);
  for (const key of FIT_KEYS) {
    const pos = plan.geometries[key]?.getAttribute("position");
    if (!pos) continue;
    const stride = Math.max(1, Math.ceil(pos.count / 3000));
    for (let i = 0; i < pos.count; i += stride) {
      // Chimney stacks run up to the ceiling: frame the cabinets, not the stacks.
      if (pos.getY(i) > top) continue;
      out.push(pos.getX(i) / 100, pos.getY(i) / 100, pos.getZ(i) / 100);
    }
  }
  const a = plan.anchors;
  const around = (p: Placement, r: number, h: number) => {
    for (const dx of [-r, r]) for (const dz of [-r, r]) for (const y of [0, h]) out.push((p.x + dx) / 100, y / 100, (p.z + dz) / 100);
  };
  for (const s of a.stools) around(s, 20, 78);
  for (const c of a.chairs) around(c, 24, 90);
  if (a.table) around(a.table, 60, 76);
  return new Float32Array(out);
}

/** Changes only when the framed shape changes (never for colours or materials). */
function pointsKey(p: Float32Array) {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], p[i + k]);
    hi[k] = Math.max(hi[k], p[i + k]);
  }
  return [...lo, ...hi].map((v) => v.toFixed(2)).join(",") + `:${p.length}`;
}

/**
 * Camera target and distance so that, seen from `dir`, the points fill
 * `fill` of the frame and sit in its centre (a few refinement passes).
 */
function fitView(points: Float32Array, dir: Vector3, fov: number, aspect: number, fill: number) {
  const f = dir.clone().negate();
  const right = new Vector3().crossVectors(f, UP).normalize();
  const up = new Vector3().crossVectors(right, f).normalize();
  const tanV = Math.tan((fov * Math.PI) / 360) * fill;
  const tanH = tanV * aspect;
  const target = new Vector3();
  const lo = new Vector3(Infinity, Infinity, Infinity);
  const hi = new Vector3(-Infinity, -Infinity, -Infinity);
  const p = new Vector3();
  for (let i = 0; i < points.length; i += 3) {
    p.fromArray(points, i);
    lo.min(p);
    hi.max(p);
  }
  if (!Number.isFinite(lo.x)) return { target: new Vector3(0, 0.85, 0), dist: 6 };
  target.addVectors(lo, hi).multiplyScalar(0.5);

  let dist = 1;
  for (let pass = 0; pass < 4; pass++) {
    dist = 0;
    for (let i = 0; i < points.length; i += 3) {
      p.fromArray(points, i).sub(target);
      const z = p.dot(f);
      dist = Math.max(dist, Math.abs(p.dot(right)) / tanH - z, Math.abs(p.dot(up)) / tanV - z);
    }
    if (pass === 3) break;
    // Centre the projected shape: shift the target by the middle of its screen extents.
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < points.length; i += 3) {
      p.fromArray(points, i).sub(target);
      const depth = dist + p.dot(f);
      const sx = p.dot(right) / depth;
      const sy = p.dot(up) / depth;
      x0 = Math.min(x0, sx);
      x1 = Math.max(x1, sx);
      y0 = Math.min(y0, sy);
      y1 = Math.max(y1, sy);
    }
    target.addScaledVector(right, ((x0 + x1) / 2) * dist).addScaledVector(up, ((y0 + y1) / 2) * dist);
  }
  return { target, dist };
}

function direction(az: number, polar: number) {
  return new Vector3(Math.sin(polar) * Math.sin(az), Math.cos(polar), Math.sin(polar) * Math.cos(az));
}

interface RigProps {
  controlsRef: RefObject<OrbitControlsImpl | null>;
  cancelRef: RefObject<() => void>;
  points: Float32Array;
  pointsKey: string;
  layout: LayoutId;
  preview: boolean;
  reducedMotion: boolean;
  intro: boolean;
  resetToken: number;
  fitToken: number;
}

/**
 * Frames the kitchen so it fills ~80% of the canvas: on load (one slow
 * glide from a wide angle), and with a short smooth move whenever the
 * layout or sizes change, a kitchen is chosen (`fitToken`) or the view is
 * reset. Any touch on the canvas stops a move.
 */
function Rig({ controlsRef, cancelRef, points, pointsKey, layout, preview, reducedMotion, intro, resetToken, fitToken }: RigProps) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const invalidate = useThree((s) => s.invalidate);
  const anim = useRef<{ p0: Vector3; p1: Vector3; t0: Vector3; t1: Vector3; t: number; duration: number; smooth: boolean } | null>(null);
  const last = useRef<{ layout: LayoutId; reset: number; fit: number; key: string } | null>(null);
  const pointsRef = useRef(points);
  pointsRef.current = points;

  useEffect(() => {
    cancelRef.current = () => {
      anim.current = null;
    };
  }, [cancelRef]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls || width === 0 || height === 0) return;
    const prev = last.current;
    const first = prev === null;
    const angleReset = first || prev.layout !== layout || prev.reset !== resetToken || prev.fit !== fitToken;
    const shapeChanged = !first && prev.key !== pointsKey;
    last.current = { layout, reset: resetToken, fit: fitToken, key: pointsKey };

    const v = VIEWS[layout];
    // Mid-move, aim from where the move ends, not from a frame in between.
    const az = angleReset ? v.az : anim.current?.smooth ? v.az : controls.getAzimuthalAngle();
    const polar = angleReset ? v.polar : anim.current?.smooth ? v.polar : controls.getPolarAngle();
    const dir = direction(az, polar);
    const { target, dist } = fitView(pointsRef.current, dir, camera.fov, width / height, preview ? FILL.preview : FILL.full);
    controls.minDistance = preview ? dist : Math.min(1.5, dist * 0.55);
    controls.maxDistance = preview ? dist : Math.max(dist * 1.6, 4);
    const pos = target.clone().addScaledVector(dir, dist);

    if (first && intro) {
      // Slow glide from a wide, high angle to the default view.
      const wideAz = Math.min(v.azRange[1], v.az + 0.7);
      const start = target.clone().addScaledVector(direction(wideAz, Math.max(0.5, polar - 0.35)), Math.min(dist * 1.5, controls.maxDistance));
      camera.position.copy(start);
      controls.target.copy(target);
      controls.update();
      anim.current = { p0: start, p1: pos, t0: target.clone(), t1: target, t: 0, duration: 2.5, smooth: true };
    } else if (!first && !reducedMotion && angleReset) {
      // New layout, chosen kitchen or reset: swing round to the default angle.
      anim.current = { p0: camera.position.clone(), p1: pos, t0: controls.target.clone(), t1: target, t: 0, duration: 0.9, smooth: true };
    } else if (!first && !reducedMotion && shapeChanged) {
      // New sizes: keep the visitor's angle, ease to the new framing.
      if (anim.current?.smooth) {
        anim.current.p1 = pos;
        anim.current.t1 = target;
      } else {
        anim.current = { p0: camera.position.clone(), p1: pos, t0: controls.target.clone(), t1: target, t: 0, duration: 0.6, smooth: false };
      }
    } else if (!anim.current || !anim.current.smooth) {
      anim.current = null;
      camera.position.copy(pos);
      controls.target.copy(target);
      controls.update();
    } else {
      anim.current.p1 = pos;
      anim.current.t1 = target;
    }
    invalidate();
  }, [controlsRef, camera, pointsKey, layout, preview, reducedMotion, intro, resetToken, fitToken, width, height, invalidate]);

  const tmp = useMemo(() => new Vector3(), []);
  useFrame((_, delta) => {
    const a = anim.current;
    const controls = controlsRef.current;
    if (!a || !controls) return;
    a.t = Math.min(1, a.t + Math.min(delta, 0.05) / a.duration);
    const e = a.smooth ? (a.t < 0.5 ? 4 * a.t ** 3 : 1 - (-2 * a.t + 2) ** 3 / 2) : 1 - (1 - a.t) ** 3;
    if (a.smooth) {
      // Glide along an arc around the target rather than a straight line.
      const r0 = a.p0.clone().sub(a.t0);
      const r1 = a.p1.clone().sub(a.t1);
      const len = r0.length() + (r1.length() - r0.length()) * e;
      tmp.copy(r0).normalize().lerp(r1.clone().normalize(), e).normalize().multiplyScalar(len);
      controls.target.lerpVectors(a.t0, a.t1, e);
      camera.position.copy(controls.target).add(tmp);
    } else {
      camera.position.lerpVectors(a.p0, a.p1, e);
      controls.target.lerpVectors(a.t0, a.t1, e);
    }
    controls.update();
    if (a.t < 1) invalidate();
    else anim.current = null;
  });
  return null;
}

/* ------------------------------------------------------------------ */
/* Planner: tap targets and the selection frame                         */
/* ------------------------------------------------------------------ */

const PICK_GEOMETRY = new BoxGeometry(1, 1, 1);
/** Light, glass and room surfaces that should not cast shadows. */
const NO_SHADOW = new Set<string>(["led", "ledWash", "wall", "ceiling", "sky", "frame", "glassClear", "glassFrosted", "glassFluted", "glassSmoked", "glassDecor", "glassBlack", "cabLed", "cabGlow"]);
/** Tap targets are raycast but never drawn. */
const PICK_MATERIAL = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });

/**
 * One invisible instanced box per cabinet. A tap (not a drag) selects the
 * nearest cabinet under the finger.
 */
function PickTargets({ picks, onPick }: { picks: PickBox[]; onPick: (key: string) => void }) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new Matrix4();
    const q = new Quaternion();
    picks.forEach((p, i) => {
      q.setFromAxisAngle(UP, p.rotY);
      m.compose(new Vector3(...p.center), q, new Vector3(...p.size));
      mesh.setMatrixAt(i, m);
    });
    mesh.count = picks.length;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [picks]);
  return (
    <instancedMesh
      ref={ref}
      args={[PICK_GEOMETRY, PICK_MATERIAL, Math.max(1, picks.length)]}
      key={picks.length}
      frustumCulled={false}
      onClick={(e) => {
        // A drag to turn the kitchen also ends in a click: ignore those.
        if (e.delta > 6 || e.instanceId === undefined) return;
        e.stopPropagation();
        const p = picks[e.instanceId];
        if (p) onPick(p.key);
      }}
    />
  );
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const AXIS = new Vector3();

/** Moving fronts of the opened cabinet: doors swing on their hinges, drawers and pull-outs slide. */
function OpenParts({ parts, materials, t }: { parts: OpenPart[]; materials: Record<MatKey, Material>; t: RefObject<number> }) {
  const groups = useRef<(import("three").Group | null)[]>([]);
  useFrame(() => {
    const k = easeInOut(t.current ?? 0);
    parts.forEach((p, i) => {
      const g = groups.current[i];
      if (!g) return;
      if (p.motion.kind === "hinge") {
        g.quaternion.setFromAxisAngle(AXIS.set(...p.motion.axis), p.motion.angle * k);
      } else {
        const [dx, dy, dz] = p.motion.dir;
        const d = p.motion.distance * k;
        g.position.set(p.pivot[0] + dx * d, p.pivot[1] + dy * d, p.pivot[2] + dz * d);
      }
    });
  });
  return (
    <>
      {parts.map((p, i) => (
        <group key={i} ref={(g) => void (groups.current[i] = g)} position={p.pivot}>
          {(Object.entries(p.geometries) as [MatKey, import("three").BufferGeometry][]).map(([key, g]) => (
            <mesh key={key} geometry={g} material={materials[key]} castShadow={!NO_SHADOW.has(key)} receiveShadow />
          ))}
        </group>
      ))}
    </>
  );
}

const ACCESSORY_ICONS: Record<AccessoryId, LucideIcon> = {
  pantryPullout: Layers,
  bottle: Wine,
  magicCorner: RefreshCw,
  spice: FlaskConical,
  plateRack: Disc,
  plateDrawer: Disc,
  cutlery: Utensils,
  bin: Trash2,
};

/** Small icon on every cabinet that has an accessory (top of its front). */
function AccessoryBadges({ picks, color }: { picks: PickBox[]; color: string }) {
  return (
    <>
      {picks
        .filter((p) => p.accessory)
        .map((p) => {
          const Icon = ACCESSORY_ICONS[p.accessory!];
          const [, h, d] = p.size;
          const at = new Vector3(0, h / 2 - 8, d / 2 + 2).applyAxisAngle(UP, p.rotY).add(new Vector3(...p.center));
          return (
            <Html key={p.key} position={at} center zIndexRange={[4, 0]} style={{ pointerEvents: "none" }}>
              <span
                aria-hidden="true"
                style={{ background: color }}
                className="grid size-6 place-items-center rounded-full text-white shadow-[0_1px_4px_rgb(0_0_0/0.35)] ring-2 ring-white"
              >
                <Icon className="size-3.5" strokeWidth={2.2} />
              </span>
            </Html>
          );
        })}
    </>
  );
}

/** Orange outline (and a faint tint) around the selected cabinet. */
function SelectionFrame({ pick, color }: { pick?: PickBox; color: string }) {
  if (!pick) return null;
  const [w, h, d] = pick.size;
  return (
    <group position={pick.center} rotation-y={pick.rotY}>
      <mesh scale={[w + 1.5, h + 1.5, d + 1.5]} renderOrder={5}>
        <boxGeometry />
        <meshBasicMaterial color={color} transparent opacity={0.16} depthWrite={false} toneMapped={false} />
        <Edges lineWidth={4} color={color} renderOrder={6} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Lifecycle helpers                                                    */
/* ------------------------------------------------------------------ */

function Ready({ onReady }: { onReady?: () => void }) {
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    done.current = true;
    // Let this frame reach the screen before announcing it.
    if (onReady) requestAnimationFrame(() => onReady());
  });
  return null;
}

/**
 * Watches the first two seconds (after shaders have compiled). Below 30 fps
 * the device is treated as weak: shadows off, simpler plants, lower DPR.
 */
function FpsProbe({ onWeak }: { onWeak: () => void }) {
  const invalidate = useThree((s) => s.invalidate);
  const s = useRef({ start: 0, frames: 0, done: false, skip: 8 });
  useFrame(() => {
    const p = s.current;
    if (p.done) return;
    const now = performance.now();
    if (p.skip > 0) {
      p.skip -= 1;
      p.start = now;
      invalidate();
      return;
    }
    p.frames += 1;
    const elapsed = now - p.start;
    if (elapsed >= 2000) {
      p.done = true;
      if ((p.frames * 1000) / elapsed < 30) onWeak();
      return;
    }
    invalidate();
  });
  return null;
}

function Api({ handleRef, onReset }: { handleRef: RefObject<KitchenCanvasHandle | null>; onReset: () => void }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    handleRef.current = {
      snapshot: () => {
        const prev = gl.getPixelRatio();
        const ratio = Math.min(2, 2400 / Math.max(size.width, size.height));
        gl.setPixelRatio(Math.max(prev, ratio));
        gl.render(scene, camera);
        const out = document.createElement("canvas");
        out.width = gl.domElement.width;
        out.height = gl.domElement.height;
        out.getContext("2d")?.drawImage(gl.domElement, 0, 0);
        gl.setPixelRatio(prev);
        invalidate();
        return out;
      },
      resetView: onReset,
    };
    return () => {
      handleRef.current = null;
    };
  }, [handleRef, gl, scene, camera, size, invalidate, onReset]);
  return null;
}
