import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Outlines, PerspectiveCamera, useGLTF } from '@react-three/drei';
import { gsap } from 'gsap';
import * as THREE from 'three';
import SpicePanel from '../SpicePanel';
import { useEscape } from '../../utils/useEscape';
import { disposeUploads } from '../../utils/disposeUploads';
import { isTouchScreen } from '../../utils/windowShape';

/**
 * SpiceRack3D — the Ingredients aisle "spice rack" focus view.
 *
 * The Ingredients aisle has ONE focusable product (`kind: 'spice-rack'`). On the
 * shelf it renders as a single jar. Clicking it focuses into THIS full-screen
 * overlay, which renders every jar in ONE shared WebGL canvas (browsers cap
 * WebGL contexts — one canvas, many per-mesh interactions).
 *
 * Presentation: the jars sit CLUMPED together and TILTED back so the camera
 * looks down onto their lids. Hovering a jar lifts it — translating along the
 * jar's own (tilted) up-axis so it rises within the plane it is angled in,
 * keeping its lean — and scales it up, popping it out of the clump.
 *
 * Geometry comes entirely from the GLBs the author provides: each jar uses
 * `spice.modelPath` (per-jar GLB) when present, else the shared
 * `jarAssets.jarModel`. The models are rendered FAITHFULLY — materials are only
 * cloned (so per-jar hover-dim opacity is isolated), never restyled. Nothing is
 * generated procedurally here.
 *
 * Hard constraints honored (see docs/ARCHITECTURE.md):
 *  - No drei `Environment` preset (ANGLE/DirectX HLSL X4008 → context loss).
 *  - One shared canvas, frameloop="demand" + preserveDrawingBuffer.
 */

const JAR_TARGET_HEIGHT = 1.2; // world units every jar is normalized to
const START_TIMEOUT_MS = 4000;  // no canvas by then: show the flat rack

// ── Layout / tilt tuning (model-independent so 15 varied GLBs slot in).
// A TIERED rack: rows step up and back, and each jar leans toward the camera by
// REST_TILT, cradled in a slot on its tier.
const NOMINAL_JAR_WIDTH = JAR_TARGET_HEIGHT * 0.5;
const COL_SPACING = NOMINAL_JAR_WIDTH * 1.2;  // slot pitch across (x)
const TIER_DEPTH = NOMINAL_JAR_WIDTH * 1.35;  // each tier steps back (z)
const TIER_RISE = JAR_TARGET_HEIGHT * 0.46;   // each tier steps up (y)
const SLOT_WALL_H = 0.34;  // height of the divider walls that cradle each jar
const REST_TILT = -0.46; // radians; lid tips toward camera (-z). Flip sign if lids face away.
const CONTENT_Y_OFFSET = -0.85; // shift the whole rack + jars down in the frame
const CAMERA_PULLBACK = 1.1;    // push the rack slightly farther from the camera

// Cartoon styling — flat toon shading + bold ink outlines, retro portfolio palette.
const RACK_FILL = '#F3DDB0';      // cream paint, like the shelves
const RACK_FILL_DARK = '#C4894A'; // bare wood: sides, backs and dividers
const RACK_BOARD = '#C9322B';     // the sign board on the front
const SIGN = { height: 0.2, width: 2 };
const RACK_INK = '#2B1B17';       // outline ink (matches portfolio text ink)
const RACK_OUTLINE = 0.024;       // outline thickness (world units)

// Preload the shared jar geometry alongside the other shelf models.
useGLTF.preload('/models/spice_jar.glb');

