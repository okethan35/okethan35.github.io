# okethan35.github.io — project notes, August 2026

## What this is

Personal portfolio site for GitHub Pages (`okethan35.github.io`). The **entire interactive app** lives in the **`portfolio/`** subdirectory (React + Vite). The repository root may only contain this folder and metadata; treat **`portfolio/`** as the project root for installs, builds, and linting.

## User-facing experience

1. **Storefront hero** — SVG-based storefront (`StorefrontHero.jsx`) with GSAP motion and an optional noise overlay (`FigmaNoiseOverlay.jsx`). Entering transitions into the main view.
2. **Shelf / grocery experience** — `ShelfScreen.jsx` mounts **`GroceryStore3D.jsx`**: a full-screen **React Three Fiber** scene with aisles, shelf layout, GLB product models, camera transitions, and focus states. Portfolio content (projects, skills, contact) is largely **data-driven** via the `AISLES` / product config inside `GroceryStore3D.jsx` (not a separate CMS).
3. **Supporting sections** — Additional components (`AboutSection`, `ContactSection`, `ProjectsSection`, various hero variants) exist for layout and narrative; the dominant “wow” path is the 3D store.

## Tech stack

| Area | Choice |
|------|--------|
| UI | React 19, JSX (no TypeScript in app source) |
| Build | Vite via **rolldown-vite** (see `package.json` overrides) |
| Styling | **Tailwind CSS v4** with `@tailwindcss/vite` |
| Animation | **GSAP** (including `gsap.context` in components for scoped selectors) |
| 3D | **three**, **@react-three/fiber**, **@react-three/drei** |
| SVG in React | `vite-plugin-svgr` (e.g. `*.svg?react`) |

## Commands

All commands assume current directory is **`portfolio/`**:

```bash
npm install
npm run dev      # Vite dev server
npm run build    # production build to dist/
npm run preview  # serve dist locally
npm run lint     # ESLint
```

## Important paths

| Path | Role |
|------|------|
| `portfolio/src/App.jsx` | Top-level flow: hero ↔ shelf, scroll chrome, GSAP transition orchestration |
| `portfolio/src/components/GroceryStore3D.jsx` | Main 3D experience + aisle/product configuration |
| `portfolio/src/components/3D/` | R3F subcomponents (shelves, lights, models, loading fallback, etc.) |
| `portfolio/src/components/3D/SpiceRack3D.jsx` | **Ingredients aisle spice rack** focus view (shared-canvas jar rack + tiered cartoon rack + hover/panel). See the dedicated section below. |
| `portfolio/public/models/` | **GLB** (and related) assets; referenced as `/models/...` in dev/build |
| `portfolio/public/models/spices/` | Per-spice `label_<tech>.png` / `lid_<tech>.png` swapped onto the jar template at runtime |
| `portfolio/vite.config.js` | Plugins: React, Tailwind v4, SVGR; `publicDir: 'public'` |
| `portfolio/src/utils/deviceDetection.js` | Capability gate for the 3D path: device type, WebGL support, GPU tier (`WEBGL_debug_renderer_info`), low-end-hardware heuristic. `get3DSupportInfo()` / `canHandle3D()` decide whether a desktop user gets full 3D or the `UnsupportedDevicePanel`. Note: a strong GPU intentionally overrides the spoofable CPU/memory signals (privacy browsers under-report cores). |
| `portfolio/src/utils/forced3D.js` | Tiny session-scoped override (`setForced3D` / `isForced3D`). When detection routes a desktop user to the unsupported panel (e.g. software renderer), "View anyway" flips this flag to force the 3D path. Kept as its own module so `App.jsx` can set it **without** importing `GroceryStore3D` (and the heavy three.js bundle) into the eager App chunk — preserves `ShelfScreen` lazy loading. |

## Design notes (authoritative source: `portfolio/portfolio_design_spec.md`)

The **canonical visual, motion, and interaction spec** is **`portfolio/portfolio_design_spec.md`** (versioned YAML front matter, tokens, timelines, QA checklist). Prefer it when design choices in code drift. Below is a condensed guide for quick orientation.

### Intent and metaphor

- **Vibe:** Retro mid-century **cereal-box / pop-art packaging** (bold-but-muted reds, yellows, teals; flat color blocks; chunky labels; subtle **halftone / noise** grain) blended with a **modern** full-stack portfolio (clean spacing, readable type, smooth motion).
- **Metaphor:** User enters a **grocery storefront**, then browses **shelves** where shelf areas map to portfolio sections (featured, skills, ingredients, contact / “where to buy”).

### Color tokens (from spec)

| Token / role | Value | Usage |
|--------------|-------|--------|
| Hero background | `#C2352B` | Storefront hero red |
| Cream / paper | `#FFF5E0` | Overlay flash, paper feel |
| Accent | `#F0544F` | Pills, labels |
| Text ink / body | `#2B1B17` / `#3B3734` | Primary / secondary text |
| Deep charcoal | `#2F3236` | Optional dark UI |
| Shadow blocks | `rgba(30,18,14,0.55)` (and 0.80 variant) | Hard-edged retro shadows |

Wood-toned shelf tokens in the spec are optional if shelf art stays in SVG/CSS; **`ShelfBackground.css`** also defines brown wood variables—keep them visually aligned with the spec when changing either.

### Typography

