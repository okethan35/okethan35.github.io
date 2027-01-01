import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { gsap } from 'gsap';
import * as THREE from 'three';
import PickedSpice from '../PickedSpice';
import { COLUMN, getJarArt, getTagArt, getTagWidth, RACK_SIGN, SHELF_TAGS, SPILL, TAG_HEIGHT } from '../../data/spiceArt';
import { prefersReducedMotion } from '../../utils/deviceDetection';
import { createHeft, DEGREES_PER_PX, getFlickSpeed, PITCH_PER_PX } from '../../utils/heft';
import { createJarShape, shadeJar } from '../../utils/jarShape';
import { BASE, getRackView, JAR_HEIGHT, LIP, OPEN_RISE, SIDE, SIGN } from '../../utils/rackView';
import { usePickedSpice } from '../../utils/usePickedSpice';
import { isTouchScreen } from '../../utils/windowShape';

/**
 * The spice rack, out of its shelf. On the shelf it is a small stepped rack (a photo of this
 * same model, see RackCaptureApp). Opened, it comes forward and its steps rise until every
 * label can be read. A jar can be taken out, turned around like any other product, and put back.
 *
 * It is drawn flat, like the rest of the store: no lights, one dark line around everything.
 * All jars share one canvas, since browsers limit how many there can be, and one shape.
 * It only draws pictures: real buttons over the jars take the pointer and the keyboard.
 */

const START_TIMEOUT_MS = 4000; // no canvas by then: show the flat rack
const CLICK_SLOP_PX = 6;
const PHOTO_WIDTH = 0.9;       // the rack's part of its shelf photo; the rest is shadow

// The steps as they are on the shelf
const STEP_RISE = 0.24;
const STEP_DEPTH = 0.9;
const SHELF_DEPTH = 0.84;

const PAINT = '#FFF5E0';  // cream, like the store's shelves
const WOOD = '#D9A65B';   // posts and sides
const BACK = '#8A5226';   // dark, so the jars stand out
const INK = '#2B1B17';
const SCRIM = '#1C0A04';
const STAND = 0.02;       // off the shelf, or it would cover the line under a jar
const LINE = 0.018;       // how thick the lines around the wood are

const JAR_REST = { front: -7, back: -4, pitch: 4 };

const lerp = THREE.MathUtils.lerp;
const pace = () => (prefersReducedMotion() ? 0 : 1);

// `onReady` lets the canvas redraw once a picture has loaded.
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
    Object.assign(entry.texture, { wrapS: THREE.RepeatWrapping, colorSpace: THREE.SRGBColorSpace, anisotropy: 8 });
    textures.set(path, entry);
  }
  if (onReady && !entry.isLoaded) entry.waiting.push(onReady);
  return entry.texture;
}

/** Download everything ahead of time, so opening the rack doesn't wait. No WebGL work. */
// eslint-disable-next-line react-refresh/only-export-components -- shares the texture cache
export function preloadSpiceRackAssets({ spices }) {
  getTexture(RACK_SIGN);
  getTexture(SPILL.art);
  SHELF_TAGS.forEach((tag) => getTexture(getTagArt(tag)));
  spices.forEach((spice) => ['wrap', 'lid'].forEach((picture) => getTexture(getJarArt(spice, picture))));
}

const jarShape = createJarShape(JAR_HEIGHT);

/**
 * A jar in its slot, or held up if there is a `target`. `turnRef` is set while it is held.
 * It moves without React renders: `out` runs from 0 (in its slot) to 1 (held up).
 */