// Per-spice label / lid art is loaded on demand and cached. flipY:false matches
// the glTF UV convention (the template's baked textures load that way), so the
// swapped-in PNGs keep the same orientation. `onReady` lets the demand canvas
// redraw once a texture finishes decoding.
const _texLoader = new THREE.TextureLoader();
const _texCache = new Map();
function getTexture(path, onReady) {
  let entry = _texCache.get(path);
  if (!entry) {
    entry = { tex: null, loaded: false, cbs: [] };
    entry.tex = _texLoader.load(path, () => {
      entry.loaded = true;
      entry.cbs.splice(0).forEach((cb) => cb());
    });
    entry.tex.flipY = false;
    entry.tex.colorSpace = THREE.SRGBColorSpace;
    entry.tex.anisotropy = 8;
    _texCache.set(path, entry);
  }
  if (onReady) {
    if (entry.loaded) onReady();
    else entry.cbs.push(onReady);
  }
  return entry.tex;
}

// Warm the jar GLB + every label/lid texture ahead of time so opening the focus
// view doesn't pay the fetch/decode cost on click. Safe to call while idle — it
// only fetches/decodes (no WebGL work) and populates the shared caches.
// eslint-disable-next-line react-refresh/only-export-components -- preload helper is colocated with its texture cache
export function preloadSpiceRackAssets(product) {
  if (!product) return;
  if (product.jarAssets?.jarModel) useGLTF.preload(product.jarAssets.jarModel);
  (product.spices || []).forEach((s) => {
    if (s.labelTexture) getTexture(s.labelTexture);
    if (s.lidTexture) getTexture(s.lidTexture);
  });
  if (product.jarAssets?.sign) getTexture(product.jarAssets.sign);
}

// ─────────────────────────────────────────────────────────────────────────────
// Clone a jar from the provided GLB. Geometry + materials are kept exactly as
// authored; materials are merely cloned so each jar's hover-dim opacity tween is
// independent of its siblings (which share the same source model).
// ─────────────────────────────────────────────────────────────────────────────
function buildJar(baseScene, spice) {
  const root = baseScene.clone(true);
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    o.material = Array.isArray(o.material)
      ? o.material.map((m) => m.clone())
      : o.material.clone();
    // The visible jar moves on hover; a stationary proxy mesh owns pointer
    // events instead, so disable raycasting on the model to avoid hover
    // oscillation (jar lifts out from under the cursor → out → drop → over …).
    o.raycast = () => null;
    // A solid jar in a store color. Clear glass only showed a jumble of labels behind it.
    if (o.name === 'Contents') o.visible = false;
    if (o.name === 'Glass' || o.name === 'Lid') o.material.color.set(spice.color);
    if (o.name === 'Lid') o.material.color.multiplyScalar(0.5); // a darker cap, so it reads as a lid
    if (o.name === 'Glass') Object.assign(o.material, { transparent: false, opacity: 1, depthWrite: true, roughness: 0.55 });

    // Render the lid lit + matte like the front label (which reads correctly),
    // so it keeps real shading. The washout it had came from the lights, not the
    // material — the up-facing cap got too much warm hemisphere + key fill, which
    // is toned down in the Scene lighting below.
    if (o.name === 'Lid' || o.name === 'LidTop') {
      const matte = (m) => {
        m.toneMapped = true;
        if (m.roughness !== undefined) m.roughness = 0.5; // mirror the label material
        if (m.metalness !== undefined) m.metalness = 0;
        if (m.emissive) m.emissive.set('#000000');
        m.emissiveMap = null;
        m.needsUpdate = true;
      };
      if (Array.isArray(o.material)) o.material.forEach(matte);
      else matte(o.material);
    }
  });
  return root;
}