- **Display:** `Bungee` — shelf-style labels, packaging headers (loaded in `index.html`).
- **Body:** Spec names **Inter**; the HTML link also includes **Work Sans** — use one body family consistently with the spec unless you update both spec and `index.html`.
- **Scale (spec):** H1 ~32–40px, H2 ~24–28px, body 16–18px, micro caps 11–12px for aisle/eyebrow labels.

### Spacing, radius, shadows

- **Spacing scale:** 4 → 8 → 12 → 16 → 24 → 32px (`space.1` … `space.6`).
- **Radius:** sm 6px, md 10px, lg 24px.
- **Shadows:** Retro **hard offset** shadows, not soft realism — e.g. **14px / 14px** offset on the storefront card shadow block; brown ink-like fill.

### Motion (GSAP)

- **Easing (names in spec):** `power1.out` / `power1.inOut` / `power2.in`, premium `expo.out`.
- **Durations (seconds):** hover ~0.4, doors ~2.2, zoom ~2.8, overlay to cream ~2.8, shelf settle ~0.7, overlay reveal ~0.8.
- **Storefront hover (spec):** card `y: -8`, `scale: 1.02`; shadow softens (`opacity` ~0.35, slight blur, scale ~1.03×1.02).
- **Storefront click:** doors slide on `#DoorsLeft` / `#DoorsRight`; walls fade; card zoom + fade; **`onEnterStore` at ~1.0s** aligned with overlay — card stays visible under the cream overlay for a continuous feel.
- **Hero → shelf transition:** Overlay fades to opaque **before** swapping DOM (`setShowHero` / shelf visibility) so there is **no double exposure**; shelf enters blurred/scaled then settles (`expo.out`). See spec §5 for exact timing table.

### Noise / grain

- Tiling **`noise.png`**, `pointer-events: none`, opacity roughly **0.06–0.10**, **`mix-blend-mode: soft-light`** (or `overlay` if stronger).
- Apply **once** at a high level (e.g. `App`) to avoid double grain — matches `FigmaNoiseOverlay` / global grain approach.

### Storefront SVG contract

- Import via **`../assets/Storefront.svg?react`** so IDs are in the DOM for GSAP.
- Required IDs for timelines: **`#DoorsLeft`**, **`#DoorsRight`**, **`#WallLeft`**, **`#WallRight`**.
- **Z-index:** transition overlay **z-50** above card (~10) and shadow (0); storefront button uses **`isolate`** for predictable stacking.

### GSAP + React (spec §6)

- **Do not** re-run GSAP setup mid-animation because of changing callback identity — use **`useLayoutEffect(..., [])`** for setup and **`onEnterStoreRef`** for the timeline callback.

### Shelf navigation (spec vs current build)

- The design spec describes a **2D shelf SVG** with **percent-based hotspots** (featured, skills, ingredients, whereToBuy) — see JSON in spec §3.2 / §9.
- The **current primary UI** is **`GroceryStore3D`** (full 3D aisles). When adding features, reconcile with the **hybrid / 3D plans** in-repo (`HYBRID_3D_IMPLEMENTATION_PLAN.md`, `3D_INTERACTIVE_IMPLEMENTATION_SUMMARY.md`): selective 3D, **device detection** / 2D fallback, lazy loading, **one focused interactive model** at a time where applicable.

### Accessibility (spec §7)

- Storefront: real **`<button>`**, visible **focus** ring.
- During transitions: disable repeat clicks and hover timeline churn; consider **`prefers-reduced-motion`** (shorten durations, reduce blur / zoom).

### Related markdown in `portfolio/`

| File | Contents |
|------|----------|
| `portfolio_design_spec.md` | **Main design bible** — tokens, motion tables, storefront/shelf/transition QA |
| `HYBRID_3D_IMPLEMENTATION_PLAN.md` | Phased plan: 3D showcases, isometric nav, CSS 3D cards, performance |
| `3D_INTERACTIVE_IMPLEMENTATION_SUMMARY.md` | Click-to-focus, orbit, GSAP camera, device notes |
| `3D_MODELS_IMPLEMENTATION_GUIDE.md`, `CSS_3D_TRANSFORMS_EXPLAINED.md` | Implementation detail / education |
| `PRELOAD_LOADING_SCREEN_PLAN.md`, `SHELF_*_PLAN.md` | Planned loading / canvas work — not necessarily implemented |

## Conventions for edits

- **Match existing style**: functional components, hooks, inline Tailwind with occasional dedicated `.css` for complex 3D/shelf styling (`GroceryStore3D.css`, `ShelfBackground.css`).
- **Performance-sensitive**: the 3D view is heavy; prefer small, targeted changes; avoid unnecessary re-renders in the Fiber tree; use existing patterns for suspense/loading (`LoadingFallback.jsx`) where applicable.
- **Assets**: new 3D models go under `public/models/`; update product entries in `portfolio/src/data/aisles.js` (`modelPath`, `modelScale`, `modelRotation`, etc.) — not in `GroceryStore3D.jsx`.
- **Dead / backup files**: `ShelfScreen.backup.jsx` exists; prefer editing the primary `ShelfScreen.jsx` unless intentionally migrating.
- **Do not edit:** `portfolio/src/components/ShelfScreen.backup.jsx` (reference snapshot) and all scripts under `portfolio/scripts/` prefixed with `debug-`, `diagnose-`, or `test-sprite-` (diagnostic one-shots used as ground truth in handoff files).
- **`portfolio/src/SpriteCaptureApp.jsx`** — the lighting block (lights, `toneMappingExposure`) **may be edited** to keep it in sync with `FocusedProduct3D.jsx`. Do **not** touch the `useFrame` / `window.__captureReady` readiness signal or the URL-param parsing — those are the capture harness mechanics that Playwright depends on.
- **Data integrity**: When you don't have real data for a field, leave it as `TODO:` with a comment, never invent plausible-looking values. List every field you couldn't fill at the end of your turn.

