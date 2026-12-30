---
name: 3D Performance Optimization Audit (Revised v2)
overview: >
  Conservative, measurement-first plan to improve 3D performance while
  preserving current model behavior, lighting look, and resolution/DPR
  settings exactly as they are. All three human decision gates have been
  resolved. Phases 1–3 are now fully specified for agent execution with
  no ambiguous judgment calls remaining.
todos:
  - id: baseline-metrics
    content: "Collect baseline metrics: FPS, frame-time, request count, heap/GPU memory for shelf idle/hover/focus."
    status: completed
  - id: loading-gate-decision
    content: Evaluate optional loading bar before initial animation; keep only if it measurably reduces stutter.
    status: completed
  - id: preload-alignment
    content: "Remove 3 wrong module-level preloads; add correct consolidated preloads in GroceryStore3D.jsx."
    status: completed
  - id: shelf-preserveDrawingBuffer
    content: Remove preserveDrawingBuffer:true from ShelfProduct3D.jsx gl props (no screenshots from shelf).
    status: completed
  - id: mobile-gate
    content: Implement desktop-first entry gate with approved copy; prevent 3D init on mobile/tablet.
    status: completed
  - id: memoization-cleanup
    content: Memoize static shelf-wrapper callbacks to reduce unnecessary re-renders.
    status: completed
  - id: instrumentation
    content: Add dev-only frame-time and mount-count logging.
    status: completed
  - id: focused-renderer-hygiene
    content: "Remove 4 expensive flags from FocusedProduct3D.jsx: logarithmicDepthBuffer, shadowMap.enabled, shadowMap.autoUpdate, shadowMap.type."
    status: completed
  - id: focused-preserveDrawingBuffer
    content: "Remove preserveDrawingBuffer from FocusedProduct3D.jsx (Gate A resolved: no screenshot feature exists)."
    status: completed
  - id: hover-invalidation-cleanup
    content: Confirm GSAP tween cleanup correctly stops invalidation after animation completion.
    status: completed
  - id: shared-canvas-phase3
    content: "Per-aisle shared canvas using @react-three/drei <View>; pilot one product, then one aisle, then all aisles."
    status: in_progress
  - id: asset-pipeline
    content: Establish GLB compression pipeline and per-model visual parity checklist.
    status: completed
  - id: device-guardrails
    content: Add GPU capability detection function to deviceDetection.js.
    status: completed
isProject: false
---

# 3D Performance Optimization — Agent-Executable Plan (v2)

---

## Gate Resolutions (All Three Resolved)

The three previously open decision gates are now resolved. No further human input is needed before
an agent begins Phase 1.

### Gate A — `preserveDrawingBuffer` in FocusedProduct3D

**Resolved: REMOVE.**

No screenshot feature exists anywhere in `GroceryStore3D.jsx` or its children. The comment
"Preserve for screenshots/quality" in `FocusedProduct3D.jsx` reflects an aspiration, not a live
feature. Removing it is safe and part of Phase 2, Task 2.2.

### Gate B — Mobile/tablet blocking policy

**Resolved: IMPLEMENT NOW, in Phase 1.**

The intent to block mobile/tablet for the 3D experience is already decided. Implementing it in
Phase 1 (before optimization work begins) is the right call because:

1. Mobile users currently get a heavy, unoptimized 3D experience. Showing a clear message instead
   is a better product outcome while optimization is in progress.
2. The change is small, self-contained, and doesn't touch the 3D rendering path at all.
3. Doing it first reduces the scope of what needs to be tested in Phases 2 and 3.

Approved copy: **Option B** — "Best Viewed on Desktop."

### Gate C — Shared canvas architecture

**Resolved: Per-aisle shared canvas using `@react-three/drei` `<View>`.**

Previous shared canvas attempts likely failed because the canvas was placed outside the world-strip
container. The world-strip uses `translateX` for aisle switching, so a canvas positioned outside it
would have a coordinate system that doesn't follow the DOM elements inside it. With `<View>`,
drei computes the tracked element's position relative to the canvas using `getBoundingClientRect()`
on both. If both the canvas and the tracked product slots are inside the same world-strip container,
they both move together during aisle transitions — so the relative coordinates stay constant and the
rendering stays correct during animation.

**The fix is canvas placement: the canvas must live INSIDE `.shelf-content`, not outside the
world-strip.**

Design summary (detailed in Phase 3):
- One `<Canvas>` per aisle, positioned `absolute, inset: 0` inside the existing `.shelf-content` div.
- `shelf-content` is already z-index 4 — above planks (z-3), below shelf-outline (z-10). The canvas
  inherits this correctly, so the visual layer is preserved.
- Each product's DOM slot remains as a transparent div (for layout and interaction). It also carries
  a `ref` passed to `<View track={ref}>` in the aisle canvas.
- All product models in the aisle share one WebGL context, one renderer, and one draw loop.
- At 12+ final products, this reduces WebGL contexts from 12+ down to 4 (one per aisle).

---

## Execution Progress (Live)

Legend: `[x]` complete, `[~]` in progress, `[ ]` not started.

- [x] `baseline-metrics`
  - Notes: Added `BASELINE_METRICS.md` artifact with build snapshot, instrumentation map, and manual capture template.
  - Notes: Added strict validation runbook with exact cold/warm/stress procedures and stage-promotion gates.
  - Notes: Added automated matrix runner script `npm run perf:matrix` (headless Playwright) producing `PERF_MATRIX_RESULTS.md` and `PERF_MATRIX_RESULTS.json`.
  - Notes: Imported automated matrix values into `BASELINE_METRICS.md` Stage Results Table.
  - Remaining: manual visual parity signoff for final production lock.

- [x] `loading-gate-decision`
  - Notes: Added feature-flagged pre-animation loading gate in `src/App.jsx` (`VITE_ENABLE_PRE_ANIMATION_LOADING_GATE`).
  - Notes: Added explicit A/B matrix rows in `BASELINE_METRICS.md` for loading-gate true/false per shared-canvas stage.
  - Notes: Automated matrix indicates no consistent TTFI win from loading gate.
  - Decision: keep `VITE_ENABLE_PRE_ANIMATION_LOADING_GATE=false` as default.

- [x] `preload-alignment`
  - Notes: Removed stale module-level `useGLTF.preload('/models/sample.glb')` calls in `src/components/3D/ShelfProduct3D.jsx`, `src/components/3D/FocusedProduct3D.jsx`, and `src/components/3D/ProductModel3D.jsx`.
  - Notes: Added deduped runtime preload flow from actual `AISLES` model paths in `src/utils/modelPreload.js`, invoked from `src/components/GroceryStore3D.jsx`.

- [x] `shelf-preserveDrawingBuffer`
  - Notes: Removed `preserveDrawingBuffer` from shelf canvas in `src/components/3D/ShelfProduct3D.jsx`.

- [x] `mobile-gate`
  - Notes: Implemented desktop-first support gating and unsupported-device route before 3D mount in `src/App.jsx`.
  - Notes: Added support-info detection in `src/utils/deviceDetection.js` and user-facing unsupported panel copy in-app.

- [x] `memoization-cleanup`
  - Notes: Memoized key shelf handlers/wrappers in `src/components/GroceryStore3D.jsx` (`useCallback` + `memo`) to reduce avoidable rerenders.

