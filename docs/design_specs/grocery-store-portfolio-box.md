# Design Spec — Grocery Store Portfolio (this site, project-8): the Store Tote

> **Style rule applied (owner, 2026-07-16/17):** per `_TEMPLATE.md` §3 this
> product wears the showcased project's own design language — and for THIS
> product that's the site itself. It is deliberately a **different item type**
> from everything else on the shelf: an "ETHAN'S GROCERY" canvas tote bag —
> official store merch. The meta-joke: every other item is a product *in*
> the store; this one is the store selling itself, and you can take it home.

## 1. Asset identity

- **Product id:** `project-8`
- **Product type:** **canvas tote bag** (store merchandise) — the only bag
  silhouette on a shelf of boxes, cartons, jars, and magazines. Standing
  upright, handles up.
- **What it represents:** the site itself — the 3D grocery-store portfolio
  you're currently standing inside ("you are here").

## 2. Deliverable

Two-stage, in this order:

1. **Front art PNG** (~820x1024, transparent background) — usable
   immediately as a shelf `previewImage`, and later as the tote's front
   texture. Design the art to the tote proportions in §4.
2. **Tote GLB** (see §9 Blender build notes) textured with the front art +
   back receipt art, exported to `portfolio/public/models/`
   (suggested name: `grocery_tote.glb`).

## 3. Brand voice — the site's own design system (authoritative)

- **Style:** the storefront hero look as *merch*: retro mid-century
  supermarket branding screen-printed on canvas. Flat color blocks, chunky
  Bungee lettering, subtle halftone/noise grain (~8% soft-light, mirroring
  `noise.png`), hard offset shadows `rgba(30,18,14,0.55)` in flat art.
- **Palette:** hero red `#C2352B` (the storefront's exact red — this
  product alone uses it as dominant; other products use accent `#F0544F`),
  cream `#FFF5E0` canvas, ink `#2B1B17` line work, teal `#1FA9A4` +
  mustard `#F4C542` only as awning-stripe/badge accents.
- **Typography:** Bungee wordmark; Work Sans micro copy.
- **Motifs from the actual site:** striped storefront awning
  (`StorefrontHero.jsx`), double doors, aisle numbers 01–04,
  "NET WEIGHT: 1 DEV".

## 4. Front face layout (printed on the canvas)

- **Canvas body:** cream `#FFF5E0`, visible fabric weave only as the
  faintest texture (cartoon, not photoreal).
- **Straps as design frame:** two red webbing straps run vertically down
  the outside of the front face and arc over as handles — the printed area
  sits between them, so the straps literally frame the art.
- **Awning band (top of print area):** red/cream striped awning strip.
- **Wordmark:** "ETHAN'S / GROCERY" stacked in Bungee, hero red, with
  "PORTFOLIO" in a small ink banner beneath — supermarket logo, not a
  product name.
- **Hero visual:** small flat illustration of the storefront facade
  (doors + windows, teal/mustard accents).
- **Tagline:** "You are here." under the storefront.
- **Badge:** round mustard price-sticker, "NOW IN 3D!" (true: React Three
  Fiber shelf scene).
- **Footer micro:** "AISLES 01–04 · FEATURED / EXPERIENCE / INGREDIENTS /
  CHECKOUT".

## 5. Back face layout

A store receipt printed on the canvas (ties to the CHECKOUT aisle motif):

| Line | Value |
|------|-------|
| Serving | 1 storefront + 4 aisles |
| Framework | React 19 + Vite |
| 3D engine | Three.js + React Three Fiber |
| Motion | GSAP (storefront, camera, transitions) |
| Styling | Tailwind CSS v4 |
| Capture pipeline | Playwright (product sprite capture) |
| Hosting | GitHub Pages |
| Status | Live |

Story paragraph: built to hold Ethan's actual project history behind a
grocery-store metaphor — device-capability detection routes lower-end
hardware to a 2D fallback so the 3D shelf stays fast where it can run.

## 6. Copy table

| Slot | Text |
|------|------|
| Wordmark | ETHAN'S GROCERY |
| Banner | PORTFOLIO |
| Sub-line | This Very Site |
| Tagline | You are here. |
| Badge | NOW IN 3D! |
| Footer | AISLES 01–04 · FEATURED / EXPERIENCE / INGREDIENTS / CHECKOUT |
| Micro | NET WEIGHT: 1 DEV · v2026 |

## 7. Colors

Cream canvas dominant; hero red `#C2352B` for straps + wordmark (unique on
the shelf); ink `#2B1B17` outlines; teal/mustard as tiny accents. When the
art ships, consider flipping `project-8`'s `color` in `aisles.js` from
`#F0544F` to `#C2352B` so the modal pill matches the tote.

## 8. Reference

- Storefront ground truth: `portfolio/src/assets/Storefront.svg` +
  `StorefrontHero.jsx`; tokens/motion in `docs/portfolio_design_spec.md`.
- Shelf integration paths: `previewImage` (+ `previewScale`/`previewOffsetY`)
  for stage 1; `modelPath` for stage 2.

## 9. Blender build notes (for the GLB stage)

Written so this section can be pasted into a Blender-help conversation as
the working brief.

- **Reference scale:** import `portfolio/public/models/ethan_cereal_box.glb`
  into the scene and build the tote beside it — body slightly wider and a
  little shorter than the cereal box, about half the front-to-back depth,
  handles adding ~30% extra height above the rim. Front faces the same
  direction as the box's label so `modelRotation: [0, 180, 0]` carries over.
- **Body:** cube → delete top face → clean rim (no crumple — canvas, not
  kraft); slight inward slouch of the rim (proportional-edit the top loop);
  boxy flat bottom; Solidify (thin) for fabric thickness; light Bevel.
- **Straps/handles:** each strap is ONE flat ribbon: runs down the outside
  front face (this framed strip is part of the print design), under-implied
  at the base, and arcs over the top as the handle. Model with a Bézier
  curve + flat-rectangle bevel profile, convert to mesh; Mirror modifier
  for the second strap; duplicate pair for the back. Make straps 2–3×
  chunkier than realistic — thin geometry aliases at the 220px shelf size.
  Pose handles standing up (stronger silhouette).
- **Outline:** inverted hull for the cartoon ink line — duplicate/second
  Solidify, flipped normals, ~2% offset, flat `#2B1B17` material, backface
  culling on. Keep the hull off the straps if it muddies them; a darker
  strap edge tone can stand in.
- **Materials:** lit-matte only — Principled BSDF, Roughness 0.8–0.9,
  Metallic 0, **no emission / transmission / Environment-dependent
  effects** (renderer constraint: the site's WebGL path forbids drei
  Environment presets and transmission-style materials).
- **UVs:** seams at the four corners; front print area gets the dominant
  UV island; separate materials fine (front art / back receipt / plain
  canvas / strap red).
- **Origin:** bottom-center of the bag (shelf code sits models on their
  bounding-box bottom).
- **Export:** glTF 2.0 `.glb`, Selected Objects, Apply Modifiers, +Y up,
  textures embedded, **no Draco compression** (loader has no decoder).
- **Integration checklist:** update `modelPath` on `project-8` in
  `aisles.js` (start from `modelScale: 0.06` and tune — handle height
  changes bounding-box normalization, so the body may need a nudge up);
  re-capture sprites (`npm run sprites` from `portfolio/`, dev
  server running); run `/verify-shelf` on the featured aisle incl. a
  `--click` modal check.
