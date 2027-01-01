import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Edges, useGLTF } from '@react-three/drei';
import { gsap } from 'gsap';
import * as THREE from 'three';
import PickedSpice from '../PickedSpice';
import { prefersReducedMotion } from '../../utils/deviceDetection';
import { disposeUploads } from '../../utils/disposeUploads';
import { createHeft, DEGREES_PER_PX, getFlickSpeed, PITCH_PER_PX } from '../../utils/heft';
import { BOARD_BOTTOM, COLUMN, getRackView, JAR_HEIGHT, OPEN_RISE, SIDE } from '../../utils/rackView';
import { usePickedSpice } from '../../utils/usePickedSpice';
import { isTouchScreen } from '../../utils/windowShape';

/**
 * The spice rack, out of its shelf. On the shelf it is a small stepped rack (a photo of this
 * same model, see RackCaptureApp). Opened, it comes forward and its steps rise into three
 * straight shelves, so every label can be read. A jar can be taken out, turned around like
 * any other product, and put back.
 *
 * All jars share one canvas, since browsers limit how many there can be, and one model.
 * It only draws pictures: real buttons over the jars take the pointer and the keyboard.
 * No drei `Environment` (see docs/ARCHITECTURE.md).
 */

const START_TIMEOUT_MS = 4000; // no canvas by then: show the flat rack
const CLICK_SLOP_PX = 6;
const PHOTO_WIDTH = 0.9;       // the rack's part of its shelf photo; the rest is shadow

// The steps as they are on the shelf
const STEP_RISE = 0.13;
const STEP_DEPTH = 0.81;
const STEP_TILT = -0.06;
const SHELF_DEPTH = 0.68;

const PAINT = '#F3DDB0';  // cream, like the store's shelves
const WOOD = '#C4894A';   // sides and backs
const BOARD = '#C9322B';  // the sign board
const INK = '#2B1B17';
const SCRIM = '#1C0A04';
const SIGN = { height: 0.2, width: 2 };

const JAR_REST = { front: -7, back: -4, pitch: 4 };

const lerp = THREE.MathUtils.lerp;
const pace = () => (prefersReducedMotion() ? 0 : 1);

// flipY: false matches how the jar model's own textures are laid out. `onReady` lets the
// canvas redraw once a picture has loaded.
const loader = new THREE.TextureLoader();
const textures = new Map();
function getTexture(path, onReady) {
  let entry = textures.get(path);
  if (!entry) {
    entry = { isLoaded: false, waiting: [] };
    entry.texture = loader.load(path, () => {
      entry.isLoaded = true;
      entry.waiting.splice(0).forEach((callback) => callback());
    });
    Object.assign(entry.texture, { flipY: false, colorSpace: THREE.SRGBColorSpace, anisotropy: 8 });
    textures.set(path, entry);
  }
  if (onReady && !entry.isLoaded) entry.waiting.push(onReady);
  return entry.texture;
}

/** Download everything ahead of time, so opening the rack doesn't wait. No WebGL work. */
// eslint-disable-next-line react-refresh/only-export-components -- shares the texture cache
export function preloadSpiceRackAssets({ jarAssets, spices }) {
  useGLTF.preload(jarAssets.jarModel);
  getTexture(jarAssets.sign);
  spices.forEach((spice) => [spice.labelTexture, spice.lidTexture].forEach((path) => getTexture(path)));
}