- [x] `instrumentation`
  - Notes: Added dev-only perf logging utility in `src/utils/performanceMonitor.js`.
  - Notes: Added timing/event logs for hero visibility, enter-store, model preload progress, first interactive 3D readiness, and shelf canvas mount/unmount.
  - Notes: Added startup `test-profile` log with active `VITE_SHARED_CANVAS_STAGE` and loading-gate flag to reduce measurement labeling mistakes.

- [x] `focused-renderer-hygiene`
  - Notes: Removed expensive/unused focused-view flags in `src/components/3D/FocusedProduct3D.jsx` (log depth + shadow-map setup path).

- [x] `focused-preserveDrawingBuffer`
  - Notes: Removed focused-view preserve-drawing-buffer usage in `src/components/3D/FocusedProduct3D.jsx`.

- [x] `hover-invalidation-cleanup`
  - Notes: Confirmed tween cleanup path remains active in `src/components/3D/ShelfProduct3D.jsx` (`positionTween.kill()`/`scaleTween.kill()` on effect cleanup), preserving demand-render invalidation behavior.

- [~] `shared-canvas-phase3`
  - Notes: Added feature-flagged shared-canvas pilot component `src/components/3D/AisleSharedCanvasPilot.jsx`.
  - Notes: Expanded pilot to support both one-product and full-featured-aisle stages in `src/components/GroceryStore3D.jsx`.
  - Notes: Stage flag is now `VITE_SHARED_CANVAS_STAGE` with values `off | pilot | featured | all` (default `off`).
  - Notes: Added explicit A/B capture matrix in `BASELINE_METRICS.md` for shared-canvas rollout stages.
  - Notes: Automated matrix confirms context reduction (`6` -> `1` canvas) in `featured`/`all`.
  - Recommendation: use `VITE_SHARED_CANVAS_STAGE=all` for default performance profile.
  - Remaining: manual visual parity signoff in `all` stage before marking complete.

- [x] `asset-pipeline`
  - Notes: Added scripted optimization workflow `npm run model:optimize -- <input.glb> <output.glb>` via `scripts/optimize-model.mjs`.
  - Notes: Added parity artifact `public/models/VISUAL_PARITY_CHECKLIST.md`.
  - Notes: Updated `public/models/README.md` to use scripted pipeline + parity gate.

- [x] `device-guardrails`
  - Notes: Added explicit GPU capability probing and tiering in `src/utils/deviceDetection.js` (`getGPUCapability`).
  - Notes: Added weak-GPU thresholds (software renderer and low WebGL limits) into support decision path.

---

## Important Context: Final-State Scale

The current codebase uses two placeholder models (`ethan_cereal_box.glb`, `sample.glb`) reused
across products. In the final version there will be **12+ unique GLB assets, each used exactly once**.

This changes priority:

- **Preload alignment is critical at final scale.** 12+ files need to begin loading before the user
  enters the shelf. With the current broken preloads (wrong model, preloaded 3× from 3 files), none
  of the actual assets start loading until the component renders.
- **The multi-canvas bottleneck gets worse.** 12+ per-product canvases means 12+ WebGL contexts,
  12+ renderer instances, 12+ independent Environment IBL uploads. Phase 3 becomes essential, not
  optional.
- **The asset pipeline is not optional.** 12+ unoptimized GLBs can easily reach 50–100MB. Phase 4
  must run in parallel with Phase 3, not after it.
- **`Clone` becomes pure overhead.** Each model is used exactly once. `Clone` deep-copies the entire
  scene graph unnecessarily. In Phase 3's new architecture, use `<primitive object={scene} />` instead
  of `<Clone object={scene} />` — since each model is used by exactly one View in the shared canvas,
  there is no shared-state risk from using the scene directly. This is addressed in Phase 3, Task 3.3.

---

## Scope and Constraints

- Optimize 3D runtime and asset delivery performance only.
- **Do not change lighting setup, canvas DPR values, or any visual art direction.**
- **Do not change model transforms, interaction gestures, orbit limits, focus camera choreography,
  or timing curves.**
- Treat current model scale, rotation, camera framing, hover/focus feel, and GSAP timing as a
  behavioral contract that must survive every phase.
- Primary support target: desktop/laptop. Mobile 3D deferred.

---

## Immutable Settings — Do Not Touch

Every value below must survive all phases unchanged. These encode visual and interaction tuning.
When a task description is ambiguous, these values take precedence.

### `ShelfProduct3D.jsx` — Canvas and Camera

```
camera={{ position: [0, 1.35, 3], fov: 50 }}   ← exact values, do not change
dpr={[1, 2]}                                     ← do not raise or change to fixed value
frameloop="demand"                               ← do NOT change to "always"
```

### `ShelfProduct3D.jsx` — Lighting (exact intensities)

```jsx
<ambientLight intensity={0.2} />
<directionalLight position={[5, 5, 5]} intensity={0.5} />
<directionalLight position={[-5, 3, -5]} intensity={0.15} />
<directionalLight position={[0, 8, 0]} intensity={0.08} />
<pointLight position={[3, 3, 3]} intensity={0.03} distance={10} />
<Environment preset="sunset" />
```

### `ShelfProduct3D.jsx` — GL constructor props to keep

```js
antialias: true,
alpha: true,
powerPreference: 'high-performance',
```

### `ShelfProduct3D.jsx` — GSAP hover animation values (do not change any of these)

```js
// hover-in position:  { y: 0.15, duration: 0.3, ease: 'power2.out' }
// hover-out position: { y: 0,    duration: 0.3, ease: 'power2.out' }
// hover-in scale:     { x: 1.15, y: 1.15, z: 1.15, duration: 0.3, ease: 'power2.out' }
// hover-out scale:    { x: 1,    y: 1,    z: 1,    duration: 0.3, ease: 'power2.out' }
```

### `ShelfProduct3D.jsx` — Anisotropy level

```
useImproveTextures(scene, 8)   ← 8 for shelf; do not change
```

### `FocusedProduct3D.jsx` — Canvas size and DPR (intentional quality settings)

```
width: '800px', height: '1000px'   ← do not change
dpr={3}                             ← do not change
```

### `FocusedProduct3D.jsx` — GL constructor props to keep

```js
antialias: true,
alpha: true,
powerPreference: 'high-performance',
stencil: false,
precision: 'highp',
```

### `FocusedProduct3D.jsx` — Color/tone settings to keep (in `onCreated` callback)

```js
gl.outputColorSpace = THREE.SRGBColorSpace;
gl.toneMapping = THREE.ACESFilmicToneMapping;
gl.toneMappingExposure = 1.0;
gl.physicallyCorrectLights = false;
```

### `FocusedProduct3D.jsx` — Lighting (identical to shelf — do not change any value)

```jsx
<ambientLight intensity={0.2} />
<directionalLight position={[5, 5, 5]} intensity={0.5} />
<directionalLight position={[-5, 3, -5]} intensity={0.15} />
<directionalLight position={[0, 8, 0]} intensity={0.08} />
<pointLight position={[3, 3, 3]} intensity={0.03} distance={10} />
<Environment preset="sunset" />
```

### `FocusedProduct3D.jsx` — Anisotropy

```
anisotropy={16}   ← 16 for focused view; do not lower
```

### `ProductModel3D.jsx` — Rotation effect

```
// useLayoutEffect (NOT useEffect) for initial rotation — this prevents flash of wrong face.
// Do not change this to useEffect.

// GSAP rotation tween:
{ y: targetY, duration: 0.6, ease: 'power2.inOut' }
```

### `GroceryStore3D.jsx` — Focus and unfocus GSAP values (do not change)

