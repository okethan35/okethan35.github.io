# Spice Rack (Ingredients aisle) — implementation handoff

This document briefs you on a new feature for the grocery-store portfolio: the
**Ingredients aisle as an interactive spice rack**. It is meant to be read
alongside `aisles.spicerack.sketch.js` (a data-shape sketch, NOT final code —
reconcile its field names with what `GroceryStore3D.jsx` actually reads).

Read `project notes` and `EXPERIENCE_SPEC.md` first for project conventions. The
hard constraints below (especially WebGL/ANGLE) come from painful prior
debugging documented there — do not relitigate them.

---

## 1. The concept in one paragraph

The Ingredients aisle contains ONE focusable product: a spice rack. Clicking it
zooms in using the existing focus flow. Once zoomed in, the rack holds a set of
tall, skinny cylindrical glass spice jars — one per technology in Ethan's stack.
Hovering a jar raises it slightly and shows a small DOM modal with the
technology's name. Clicking a jar opens an **in-experience detail panel** (where
he used it, proficiency, a link to the tech's site). Clicking NEVER navigates
away from the site — the external URL is rendered as a link inside the panel.

This mirrors a real spice rack: many near-identical jars, distinguished at a
glance by the color of their contents and a small front label.

---

## 2. The 3D asset (built in Blender, exported as GLB)

A single jar model is the template for ALL jars — geometry is shared; only the
label texture and the contents color change per technology.

The GLB (`/public/models/spice_jar.glb`) contains FIVE named meshes. **These
names are the runtime contract** — the code finds parts by name:

- `Glass`    — the transparent jar body (tall, skinny cylinder)
- `Contents` — a smaller inner cylinder; its color is set per-jar at runtime
- `Lid`      — a short matte-black lid on top
- `LidTop`   — a flat disc on the lid carrying a circular logo image (512x512)
- `Label`    — a flat plane on the front face carrying the label PNG (512x768)

The rack itself is a separate model (`/public/models/spice_rack.glb`).

### Texture sizes (already decided)
- Front label: 512x768 PNG (portrait). Watch for non-power-of-two shimmer when
  the jar is small; if it crawls, the labels get re-exported at 512x1024.
- Lid-top circular logo: 512x512 PNG with transparent corners (alpha matters).
- Glass + Contents: NO texture — driven by material + per-jar color.

---

## 3. Hard constraints (from project notes — do not violate)

- **No drei `Environment` presets anywhere.** All presets trigger ANGLE/DirectX
  HLSL shader compilation (X4008) -> GPU context loss -> blank canvas on the
  target Windows/Chrome machine. Lighting is direct + ambient + hemisphere only.
- **Glass must NOT use `MeshPhysicalMaterial` transmission** on the shelf. It is
  heavy and shader-risky on the same ANGLE path. Use a cheap transparent
  standard material (`MeshStandardMaterial`, `transparent: true`, low opacity).
  A fancier glass shader may ONLY be considered for the focused zoom, and only
  if tested — default to the cheap material.
- **Shelf canvases use `frameloop="demand"` + `preserveDrawingBuffer: true`.**
- **Many jars must share ONE canvas**, not one canvas each. Browsers cap WebGL
  contexts (~8-16); a dozen per-jar canvases will fail. This is exactly what the
  existing `AisleSharedCanvasPilot.jsx` / `VITE_SHARED_CANVAS_STAGE` experiment
  was built for. Render the rack + all jars in a single canvas and do
  hover/raise/highlight as per-mesh interactions inside that scene.

---

## 4. Data shape (see aisles.spicerack.sketch.js)

Content lives in `src/data/aisles.js` (the single source of truth per project
convention — do NOT hardcode products in the component).

The Ingredients aisle has one product (`kind: 'spice-rack'`) carrying:

- Standard product fields: `id, title, subtitle, color, description,
  shelfPosition, modelPath, modelScale, modelRotation, useModal`.
- `jarAssets` — shared across all jars: `jarModel` (GLB path), `lidTexture` /
  lid color, and a `glass` material spec (cheap transparent standard material).
- `interaction` — tuning block:
  - `sharedCanvas: true`
  - `hoverRaiseY` (world units, ~0.12 — TUNE to the actual model scale)
  - `hoverRaiseDuration` (~0.35s)
  - `hoverScale` (~1.04)
  - `dimOthers` (opacity of non-hovered jars, ~0.6)
  - `openPanelOnClick: true`
  - `externalNavOnClick: false`  <-- never leave the site