## Content system (added 2026-07-11)

- **Structure of record:** `portfolio/PORTFOLIO_CONTENT_PLAN.md` — aisle
  meanings (FEATURED = projects, EXPERIENCE = roles/education [aisle id stays
  `skills`, only the `label` changed], INGREDIENTS = tech spice rack,
  CONTACT → CHECKOUT counter), the product-type system (boxes, cartons, cans,
  magazines), and the clickable-vs-`decorative: true` fill rules.
- **Copy source of truth:** `portfolio/CONTENT_FACTS.md` — facts verified from
  the owner's 2026 resume and public GitHub. Portfolio copy must come from it;
  anything missing is a `TODO:`, never invented.
- **Art pipeline:** `portfolio/design_specs/*.md` — one spec per product art
  asset (template `_TEMPLATE.md`), written to be pasted into a design tool.
  Until an asset exists, products reuse `ethan_cereal_box.glb` with a `TODO:`.
  New modal products need sprite PNGs: copy `project-1_front/back.png` to
  `<id>_front/back.png` (identical model ⇒ identical render).
- **Modal CTA fields:** products support `githubUrl` (View on GitHub) and/or
  `liveUrl` (Visit Site) — `ItemModal` renders whichever exist; there is no
  placeholder fallback anymore.
- **Responsive shelf items:** product cards are designed at 220×270 and
  visually scaled by `--shelf-item-scale` (GroceryStore3D.css; stepped ~h/900,
  exactly 1 at ≥900px-tall viewports) so the top row never overflows the
  cabinet on short windows. The scale is applied as a CSS transform (which R3F
  canvases ignore) — keep internal 220×270 assumptions in px.
- **Shared-canvas pilot is OFF** (`.env` `VITE_SHARED_CANVAS_STAGE=off`,
  2026-07-11): `AisleSharedCanvasPilot`'s drei View positioning only holds at
  the exact alignment it was developed at — non-featured aisles rendered
  fully blank, and at viewports wider than ~1700px even the featured aisle's
  right column went blank (reproduced at 1920×970). All shelf products use
  per-product `ShelfProduct3D` canvases (12 contexts; browser cap ~16 — mind
  the count when adding model products; make pure-fill items
  `decorative: true` with a trimmed sprite `previewImage` instead, see
  `scripts/trim-sprite.mjs` + `previewScale`/`previewOffsetY`). Do not
  re-enable any shared stage without fixing the View/canvas geometry and
  sweeping widths 1024–2560 with verify-shelf's paint check.
- **Verification:** after ANY change to `aisles.js`, `GroceryStore3D.jsx`,
  shelf CSS, or product assets, run the shelf check
  (`portfolio/scripts/verify-shelf.mjs`)
  at 1280×720 / 1600×900 / 1920×1080 — `problems: []` required — and read the
  screenshots. A no-`modelPath` ProductBox in shelf row 0 renders behind the
  fixed nav sign; give row-0 products a modelPath.
- **Adding/re-placing a product:** follow the recipe
  (`docs/3D_MODELS.md`) — the full recipe (aisles.js fields,
  scaling model, sprite pipeline, hanging-item precedent) plus a per-product
  interaction self-check (`portfolio/scripts/verify-product.mjs`: rest / hover /
  zoom-start / open / close-end / settled screenshots with per-phase acceptance
  tests and the knob to turn when each fails).

## Spice Rack (Ingredients aisle)

The **Ingredients aisle** (`src/data/aisles.js`, aisle id `ingredients`) is a single focusable product (`id: 'spice-rack'`, `kind: 'spice-rack'`). On the shelf it renders as a **flat 2D preview image** (`product.previewImage` = `/models/spice_rack_preview.png`) via `ShelfPreviewImage` in `GroceryStore3D.jsx` — the product has **no `modelPath`**, so it's not a 3D shelf item. Clicking it opens a **full-screen, shared-canvas focus view** (`SpiceRack3D.jsx`) holding **all jars in ONE WebGL canvas** — hover a jar to raise it, click for an in-experience detail panel. **Not yet covered by `portfolio_design_spec.md`.**

### Files & integration

- **`src/components/3D/SpiceRack3D.jsx`** — default export `SpiceRackFocus` (DOM overlay: shared `Canvas` + cursor-following hover modal + `SpicePanel`). Internals: `Scene` (layout/lights/rack), `JarGroup` (one GLB → many jars, normalizes per-model), `Jar` (per-jar tilt + lift + hit-proxy), `SpiceRack` (procedural tiered rack), `RackBox`, `getTexture` (cached `TextureLoader`).
- **`src/data/aisles.js`** — the `spice-rack` product carries `jarAssets` (`jarModel`, `lidColor`, cheap `glass` spec), `interaction` (tuning), and `spices[]`. Per-spice fields: `id, name, type, contentsColor, level, years, url, blurb, usedIn, rackSlot {row,col}, labelTexture, lidTexture` (and optional `modelPath` to override the shared template).
- **`src/components/GroceryStore3D.jsx`** — `SpiceRackFocus` is rendered when `selectedItem.kind === 'spice-rack'` (instead of `FocusedProductCard`); `handleBackToAisle` has a spice-rack early branch (no `focusedItemRef` card to tween — it just restores the shelf item opacity and resets state); the flip hint is suppressed for the rack.