/** One jar in its own color, from the shared model. Materials are its own; shapes are shared. */
function buildJar(model, spice, redraw) {
  const jar = model.clone(true);
  const parts = {};
  jar.traverse((o) => {
    if (!o.isMesh) return;
    parts[o.name] = o;
    o.material = o.material.clone();
  });
  const { Glass, Lid, Label, LidTop, Contents } = parts;
  Contents.visible = false; // the jar is a solid color, like the cans around it
  Glass.material.color.set(spice.color);
  Object.assign(Glass.material, { transparent: false, opacity: 1, depthWrite: true, roughness: 0.55 });
  Lid.material.color.set(spice.color).multiplyScalar(0.5); // darker, so it reads as a lid
  Label.material.map = getTexture(spice.labelTexture, redraw);
  LidTop.material.map = getTexture(spice.lidTexture, redraw);
  if (spice.backTexture) { // the same label again, on the other side
    const back = Label.clone();
    back.material = Label.material.clone();
    back.material.map = getTexture(spice.backTexture, redraw);
    const turned = new THREE.Group();
    turned.rotation.y = Math.PI;
    turned.add(back);
    jar.add(turned);
  }
  return jar;
}

/**
 * A jar in its slot, or held up if there is a `target`. `turnRef` is set while it is held.
 * It moves without React renders: `out` runs from 0 (in its slot) to 1 (held up).
 */
function Jar({ model, fit, spice, slot, isRaised, target, angle = 0, turnRef }) {
  const { invalidate } = useThree();
  const placeRef = useRef(null);
  const poseRef = useRef(null);
  const [heft] = useState(() => createHeft(JAR_REST));
  const stateRef = useRef({ out: 0, raise: 0, isMoving: false, target: null });
  const jar = useMemo(() => buildJar(model, spice, invalidate), [model, spice, invalidate]);

  const place = useCallback(() => {
    const { out, raise, target: aim } = stateRef.current;
    const from = [slot[0], slot[1] + JAR_HEIGHT / 2 + raise * 0.13, slot[2] - raise * 0.1];
    const to = aim ? aim.position : from;
    placeRef.current.position.set(
      lerp(from[0], to[0], out),
      lerp(from[1], to[1], out) + Math.sin(Math.PI * out) * 0.2,
      lerp(from[2], to[2], out),
    );
    placeRef.current.scale.setScalar(lerp(1 + raise * 0.05, aim?.scale ?? 1, out));
    // We look from behind the scene's back, so tipping and leaning are mirrored
    const { yaw, pitch, roll } = heft.pose();
    poseRef.current.rotation.set(...[-pitch, yaw, -roll].map(THREE.MathUtils.degToRad));
    invalidate();
  }, [slot, heft, invalidate]);

  const spin = useCallback(() => {
    if (!stateRef.current.isMoving) stateRef.current.isMoving = 'starting';
    invalidate();
  }, [invalidate]);

  useFrame((_, seconds) => {
    if (!stateRef.current.isMoving) return;
    stateRef.current.isMoving = heft.step(stateRef.current.isMoving === 'starting' ? 1 / 60 : seconds);
    place();
  });

  useLayoutEffect(place, [place]);

  // The canvas can go while a jar is still moving, such as when 3D is lost
  useEffect(() => {
    const state = stateRef.current;
    return () => gsap.killTweensOf(state);
  }, []);

  useEffect(() => {
    gsap.to(stateRef.current, { raise: isRaised ? 1 : 0, duration: 0.25 * pace(), ease: 'power2.out', overwrite: 'auto', onUpdate: place });
  }, [isRaised, place]);

  const isOut = Boolean(target);
  useEffect(() => {
    if (target) stateRef.current.target = target;
    if (!stateRef.current.target) return;
    gsap.to(stateRef.current, { out: isOut ? 1 : 0, duration: 0.6 * pace(), ease: 'power2.inOut', overwrite: 'auto', onUpdate: place });
    if (!isOut) heft.goHome();
    spin();
  }, [isOut, target, heft, place, spin]);

  useEffect(() => {
    if (!isOut) return;
    if (prefersReducedMotion()) {
      heft.place(angle);
      place();
    } else {
      heft.turnTo(angle);
      spin();
    }
  }, [isOut, angle, heft, place, spin]);

  useEffect(() => {
    if (!isOut) return undefined;
    const isCalm = prefersReducedMotion();
    turnRef.current = {
      grab: () => heft.grab(),
      hold: (yaw, pitch) => {
        if (isCalm) heft.place(yaw);
        else heft.hold(yaw, pitch);
        spin();
      },
      release: (speed) => {
        const stop = isCalm ? heft.pose().yaw : heft.release(speed);
        spin();
        return stop;
      },
      lookAt: (x, y) => {
        if (isCalm) return;
        heft.lookAt(x, y);
        spin();
      },
    };
    return () => { turnRef.current = null; };
  }, [isOut, heft, spin, turnRef]);

  return (
    <group ref={placeRef}>
      <group ref={poseRef}>
        <group position={[0, -JAR_HEIGHT / 2, 0]} scale={fit.scale}>
          <primitive object={jar} position={fit.offset} />
        </group>
      </group>
    </group>
  );
}