```js
// Focus in:
gsap.to(focusedItemRef, { x: 0, y: 0, scale: 2.75, rotationY: 0, duration: 0.8, ease: 'power2.inOut' })
// item-modal x offset: window.innerWidth * -0.16

// Focus out:
gsap.to(focusedItemRef, { scale: 0.70, duration: 0.8, ease: 'power2.inOut' })

// Modal open:
gsap.set(modalRef, { x: 100, opacity: 0, scale: 0.9 })
gsap.to(modalRef,  { x: 0, opacity: 1, scale: 1, duration: 0.5, delay: 0.4, ease: 'power2.out' })

// Dim overlay on focus:  { opacity: 1, duration: 0.5 }
// Dim overlay on exit:   { opacity: 0, duration: 0.5 }
```

---

## Confirmed Bottlenecks

### B1 — Multiple WebGL contexts (one per product)

`ShelfProduct3D.jsx` wraps each product in its own `<Canvas>`. 6 products currently = 6 WebGL
contexts, 6 renderer instances, 6 independent render loops. At final scale (12+ products) this
becomes 12+ contexts. Each context independently holds GPU-resident geometry, textures, and a full
copy of the `Environment preset="sunset"` cubemap.

**Fix:** Phase 3 per-aisle canvas reduces to 4 contexts.

### B2 — Preloads target the wrong model

Three files each call `useGLTF.preload('/models/sample.glb')` at module level:
- `ShelfProduct3D.jsx` (the standalone `useGLTF.preload` call near the top, before the component)
- `FocusedProduct3D.jsx` (same — near the top, before the component)
- `ProductModel3D.jsx` (same — near the top, before the component)

The primary model (`ethan_cereal_box.glb`) used in most featured products is never preloaded.
At final scale, none of the 12+ unique models will be preloaded unless this is fixed.

**Fix:** Phase 1, Task 1.1.

### B3 — `preserveDrawingBuffer: true` on every shelf canvas

`ShelfProduct3D.jsx` sets `preserveDrawingBuffer: true` inside the `<Canvas gl={{ ... }}>` prop.
It prevents the browser from discarding the draw buffer after compositing. With 6+ shelf canvases,
the optimization is blocked on all of them simultaneously.

**Fix:** Phase 1, Task 1.2.

### B4 — Four expensive renderer flags active in FocusedProduct3D with no visual output

| Flag | Why it's wasted work |
|---|---|
| `logarithmicDepthBuffer: true` (gl constructor) | Per-fragment depth log computation. Only needed for scenes with large depth ranges (outdoor, space). This scene is a product at camera distance 5. |
| `gl.shadowMap.enabled = true` (onCreated) | Shadow map computed every frame. No mesh has `castShadow` or `receiveShadow`, so shadow maps produce nothing. |
| `gl.shadowMap.type = THREE.PCFSoftShadowMap` (onCreated) | PCF sampling enabled on a shadow map that produces nothing. |
| `gl.shadowMap.autoUpdate = true` (onCreated) | Forces shadow map re-render every frame for a shadow map that produces nothing. |
| `gl.sortObjects = true` (onCreated) | Three.js default — this line does nothing. |

**Fix:** Phase 2, Task 2.1.

### B5 — `preserveDrawingBuffer: true` in FocusedProduct3D (Gate A resolved: safe to remove)

Present in two places: in the `gl` constructor prop and again in the `onCreated` callback as
`gl.preserveDrawingBuffer = true`. No screenshot feature exists. Both must be removed together.

**Fix:** Phase 2, Task 2.2.

### B6 — `Environment preset="sunset"` GPU-uploaded independently per WebGL context

Drei caches the source HDR file, but each WebGL context must run its own `PMREMGenerator` and
upload its own cubemap to the GPU. With 6+ canvases, there are 6+ independent cubemap uploads.
This is inherently tied to B1. There is no safe interim fix that doesn't change model appearance.

**Fix:** Mitigated by Phase 3 (fewer contexts = fewer Environment uploads).

---

## Safety Policy (Tiers)

- **Tier 0 — No approval needed.** Preload changes, asset compression, instrumentation, mobile
  gate, removing flags that are confirmed to have no visual output.
- **Tier 1 — Agent implements, human reviews visual output.** Removing renderer flags,
  memoization changes. Requires side-by-side screenshot/video comparison after each change.
- **Tier 2 — Architectural changes.** Phase 3 shared canvas. Must follow staged sub-PR process.
  Abort and revert if visual or interaction parity fails at any sub-PR.

---

## Success Thresholds

- Shelf idle p95 frame-time: `<= 20ms`
- Hover/focus transition p95 frame-time: `<= 28ms`
- Time-to-first-interactive-3d (cold): improve by `>= 20%` from baseline
- Time-to-first-interactive-3d (warm): improve by `>= 10%` from baseline
- No new long task `> 200ms` during first 3D interaction
- Total transferred bytes for initial 3D path: reduce by `>= 20%`
- Duplicate model requests: `0`
- Behavior integrity: camera focus timing within ~10%, model orientation/scale identical,
  hover/focus/exit interactions unchanged to user perception

---

## Phase 0 — Baseline Capture (No Code Changes)

Record the following metrics before any code is touched. These are the reference numbers for
every subsequent phase.

**User journeys to record:**

1. Cold cache — hero visible → enter store → first shelf product rendered
2. Warm cache — same journey
3. Shelf idle — p50/p95 frame-time over 5 seconds (use Chrome Performance panel)
4. Hover spam — rapidly hover 3 products in succession, record p95 frame-time
5. Product focus — click product → focus-in transition, record p95 frame-time
6. Unfocus — click back → return to shelf, record p95 frame-time

**Metrics to record per journey:**
- FPS and frame-time (p50, p95)
- Number of active WebGL contexts (count `<canvas>` elements in DevTools Elements panel while shelf
  is open — each R3F Canvas creates one)
- Total GLB network requests and bytes transferred (DevTools Network, filter by `.glb`)
- JS heap size after fully entering the shelf (DevTools Memory → Heap snapshot)

Save these as comments in the plan or a separate `BASELINE_METRICS.md` file.

**Loading gate decision (Phase 0 output):**

Based on baseline cold-cache timing, decide whether a pre-animation loading bar helps:
- Show a loading bar only if cold-cache 3D readiness exceeds ~700ms AND the current entry causes
  visible hitching during the hero animation.
- Skip the loader on warm cache and on fast readiness paths.
- If implemented, do so behind a feature flag first (PR-3 in the PR table).

---

## Phase 1 — Tier 0 Quick Wins (Atomic, No Visual Impact)

All tasks are independent and may be executed in any order. None require visual comparison — they
have no visual output.

---

### Task 1.1 — Fix Preload Misalignment

**Files touched:** `ShelfProduct3D.jsx`, `FocusedProduct3D.jsx`, `ProductModel3D.jsx`,
`GroceryStore3D.jsx`

**Step 1 — Delete the wrong preload from three files.**

In each of the three files below, find and delete the standalone line that reads exactly:
```js
useGLTF.preload('/models/sample.glb');
```
It appears once per file, outside any function or component, near the top of the module.

Files to edit:
- `portfolio/src/components/3D/ShelfProduct3D.jsx`
- `portfolio/src/components/3D/FocusedProduct3D.jsx`
- `portfolio/src/components/3D/ProductModel3D.jsx`

Search for the string `useGLTF.preload('/models/sample.glb')` in each file to locate it exactly.
Do not delete any other `useGLTF` calls that may exist (e.g., calls using a different path).

Do not change anything else in these files for this task.