// ─────────────────────────────────────────────────────────────────────────────
// One jar — placement group → constant tilt group → lift group (rises along the
// tilted up-axis) → normalize/offset → the provided model.
// ─────────────────────────────────────────────────────────────────────────────
function Jar({
  baseScene,
  spice,
  position,
  tilt,
  offset,
  normScale,
  dims,
  interaction,
  raised,
  dimmed,
  onOver,
  onOut,
  onMoveClient,
  onSelect,
}) {
  const liftRef = useRef(null);
  const { invalidate } = useThree();

  const object = useMemo(() => buildJar(baseScene, spice), [baseScene, spice]);

  const materials = useMemo(() => {
    const list = [];
    object.traverse((o) => {
      if (o.isMesh && o.material) {
        o.material.userData.baseOpacity = o.material.transparent ? o.material.opacity : 1;
        o.material.userData.baseTransparent = o.material.transparent;
        list.push(o.material);
      }
    });
    return list;
  }, [object]);

  // Hover: rise + scale. The lift group lives INSIDE the tilt group, so a local
  // +y translation moves the jar along its angled up-axis (within the plane it
  // is tilted in), not straight up — the lean is preserved as it pops out.
  useEffect(() => {
    if (!liftRef.current) return undefined;
    const onUpdate = () => invalidate();
    const dur = interaction.hoverRaiseDuration ?? 0.4;
    const posTween = gsap.to(liftRef.current.position, {
      y: raised ? interaction.hoverRaiseY ?? 0.6 : 0,
      duration: dur,
      ease: 'power2.out',
      onUpdate,
    });
    const s = raised ? interaction.hoverScale ?? 1.08 : 1;
    const scaleTween = gsap.to(liftRef.current.scale, {
      x: s,
      y: s,
      z: s,
      duration: dur,
      ease: 'power2.out',
      onUpdate,
    });
    return () => {
      posTween.kill();
      scaleTween.kill();
    };
  }, [raised, interaction, invalidate]);

  // Dim non-hovered jars. Only force `transparent` while actually dimming, and
  // restore the material's authored transparency once back to full opacity —
  // otherwise opaque meshes stay in the transparency pass and pop during motion.
  useEffect(() => {
    const onUpdate = () => invalidate();
    const target = dimmed ? interaction.dimOthers ?? 0.4 : 1;
    const tweens = materials.map((m) => {
      if (dimmed) m.transparent = true;
      return gsap.to(m, {
        opacity: (m.userData.baseOpacity ?? 1) * target,
        duration: interaction.hoverRaiseDuration ?? 0.4,
        ease: 'power2.out',
        onUpdate,
        onComplete: () => {
          if (!dimmed) {
            m.transparent = m.userData.baseTransparent ?? false;
            m.needsUpdate = true;
            invalidate();
          }
        },
      });
    });
    return () => tweens.forEach((t) => t.kill());
  }, [dimmed, materials, interaction, invalidate]);

  // Swap this spice's label + lid art onto the template geometry (by mesh name).
  useEffect(() => {
    const applyMap = (meshName, path) => {
      if (!path) return;
      const tex = getTexture(path, () => invalidate());
      object.traverse((o) => {
        if (!o.isMesh || o.name !== meshName || !o.material) return;
        const set = (m) => {
          m.map = tex;
          if (m.color) m.color.set('#ffffff');
          m.needsUpdate = true;
        };
        if (Array.isArray(o.material)) o.material.forEach(set);
        else set(o.material);
      });
    };
    applyMap('Label', spice.labelTexture);
    applyMap('LidTop', spice.lidTexture);
    invalidate();
  }, [object, spice.labelTexture, spice.lidTexture, invalidate]);

  // Stationary hit box around the jar at rest. It owns pointer events, so hover stays
  // stable as the visible jar lifts away from the cursor. Keep it no taller than the
  // jar: a taller box covers the jar behind and opens the wrong one.
  const proxyW = Math.max(dims.width, 0.25);
  const proxyD = Math.max(dims.depth, 0.25);

  return (
    <group position={position}>
      {/* lean toward the camera — pivots at the jar base (y=0 after normalize) */}
      <group rotation={[tilt, 0, 0]}>
        <mesh
          position={[0, JAR_TARGET_HEIGHT / 2, 0]}
          onPointerOver={(e) => {
            e.stopPropagation();
            onOver(spice.id);
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            onOut(spice.id);
          }}
          onPointerMove={(e) => {
            e.stopPropagation();
            onMoveClient(e.nativeEvent.clientX, e.nativeEvent.clientY);
          }}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(spice);
          }}
        >
          <boxGeometry args={[proxyW, JAR_TARGET_HEIGHT, proxyD]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>

        {/* lift group: local +y == the tilted up-axis (jar rises out of its slot) */}
        <group ref={liftRef}>
          <group scale={normScale}>
            <group position={[-offset.x, -offset.y, -offset.z]}>
              <primitive object={object} />
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// JarGroup — one shared GLB → many jars. Computes size/offset from its own model
// so each of the (eventually 15) different spice GLBs is normalized independently.
// ─────────────────────────────────────────────────────────────────────────────
function JarGroup({
  modelPath,
  spices,
  positions,
  tilt,
  interaction,
  hoveredId,
  selectedId,
  onOver,
  onOut,
  onMoveClient,
  onSelect,
}) {
  const { scene } = useGLTF(modelPath);

  // Models and textures stay cached; free this canvas's GPU copies when it closes.
  useEffect(() => () => {
    disposeUploads(scene);
    _texCache.forEach(({ tex }) => tex.dispose());
  }, [scene]);

  const { offset, normScale, dims } = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const center = box.getCenter(new THREE.Vector3());
    const sizeV = box.getSize(new THREE.Vector3());
    const ns = JAR_TARGET_HEIGHT / (sizeV.y || 1);
    return {
      offset: { x: center.x, y: box.min.y, z: center.z },
      normScale: ns,
      dims: { width: sizeV.x * ns, depth: sizeV.z * ns },
    };
  }, [scene]);

  return (
    <>
      {spices.map((spice) => (
        <Jar
          key={spice.id}
          baseScene={scene}
          spice={spice}
          position={positions[spice.id]}
          tilt={tilt}
          offset={offset}
          normScale={normScale}
          dims={dims}
          interaction={interaction}
          raised={hoveredId === spice.id || selectedId === spice.id}
          dimmed={Boolean(hoveredId) && hoveredId !== spice.id}
          onOver={onOver}
          onOut={onOut}
          onMoveClient={onMoveClient}
          onSelect={onSelect}
        />
      ))}
    </>
  );
}