function Wood({ args, color = PAINT, ...props }) {
  return (
    <mesh {...props}>
      <boxGeometry args={args} />
      <meshToonMaterial color={color} />
      <Edges color={INK} lineWidth={1.6} />
    </mesh>
  );
}

/**
 * The rack and its jars. `openRef` gets a function that sets how far it is unfolded, from 0
 * (steps, as on the shelf) to 1 (straight shelves). `baseY` is the lowest shelf when open.
 */
export function Rack({ spices, jarAssets, baseY = 0, openRef, startsAt = 0, raisedId, pickedId, target, angle, turnRef }) {
  const { invalidate } = useThree();
  const { scene: model } = useGLTF(jarAssets.jarModel);
  const signMap = useMemo(() => jarAssets.sign && getTexture(jarAssets.sign, invalidate), [jarAssets.sign, invalidate]);
  const rackRef = useRef(null);
  const tierRefs = useRef([]);
  const backRefs = useRef([]);
  const sideRefs = useRef([]);

  const columns = Math.max(...spices.map((s) => s.rackSlot.col)) + 1;
  const rows = Math.max(...spices.map((s) => s.rackSlot.row)) + 1;
  const width = columns * COLUMN + 2 * SIDE;

  // The model and pictures stay cached; free this canvas's copies of them on the graphics card.
  useEffect(() => () => {
    disposeUploads(model);
    textures.forEach(({ texture }) => texture.dispose());
  }, [model]);

  const fit = useMemo(() => {
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    return { scale: JAR_HEIGHT / box.getSize(new THREE.Vector3()).y, offset: [-center.x, -box.min.y, -center.z] };
  }, [model]);
  const slots = useMemo(() => Object.fromEntries(spices.map(({ id, rackSlot }) => [id, [((columns - 1) / 2 - rackSlot.col) * COLUMN, 0, 0]])), [spices, columns]);

  // A held jar belongs to its shelf, so its target counts from there
  const localTarget = useMemo(() => {
    const row = spices.find((s) => s.id === pickedId)?.rackSlot.row;
    if (row === undefined || !target) return null;
    const { x, y, z } = target.position;
    return { scale: target.scale, position: [x, y - baseY - row * OPEN_RISE, z] };
  }, [spices, pickedId, target, baseY]);

  const unfold = useCallback((open) => {
    const rise = lerp(STEP_RISE, OPEN_RISE, open);
    const step = lerp(STEP_DEPTH, 0, open);
    rackRef.current.position.y = lerp(-0.45, baseY, open);
    tierRefs.current.forEach((tier, row) => {
      tier.position.set(0, row * rise, (row - (rows - 1) / 2) * step);
      tier.rotation.x = lerp(STEP_TILT, 0, open);
    });
    backRefs.current.forEach((back, row) => {
      const height = row < rows - 1 ? rise : lerp(0.28, 0.95, open);
      back.scale.y = height;
      back.position.y = height / 2;
    });
    const top = (rows - 1) * rise + lerp(0.5, 0.95, open);
    sideRefs.current.forEach((side) => {
      side.scale.set(1, top - BOARD_BOTTOM, SHELF_DEPTH + 0.1 + (rows - 1) * step);
      side.position.y = (top + BOARD_BOTTOM) / 2;
    });
    invalidate();
  }, [baseY, rows, invalidate]);

  useLayoutEffect(() => {
    if (openRef) openRef.current = unfold;
    unfold(startsAt);
  }, [unfold, openRef, startsAt]);

  const frontZ = -SHELF_DEPTH / 2;
  return (
    <group ref={rackRef}>
      {Array.from({ length: rows }, (_, row) => (
        <group key={row} ref={(el) => { if (el) tierRefs.current[row] = el; }}>
          <Wood args={[width, 0.1, SHELF_DEPTH]} position={[0, -0.05, 0]} />
          <Wood args={[width, 0.14, 0.05]} position={[0, 0.02, frontZ]} />
          <mesh ref={(el) => { if (el) backRefs.current[row] = el; }} position={[0, 0, SHELF_DEPTH / 2]}>
            <boxGeometry args={[width, 1, 0.06]} />
            <meshToonMaterial color={WOOD} />
          </mesh>
          {row === 0 && <Wood args={[width, 0.32, 0.07]} position={[0, -0.22, frontZ]} color={jarAssets.board ?? BOARD} />}
          {row === 0 && signMap && (
            // The picture is upside down, as the jars' model needs, so turn it back
            <mesh position={[0, -0.22, frontZ - 0.045]} rotation={[0, Math.PI, 0]} scale={[1, -1, 1]}>
              <planeGeometry args={[SIGN.width, SIGN.height]} />
              <meshBasicMaterial map={signMap} transparent side={THREE.DoubleSide} toneMapped={false} />
            </mesh>
          )}
          {spices.filter((spice) => spice.rackSlot.row === row).map((spice) => (
            <Jar
              key={spice.id}
              model={model}
              fit={fit}
              spice={spice}
              slot={slots[spice.id]}
              isRaised={raisedId === spice.id}
              target={pickedId === spice.id ? localTarget : null}
              angle={pickedId === spice.id ? angle : 0}
              turnRef={turnRef}
            />
          ))}
        </group>
      ))}
      {[-1, 1].map((side, i) => (
        <Wood key={side} args={[0.08, 1, 1]} position={[(side * width) / 2, 0, 0]} color={WOOD} ref={(el) => { if (el) sideRefs.current[i] = el; }} />
      ))}
    </group>
  );
}