**Step 2 — Add consolidated preloads in `GroceryStore3D.jsx`.**

In `portfolio/src/components/GroceryStore3D.jsx`, insert the following block immediately after the
closing `];` of the `AISLES` constant. Search for the line `];` that ends the AISLES array — it is
the `];` that follows the last aisle entry (the `contact` aisle). The `AISLES` array must be fully
defined before this block runs:

```js
// Preload all unique 3D model assets from AISLES so network requests begin
// at module import time, before the hero-to-shelf transition.
{
  const _preloadPaths = new Set();
  AISLES.forEach(aisle =>
    aisle.products.forEach(p => { if (p.modelPath) _preloadPaths.add(p.modelPath); })
  );
  _preloadPaths.forEach(path => useGLTF.preload(path));
}
```

Note: `useGLTF.preload` is a static method, not a hook. It is safe to call at module level. The
block scope avoids polluting the module's variable scope.

**Validation:** Open DevTools Network tab, hard-reload the page. Confirm that every `modelPath`
value from the AISLES array begins loading at startup. Confirm `sample.glb` is only fetched if
it appears in an actual product's `modelPath` field.

---

### Task 1.2 — Remove `preserveDrawingBuffer` from Shelf Canvases

**File:** `portfolio/src/components/3D/ShelfProduct3D.jsx`

Find the `<Canvas>` component inside `ShelfProduct3D`. It is the only `<Canvas>` in this file.
Its `gl` prop currently contains `preserveDrawingBuffer: true`. The full current `gl` prop reads:
```js
gl={{
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
}}
```

Delete only the `preserveDrawingBuffer: true,` line. Result:
```js
gl={{
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
}}
```

Do not change `dpr`, `camera`, `frameloop`, `resize`, `onCreated`, `style`, or any other Canvas prop.

**Validation:** Load the shelf, hover products, focus a product, return to shelf. Visual appearance
identical to baseline. No console errors.

---

### Task 1.3 — Implement Desktop-First Entry Gate

**Files touched:** `portfolio/src/App.jsx`, new file `portfolio/src/components/UnsupportedDevicePanel.jsx`

**Context:** `App.jsx` contains the `enterStore` function (the transition handler). It is passed
as `onEnterStore={enterStore}` to `StorefrontHero`. The current structure of `enterStore` is:

```js
const enterStore = () => {
  if (transitioningRef.current) return;   // ← guard against double-firing
  transitioningRef.current = true;        // ← marks transition as in-progress
  // ... GSAP timeline setup follows
};
```

The device check must be inserted between these two lines — after the guard that prevents
double-firing, but before `transitioningRef.current = true`. This is critical: if the check is
placed after `transitioningRef.current = true`, showing the unsupported panel would lock the guard
permanently and the hero would become non-interactive.

**Step 1 — Add imports to `App.jsx`.**

At the top of `portfolio/src/App.jsx`, add two imports after the existing imports:
```js
import { getDeviceType } from './utils/deviceDetection';
import UnsupportedDevicePanel from './components/UnsupportedDevicePanel';
```

**Step 2 — Add state to `App.jsx`.**

Inside the `App` function body, alongside the existing `useState` calls (`showHero`, `showShelf`),
add:
```js
const [showUnsupported, setShowUnsupported] = useState(false);
```

**Step 3 — Insert the device check into `enterStore`.**

The current beginning of `enterStore` reads:
```js
const enterStore = () => {
  if (transitioningRef.current) return;
  transitioningRef.current = true;
```

Change it to:
```js
const enterStore = () => {
  if (transitioningRef.current) return;

  const deviceType = getDeviceType();
  if (deviceType === 'mobile' || deviceType === 'tablet') {
    setShowUnsupported(true);
    return;
  }

  transitioningRef.current = true;
```

Do not change anything else in `enterStore`. The rest of the function (the `requestAnimationFrame`,
GSAP timeline, `setShowShelf(true)`, `setShowHero(false)`) is entirely unchanged.

**Step 4 — Add the panel to `App.jsx` JSX.**

In the return statement of `App`, the current JSX ends with:
```jsx
      {/* Transition overlay (cream matches your paper/packaging vibe) */}
      <div
        ref={overlayRef}
        className="pointer-events-none fixed inset-0 bg-[#FFF5E0] z-50"
      />
    </div>
```

Add the panel just before the closing `</div>`, after the overlay div:
```jsx
      {/* Transition overlay (cream matches your paper/packaging vibe) */}
      <div
        ref={overlayRef}
        className="pointer-events-none fixed inset-0 bg-[#FFF5E0] z-50"
      />

      {showUnsupported && (
        <UnsupportedDevicePanel onDismiss={() => setShowUnsupported(false)} />
      )}
    </div>
```

The panel uses z-index 200 (defined inside the component), which is above the z-50 overlay.
`onDismiss` returns the user to the hero screen. If they click the storefront again, the panel
re-appears — this is intentional (the feature is not available on this device).

**Step 5 — Create `portfolio/src/components/UnsupportedDevicePanel.jsx`.**

```jsx
import { memo } from 'react';

const UnsupportedDevicePanel = memo(function UnsupportedDevicePanel({ onDismiss }) {
  return (
    <div
      className="fixed inset-0 flex items-center justify-center"
      style={{ background: '#C2352B', zIndex: 200 }}
    >
      <div
        className="rounded-lg p-8 max-w-sm w-full mx-4 text-center"
        style={{
          background: '#FFF5E0',
          border: '4px solid #2B1B17',
          boxShadow: '8px 8px 0 #2B1B17',
        }}
      >
        <h1
          className="text-3xl font-bold mb-4"
          style={{ fontFamily: 'Bungee, sans-serif', color: '#2B1B17' }}
        >
          Best Viewed on Desktop
        </h1>
        <p className="mb-6 text-base leading-relaxed" style={{ color: '#2B1B17' }}>
          This portfolio's full 3D grocery experience is currently tuned for
          desktop/laptop performance. Mobile support is on the roadmap.
        </p>
        <button
          onClick={onDismiss}
          className="px-6 py-3 font-bold rounded-md"
          style={{
            fontFamily: 'Bungee, sans-serif',
            background: '#2B1B17',
            color: '#FFF5E0',
            border: '2px solid #2B1B17',
            boxShadow: '3px 3px 0 rgba(0,0,0,0.4)',
            cursor: 'pointer',
          }}
        >
          Continue Without 3D
        </button>
      </div>
    </div>
  );
});

export default UnsupportedDevicePanel;
```

Note: this component uses only inline styles and no Tailwind color tokens, so it will work
regardless of how Tailwind custom colors are configured in the project.

**Validation:** Open the page in Chrome DevTools with device emulation active (any phone preset).
Click the storefront. Confirm:
- The panel appears immediately (no GSAP transition starts).
- `transitioningRef.current` is NOT set to true (verify by confirming the storefront is still
  interactive after dismissing the panel and no lock occurs).
- On desktop (device emulation off), clicking the storefront plays the normal transition with no
  change in behavior.

---

### Task 1.4 — Memoize Static Shelf Wrapper Callbacks

**File:** `portfolio/src/components/GroceryStore3D.jsx`

**Goal:** Prevent `ShelfProductWrapper` instances from re-rendering when unrelated state (e.g.,
`activeIdx`, `flash`, `rotationAngle`) changes in the parent `GroceryStore3D` component.

**What to memoize:**

In `GroceryStore3D`, the `handleItemClick` and `handleItemClickWithModal` functions are recreated
every render because they are defined as plain functions inside the component body. Wrap them in
`useCallback` with the correct dependency arrays:

```js
const handleItemClick = useCallback((item) => {
  if (viewState !== 'aisle') return;
  setStartPosition(getItemStartPos(item));
  setSelectedItem(item);
  setViewState('item-focused');
  setIsFlipped(false);
  setRotationAngle(0);
  if (dimOverlayRef.current) gsap.to(dimOverlayRef.current, { opacity: 1, duration: 0.5 });
}, [viewState]);  // only viewState changes this behavior

const handleItemClickWithModal = useCallback((item) => {
  if (viewState !== 'aisle') return;
  setStartPosition(getItemStartPos(item));
  setSelectedItem(item);
  setViewState('item-modal');
  setIsFlipped(false);
  setRotationAngle(0);
  if (dimOverlayRef.current) gsap.to(dimOverlayRef.current, { opacity: 1, duration: 0.5 });
}, [viewState]);
```

Also wrap the `setItemRef` lambda passed to `ShelfProductWrapper` via `ShelfUnit` in a `useCallback`
if it is recreated per render. Check whether `ShelfUnit` recreates inline arrow functions on each
render and memoize those where the dependencies are stable.

**Constraints:** Do not change any logic inside these callbacks. Only add `useCallback` wrapping.
Do not add `React.memo` to `GroceryStore3D` itself — only to the callbacks and sub-components
that are already memoized (they already have `memo()`).

**Validation:** Use React DevTools Profiler. Switch aisles, hover products, observe that
`ShelfProductWrapper` instances not in the active animation do not re-render.

---

### Task 1.5 — Add Dev-Only Instrumentation

**Purpose:** Objective before/after numbers for Phases 2 and 3.

In `portfolio/src/components/3D/ShelfProduct3D.jsx`, add inside the `ShelfProduct3D` component:
```js
useEffect(() => {
  if (!import.meta.env.DEV) return;
  console.log('[ShelfProduct3D] canvas mounted:', product.modelPath);
  return () => console.log('[ShelfProduct3D] canvas unmounted:', product.modelPath);
}, []);  // mount/unmount only
```

In `portfolio/src/components/3D/FocusedProduct3D.jsx`, add inside the `FocusedProduct3D` component:
```js
useEffect(() => {
  if (!import.meta.env.DEV) return;
  console.log('[FocusedProduct3D] canvas mounted:', product.modelPath);
  return () => console.log('[FocusedProduct3D] canvas unmounted:', product.modelPath);
}, []);
```

In `portfolio/src/components/GroceryStore3D.jsx`, add inside `handleAisleChange`, after the
`setActiveIdx` call:
```js
if (import.meta.env.DEV) {
  console.log('[GroceryStore3D] aisle change:', aisleId, performance.now().toFixed(1) + 'ms');
}
```

**Validation:** In dev mode, confirm logs appear at correct times. Run `npm run build` and
`npm run preview`, confirm zero log output in production.

---

## Phase 2 — Tier 1 Renderer Hygiene (Named Flags Only)

**Gate:** Phase 1 must be complete and baseline metrics collected before starting Phase 2.

**Process for each sub-task:** Take a screenshot of the focused product view BEFORE making the
change. Make the change. Take a screenshot AFTER. Compare. If any visual difference is visible
(color shift, missing highlights, depth artifacts), immediately revert that specific change and
document what changed. Do not proceed to the next sub-task until the current one is confirmed
visually identical.

---

### Task 2.1 — Remove Four Expensive No-Op Flags from FocusedProduct3D

**File:** `portfolio/src/components/3D/FocusedProduct3D.jsx`

**Why these flags are safe to remove:**
- No mesh in the scene (`ProductModel3D.jsx` renders `<Clone object={scene} />`) has `castShadow`
  or `receiveShadow` set. Shadow maps are computed but nothing reads or displays them.
- The scene has a product model at camera distance 5 with no background geometry. Logarithmic
  depth buffer provides no benefit here — it exists for outdoor/space scenes with huge depth ranges.

**Step 1 — Remove `logarithmicDepthBuffer` from the `gl={{ ... }}` constructor prop.**

Find the `<Canvas gl={{ ... }}>` prop. Delete this single key-value pair:
```js
logarithmicDepthBuffer: true,   // ← DELETE THIS LINE ONLY
```

No other keys in the `gl` constructor change.

**Step 2 — Remove four lines from the `onCreated` callback.**

Find the `onCreated={({ gl, scene, camera }) => { ... }}` callback. Delete these four lines:
```js
gl.shadowMap.enabled = true;                    // ← DELETE
gl.shadowMap.type = THREE.PCFSoftShadowMap;     // ← DELETE
gl.shadowMap.autoUpdate = true;                 // ← DELETE
gl.sortObjects = true;                          // ← DELETE (already default, does nothing)
```

Do not touch any other line in the `onCreated` callback.

**Screenshot check after each step.** If both steps pass visual check, proceed to Task 2.2.

---

### Task 2.2 — Remove `preserveDrawingBuffer` from FocusedProduct3D (Gate A Resolved)

**File:** `portfolio/src/components/3D/FocusedProduct3D.jsx`

There are two places where this is set. Both must be removed in the same edit:

**Location 1** — inside the `gl={{ ... }}` constructor prop:
```js
preserveDrawingBuffer: true,   // ← DELETE THIS LINE
```

**Location 2** — inside the `onCreated` callback:
```js
gl.preserveDrawingBuffer = true;   // ← DELETE THIS LINE
```

The `onCreated` line is a redundant duplicate of the constructor prop. Remove both.

**Screenshot check.** If the focused view renders identically before and after (colors, specular,
environment reflections unchanged), the task is complete.

---

### Task 2.3 — Hover Invalidation Confirmation

**File:** `portfolio/src/components/3D/ShelfProduct3D.jsx`

The `isHovered` effect in `ShelfModelContent` (around lines 74–90) creates two GSAP tweens and
calls `invalidate()` on every `onUpdate`. This is the correct pattern for demand rendering.

Confirm the following are already present and correct. Do not change them if they are:

1. The `return () => { positionTween.kill(); scaleTween.kill(); }` cleanup is present in the effect.
2. Each tween has `onUpdate` calling `invalidate()`.

If `onComplete: () => invalidate()` is NOT present on either tween, add it to each tween's options
object to ensure one final frame render after the tween settles. Do not change any other tween values.

**Validation:** Hover in and out several times. Animation appears identical to baseline. No frozen
final frame after hover animation completes.

---

## Phase 3 — Per-Aisle Shared Canvas (Tier 2, Staged)

**Gate:** Phases 1 and 2 must be complete. Phase 0 baseline metrics must be on file.