### Content

15 techs, laid out **5 columns × 3 rows** via `rackSlot`: React, Python, JavaScript, TypeScript, C++, HTML/CSS, Node.js, Express, SQL, Supabase, Vite, Tailwind, Google Cloud, Firebase, Git. (Earlier a 20-tech list existed; trimmed to the 15 with provided art.) The shelf icon is `previewImage` (`/models/spice_rack_preview.png`); the jar geometry `jarAssets.jarModel` (`/models/spice_jar.glb`) is used only inside the focus view.

### The jar template & the mesh-name contract

`spice_jar.glb` (renamed from the old `jar_react.glb`) is the single template for **every** jar. Its five named meshes are the **runtime contract** the code finds parts by:

- `Glass` — transparent body (`GlassMat` is `alphaMode: BLEND`, **no** transmission/extension → safe on the ANGLE path; do **not** swap it for `MeshPhysicalMaterial` transmission).
- `Contents` — inner cylinder; color tinted per jar at runtime.
- `Lid` — matte black band.
- `Label` — front plane; map swapped per jar to `labelTexture`.
- `LidTop` — top disc; map swapped per jar to `lidTexture`.

`buildJar(baseScene, spice)` clones the template, **clones each material** (so per-jar hover-dim opacity is isolated even though all jars share the GLB), disables `raycast` on the visible meshes (the proxy owns events — see Hover), tints `Contents` with `spice.contentsColor`, and renders the lid lit+matte. Per-spice `Label`/`LidTop` maps are applied in a `Jar` effect from **`/public/models/spices/`** (`label_<tech>.png` 512×768, `lid_<tech>.png`) via the cached `getTexture` loader. **`flipY: false`** on swapped textures matches the glTF UV convention (the template's baked textures load that way), so PNGs keep the same orientation — flip it if labels/lids render upside-down.

### Contents color = natural spice palette

`contentsColor` is **not** the brand color — it's a natural spice tone (paprika/turmeric/cumin/…) so the rack reads as a row of real spices. This is a deliberate per-jar override of the GLB's baked `Contents` color; remove it only if the provided models start carrying their own contents colors.

### Lid color — lit/matte, lights toned down (do not re-glossy/emissive)

The lid faces **up** into the key light, which washed out its printed color (e.g. `#7bc5d2` → `#b9e4ea`). **Final fix:** render the lid like the front label — lit, **matte** (`roughness 0.5`), `toneMapped: true`, **no emissive** — and **reduce the lighting that hits up-facing surfaces**: `hemisphereLight` to a neutral white at `intensity 0.28`, top key `directionalLight [0,6,-6]` to `intensity 0.8`. Attempted and reverted: (a) glossy + white `emissiveMap` boost → blew out to a washed highlight; (b) fully unlit (`emissive=map`, `color=black`, `toneMapped=false`) → exact color but too flat. The lit/matte + reduced-light middle ground is what shipped.

### Layout, tilt & the tiered rack

- The assembly is **tiered**: rows step up (`TIER_RISE`) and back (`TIER_DEPTH`); each jar leans toward the camera by `REST_TILT` (lids visible from above), pivoting at its base. Hover lifts the jar along its **local +y (tilted up-axis)** so it rises **out of its slot** toward the camera.
- The **camera sits on the −z side** (the `Label` mesh faces −z, so viewing from there shows the label/lids without mirrored text), slightly elevated, looking down. `CAMERA_PULLBACK` pushes it back; `CONTENT_Y_OFFSET` drops the whole assembly lower in frame.
- **`SpiceRack`** is the **only procedural geometry** here (the jars are always the provided GLB). It's a stair-step rack: a tread per tier, **tilted slot dividers** between jars (lean with them), a back riser per step, a front lip, and two side cheeks. Styled **cartoony to match the portfolio**: `meshToonMaterial` (flat cel shading) + bold ink outlines via drei `<Outlines>` (`RACK_INK = #2B1B17`). To keep it from reading as a pile of outlined boxes, the **divider outlines are disabled** (`RackBox` `outline={false}`) and the wood colors are unified/darkened.

### Hover / dim mechanics (gotchas)

- **Hover oscillation fix:** a lifting jar moves out from under the cursor → `pointerout` → drop → `pointerover` → loop. Each jar therefore has a **stationary invisible hit-proxy box** (in its tilt frame) that owns all pointer events; the visible meshes have `raycast` disabled. Hover stays stable while the jar animates.
- **Dim others:** only force `material.transparent = true` **while actually dimming**, and restore the authored `transparent` flag on return to full opacity — otherwise opaque meshes stay in the transparency pass and pop/sort-flicker during motion.
- **Click never navigates away** (`interaction.externalNavOnClick: false`): the click opens `SpicePanel`; the official `url` is a link **inside** the panel (`target="_blank" rel="noopener noreferrer"`).
- Fonts: the focus overlay waits on `document.fonts` (Bungee / Work Sans) before mounting the canvas so DOM labels render in-face.

### Hard constraints (same as the rest of the 3D path)

- **No drei `Environment` preset** anywhere (ANGLE/DirectX HLSL X4008 → context loss). Lighting is ambient + hemisphere + directionals only.
- **One shared canvas**, `frameloop="demand"` + `preserveDrawingBuffer: true`; tweens call `invalidate()` on update.

### Tuning knobs (top of `SpiceRack3D.jsx`)

`REST_TILT` (jar/slot lean), `TIER_RISE` / `TIER_DEPTH` (step size), `COL_SPACING` (slot pitch), `SLOT_WALL_H` (slot depth), `CONTENT_Y_OFFSET` (how low in frame), `CAMERA_PULLBACK` (distance), and the cartoon palette `RACK_FILL` / `RACK_FILL_DARK` / `RACK_INK` / `RACK_OUTLINE`.

### Asset-cache gotcha (re-exported models/textures look stale)

`src/utils/modelPreload.js` uses `fetch(path, { cache: 'force-cache' })`, which serves a **stale** cached copy of a same-named asset even after you re-export it. After updating `spice_jar.glb` or any `spices/*.png`, hard-reload with DevTools **Network → Disable cache** (or change that cache mode) to see the new asset.

## Current work-in-progress state

### ESLint — all previously reported violations are resolved

Both pre-existing violations (AisleSharedCanvasPilot `react-hooks/refs`, CerealBox `no-unused-vars`) were fixed and the ESLint hook is clean. Run `npm run lint` from `portfolio/` to confirm.

### Focused-product click — what is fixed vs what remains

#### Fixed

- **Double-scaling / off-screen model**: canvas now mounts at `scale:1` (before the GSAP animation starts), so R3F's initial `getBoundingClientRect()` read returns the correct 800×1000. CSS `transform` changes during zoom do NOT trigger `ResizeObserver`, so the size stays correct throughout. `onCenterReady` reliably reports `400.0 500.0`. Model appears at viewport centre post-crossfade.
- **Lighting mismatch (sprite vs live)**: `Environment preset="sunset"` was causing WebGL context loss (Windows/Chrome ANGLE HLSL X4008). Removed from `FocusedProduct3D`. `SpriteCaptureApp` updated to match: same direct lights + `hemisphereLight` warm fill. Sprites re-captured fresh.
- **Sprite → 3D crossfade seam** (fixed 2026-06-01): root cause was two things: (a) brightness mismatch — sprites were captured at old lighting values (`toneMappingExposure 1.2`, `hemisphereLight 0.35`); (b) double-exposure — both wrappers had non-zero opacity simultaneously during any CSS transition, with opposing easing (`ease-out` on sprite, `ease-in` on canvas) creating a dark dip at the midpoint. Fix: regenerate sprites with new lighting (`npm run sprites`), remove CSS transitions from both wrappers entirely (instant swap), and drive the swap solely from the 900ms timer so the sprite covers the full zoom animation. The sprite is **kept** for performance — cheap static PNG composite during zoom instead of a live WebGL layer. **Why shortening to 0.05 s wasn't enough**: even 50 ms of overlap is a double-exposure window; the easing asymmetry makes the midpoint visibly darker. **Why eliminating the sprite didn't work**: see "Direct WebGL render with no sprite" in "Attempted" below.
- **Model brightness gap** (fixed 2026-06-01): `ambientLight` raised to `0.7`, `hemisphereLight intensity` to `0.6`, `toneMappingExposure` to `1.8` in both `FocusedProduct3D.jsx` and `SpriteCaptureApp.jsx`. **Why it works**: these values empirically close the perceptual gap introduced by `ShelfProduct3D` using `Environment preset="sunset"` IBL — richer ambient fill than any direct-light combination alone. **Why Environment can't be copied**: all drei `Environment` presets trigger HLSL shader compilation via ANGLE on Windows/Chrome (X4008 error → GPU TDR context loss → blank canvas, even with `preserveDrawingBuffer`). Do not re-add any Environment preset to `FocusedProduct3D`.
- **Sprite → 3D position offset** (fixed 2026-06-01 as side effect): no longer observable — instant swap means any geometric offset between sprite and live canvas lasts exactly one frame (~16 ms), which is imperceptible.
- **Sprite swap fires too early (fixed 2026-06-01)**: `handleFaceOffset` was triggering `setSpriteVisible(false)` via double-rAF when `onCenterReady` fired. Because models are preloaded, `onCenterReady` fires ~10–20 ms after mount; double-rAF adds ~33 ms → swap at ~43 ms total. The live canvas showed for ~750 ms of the 800 ms zoom, eliminating the performance benefit entirely. Fix: `handleFaceOffset` is now a pure pass-through (`onFaceOffset?.(cx, cy)` only); the 900 ms fallback timer is the sole trigger for `setSpriteVisible(false)`.
- **Exit return scale (fixed, empirically verified at 0.70)**: `targetScale` tuned from 0.275 → 0.45 → 0.55 → 0.60 → 0.70 until the card visually matched the shelf item size at unmount. `0.275` was the geometric ratio `220/800` but the rendered 3D model fills more of its canvas than a flat CSS div. If future model or layout changes shift the apparent size, adjust `targetScale` in `handleBackToAisle`.

#### Attempted but did not work — do not retry

- **React Portal** (`createPortal(…, document.body)`) — removed the double-scaling for R3F but caused a **visual size mismatch** at crossfade time: sprite inside GSAP hierarchy appears 2.75× large; portal canvas at 1× scale. When sprite fades the model jumps dramatically smaller. Reverted.
- **`Environment preset="studio"` / any Environment preset** — all presets tested (`sunset`, `studio`) trigger GPU TDR context loss on Windows/Chrome (ANGLE DirectX HLSL compilation errors). `preserveDrawingBuffer` does NOT protect against context-loss recovery (the recovered buffer is blank). Do not re-add any Environment preset to `FocusedProduct3D`.
- **`handleFaceOffset` early-swap via double-rAF (reverted)**: wired `setSpriteVisible(false)` to fire via `requestAnimationFrame(() => requestAnimationFrame(() => ...))` inside `handleFaceOffset` so the swap was tied to model readiness rather than a fixed timer. Because models are preloaded, `onCenterReady` fires ~10–20 ms after mount and the double-rAF adds ~33 ms — swap happened at ~43 ms, well before the 800 ms zoom completes. Sprite was only visible for ~5% of the zoom, defeating the purpose. Reverted to 900 ms timer only.
- **Direct WebGL render with no sprite (2026-06-01, reverted for performance)** — eliminated the sprite entirely; `FocusedProductCard` on desktop rendered `FocusedProduct3D` at full opacity from mount with no crossfade or timer. Visually seamless because `preserveDrawingBuffer` keeps the first rendered frame alive. **Why reverted:** browser composites a live WebGL layer throughout the 0.8 s zoom animation instead of a cheap static PNG — heavier GPU work, potential frame drops on lower-end machines. The correct fix is to keep the sprite for the zoom and only fix the seam (see below). **Rollback:** if the sprite approach causes regressions, revert `FocusedProductCard`'s desktop state and return to:
  ```jsx
  // State — only this, no spriteVisible / webglMounted / swapTimer
  const [hasSpriteError, setHasSpriteError] = useState(false);

  // Desktop return
  return (
    <div style={{ position: 'relative', width: '800px', height: '1000px', overflow: 'visible' }}>
      <FocusedProduct3D product={product} rotationAngle={rotationAngle}
        immediate={immediate} onFaceOffset={onFaceOffset} />
    </div>
  );
  ```

#### Remaining known issues

---

##### Issue 6 — Exit flash: focused card fades out then shelf item flashes in

**Symptom:** when pressing "Back to Shelf", the focused card fades and scales back cleanly, then there is a brief flash/pop as the shelf item reappears. Multiple approaches tried; none have fully resolved it.

**File:** `portfolio/src/components/GroceryStore3D.jsx` — `handleBackToAisle` and `ShelfProductWrapper`

**Current code (as of 2026-06-01):**
```js
// handleBackToAisle — exit tweens
gsap.to(focusedItemRef.current, {
  x: targetX, y: targetY, scale: 0.70,
  duration: 0.8, ease: 'power2.inOut',
  onComplete: () => {
    if (el) gsap.set(el, { opacity: 1 }); // shelf item restored synchronously
    setSelectedItem(null);
    setViewState('aisle');
    setIsFlipped(false);
    setIsModalExiting(false);
  },
});
// Card fades to 0 in last 200ms
gsap.to(focusedItemRef.current, { opacity: 0, duration: 0.2, delay: 0.6, ease: 'power2.in' });

// ShelfProductWrapper useEffect
useEffect(() => {
  if (isSelected && (viewState === 'item-focused' || viewState === 'item-modal')) {
    const t = setTimeout(() => {
      gsap.to(wrapperRef.current, { opacity: 0, duration: 0.2 });
    }, 50);
    return () => clearTimeout(t);
  } else if (!isSelected) {
    gsap.set(wrapperRef.current, { opacity: 1 }); // fires after React paint
  }
}, [isSelected, viewState]);
```

**Attempted fixes — all failed:**

1. **Card opacity fade alone (no shelf coordination)** — card fades to `opacity: 0` by t=800 ms, then `ShelfProductWrapper`'s `gsap.set(opacity: 1)` fires after React commits. Creates a dark gap of ~1–2 frames where both elements are at opacity 0 before the shelf item appears.

2. **Simultaneous crossfade** — `gsap.to(card, { opacity: 0, delay: 0.6, duration: 0.2 })` + `gsap.to(shelfEl, { opacity: 1, delay: 0.6, duration: 0.2 })` run concurrently. **Why it failed:** the focused card is a `fixed inset-0` element at z-index 60 and the shelf item is at its natural shelf position at much lower z-index. During the 200 ms crossfade, both are semi-transparent at different positions, creating a ghost overlay artifact — the fading card renders on top of the shelf item making it look like a second superimposed image.

3. **`gsap.set(el, { opacity: 1 })` inside `onComplete`, before React setters** — shelf item set to opacity 1 synchronously in the same GSAP tick the card reaches opacity 0, before React processes state. **Why it still fails:** flash persists. Leading hypothesis: the `ShelfProduct3D` canvas inside the shelf item wrapper uses `frameloop="demand"` without `preserveDrawingBuffer: true`. When the wrapper goes from opacity 0 → 1, the WebGL draw buffer may have been cleared by the browser during the idle period — the canvas shows a blank frame for 1–2 renders before R3F draws a new frame.

**Fix applied (2026-06-01):**
- **`preserveDrawingBuffer: true` added to `ShelfProduct3D`'s Canvas** — retains the last rendered frame in the draw buffer while the wrapper is at opacity 0. When the wrapper becomes visible the browser shows the preserved frame immediately instead of a blank canvas.

**Remaining uninvestigated hypothesis:**
- **Outer container z-index compositing** — the focused card sits inside a `fixed inset-0` outer wrapper at z-index 60. Even when `focusedItemRef`'s opacity is 0, this outer layer is a compositing layer. When React unmounts it on the frame after `onComplete`, its removal could cause a compositing flash as the browser repaints the stacking context. Potential fix: delay `setSelectedItem(null)` etc. by one `requestAnimationFrame` so the browser paints the shelf item once before the overlay layer is removed.
---

##### Issue 7 — Shelf canvas does not re-render on opacity restore (RESOLVED)

**Status:** resolved — the "Planned fix" below shipped in commit `98732e7`
(rAF-deferred unmount in `handleBackToAisle`'s `onComplete` + per-item
`invalidate()` via `itemInvalidatesRef` right after the opacity restore).
Confirmed via `git log -S` during the 2026-07-11 review round; write-up kept
for context. If the exit flash reappears, re-test after the canvas has idled
several seconds (that's when the buffer is most likely to have been cleared).

**File:** `portfolio/src/components/GroceryStore3D.jsx` — `handleBackToAisle` `onComplete` (~line 442) and `ShelfProductWrapper` (~line 673).

**Symptom / hypothesis:** the shelf item's `ShelfProduct3D` Canvas runs `frameloop="demand"` ([`ShelfProduct3D.jsx:152`](portfolio/src/components/3D/ShelfProduct3D.jsx#L152)). A *demand* canvas renders **no new frame** on the opacity `0 → 1` flip unless something invalidates it — so whatever is in the draw buffer is what gets shown. `preserveDrawingBuffer: true` (Issue 6 fix) keeps that buffer alive, but if it was ever cleared during the idle focus period, the restored shelf item shows a blank/stale frame for 1–2 renders. This is the likely residual contributor to the Issue 6 exit flash that `preserveDrawingBuffer` alone did not fully close.

**Planned fix (not yet applied):**
1. Apply the "Next steps §3" rAF-deferred unmount so the browser paints the shelf item once before the z-60 overlay stacking context is removed.
2. **Additionally** force one render of the shelf canvas right after `gsap.set(el, { opacity: 1 })` — call the R3F `invalidate()` for that canvas (or briefly toggle `frameloop` to `'always'` for ~1 frame) so a fresh frame is guaranteed rather than relying on the preserved buffer.
3. Keep the synchronous `gsap.set(el, { opacity: 1 })` so the element is opaque **before** the deferred React unmount — do not move it inside the rAF (Issue 6 attempt #1 showed the dark-gap regression when the shelf restore lags the card fade).

**Verification:** test the "Back to Shelf" exit on a `frameloop="demand"` shelf canvas after the canvas has been idle (focus held open several seconds) — that idle window is when the buffer is most likely to have been cleared.

---

##### Issue 8 — 3D products lag the shelf during aisle switch (IN PROGRESS)

**Status:** open — root cause identified, no fix applied.

**Symptom:** switching aisles via `AisleSignNav` slides the shelves smoothly to the new aisle, but the **3D product models do not slide in locked to the shelves** — they trail/desync (and can appear to pop into place) during the swoop, so products and shelf are not in step.

**Files:**
- `portfolio/src/components/GroceryStore3D.jsx` — `handleAisleChange` (~line 292) and the world-strip render (~line 483).
- `portfolio/src/components/3D/AisleSharedCanvasPilot.jsx` — the shared canvas + drei `<View track>` positioning.

**Root cause — two different motion systems that aren't phase-locked:**
1. The shelves slide via a **GPU-composited CSS `transform` transition** on `.world-strip-shelf` ([`GroceryStore3D.jsx:507-513`](portfolio/src/components/GroceryStore3D.jsx#L507-L513)): `translateX(${-activeIdx * 100}vw)` with `transition: transform ${SWOOP_DURATION}s ${SWOOP_EASE}` (`SWOOP_DURATION = 0.38s`, expo-out). The browser interpolates this on the **compositor thread**.
2. The 3D products are **not in that transformed div**. They render into a single `fixed inset-0` shared canvas (`AisleSharedCanvasPilot`, `z-[4]`, `frameloop="always"`, [`AisleSharedCanvasPilot.jsx:138-140`](portfolio/src/components/3D/AisleSharedCanvasPilot.jsx#L138-L140)). Each model is positioned by a drei `<View track={trackRef}>` that reads its DOM wrapper's `getBoundingClientRect()` **once per R3F rAF frame** on the **main thread**.

The shelf's transform is interpolated by the compositor; the View's per-frame rect sampling runs on the main thread and is phase-shifted from the compositor's interpolation. So each model trails (or leads) its shelf slot by ~1 frame — very visible during the fast 0.38 s expo-out swoop, whose easing front-loads most of the travel into the first few frames.

**Compounding factors:**
- On aisle change, `handleAisleChange` clears `itemRefs.current = {}` and bumps `activeIdx` behind a double-`requestAnimationFrame` ([`GroceryStore3D.jsx:295-304`](portfolio/src/components/GroceryStore3D.jsx#L295-L304)). The new aisle's entries (re)mount into the shared canvas and reposition/`invalidate` *after* the CSS strip has already begun sliding, so models can appear late.
- `AisleSharedCanvasPilot` also gates first paint behind its own rAF (`canvasReady`, [`AisleSharedCanvasPilot.jsx:118-121`](portfolio/src/components/3D/AisleSharedCanvasPilot.jsx#L118-L121)).
- The background layer parallaxes at a different rate/duration (`0.65×`, `1.15×` duration, [`GroceryStore3D.jsx:490-491`](portfolio/src/components/GroceryStore3D.jsx#L490-L491)) — not the cause (products track the shelf wrapper, not the bg), but relevant when reasoning about what "in step" should mean.

**Possible directions (none tried yet):**
1. **Drive the strip slide with GSAP instead of a CSS `transition`.** Animate `.world-strip-shelf`'s transform via `gsap.to(...)` with an `onUpdate` that calls the canvas `invalidate()`. This puts the DOM transform update and the drei View rect sampling on the **same main-thread tick**, keeping shelf and products locked. Mirrors the existing `onUpdate → invalidate` pattern in `SharedPilotModel`.
2. **Translate the 3D layer in lockstep** — give the View positions the same `activeIdx` offset directly rather than relying on per-frame rect tracking during the transition.
3. Be careful not to regress hover (`SharedPilotModel` already tweens position/scale on hover via GSAP) — any strip-level tween must compose with, not fight, those per-model tweens.

**Verification:** switch between adjacent aisles and watch a product model against its shelf slot during the 0.38 s swoop — they should start, travel, and settle as one. Test fast repeated switches (nav is `disabled` unless `viewState === 'aisle'`, so mid-swoop clicks are already blocked).

---

##### Issue 5 — Entry/exit Y offset calibration (RESOLVED)

**Files:** `getItemStartPos` and `handleBackToAisle` in `portfolio/src/components/GroceryStore3D.jsx`.

The empirical offset is the named constant `SHELF_VISUAL_Y_OFFSET` (currently `50`) at the top of the file; both functions reference it, and since 2026-08 a product can override it per-item via `focusYOffset` in `aisles.js` (the hanging tote uses `0` — its top-anchored model is centred in its frame, so the bottom-anchor compensation would push the zoom/return target too low). Tune the constant for global drift, `focusYOffset` for one product.

### Next steps if exit flash persists

If the focused-product exit animation still shows a brief flash despite the `preserveDrawingBuffer` fix:

1. **Verify the fix is active:** Confirm `ShelfProduct3D.jsx` Canvas has `preserveDrawingBuffer: true` in its `gl` props.
2. **Test on target devices:** The issue may be device-specific (lower-end GPUs, mobile, specific browser versions).
3. **Implement the z-index compositing fix:** If the flash is confirmed, the remaining hypothesis is the fixed overlay layer being unmounted. Delay React state updates by one `requestAnimationFrame` in `handleBackToAisle`'s `onComplete`:
   ```js
   onComplete: () => {
     if (el) gsap.set(el, { opacity: 1 });
     requestAnimationFrame(() => {
       setSelectedItem(null);
       setViewState('aisle');
       setIsFlipped(false);
       setIsModalExiting(false);
     });
   },
   ```
   This lets the browser paint the shelf item once before the z-60 overlay stacking context is removed.
4. **Monitor performance:** The `preserveDrawingBuffer` fix retains WebGL buffers in memory; profile GPU memory usage on lower-end devices if this becomes a concern.

### Sprite-capture pipeline — active

Sprites are shown during the zoom animation on desktop for performance (cheap PNG composite instead of live WebGL layer). After any lighting change in `FocusedProduct3D.jsx`, **mirror the change identically** in `SpriteCaptureApp.jsx`, then regenerate all sprites:

```bash
# from portfolio/ — requires Vite dev server running on localhost:5173
npm run sprites
```

Do **not** touch the `useFrame`/`window.__captureReady` readiness signal or the URL-param parsing in `SpriteCaptureApp.jsx` — those are the Playwright capture harness mechanics.

Current sync constants (both files must match):
- Camera: `position: [0, 0, 5], fov: 50`
- Model scale: `product.modelScale * 0.5`
- `toneMappingExposure: 1.8`
- `ambientLight intensity={0.7}`, `hemisphereLight intensity={0.6}`
- All other lights (directionals, point) unchanged

### Handoff / history files at repo root

| File | Contents |
|------|----------|
| `HANDOFF.md` | React Portal fix spec — **already attempted, did not fully fix the issue**. History only. |
| `POSITIONING_ISSUE.md` | Earlier manual-coordinate approach (`x:-187, y:-330`). Superseded; kept for reference. |
| `SPRITE_3D_CROSSFADE_ISSUE.md` | Full history of all fixes applied to the crossfade pipeline — read before touching any focused-product or sprite code. |
| `CC_IMPROVEMENT.md` | Session notes (not canonical — this file was the source of truth). |

## Deployment note

If the site is served from a **subpath** on GitHub Pages (project pages), Vite may need a `base` option in `vite.config.js` and consistent asset paths. For a **user** `username.github.io` repo with the built site at repo root, default `/` base is typical—confirm the actual Pages configuration before changing `base`.