- `spices[]` — one entry per technology, built by a `makeSpice` factory. Per-jar
  fields:
  - `id`, `name` (hover modal + panel title)
  - `contentsColor` (hex; tints the `Contents` mesh — this is the at-a-glance
    identity, like real spice colors. Seed from the tech's brand color.)
  - `level` (1-5 "potency"; drives a label graphic and/or panel display)
  - `years`, `blurb`, `usedIn[]` (panel content)
  - `url` (official site; rendered as a link INSIDE the panel via
    `<a target="_blank" rel="noopener noreferrer">`. NOT auto-navigation.)
  - `rackSlot {row, col}` (position within the rack)
  - `labelTexture` (path to the 512x768 front-label PNG)

### The actual technology list (confirmed from Ethan's resume)

Languages: Python, JavaScript, TypeScript, C++, HTML/CSS
Frontend: React.js, Vite
Backend/data: Node.js, Express, MySQL, MongoDB, PostgreSQL
Cloud/tools: Google Cloud Platform, Firebase, Git
AI/ML (from projects): scikit-learn, SHAP, Fetch.ai uAgents

Also used but recommended for PROJECT detail panels, not jars: Spotify API,
OpenWeatherMap, Mapbox (all project-bound). Three.js/R3F and GSAP are also fair
game as jars since they power this very portfolio. Note: both MySQL and
PostgreSQL exist — consider one "SQL" jar vs two. The sketch only includes a few
example jars (React, Node, GSAP, Three.js) to show the pattern — replace with
the real list above.

---

## 5. Runtime behavior to implement

### Loading the jar
- Load `jarModel` once via `useGLTF`; reuse its geometry for every jar instance
  (clone per slot, or instance). Preload via the existing `modelPreload.js`.
- For each jar, traverse the cloned scene and, by mesh name:
  - `Contents` -> set material color to that jar's `contentsColor`.
  - `Glass`    -> apply the cheap transparent standard material from
    `jarAssets.glass` (override whatever came from Blender).
  - `Lid`      -> matte near-black (`#1A1A1A`), high roughness.
  - `Label`    -> set its material `map` to that jar's `labelTexture`.
  - `LidTop`   -> set its material `map` to the shared circular logo (with
    `transparent: true` so the corners cut out).

### Hover
- On `onPointerOver` of a jar's meshes, GSAP-tween that jar's group
  `position.y` up by `hoverRaiseY` over `hoverRaiseDuration` with `power2.out`,
  optional `hoverScale` bump, and dim other jars to `dimOthers`.
- On `onPointerOut`, tween back down. Because R3F pointer-out can miss on fast
  moves, prefer resetting ALL jars to base height when a new jar is hovered
  rather than relying solely on out events.
- Track the hovered jar id in React state and render a small DOM modal (normal
  absolutely-positioned div over the canvas) showing `name`. Do NOT use drei
  `Html` per jar — track one hovered id and render one DOM label. Style with the
  project's Bungee (display) / Work Sans (body) fonts and aisle accent.

### Click
- Open an in-experience detail panel (DOM overlay, consistent with the project's
  focus/modal styling). Panel shows: `name`, `type` word (LANGUAGE / FRAMEWORK /
  RUNTIME / DATABASE / PLATFORM / TOOL / LIBRARY), `blurb`, `usedIn`, `level`,
  and the `url` as a link (`target="_blank" rel="noopener noreferrer"`).
- Respect `externalNavOnClick: false`: the click opens the panel, it does NOT
  navigate. The link is a secondary action inside the panel.

### Visual intent
- Tall skinny glass jars with matte black lids, lined up like a spice rack.
- The rack reads as a row of distinct colors (the `contentsColor` of each jar),
  matching the spice-rack reference aesthetic.
- Labels are minimal: eyebrow line (consistent across jars), big tech name
  (Bungee), a type word, a small footer code, optional potency dots. All richer
  content lives in the click-through panel, not on the label.
- Motion is weighty/deliberate per the project's animation philosophy (GSAP,
  `power2.out` / `expo.out`), not springy.

---

## 6. Suggested first step

Wire up ONE jar end to end before authoring all labels/colors:
1. Add the `ingredients` aisle + one `spice-rack` product + a few `spices` to
   `src/data/aisles.js` using the sketch's shape (reconcile field names).
2. Load `spice_jar.glb`, apply `contentsColor` to `Contents` and `labelTexture`
   to `Label` for one jar, with the cheap glass material override.
3. Get hover-raise + DOM name modal working for that one jar in a shared canvas.
4. Get click -> detail panel working, no external nav.
5. Verify on the shelf AND in focused zoom: label crispness, no NPOT shimmer, no
   WebGL context loss. THEN scale to the full jar list.

Flag immediately if the shared-canvas path or any glass material causes context
loss on the target machine — fall back to the cheaper option rather than
re-adding Environment or transmission.