function CameraRig({ dist, elevation, view }) {
  const camRef = useRef(null);
  useLayoutEffect(() => {
    if (camRef.current) camRef.current.lookAt(0, 0, 0);
  }, [dist, elevation]);
  // Camera on the -z side and slightly elevated so it looks down onto the lids.
  return <PerspectiveCamera ref={camRef} makeDefault position={view?.position ?? [0, elevation, -dist]} fov={view?.fov ?? 45} near={view?.near ?? 0.1} />;
}

// ─────────────────────────────────────────────────────────────────────────────
// A single cartoon-styled wood box: flat toon shading + optional ink outline.
// Outline is opt-out so internal pieces (slot dividers) don't add busy crossing
// lines where they intersect the treads.
function RackBox({ args, position, rotation, color, outline = true }) {
  return (
    <mesh position={position} rotation={rotation}>
      <boxGeometry args={args} />
      <meshToonMaterial color={color} />
      {outline && <Outlines thickness={RACK_OUTLINE} color={RACK_INK} />}
    </mesh>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SpiceRack — a TIERED, cartoon-styled wooden rack. Each row is a step (tread)
// that rises and recedes; between the jars on a tread sit tilted divider fins
// that form angled slots cradling the leaning jars. Plus a back riser per step,
// a front lip, and two side cheeks. The rack is the only procedural geometry —
// the jars are always the provided GLB.
// ─────────────────────────────────────────────────────────────────────────────
function SpiceRack({ rowYs, rowZs, cols, tilt, rise, spacing, board = RACK_BOARD, sign }) {
  const { invalidate } = useThree();
  const signMap = useMemo(() => sign && getTexture(sign, () => invalidate()), [sign, invalidate]);
  const rows = rowYs.length;
  const ov = NOMINAL_JAR_WIDTH * 0.45; // overhang past the outermost slots
  const treadT = 0.12;
  const gridW = cols * spacing;
  const w = gridW + ov * 2;
  const xs = Array.from({ length: cols + 1 }, (_, i) => (i - cols / 2) * spacing);
  const totalDepth = rowZs[rows - 1] - rowZs[0] + TIER_DEPTH + ov;
  const centerZ = (rowZs[0] + rowZs[rows - 1]) / 2;
  const sideBottom = rowYs[0] - 0.4;
  const sideTop = rowYs[rows - 1] + 0.5;

  return (
    <group>
      {rowYs.map((y, r) => {
        const riserH = r < rows - 1 ? rise + 0.05 : 0.28;
        return (
          <group key={r}>
            {/* tread — the jars on this row rest here */}
            <RackBox args={[w, treadT, TIER_DEPTH]} position={[0, y - treadT / 2, rowZs[r]]} color={RACK_FILL} />

            {/* tilted slot dividers between columns (lean with the jars). No
                outline so they don't add busy crossing lines on the tread. */}
            {xs.map((x, i) => (
              <group key={i} position={[x, y, rowZs[r]]} rotation={[tilt, 0, 0]}>
                <RackBox
                  args={[0.05, SLOT_WALL_H, TIER_DEPTH * 0.9]}
                  position={[0, SLOT_WALL_H / 2, 0]}
                  color={RACK_FILL_DARK}
                  outline={false}
                />
              </group>
            ))}

            {/* back riser stepping up to the next tier */}
            <RackBox args={[w, riserH, 0.08]} position={[0, y + riserH / 2, rowZs[r] + TIER_DEPTH / 2]} color={RACK_FILL_DARK} />
          </group>
        );
      })}

      {/* front lip on the front (lowest) tier */}
      <RackBox args={[w, 0.12, 0.06]} position={[0, rowYs[0] + 0.02, rowZs[0] - TIER_DEPTH / 2]} color={RACK_FILL} />

      {/* sign board below it */}
      <RackBox args={[w, 0.32, 0.08]} position={[0, rowYs[0] - 0.22, rowZs[0] - TIER_DEPTH / 2]} color={board} />
      {signMap && (
        // The texture is upside down, as the jars' model needs (flipY), so turn it back.
        <mesh position={[0, rowYs[0] - 0.22, rowZs[0] - TIER_DEPTH / 2 - 0.05]} rotation={[0, Math.PI, 0]} scale={[1, -1, 1]}>
          <planeGeometry args={[SIGN.width, SIGN.height]} />
          <meshBasicMaterial map={signMap} transparent side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      )}

      {/* side cheeks */}
      {[-w / 2 + 0.04, w / 2 - 0.04].map((x, i) => (
        <RackBox
          key={i}
          args={[0.1, sideTop - sideBottom, totalDepth]}
          position={[x, (sideTop + sideBottom) / 2, centerZ]}
          color={RACK_FILL_DARK}
        />
      ))}
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Scene — layout + lights + jars (grouped by model), all in the one canvas.
// ─────────────────────────────────────────────────────────────────────────────
// `view` replaces the camera and the spacing for the shelf photo (RackCaptureApp).
export function Scene({ spices, jarAssets, interaction, hoveredId, selectedId, onOver, onOut, onMoveClient, onSelect, view }) {
  const { size } = useThree();
  const { tilt = REST_TILT, rise = TIER_RISE, spacing = COL_SPACING } = view ?? {};

  // Tiered layout: rows step up (y) and back (z); jars lean individually.
  const layout = useMemo(() => {
    const cols = Math.max(...spices.map((s) => s.rackSlot?.col ?? 0)) + 1;
    const rows = Math.max(...spices.map((s) => s.rackSlot?.row ?? 0)) + 1;
    const meanY = ((rows - 1) / 2) * rise;
    const meanZ = ((rows - 1) / 2) * TIER_DEPTH;
    const positions = {};
    spices.forEach((s) => {
      const col = s.rackSlot?.col ?? 0;
      const row = s.rackSlot?.row ?? 0;
      positions[s.id] = [
        (col - (cols - 1) / 2) * spacing,
        row * rise - meanY,
        row * TIER_DEPTH - meanZ,
      ];
    });
    const rowYs = [];
    const rowZs = [];
    for (let r = 0; r < rows; r += 1) {
      rowYs.push(r * rise - meanY);
      rowZs.push(r * TIER_DEPTH - meanZ);
    }
    return { positions, rowYs, rowZs, cols, rows };
  }, [spices, rise, spacing]);

  // Group spices by GLB so each distinct model loads once and normalizes itself.
  const groups = useMemo(() => {
    const map = {};
    spices.forEach((s) => {
      const path = s.modelPath || jarAssets.jarModel;
      (map[path] = map[path] || []).push(s);
    });
    return map;
  }, [spices, jarAssets.jarModel]);

  // Frame the camera to the tiered assembly, pulled back a touch.
  const { dist, elevation } = useMemo(() => {
    const fov = 45;
    const aspect = (size.width || 1) / (size.height || 1);
    const t = Math.tan((fov * Math.PI) / 360);
    const clusterH = (layout.rows - 1) * TIER_RISE + JAR_TARGET_HEIGHT + 0.4;
    const clusterD = (layout.rows - 1) * TIER_DEPTH;
    const worldW = layout.cols * COL_SPACING + 0.6;
    const distV = clusterH / 2 / t;
    const distH = worldW / 2 / aspect / t;
    return {
      dist: Math.max(distV, distH) * 1.12 + clusterD * 0.5 + 1.5 + CAMERA_PULLBACK,
      elevation: clusterH * 0.2,
    };
  }, [layout, size]);

  return (
    <>
      <CameraRig dist={dist} elevation={elevation} view={view} />

      {/* Direct + ambient + hemisphere only — never an Environment preset.
          Hemisphere is kept low + neutral and the top key is eased back so the
          up-facing lids aren't washed out; the camera-side fill keeps the front
          labels lit. */}
      <ambientLight intensity={0.8} />
      <hemisphereLight color="#ffffff" groundColor="#3a2010" intensity={0.28} />
      <directionalLight position={[0, 6, -6]} intensity={0.8} />
      <directionalLight position={[6, 5, -3]} intensity={0.4} />
      <directionalLight position={[-6, 3, -3]} intensity={0.3} />

      {/* Drop the whole tiered rack + jars a little so they sit lower in frame. */}
      <group position={[0, CONTENT_Y_OFFSET, 0]}>
        <SpiceRack rowYs={layout.rowYs} rowZs={layout.rowZs} cols={layout.cols} tilt={tilt} rise={rise} spacing={spacing} board={jarAssets.board} sign={jarAssets.sign} />

        {Object.entries(groups).map(([path, list]) => (
          <JarGroup
            key={path}
            modelPath={path}
            spices={list}
            positions={layout.positions}
            tilt={tilt}
            interaction={interaction}
            hoveredId={hoveredId}
            selectedId={selectedId}
            onOver={onOver}
            onOut={onOut}
            onMoveClient={onMoveClient}
            onSelect={onSelect}
          />
        ))}
      </group>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SpiceRackFocus — the full-screen overlay (canvas + hover modal + panel).
// ─────────────────────────────────────────────────────────────────────────────
export default function SpiceRackFocus({ product, onClose, onFailure }) {
  const spices = product.spices || [];
  const jarAssets = product.jarAssets || {};
  const interaction = product.interaction || {};

  const [hoveredId, setHoveredId] = useState(null);
  const [selected, setSelected] = useState(null);
  const [cursor, setCursor] = useState(null); // null while a jar is picked by keyboard
  const rootRef = useRef(null);
  const isStartedRef = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!isStartedRef.current) onFailure();
    }, START_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [onFailure]);

  // Put the panel on the OPPOSITE side of the clicked jar. The camera views from
  // -z, which mirrors x on screen — so a HIGH col appears on the screen LEFT and
  // its panel goes RIGHT, and vice-versa.
  const cols = Math.max(0, ...spices.map((s) => s.rackSlot?.col ?? 0)) + 1;
  const panelSide = selected && (selected.rackSlot?.col ?? 0) >= Math.ceil(cols / 2) ? 'right' : 'left';

  useLayoutEffect(() => {
    if (rootRef.current) {
      gsap.fromTo(rootRef.current, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power2.out' });
    }
  }, []);

  const hovered = hoveredId ? spices.find((s) => s.id === hoveredId) : null;

  useEscape(() => (selected ? setSelected(null) : onClose?.()));

  const handleOver = (id) => setHoveredId(id);
  const handleOut = (id) => setHoveredId((prev) => (prev === id ? null : prev));
  const handleMove = (x, y) => setCursor({ x, y });

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[60]"
      style={{ pointerEvents: 'auto' }}
      onClick={(e) => e.target === e.currentTarget && (selected ? setSelected(null) : onClose?.())}
    >
      <div className="rack-stage">
      {/* Canvas mounts immediately — labels are PNG textures (not canvas-drawn),
          so it no longer needs to wait on web fonts. */}
      <Canvas
        frameloop="demand"
        dpr={[1, 1.5]}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: true,
        }}
        resize={{ scroll: false, debounce: { scroll: 0, resize: 0 } }}
        onCreated={({ gl }) => {
          isStartedRef.current = true;
          gl.domElement.addEventListener('webglcontextlost', onFailure, { once: true });
          gl.setClearColor('#000000', 0);
          gl.toneMappingExposure = 1.8;
        }}
        onPointerMissed={() => {
          if (selected) setSelected(null);
          else onClose?.();
        }}
      >
        <Scene
          spices={spices}
          jarAssets={jarAssets}
          interaction={interaction}
          hoveredId={hoveredId}
          selectedId={selected?.id || null}
          onOver={handleOver}
          onOut={handleOut}
          onMoveClient={handleMove}
          onSelect={(s) => setSelected(s)}
        />
      </Canvas>
      </div>

      {/* The jars are drawn, not DOM, so these stand in for them for keyboards and
          screen readers. Focusing one lifts its jar. */}
      <ul className="sr-only" aria-label="Spices">
        {spices.map((spice) => (
          <li key={spice.id}>
            <button
              type="button"
              onFocus={() => { setCursor(null); setHoveredId(spice.id); }}
              onBlur={() => handleOut(spice.id)}
              onClick={() => setSelected(spice)}
            >
              {spice.name}
            </button>
          </li>
        ))}
      </ul>

      <div className="rack-title fixed top-28 whitespace-nowrap left-1/2 -translate-x-1/2 z-[65] text-center pointer-events-none">
        <h2 className="text-xl text-cereal-brown font-bold px-4 py-1 bg-cereal-cream border-2 border-cereal-brown rounded-md shadow-[3px_3px_0_#2B1B17]" style={{ fontFamily: 'var(--font-display)' }}>
          THE SPICE RACK
        </h2>
        <p className="text-xs text-cereal-cream mt-3" style={{ fontFamily: 'var(--font-body)' }}>
          {isTouchScreen() ? 'Tap a jar for details' : 'Hover a jar to lift it · click for details'}
        </p>
      </div>

      {hovered && !selected && (
        <div
          className="fixed z-[68] pointer-events-none px-3 py-1.5 rounded-md border-2 border-cereal-brown bg-cereal-cream shadow-[3px_3px_0_#2B1B17]"
          style={cursor ? {
            left: Math.min(cursor.x + 18, window.innerWidth - 180),
            top: cursor.y + 18,
          } : { left: '50%', bottom: 24, transform: 'translateX(-50%)' }}
        >
          <span className="text-sm font-bold text-cereal-brown" style={{ fontFamily: 'var(--font-display)' }}>
            {hovered.name}
          </span>
          <span className="block text-[0.6rem] uppercase tracking-wide text-cereal-brown/60 font-bold">
            {hovered.type}
          </span>
        </div>
      )}

      {selected && (
        <SpicePanel spice={selected} accent={selected.color} side={panelSide} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}