**Why this architecture works and previous attempts may have failed:**
The key is canvas placement. The shelf uses a `world-strip-shelf` container that CSS-translates
during aisle switching. If a shared canvas is placed OUTSIDE this container, drei's `<View>`
computes product positions relative to the canvas using `getBoundingClientRect()`. During the
transition, the product DOM elements move (they're inside the translated container) but the canvas
does not (it's outside). The relative coordinates diverge during animation.

The fix: the canvas lives INSIDE `.shelf-content`, which is inside `world-strip-shelf`. During
aisle transitions, both the canvas and the product slot divs move together. Their relative
coordinates are stable at all times, including during animation.

**Z-index compatibility (confirmed from CSS):**

| Element | z-index | Result |
|---|---|---|
| `.shelf-back` (dark wood background) | auto | Behind everything |
| `.shelf-panel-left/right` | 2 | Behind products |
| `.shelf-plank`, `.shelf-top-beam`, `.shelf-base` | 3 | Behind products |
| `.shelf-content` (canvas lives here) | 4 | Products at correct depth |
| `.shelf-outline` (front frame border) | 10 | In front of products — creates "inside shelf" look |

The canvas at z-index 4 within `.shelf-content` preserves all existing visual layering.

---

### Task 3.0 — Verify `@react-three/drei` `<View>` Scene Isolation

**This must be done before any migration.** This is the single unknown in the Phase 3 design.

**Question:** Does drei's `<View>` give each view an isolated Three.js scene (so models in
different views don't see each other's cameras), or does it share a single scene?

**How to verify:** Create a minimal test page with two `<View>` components, each containing
a differently-colored mesh at position `[0, 0, 0]`, each with its own `<PerspectiveCamera
makeDefault>`. If each View renders only its own mesh (not both), scenes are isolated. If both
views show both meshes, scenes are shared.

**If scenes are isolated (expected in drei v9+):**
- Each `<View>` in the aisle canvas gets its own camera, lights, and Environment inside it.
- Use `<PerspectiveCamera makeDefault position={[0, 1.35, 3]} fov={50} />` inside each View.
- Lights and `<Environment preset="sunset" />` go inside each View.

**If scenes are shared (older drei):**
- Models in different views would be at `[0, 0, 0]` and visible to each other's cameras.
- Fix: offset each model's world position by a large value (e.g., product index × 1000 units)
  and match each View's camera position accordingly.
- Lights and Environment are defined once outside all Views (shared).

**Do not proceed to Task 3.1 until this behavior is confirmed and the approach (isolated or
shared-with-offsets) is chosen.**

---

### Task 3.1 — PR-3a: Aisle Canvas Scaffolding (No Model Migration)

**Files touched:** `portfolio/src/components/GroceryStore3D.jsx` (modify `ShelfUnit` only),
`portfolio/src/components/3D/ShelfBackground.css` (add canvas rule only if needed)

**Required import additions in `GroceryStore3D.jsx`:**

At the top of the file, the existing R3F imports read:
```js
// (there may be no R3F imports yet in GroceryStore3D.jsx since it currently only imports
// ShelfProduct3D and FocusedProduct3D which each have their own Canvas)
```

Add these imports to `GroceryStore3D.jsx` for Phase 3 work:
```js
import { Canvas } from '@react-three/fiber';
import { View, PerspectiveCamera, Environment } from '@react-three/drei';
```

These imports are needed for Task 3.1 and onward. Add them in Task 3.1 even if they are not yet
used (they will be used starting in Task 3.2).

**Goal:** Prove that a `<Canvas>` added inside `.shelf-content` mounts correctly, sizes to the
shelf area, and doesn't break layout or existing per-product canvases. No products migrate yet.

**Change in `ShelfUnit`:**

Inside the `.shelf-content` div (which currently only contains the product row divs), add a Canvas
as the FIRST child, before the row divs:

```jsx
<div className="shelf-content" style={{ position: 'relative' }}>
  {/* Phase 3: per-aisle shared canvas — no Views yet, just scaffolding */}
  <Canvas
    frameloop="demand"
    dpr={[1, 2]}
    gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
    style={{
      position: 'absolute',
      inset: 0,
      pointerEvents: 'none',
      zIndex: 0,
    }}
    onCreated={({ gl }) => {
      gl.setClearColor(0x000000, 0);
      if (import.meta.env.DEV) {
        console.log('[ShelfUnit] aisle canvas mounted for:', aisleId);
      }
    }}
  >
    {/* Views will be added in Task 3.2 */}
  </Canvas>

  {/* Existing product rows — unchanged */}
  {rows.map((row, ri) => (
    <div key={ri} className="shelf-product-row" style={{ bottom: rowBottoms[ri] }}>
      {row.map((product) => (
        <ShelfProductWrapper ... />  {/* per-product canvases still active */}
      ))}
    </div>
  ))}
</div>
```

Note: `shelf-content` already has `position: absolute` in the CSS. The `position: relative` inline
style on the div may be redundant but does no harm — it ensures the absolute-positioned canvas is
correctly contained. Verify the CSS and remove it if the existing CSS already makes it a positioning
context.

**Validation:**
- Shelf renders and aisles switch without layout change.
- DevTools Elements shows the new `<canvas>` element inside `.shelf-content`.
- The new canvas is transparent (no visual output — it's empty).
- Per-product canvases still render their models correctly.
- Dev console shows aisle canvas mount logs (one per aisle = 4 total).
- No console errors.

---

### Task 3.2 — PR-3b: Pilot One Product in the Aisle Canvas

**Files touched:** `GroceryStore3D.jsx` (modify `ShelfUnit` and add View content component)

**Goal:** Migrate a single product (`project-1`, `ethan_cereal_box.glb`) to use the aisle canvas
via `<View>`. Its per-product canvas is disabled (but not deleted). Full visual and interaction
parity check before proceeding.

**Step 1 — Add product slot refs to the aisle.**

In `ShelfUnit`, add a ref map for the product view tracking slots:
```js
const productViewRefs = useRef({});
```

Each product's wrapper div needs to expose a ref into this map. Pass a `setViewRef` callback to
`ShelfProductWrapper` similar to the existing `setItemRef` callback:
```jsx
<ShelfProductWrapper
  ...
  setViewRef={(el) => { if (el) productViewRefs.current[product.id] = el; }}
/>
```

In `ShelfProductWrapper`, expose this as a `ref` on the wrapper div using the callback:
```jsx
<div
  ref={(el) => {
    wrapperRef.current = el;
    setItemRef(el);
    setViewRef(el);  // ← add this
  }}
  ...
>
```

**Step 2 — Add the View for `project-1` inside the aisle canvas.**

In the aisle `<Canvas>` (added in Task 3.1), add the View for project-1 (check the
isolation approach from Task 3.0 before writing this):

```jsx
{/* Pilot: project-1 only. Expand in Task 3.3. */}
{aisle.products
  .filter(p => p.id === 'project-1' && p.modelPath)
  .map(product => (
    <View key={product.id} track={productViewRefs.current[product.id]}>
      <PerspectiveCamera makeDefault position={[0, 1.35, 3]} fov={50} />
      <ambientLight intensity={0.2} />
      <directionalLight position={[5, 5, 5]} intensity={0.5} />
      <directionalLight position={[-5, 3, -5]} intensity={0.15} />
      <directionalLight position={[0, 8, 0]} intensity={0.08} />
      <pointLight position={[3, 3, 3]} intensity={0.03} distance={10} />
      <Environment preset="sunset" />
      <AisleModelContent
        product={product}
        isHovered={hoveredId === product.id}
        isSelected={selectedItem?.id === product.id}
      />
    </View>
  ))
}
```

**Step 3 — Disable (not delete) project-1's per-product canvas.**

In `ShelfProductWrapper`, add a prop `disableOwnCanvas` that, when true, renders nothing for the
3D component but keeps the layout div. Pass `disableOwnCanvas={product.id === 'project-1'}` from
`ShelfUnit` for now. Remove this prop entirely when the migration is complete.

**Step 4 — Create `AisleModelContent`.**

**File location:** `portfolio/src/components/3D/AisleModelContent.jsx` (new file).

This component replaces `ShelfModelContent` for use inside a View. It is identical to
`ShelfModelContent` with three changes:
1. Uses `<primitive object={scene} />` instead of `<Clone object={scene} />` (since each model
   is used exactly once — no scene graph sharing risk).
2. Accepts `isSelected` prop: when true, sets `<group visible={false}>` on the model group
   (instant hide — the FocusedProductCard animation immediately covers the transition).
3. Defines `useImproveTextures` inline (same implementation as in `ShelfProduct3D.jsx` — the hook
   is currently duplicated in `ShelfProduct3D.jsx` and `ProductModel3D.jsx`; copy it directly rather
   than importing it, consistent with the existing pattern in the codebase).

```jsx
import { useRef, useEffect, useMemo, memo } from 'react';
import { useGLTF } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { gsap } from 'gsap';
import * as THREE from 'three';

// Inline copy of useImproveTextures (same implementation as ShelfProduct3D.jsx)
function useImproveTextures(scene, anisotropyLevel = 8) {
  const { gl } = useThree();
  useEffect(() => {
    if (!scene) return;
    const max = gl.capabilities.getMaxAnisotropy();
    const anisotropy = Math.min(anisotropyLevel, max);
    scene.traverse((o) => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        [m.map, m.normalMap, m.roughnessMap, m.metalnessMap, m.aoMap, m.emissiveMap]
          .forEach((tex) => {
            if (!tex) return;
            tex.anisotropy = anisotropy;
            tex.needsUpdate = true;
          });
      });
    });
  }, [scene, gl, anisotropyLevel]);
}

const AisleModelContent = memo(function AisleModelContent({
  product, isHovered, isSelected
}) {
  const { scene } = useGLTF(product.modelPath);
  const { invalidate } = useThree();
  const groupRef = useRef();

  useImproveTextures(scene, 8);  // same anisotropy level as before

  const { bottomY, centerX, centerZ } = useMemo(() => {
    if (!scene) return { bottomY: 0, centerX: 0, centerZ: 0 };
    const box = new THREE.Box3().setFromObject(scene);
    const center = box.getCenter(new THREE.Vector3());
    return { bottomY: box.min.y, centerX: center.x, centerZ: center.z };
  }, [scene]);

  // Set initial rotation before paint
  useEffect(() => {
    if (!groupRef.current) return;
    groupRef.current.scale.set(1, 1, 1);
    groupRef.current.position.set(0, 0, 0);
    const rot = product.modelRotation || [0, 0, 0];
    groupRef.current.rotation.set(
      (rot[0] * Math.PI) / 180,
      (rot[1] * Math.PI) / 180,
      (rot[2] * Math.PI) / 180
    );
    invalidate();
  }, [product.modelRotation, invalidate]);

  // Hover animation — identical values to ShelfModelContent
  useEffect(() => {
    if (!groupRef.current) return;
    const onUpdate = () => invalidate();
    const positionTween = isHovered
      ? gsap.to(groupRef.current.position, { y: 0.15, duration: 0.3, ease: 'power2.out', onUpdate, onComplete: () => invalidate() })
      : gsap.to(groupRef.current.position, { y: 0,    duration: 0.3, ease: 'power2.out', onUpdate, onComplete: () => invalidate() });
    const scaleTween = isHovered
      ? gsap.to(groupRef.current.scale, { x: 1.15, y: 1.15, z: 1.15, duration: 0.3, ease: 'power2.out', onUpdate, onComplete: () => invalidate() })
      : gsap.to(groupRef.current.scale, { x: 1,    y: 1,    z: 1,    duration: 0.3, ease: 'power2.out', onUpdate, onComplete: () => invalidate() });
    return () => { positionTween.kill(); scaleTween.kill(); };
  }, [isHovered, invalidate]);

  if (!scene) return null;

  const focusedScale = product.modelScale !== undefined ? product.modelScale : 1.5;
  const shelfScale = focusedScale * 0.75;

  return (
    <group ref={groupRef} visible={!isSelected}>
      <group scale={shelfScale}>
        {/* primitive instead of Clone: each model is used exactly once */}
        <primitive
          object={scene}
          position={[-centerX, -bottomY, -centerZ]}
        />
      </group>
    </group>
  );
});
```

**Hover state wiring:** `ShelfUnit` needs to track which product is hovered. Add a `hoveredId`
state in `ShelfUnit` and a prop `onHoverChange` passed to `ShelfProductWrapper`. When a 3D product
is hovered (pointer enters its wrapper div), `ShelfProductWrapper` calls `onHoverChange(product.id)`;
when it exits, calls `onHoverChange(null)`.

Note: currently the hover-state events (`onMouseEnter/Leave`) in `ShelfProductWrapper` are only
wired for `!isInteractive3D` items. For the View migration, hover events must be added for 3D
items too (wired to `onHoverChange`, not to a local `isHovered` state).

**Validation:**
- `project-1` renders inside the aisle canvas with correct position, scale, lighting, and appearance.
- Side-by-side screenshot comparison against baseline: colors, specular, silhouette identical.
- Hover animation works (model lifts and scales with exact same feel).
- Clicking the product opens the focused view correctly.
- Back-to-shelf returns the product to the correct shelf position.
- The selected-item hide (model invisible while focused) works correctly.
- Aisle switching transitions work smoothly with no coordinate drift.
- No regression in other products (they still use their per-product canvases).

**If any of the above fail:** Abort Task 3.2. Re-enable project-1's per-product canvas. Document
what failed and stop Phase 3 pending a design revision.

---

### Task 3.3 — PR-3c: Full Aisle Migration

**Files touched:** `GroceryStore3D.jsx`

**Gate:** Task 3.2 passed all validation checks.

Migrate all remaining products in the featured aisle (project-2 through project-6) to Views in
the aisle canvas. Remove the `disableOwnCanvas` prop from all products (their per-product canvases
are now fully removed, not disabled).

For each product: add its View to the aisle canvas (same structure as Task 3.2 Step 2, with the
View filter expanded to include all products). Confirm each has its own `<PerspectiveCamera>`,
lights, and Environment inside the View.

**Validation:** Same checklist as Task 3.2 for all 6 products. The DevTools Elements panel should
show 1 canvas inside `.shelf-content` for the featured aisle (not 6 individual canvases in the
product wrappers). Dev instrumentation logs should show 1 aisle canvas mount, not 6 product canvas
mounts, for the featured aisle.

---

### Task 3.4 — PR-3d: Migrate Remaining Aisles and Cleanup

**Files touched:** `GroceryStore3D.jsx`, `ShelfProduct3D.jsx`

Apply the same View migration to all remaining aisles (skills, ingredients, contact). After all
aisles are migrated, remove `ShelfProduct3D.jsx` entirely if it is no longer used anywhere. If
any products still lack `modelPath` and therefore never use a View, keep their non-3D fallback
rendering path unchanged.

Remove the `disableOwnCanvas` prop infrastructure entirely (it was scaffolding).

**Final validation:**
- 4 aisle canvases total in DevTools (one per aisle, inside each `.shelf-content`).
- All per-product canvases gone from the DOM.
- All hover, focus, flip, modal, and back-to-shelf interactions work identically to baseline.
- Dev instrumentation shows 4 canvas mounts on shelf entry (not 12+).
- Frame-time metrics improve over Phase 0 baseline.

---

## Phase 4 — Asset Pipeline Optimization (Tier 0)

**Run in parallel with Phase 3, not after it.** This phase does not depend on Phase 3 and has
no interaction with the canvas architecture.

### Task 4.1 — Install `gltf-transform`

```bash
cd portfolio
npm install --save-dev @gltf-transform/cli
```

### Task 4.2 — Inspect and Document All Current Models

For each GLB in `portfolio/public/models/`:
```bash
npx gltf-transform inspect input.glb
```
Record: mesh count, vertex count, texture count and dimensions, material count, file size. Save
as a baseline in `portfolio/public/models/README.md`.

### Task 4.3 — Per-Model Optimization

For each GLB (process one at a time, validate each before moving to the next):

**Geometry compression (start here):**
```bash
npx gltf-transform optimize input.glb output.glb --compress meshopt
```
If meshopt unavailable: `--compress draco` (requires adding decoder wiring — see Task 4.4).

**If file is still large after geometry compression, add texture compression:**
```bash
npx gltf-transform optimize input.glb output.glb --texture-compress webp
```
For higher GPU efficiency later (not required now): `--texture-compress ktx2`

**Per-model visual parity checklist (required before adopting the optimized file):**
1. Load optimized model in the app (swap the file in `public/models/`, keep original as `.bak`).
2. Screenshot: shelf idle (model at rest).
3. Screenshot: shelf hover (model lifted and scaled).
4. Screenshot: focused view, front face.
5. Screenshot: focused view, back face (after flip).
6. Compare each screenshot against Phase 0 baseline. Colors, silhouette, specular must match.
7. Verify model orientation and scale are identical in all views.
8. If any visual difference: reject optimized file, restore original, adjust compression settings.
9. If all pass: replace original with optimized file. Remove `.bak`.

### Task 4.4 — Decoder Wiring (if Draco used)

If Draco compression was chosen in Task 4.3, add decoder configuration before any model loads.
In `portfolio/src/components/GroceryStore3D.jsx`, after the imports:
```js
import { useGLTF } from '@react-three/drei';
useGLTF.setDecoderPath('/draco/');
```
Copy decoder files from `node_modules/three/examples/jsm/libs/draco/` to
`portfolio/public/draco/`.

### Task 4.5 — Cache Headers (if hosting allows)

If deployed to a host that supports custom response headers (Cloudflare Pages, Netlify, Vercel):
```
/models/*
  Cache-Control: public, max-age=31536000, immutable
```
For GitHub Pages (no custom headers), use filename versioning instead: when a model changes,
rename the file (e.g., `model_v2.glb`) and update the `modelPath` in AISLES.

---

## Phase 5 — Device Guardrails (Tier 1)

### Task 5.1 — GPU Capability Detection

**File:** `portfolio/src/utils/deviceDetection.js`

Add a new exported function after the existing exports. Do not modify `canHandle3D()`,
`getDeviceType()`, or `prefersReducedMotion()`:

```js
export function getGPUTier() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
  if (!gl) return 'unsupported';
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  if (!ext) return 'unknown';
  const renderer = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL).toLowerCase();
  if (
    renderer.includes('swiftshader') ||
    renderer.includes('llvmpipe') ||
    renderer.includes('software')
  ) return 'low';
  if (renderer.includes('intel') && !renderer.includes('iris')) return 'low';
  return 'high';
}
```

This function is additive — it does not change any existing behavior. Future device-aware code can
use it to make finer-grained decisions about rendering quality.

---

## PR and Review Slicing

| PR | Phase | Contents | Tier | Requires |
|---|---|---|---|---|
| PR-0 | 0 | Baseline metrics documentation — no code | 0 | — |
| PR-1 | 1 | Task 1.1: Preload alignment | 0 | — |
| PR-1b | 1 | Task 1.2: Remove `preserveDrawingBuffer` from shelf | 0 | — |
| PR-1c | 1 | Task 1.3: Desktop-first entry gate + UnsupportedDevicePanel | 0 | — |
| PR-1d | 1 | Tasks 1.4 + 1.5: Memoization + instrumentation | 0 | — |
| PR-2 | 0 | Loading gate experiment behind feature flag | 0 | PR-0 complete |
| PR-3 | 2 | Task 2.1: 4 named flags removed from FocusedProduct3D | 1 | PR-0 + visual check |
| PR-3b | 2 | Task 2.2: `preserveDrawingBuffer` removed from FocusedProduct3D | 1 | PR-3 visual check |
| PR-3c | 2 | Task 2.3: Hover invalidation confirmation | 1 | — |
| PR-4a | 3 | Task 3.0: View isolation verification (investigation only) | 2 | PR-1 complete |
| PR-4b | 3 | Task 3.1: Aisle canvas scaffolding | 2 | PR-4a complete |
| PR-4c | 3 | Task 3.2: One product migrated to View | 2 | PR-4b + visual check |
| PR-4d | 3 | Task 3.3: Full featured aisle migrated | 2 | PR-4c + visual check |
| PR-4e | 3 | Task 3.4: All aisles migrated + cleanup | 2 | PR-4d + visual check |
| PR-5 | 4 | Task 4.1–4.3: One pilot model optimized | 0 | PR-0 complete |
| PR-5+ | 4 | Remaining models (one group at a time) | 0 | Per-model visual check |
| PR-6 | 5 | Task 5.1: GPU capability detection addition | 1 | — |

**Stop rule:** If any PR fails behavior integrity checks, do not merge and do not continue to the
next PR until the regression is resolved and documented.

---

## Rollout Strategy

- Phase 1 PRs may be opened immediately after PR-0.
- Phase 3 (shared canvas) is gated behind Phase 1 complete + baseline metrics on file.
- Phase 3 sub-PRs are sequential — each must be validated before the next starts.
- Phase 4 runs in parallel with Phase 3 since they are independent.
- Hard rollback: revert the current PR immediately if behavior parity fails. Do not patch forward
  across PR boundaries.

---

## Measurement After Each Phase

- **Runtime:** FPS and frame-time p50/p95 during shelf idle, hover spam, focus/unfocus. Compare
  against Phase 0 baseline.
- **Load:** Time to first interactive model, GLB request count, total transferred bytes. Cold and
  warm cache.
- **Render workload:** Canvas/context count (count `<canvas>` elements while shelf is open).
  Draw-call count if accessible.
- **Behavior safety (must pass after every phase):**
  - Camera focus timing within ~10% of baseline.
  - Model orientation and scale identical in all shelf positions.
  - Hover animation identical.
  - Focus and unfocus transitions identical.
  - Flip rotation and back-to-shelf animation identical.

---

## External References

- [@react-three/drei View docs](https://drei.pmnd.rs/?path=/docs/misc-view--docs)
- [Three.js Optimize Lots of Objects](https://threejs.org/manual/en/optimize-lots-of-objects.html)
- [glTF Transform CLI](https://gltf-transform.dev/cli.html)
- [Blender glTF exporter](https://docs.blender.org/manual/en/dev/addons/import_export/scene_gltf2.html)

```mermaid
flowchart TD
    P0[Phase 0: Baseline] --> P1[Phase 1: Tier 0 Quick Wins]
    P0 --> P2[Loading Gate Experiment]
    P1 --> P3verify[Task 3.0: Verify View Isolation]
    P3verify --> P3a[PR-4b: Canvas Scaffolding]
    P3a --> P3b[PR-4c: Pilot One Product]
    P3b --> P3c[PR-4d: Full Aisle]
    P3c --> P3d[PR-4e: All Aisles + Cleanup]
    P1 --> Phase2[Phase 2: Tier 1 Renderer Hygiene]
    P1 --> Phase4[Phase 4: Asset Pipeline]
    Phase4 --> Phase5[Phase 5: Device Guardrails]
    P3d --> Phase5
```