/** Plain lights only, kept low from above so the lids aren't washed out. */
export function RackLights() {
  return (
    <>
      <ambientLight intensity={0.8} />
      <hemisphereLight color="#ffffff" groundColor="#3a2010" intensity={0.28} />
      <directionalLight position={[0, 6, -6]} intensity={0.8} />
      <directionalLight position={[6, 5, -3]} intensity={0.4} />
      <directionalLight position={[-6, 3, -3]} intensity={0.3} />
    </>
  );
}

/** Uses the layout's camera, and says when the first picture is on the screen. */
function Camera({ camera, onReady }) {
  const { set, invalidate } = useThree();
  const isReadyRef = useRef(false);
  useLayoutEffect(() => {
    set({ camera });
    invalidate();
  }, [camera, set, invalidate]);
  useFrame(() => {
    if (isReadyRef.current) return;
    isReadyRef.current = true;
    requestAnimationFrame(onReady);
  });
  return null;
}

/** Darkens the rack behind a held jar. */
function Scrim({ isOn, position, quaternion, size }) {
  const { invalidate } = useThree();
  const ref = useRef(null);
  useEffect(() => {
    gsap.to(ref.current, { opacity: isOn ? 0.68 : 0, duration: 0.45 * pace(), overwrite: true, onUpdate: invalidate });
  }, [isOn, invalidate]);
  useEffect(() => {
    const material = ref.current;
    return () => gsap.killTweensOf(material);
  }, []);
  return (
    <mesh position={position} quaternion={quaternion}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial ref={ref} color={SCRIM} transparent opacity={0} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

const getSize = () => [window.innerWidth, window.innerHeight];

/**
 * The opened rack. `getShelfPicture` returns its photo on the shelf, which it leaves from and
 * goes back to. `rackRef` gets `putAway(done)`.
 */
export default function SpiceRack3D({ product, onClose, onFailure, getShelfPicture, rackRef }) {
  const { spices, jarAssets } = product;
  const [size, setSize] = useState(getSize);
  const [isOpen, setIsOpen] = useState(false); // unfolded, so the jars can be picked
  const [raisedId, setRaisedId] = useState(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const view = useMemo(() => getRackView(spices, ...size), [spices, size]);
  const stageRef = useRef(null);
  const openRef = useRef(null);
  const turnRef = useRef(null);
  const dragRef = useRef(null);
  const buttonRefs = useRef({});
  const isStartedRef = useRef(false);
  const [motion] = useState(() => ({ open: 0 }));
  const { spice: picked, angle, setAngle, pick, step, turn, putBack } = usePickedSpice(spices, {
    isEnabled: isOpen && !isLeaving,
    onClose,
    onPutBack: (last) => buttonRefs.current[last.id]?.focus({ preventScroll: true }),
  });

  useEffect(() => {
    const onResize = () => setSize(getSize());
    window.addEventListener('resize', onResize);
    const timer = setTimeout(() => { if (!isStartedRef.current) onFailure(); }, START_TIMEOUT_MS);
    return () => {
      window.removeEventListener('resize', onResize);
      clearTimeout(timer);
    };
  }, [onFailure]);

  // Whatever happens, the rack is back on the shelf afterwards
  useEffect(() => () => {
    gsap.killTweensOf(motion);
    const picture = getShelfPicture();
    if (picture) gsap.set(picture, { opacity: 1 });
  }, [getShelfPicture, motion]);

  const getShelfSpot = () => {
    const rect = getShelfPicture().querySelector('img').getBoundingClientRect();
    const scale = (rect.width * PHOTO_WIDTH) / view.rackPx;
    const [x, y] = view.center;
    return {
      x: rect.left + rect.width / 2 - size[0] / 2 - (x - size[0] / 2) * scale,
      y: rect.top + rect.height / 2 - size[1] / 2 - (y - size[1] / 2) * scale,
      scale,
    };
  };
  const unfoldTo = (open, options) => gsap.to(motion, { open, overwrite: true, onUpdate: () => openRef.current?.(motion.open), ...options });

  const handleReady = () => {
    if (!stageRef.current) return;
    if (prefersReducedMotion()) {
      unfoldTo(1, { duration: 0, onComplete: () => setIsOpen(true) });
      gsap.to(stageRef.current, { opacity: 1, duration: 0.2 });
      return;
    }
    gsap.set(stageRef.current, { ...getShelfSpot(), opacity: 1 });
    gsap.set(getShelfPicture(), { opacity: 0 });
    gsap.to(stageRef.current, { x: 0, y: 0, scale: 1, duration: 0.75, ease: 'power2.inOut' });
    unfoldTo(1, { duration: 0.75, delay: 0.3, ease: 'back.out(1.1)', onComplete: () => setIsOpen(true) });
  };

  useImperativeHandle(rackRef, () => ({
    putAway(done) {
      setIsLeaving(true);
      putBack({ isQuiet: true });
      if (prefersReducedMotion() || !getShelfPicture()) {
        gsap.to(stageRef.current, { opacity: 0, duration: 0.2, overwrite: true, onComplete: done });
        return;
      }
      const wait = picked ? 0.3 : 0;
      unfoldTo(0, { duration: 0.5, delay: wait, ease: 'power2.inOut' });
      gsap.to(stageRef.current, { ...getShelfSpot(), duration: 0.65, delay: wait + 0.1, ease: 'power2.inOut', overwrite: true, onComplete: done });
    },
  }));

  // ── Holding a jar: the same feel as any opened product (OpenedProduct) ──
  useEffect(() => {
    if (!picked) return undefined;
    const onMouse = (e) => {
      if (e.pointerType !== 'mouse' || dragRef.current) return;
      const reach = window.innerWidth * 0.4;
      turnRef.current?.lookAt((e.clientX - view.picked.left) / reach, (e.clientY - view.picked.top) / reach);
    };
    window.addEventListener('pointermove', onMouse);
    return () => window.removeEventListener('pointermove', onMouse);
  }, [picked, view]);

  const handlePointerDown = (e) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY, from: null, trail: [{ time: e.timeStamp, x: e.clientX }] };
  };
  const handlePointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    drag.trail.push({ time: e.timeStamp, x: e.clientX });
    const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y];
    if (!drag.from && Math.hypot(dx, dy) > CLICK_SLOP_PX) drag.from = turnRef.current?.grab();
    if (drag.from) turnRef.current?.hold(drag.from.yaw + dx * DEGREES_PER_PX, drag.from.pitch + dy * PITCH_PER_PX);
  };
  const handlePointerEnd = (e) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;
    if (drag.from) setAngle(turnRef.current?.release(getFlickSpeed(drag.trail, e.timeStamp)) ?? angle);
    else if (e.type === 'pointerup') turn();
  };

  const isPicking = isOpen && !picked && !isLeaving;
  return (
    <div className="fixed inset-0 z-[60] overflow-hidden">
      <div ref={stageRef} className="absolute inset-0 pointer-events-none" style={{ opacity: 0 }}>
        <Canvas
          frameloop="demand"
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: true }}
          resize={{ scroll: false, offsetSize: true, debounce: 0 }}
          onCreated={({ gl }) => {
            isStartedRef.current = true;
            gl.domElement.addEventListener('webglcontextlost', onFailure, { once: true });
            gl.setClearColor('#000000', 0);
            gl.toneMappingExposure = 1.8;
          }}
        >
          <RackLights />
          <Rack
            spices={spices}
            jarAssets={jarAssets}
            baseY={view.baseY}
            openRef={openRef}
            startsAt={isOpen ? 1 : 0}
            raisedId={isPicking ? raisedId : null}
            pickedId={picked?.id}
            target={view.target}
            angle={angle}
            turnRef={turnRef}
          />
          <Scrim isOn={Boolean(picked)} {...view.scrim} />
          <Camera camera={view.camera} onReady={handleReady} />
        </Canvas>
      </div>

      <h2 className="sr-only">The spice rack</h2>
      <div className="absolute inset-0 cursor-pointer" onClick={() => (picked ? putBack() : onClose())} />
      <div inert={!isPicking}>
        {isPicking && <div className="absolute" style={view.rackBox} />}
        {spices.map((spice) => (
          <button
            key={spice.id}
            ref={(el) => { buttonRefs.current[spice.id] = el; }}
            type="button"
            className="rack-jar"
            style={view.jarBoxes[spice.id]}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setRaisedId(spice.id)}
            onPointerLeave={() => setRaisedId(null)}
            onFocus={(e) => e.target.matches(':focus-visible') && setRaisedId(spice.id)}
            onBlur={() => setRaisedId(null)}
            onClick={() => { setRaisedId(null); pick(spice); }}
          >
            <span className="sr-only">{spice.name}</span>
          </button>
        ))}
      </div>
      {isPicking && <p className="rack-hint">{isTouchScreen() ? 'Tap' : 'Click'} a jar to take it out</p>}

      {picked && (
        <>
          <div
            data-jar-handle
            className="absolute cursor-grab active:cursor-grabbing"
            style={{ ...view.picked, transform: 'translate(-50%, -50%)', touchAction: 'none' }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
          />
          <PickedSpice spice={picked} onTurn={turn} onStep={step} onPutBack={putBack} />
        </>
      )}
    </div>
  );
}