function Jar({ spice, getArt, slot, isRaised, target, angle = 0, turnRef }) {
  const { invalidate } = useThree();
  const placeRef = useRef(null);
  const poseRef = useRef(null);
  const [heft] = useState(() => createHeft(JAR_REST));
  const stateRef = useRef({ out: 0, raise: 0, isMoving: false, target: null });
  const wrap = useMemo(() => shadeJar(new THREE.MeshBasicMaterial({ map: getTexture(getArt(spice, 'wrap'), invalidate), toneMapped: false })), [spice, getArt, invalidate]);
  const lid = useMemo(() => getTexture(getArt(spice, 'lid'), invalidate), [spice, getArt, invalidate]);

  const place = useCallback(() => {
    const { out, raise, target: aim } = stateRef.current;
    const from = [slot[0], slot[1] + STAND + JAR_HEIGHT / 2, slot[2] - raise * 0.3];
    const to = aim ? aim.position : from;
    placeRef.current.position.set(
      lerp(from[0], to[0], out),
      lerp(from[1], to[1], out) + Math.sin(Math.PI * out) * 0.2,
      lerp(from[2], to[2], out),
    );
    placeRef.current.scale.setScalar(lerp(1 + raise * 0.06, aim?.scale ?? 1, out));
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

  // The canvas can go while a jar is still moving, such as when 3D is lost. A layout effect
  // stops it in the same moment; a plain one leaves room for one more frame without the jar.
  useLayoutEffect(() => {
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
        <group position={[0, -JAR_HEIGHT / 2, 0]}>
          <mesh geometry={jarShape.body} material={wrap} />
          <mesh geometry={jarShape.lidTop}>
            <meshBasicMaterial map={lid} toneMapped={false} />
          </mesh>
          <mesh geometry={jarShape.outline}>
            <meshBasicMaterial color={INK} side={THREE.BackSide} toneMapped={false} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** A painted board with a dark line around it. `ref` gets a function to place and size it. */
function Board({ color, ref }) {
  const boardRef = useRef(null);
  const lineRef = useRef(null);
  useImperativeHandle(ref, () => (position, size) => {
    boardRef.current.position.set(...position);
    boardRef.current.scale.set(...size);
    lineRef.current.position.set(...position);
    lineRef.current.scale.set(...size.map((length) => length + 2 * LINE));
  }, []);
  return (
    <>
      <mesh ref={boardRef}>
        <boxGeometry />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh ref={lineRef}>
        <boxGeometry />
        <meshBasicMaterial color={INK} side={THREE.BackSide} toneMapped={false} />
      </mesh>
    </>
  );
}

function ShelfTag({ tag, x, y }) {
  const { invalidate } = useThree();
  const map = useMemo(() => getTexture(getTagArt(tag), invalidate), [tag, invalidate]);
  return (
    <mesh position={[x, y, -SHELF_DEPTH / 2 - 0.01]} rotation={[0, Math.PI, 0]}>
      <planeGeometry args={[getTagWidth(tag), TAG_HEIGHT]} />
      <meshBasicMaterial map={map} transparent toneMapped={false} />
    </mesh>
  );
}

function Spill({ x }) {
  const { invalidate } = useThree();
  const map = useMemo(() => getTexture(SPILL.art, invalidate), [invalidate]);
  return (
    <mesh position={[x, SPILL.height / 2 - BASE - 0.03, -SHELF_DEPTH / 2 - 0.04]} rotation={[0, Math.PI, 0]}>
      <planeGeometry args={[SPILL.width, SPILL.height]} />
      <meshBasicMaterial map={map} transparent toneMapped={false} />
    </mesh>
  );
}

/**
 * The rack and its jars. `openRef` gets a function that sets how far it is unfolded, from 0
 * (steps, as on the shelf) to 1 (straight shelves). `baseY` is the lowest shelf when open.
 * `getArt`, `sign`, `tags` and `hasSpill` are for the grocery store's own racks.
 */
export function Rack({ spices, getArt = getJarArt, sign = RACK_SIGN, tags = SHELF_TAGS, hasSpill = true, baseY = 0, openRef, startsAt = 0, raisedId, pickedId, target, angle, turnRef }) {
  const { invalidate } = useThree();
  const signMap = useMemo(() => getTexture(sign, invalidate), [sign, invalidate]);
  const rackRef = useRef(null);
  const signRef = useRef(null);
  const tierRefs = useRef([]);
  const boards = useRef({});
  const setBoard = (name) => (place) => { if (place) boards.current[name] = place; };

  const columns = Math.max(...spices.map((s) => s.rackSlot.col)) + 1;
  const rows = Math.max(...spices.map((s) => s.rackSlot.row)) + 1;
  const width = columns * COLUMN + 2 * SIDE;

  // The pictures stay cached; free this canvas's copies of them on the graphics card.
  useEffect(() => () => {
    Object.values(jarShape).forEach((geometry) => geometry.dispose());
    textures.forEach(({ texture }) => texture.dispose());
  }, []);

  const slots = useMemo(() => Object.fromEntries(spices.map(({ id, rackSlot }) => [id, [((columns - 1) / 2 - rackSlot.col) * COLUMN, 0, 0]])), [spices, columns]);

  // A held jar belongs to its shelf, so its target counts from there
  const localTarget = useMemo(() => {
    const row = spices.find((s) => s.id === pickedId)?.rackSlot.row;
    if (row === undefined || !target) return null;
    const { x, y, z } = target.position;
    return { scale: target.scale, position: [x, y - baseY - row * OPEN_RISE, z] };
  }, [spices, pickedId, target, baseY]);

  useLayoutEffect(() => {
    const unfold = (open) => {
      const rise = lerp(STEP_RISE, OPEN_RISE, open);
      const step = lerp(STEP_DEPTH, 0, open);
      const top = (rows - 1) * rise + JAR_HEIGHT + SIGN.gap;
      const back = ((rows - 1) / 2) * step + SHELF_DEPTH / 2 + 0.06;
      const depth = (rows - 1) * step + SHELF_DEPTH;
      rackRef.current.position.y = lerp(-0.95, baseY, open);
      tierRefs.current.forEach((tier, row) => tier.position.set(0, row * rise, (row - (rows - 1) / 2) * step));
      const place = boards.current;
      for (let row = 0; row < rows; row++) {
        // Each step reaches down to the one in front of it. Unfolded, it is just a shelf.
        const height = row === 0 ? BASE : lerp(STEP_RISE, LIP, open);
        place[`shelf${row}`]([0, row * rise - height / 2, (row - (rows - 1) / 2) * step], [width, height, SHELF_DEPTH]);
      }
      place.back([0, (top - BASE + 0.1) / 2, back], [width, top + BASE + 0.1, 0.05]);
      [-1, 1].forEach((side) => {
        const x = side * (width / 2 + 0.05);
        place[`post${side}`]([x, (top - BASE + 0.1) / 2, back - 0.04], [0.1, top + BASE + 0.1, 0.12]);
        place[`rail${side}`]([x, 0.06 - BASE / 2, 0], [0.1, BASE + 0.12, depth]);
      });
      signRef.current.position.set(0, top + SIGN.height / 2, back - SHELF_DEPTH - 0.1);
      invalidate();
    };
    if (openRef) openRef.current = unfold;
    unfold(startsAt);
    return () => { if (openRef) openRef.current = null; };
  }, [baseY, rows, width, openRef, startsAt, invalidate]);

  return (
    <group ref={rackRef}>
      <Board ref={setBoard('back')} color={BACK} />
      {[-1, 1].flatMap((side) => ['post', 'rail'].map((name) => <Board key={name + side} ref={setBoard(name + side)} color={WOOD} />))}
      {Array.from({ length: rows }, (_, row) => <Board key={row} ref={setBoard(`shelf${row}`)} color={PAINT} />)}
      <mesh ref={signRef} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[width + 0.34, SIGN.height]} />
        <meshBasicMaterial map={signMap} transparent toneMapped={false} />
      </mesh>
      {Array.from({ length: rows }, (_, row) => (
        <group key={row} ref={(el) => { if (el) tierRefs.current[row] = el; }}>
          {spices.filter((spice) => spice.rackSlot.row === row).map((spice) => (
            <Jar
              key={spice.id}
              spice={spice}
              getArt={getArt}
              slot={slots[spice.id]}
              isRaised={raisedId === spice.id}
              target={pickedId === spice.id ? localTarget : null}
              angle={pickedId === spice.id ? angle : 0}
              turnRef={turnRef}
            />
          ))}
          {tags.filter((tag) => tag.row === row).map((tag) => (
            <ShelfTag key={tag.id} tag={tag} x={((columns - 1) / 2 - (tag.from + tag.to) / 2) * COLUMN} y={-(row === 0 ? BASE : LIP) / 2} />
          ))}
          {hasSpill && row === 0 && <Spill x={SPILL.width / 2 - width / 2 - 0.06} />}
        </group>
      ))}
    </group>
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
    gsap.to(ref.current, { opacity: isOn ? 0.8 : 0, duration: 0.45 * pace(), overwrite: true, onUpdate: invalidate });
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
export default function SpiceRack3D({ product, startId, onClose, onHold, onVisit, onFailure, getShelfPicture, rackRef }) {
  const { spices } = product;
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
    startId,
    onClose,
    onHold,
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
          }}
        >
          <Rack
            spices={spices}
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
      {isPicking && <p className="rack-hint" style={{ top: view.rackBox.top + view.rackBox.height + 14 }}>{isTouchScreen() ? 'Tap' : 'Click'} a jar to take it out</p>}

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
          <PickedSpice spice={picked} onTurn={turn} onStep={step} onPutBack={putBack} onVisit={onVisit} />
        </>
      )}
    </div>
  );
}
