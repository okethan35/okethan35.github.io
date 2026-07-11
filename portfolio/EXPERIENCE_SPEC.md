# Ethan Tran Portfolio

## Design System & Experience Specification

**Version 2.0** · Last updated 2026-06-23

> **What changed from v1.0:** v1.0 described the *aspirational vision* — a 2D CSS grocery shelf with flap-opening cardboard packages. The shipped build went a different (more ambitious) direction: a **full React Three Fiber 3D grocery store** entered through an SVG storefront, with GLB product models, a hanging aisle-sign navigation, world-strip aisle panning, and a sprite-accelerated zoom-to-focus interaction. This document keeps the original creative intent but reconciles every section with **what is actually implemented today**.
>
> Sections are tagged:
> - **[BUILT]** — implemented and live in code.
> - **[PARTIAL]** — implemented but currently using placeholder/demo content or only partially realized.
> - **[VISION]** — still aspirational; not yet built. Kept as creative north star.

> **Relationship to other docs:** The canonical, AI-parseable token/motion spec is [portfolio_design_spec.md](portfolio_design_spec.md). This file is the narrative experience brief. Where the two disagree on hard numbers, `portfolio_design_spec.md` wins for tokens/timings; this file wins for the *story and intent*.

---

# 1. Core Concept **[BUILT]**

## Elevator Pitch

A retro grocery store where every item is a productized piece of Ethan's career.

Visitors don't read a résumé — they **walk into a storefront, step inside, and browse a supermarket aisle** stocked with "Ethan Tran" products. Each package represents a different aspect of him: projects, skills, technologies, and contact. The visual language blends mid-century cereal-box packaging, grocery shelf merchandising, pop-art illustration, and tactile paper-print texture.

The interaction should feel playful, tactile, premium, and highly animated.

## What actually ships today

- An **SVG storefront hero** with GSAP-animated sliding doors that the visitor "enters."
- A **real-time 3D grocery store** (React Three Fiber) rendered after entry.
- **Aisles** selected from a hanging ceiling sign; the whole room pans sideways between them.
- **3D product models** sitting on shelf planks; clicking one zooms it to a focused detail view.
- **Graceful degradation** for devices that can't handle WebGL, with an opt-in "view anyway."

---

# 2. Inspiration & Creative DNA **[BUILT — intent preserved]**

> The one-line description that best captures the whole project:
>
> **"What if Little Fat Boy were an interactive grocery-store portfolio built with React, GSAP, SVG illustration, and collectible product packaging?"**

The references below converged over the course of the project into a single idea: **a highly personal food-brand universe where Ethan *is* the brand.** This is a meaningfully different concept from "retro cereal boxes" — the grocery shelf is the stage, the packaging is the interface, and food is the metaphor.

## 2.1 Primary creative inspiration — Frankie Gaw / Little Fat Boy

Site: **[littlefatboy.com](https://littlefatboy.com)** — the single most important influence on the portfolio's *personality*.

The draw was never just the food or the visuals — it was the **combination**: personal storytelling, illustration, food culture, playfulness, a strong visual identity, and a deeply personal presentation. **The site feels like a person, not a product.** That distinction is the north star.

**What to borrow:**

- **Personal brand through food.** Little Fat Boy refuses to separate creator, culture, personality, and work — everything is intertwined. This directly drives the renaming of portfolio sections into food language: *Projects → Featured Flavors*, *Skills → Ingredients*, *Experience → Origin*.
- **Illustration-heavy design.** Hand-crafted illustrations, characters, food iconography, playful visual metaphors — the source for packaging illustrations, mascot concepts, and product branding.
- **Cultural warmth.** Welcoming, human, personal — *not* corporate, startup-y, or "portfolio-y." This is a primary design goal.

**The central thesis — food as storytelling:** Food isn't decoration layered on top. **Food packaging *is* the navigation system, *is* the information architecture, *is* the storytelling mechanism.**

**The site feels like a place.** Visiting Little Fat Boy feels like entering a kitchen / a recipe collection / someone's world. This portfolio should likewise feel like *entering a grocery aisle, exploring products, discovering stories* — rather than navigating pages.

**Illustration style to match:** simplified shapes, expressive characters, food mascots, bold outlines, limited palettes. Search alignment: *editorial food illustration · Asian food illustration · cookbook illustration · contemporary food branding*.

## 2.2 Secondary — modern boutique food brands

The packaging aesthetic is actually closer to **modern boutique food packaging than to literal 1950s grocery packaging**: artisanal cereal brands, specialty coffee roasters, boutique spice companies, premium pantry goods. Common traits: strong illustration, personality-driven branding, storytelling on the package, a handcrafted feel.

## 2.3 Inspiration board — six buckets

A consolidated board for anyone designing assets:

| Bucket | References |
|---|---|
| **Packaging** | Vintage cereal boxes · coffee bags · spice jars · recipe cards |
| **Environment** | Grocery shelves · Trader Joe's aisles · store signage |
| **Graphic style** | Mid-century advertising · pop art · vintage food branding |
| **Texture** | Paper grain · print imperfections · wallpaper patterns |
| **Motion** | GSAP showcase sites · product commercials · physical packaging reveals |
| **Experience design** | Shopping · collecting · unboxing · browsing an aisle |

## 2.4 Visual style references

- **Mid-century cereal-box packaging** (core): large bold product names, flat illustrations, bright-but-muted colors, playful mascots, strong hierarchy, marketing copy everywhere, packaging-first design. *Search: "1950s cereal box design", "vintage Kellogg's packaging", "retro breakfast cereal advertising".*
- **Retro grocery store aisles** (the navigation framework): horizontal product arrangement, shelf labels, merchandise organization, browsing behavior. *Search: "Trader Joe's cereal aisle", "premium grocery merchandising".*
- **Pop art packaging** (explicitly called out as "pop-art inspired"): high contrast, thick outlines, flat shapes, graphic compositions, advertisement-like visuals. *Search: "Roy Lichtenstein commercial art", "vintage pop art packaging".*

Cereal-box elements borrowed directly: giant typography → product titles · character illustrations → project mascots · nutrition labels → developer stats · product claims → portfolio descriptions · back-of-box content → about/back panel.

## 2.5 Physical product → content mapping

The actual portfolio items were brainstormed as real package types:

| Package type | Represents | Why |
|---|---|---|
| **Cereal box** | Projects | Hero products — largest footprint, strongest branding, most visual interest |
| **Coffee bag** | Education / Experience | Premium, story-driven; supports origin stories and detailed background |
| **Spice jar** | Technology stack | Technologies *as ingredients* (React, Node, Firebase, Blender, GSAP) |
| **Recipe card** | About / Resume / Contact | Fits the cooking theme while carrying information |

## 2.6 Interaction, motion & texture references

- **Opening food packaging.** The original concept wasn't a shelf at all — a package physically *opens* and information emerges **from inside the product itself**, not from a modal or card expansion. *(See §6 for how this was ultimately realized as a zoom-to-focus on the 3D model — the "emergence from the product" intent survives even though the mechanism changed.)*
- **Premium product commercials** (the animation direction): slow, deliberate motion; weight; presence; product focus; dramatic reveals. *Search: "Apple product commercial motion", "luxury packaging reveal".*
- **Printed packaging texture:** imperfect printing, paper grain, ink texture, slight wear. *Search: "vintage print texture", "packaging print imperfections".*
- **Wallpaper pattern systems:** repeating symbols clipped inside a rectangle, used on package interiors, store walls, and backgrounds. *Search: "mid century repeating pattern", "atomic age pattern".*
- **GSAP showcase / Awwwards sites:** cinematic transitions, sequenced animation, scroll-independent immersive experiences — explicitly steering *away* from typical React/SaaS/dashboard portfolios.

## 2.7 Environmental influences

- **Toy store / collectible displays** — products displayed as collectibles, individual spotlighting, product-as-object philosophy.
- **Museum exhibition design** — focus mode / product zoom resembles approaching and isolating a featured exhibit. *Search: "museum object spotlight".*

## 2.8 Explicitly rejected — do NOT look like

These exclusions are as load-bearing as the inspirations:

❌ Modern SaaS dashboards · ❌ Glassmorphism · ❌ Generic React portfolios · ❌ Minimal monochrome developer portfolios · ❌ Material Design apps · ❌ Dribbble-style landing pages · ❌ Corporate tech websites · ❌ Startup hero sections.

---

# 3. Information Architecture **[PARTIAL]**

> **Major change from v1.0.** The shelf is organized into **four aisles**, selected from a ceiling nav sign. The v1.0 group names (Featured Flavors / Origin / Ingredients & Nutrition / Story & Where To Buy) were renamed and simplified. **Content is the authoritative source of truth in `portfolio/src/data/aisles.js`** — edit that file, not the component, to change products.

## Current aisle structure (as built)

| # | Aisle (`label`) | Accent color | Represents | Status |
|---|---|---|---|---|
| 01 | **FEATURED** | `#F0544F` (red) | Flagship projects | [PARTIAL] — 6 demo products, placeholder copy |
| 02 | **SKILLS** | `#1FA9A4` (teal) | Languages & frameworks | [PARTIAL] — 2 demo products |
| 03 | **INGREDIENTS** | `#F4C542` (yellow) | Technical skill breakdown | [PARTIAL] — 1 demo product |
| 04 | **CONTACT** | `#2F6FED` (blue) | Get in touch | [PARTIAL] — 1 demo product |

Each product entry carries: `id`, `title`, `subtitle`, `color`, `description`, `tech[]`, `shelfPosition {row, col}`, and optional 3D fields `modelPath`, `modelScale`, `modelRotation`, plus `useModal` (enables the flip-to-back-panel detail view).

## Vision target for content **[VISION]**

The v1.0 narrative is still the goal for *what the products should say* once real content replaces the demo stubs:

- **Featured** → real projects: overview, technologies, screenshots, GitHub, demo, development story. Package type: premium cereal box. The flagship project uses the dramatic open (`useModal: true`).
- **Origin / Experience** → Full Stack Engineering Intern @ Flute; UCLA 2026. *(Not yet a distinct aisle — fold into Featured or add a 5th aisle.)* Package type: coffee bag / specialty ingredient.
- **Ingredients & Nutrition** → technology "spice jars" (React, Node, Express, MongoDB, Firebase, GSAP, Blender, Three.js) with icon, experience level, usage examples.
- **Story & Where To Buy** → About (recipe-card box), Resume (mail-order package), Contact (store flyer).

> **Reconciliation note:** v1.0 listed Resume and a separate Education/Experience group. Neither exists as a product yet. When adding them, create entries in `aisles.js` rather than new components.

---

# 4. Entry & Shelf Structure **[BUILT]**

> **Major change from v1.0.** v1.0 imagined a single vertical CSS shelf with a glimpse of the shelves above and below. The build instead uses a **3D room** with a **single illustrated shelf cabinet of three planks**, navigated **horizontally** between aisles. There is no vertical above/below peek; instead the whole scene pans sideways on aisle change.

## 4.1 Storefront hero (entry gate)
- `StorefrontHero.jsx` renders an SVG storefront with required GSAP IDs `#DoorsLeft`, `#DoorsRight`, `#WallLeft`, `#WallRight`.
- On click/enter: doors slide, walls fade, a **cream (`#FFF5E0`) overlay** rises to full opacity (~2.8s, matched to a zoom) and the DOM swaps **under** the opaque overlay so there's no double exposure. The shelf settles in blurred→sharp (`expo.out`).
- An initial **"Stocking Shelves" loading screen** preloads GLB model assets before the storefront is interactive; an optional **pre-animation loading gate** runs on slow networks / first visit.

## 4.2 Shelf cabinet
- One illustrated cabinet (`ShelfBackground.jsx`) with **three planks** (`PLANK_PCT = 66.6% / 33.3% / 0%`).
- Products are absolutely positioned by `shelfPosition {row, col}` and computed to sit flush on the plank in pixels via `ResizeObserver`.
- A fixed top light strip never parallaxes with the world pan.
- Models sit slightly below the wrapper's geometric center; the empirical correction is the named constant `SHELF_VISUAL_Y_OFFSET = 80`.

## 4.3 Aisle navigation **[BUILT]**
- `AisleSignNav` — a **grocery aisle sign hanging from the ceiling** on two rods. It never moves.
- Each nav item shows the aisle number, label, and an arrow, tinted with the aisle's accent color.
- Selecting an aisle triggers a **world-strip pan**: the whole scene swoops sideways with a brief cream flash. Easing `cubic-bezier(0.16, 1, 0.3, 1)` (expo-out), duration ~0.38s.

---

# 5. Product Design **[PARTIAL]**

## Closed state (on shelf) **[BUILT]**
- Each product is a **3D GLB model** rendered via `ShelfProduct3D.jsx` (e.g. `ethan_cereal_box.glb`, `sample.glb`).
- Canvas runs `frameloop="demand"` with `preserveDrawingBuffer: true` so the last frame survives while a wrapper is hidden (prevents blank-canvas flash on return).
- Models carry a subtle resting rotation; hover/scale feedback is driven through the shelf wrapper.

## Front & back panels **[PARTIAL / VISION]**
- The v1.0 front-panel marketing copy ("Now With 100% More Full Stack Engineering," "Packed With React & Node," "Freshly Built At UCLA") is the **target voice** — currently the product `title`/`subtitle`/`description` fields hold placeholder copy.
- **Back panel** (bio, fun facts, nutrition-label parody — Creativity 95%, Debugging 88%, Caffeine 72%, Late-Night Coding 100%) is realized as the **flip side of the focused modal** for products with `useModal: true`. Real copy still TODO.

> **No generic cards, no glassmorphism, no SaaS-dashboard aesthetic.** Still binding.

---

# 6. Focus Interaction (the key moment) **[BUILT]**

> **Major change from v1.0.** v1.0 specified a literal cardboard **flap-unfolding** open in 5 timed stages (~2s total). The shipped interaction is a **zoom-to-focus on the 3D model** with a performance-driven sprite handoff. The *feeling* (dramatic, weighty, ~sub-2s) is preserved; the *mechanism* is different.

## How it works today
1. **Click** a shelf product. The shelf item's wrapper fades out (~50ms delay, 0.2s).
2. A **pre-captured PNG sprite** of the focused product (`FocusedProductSprite.jsx`) covers the full ~0.8s zoom animation — a cheap static composite instead of compositing a live WebGL layer during motion.
3. At ~900ms a single fallback timer swaps the sprite out for the **live `FocusedProduct3D.jsx`** canvas. Because lighting/brightness are matched between sprite and live render, the swap is seamless (instant swap, no crossfade overlap → no dark dip).
4. For `useModal` products, the focused card can **flip** to reveal the back-panel detail view.

## Exit
- "Back to Shelf" tweens the focused card back toward the shelf position (`scale: 0.70`, `power2.inOut`, 0.8s), fades it out in the last 200ms, then restores the shelf item's opacity synchronously. (Exit-flash polish is tracked in `project notes`.)

## Why sprites exist
Live WebGL compositing throughout the zoom is GPU-heavy and risks frame drops on lower-end machines. The sprite is a static PNG stand-in for the animated portion only. Sprites are generated by a Playwright capture harness (`SpriteCaptureApp.jsx`, `npm run sprites`) and **must be re-captured whenever `FocusedProduct3D` lighting changes** — the two files keep identical camera/light/tone-mapping constants.

---

# 7. Animation Philosophy **[BUILT]**

GSAP everywhere, for complex sequencing, precise timeline control, and reliable state transitions.

Motion should feel **weighty, physical, intentional** — like a premium product commercial. Avoid springy mobile-app bounce, bouncy UI kits, Material Design feel.

**Easing vocabulary:** `power1.out` / `power1.inOut` / `power2.in` / `power2.inOut`, premium `expo.out`, and the swoop `cubic-bezier(0.16, 1, 0.3, 1)`.

**Reference durations (s):** hover ~0.4 · storefront doors ~2.2 · enter zoom / overlay-to-cream ~2.8 · shelf settle ~0.7 · overlay reveal ~0.8 · aisle world-strip pan ~0.38 · focus zoom ~0.8.

**GSAP + React discipline:** use `useLayoutEffect(..., [])` for setup and refs for timeline callbacks; never re-run GSAP setup mid-animation due to changing callback identity.

---

# 8. Lighting & Shadows **[BUILT]**

> **Change from v1.0.** Lighting moved from a CSS shadow concern to a **WebGL lighting** concern, with a hard constraint discovered on Windows/Chrome.

- **Do NOT use any drei `Environment` preset** (`sunset`, `studio`, …). All presets trigger ANGLE/DirectX HLSL shader compilation (X4008) → GPU context loss → blank canvas. This is a permanent constraint, not a preference.
- Brightness is matched between the focused render and its sprite with **direct + ambient + hemisphere fill**. Current synced constants (must match in `FocusedProduct3D.jsx` and `SpriteCaptureApp.jsx`):
  - Camera `position [0,0,5]`, `fov 50`
  - Model scale `product.modelScale * 0.5`
  - `toneMappingExposure: 1.8`
  - `ambientLight intensity 0.7`, `hemisphereLight intensity 0.6`
- Shelf products keep a **grounded** feel (no floating); contact shadow + plank seating via `SHELF_VISUAL_Y_OFFSET`.

> The v1.0 intent — shadows attached to the object, scaling on hover, never floating — still holds visually; it's now achieved through 3D lighting + shelf seating rather than layered CSS shadow divs.

---

# 9. Texture System **[BUILT]**

- **Global noise/grain:** `FigmaNoiseOverlay`, applied **once** at the `App` level (`pointer-events: none`, ~0.06–0.10 opacity, `mix-blend-mode: soft-light`) so grain never doubles.
- **Packaging / wall texture:** illustrated room background (`ShelfBackground`) carries the printed-paper, wallpaper-pattern feel.
- Keep paper grain subtle — printed packaging, not a filter.

---

# 10. Color Philosophy **[BUILT]**

Printed, muted, vintage, warm — not a modern startup palette.

| Role | Hex | Notes |
|---|---|---|
| Hero background | `#C2352B` | Storefront red |
| Cream / paper | `#FFF5E0` | Overlay flash, packaging paper |
| Accent red | `#F0544F` | Featured aisle, pills, labels |
| Teal | `#1FA9A4` | Skills aisle |
| Mustard yellow | `#F4C542` | Ingredients aisle |
| Blue | `#2F6FED` | Contact aisle |
| Text ink | `#2B1B17` | Primary text / outlines |
| Secondary text | `#3B3734` | Body |
| Shadow block | `rgba(30,18,14,0.55)` / `0.80` | Hard retro offset shadows |

Retro **hard-offset** shadows (e.g. 12–14px offset, brown ink fill), not soft realism.

---

# 11. Typography **[BUILT]**

- **Display:** **Bungee** — shelf labels, packaging headers, aisle signage (`var(--font-display)`).
- **Body:** **Work Sans** (300/400/600) (`var(--font-body)`). *(The canonical token spec names Inter; the live `index.html` loads Work Sans — Work Sans is what ships. Update both if you switch.)*
- Scale: H1 ~32–40px, H2 ~24–28px, body 16–18px, micro-caps 11–12px for aisle/eyebrow labels.

Bold, friendly, slightly imperfect. Avoid futuristic fonts, thin sans-serif, tech-startup type.

---

# 12. 3D & Performance Strategy **[BUILT]**

> **Major change from v1.0.** v1.0 said "most shelf elements should be CSS/SVG; reserve 3D for hero interactions." The build is **3D-first**: shelf products are live GLB models, with CSS/SVG used for the room, shelf cabinet, and nav chrome. Performance is managed through device gating, preloading, and the sprite pipeline rather than by avoiding 3D.

- **Device detection** (`deviceDetection.js`): probes WebGL + GPU. Unsupported devices (mobile/tablet, or desktops on a software renderer) get the `UnsupportedDevicePanel` with guidance (enable GPU acceleration, update drivers, avoid RDP) plus a **"View 3D anyway"** opt-in (`forced3D.js`).
- **Preloading** (`modelPreload.js`): GLB assets warm `useGLTF` cache before the storefront is interactive; the shelf is pre-mounted hidden so the WebGL context + textures are ready on click.
- **Shared-canvas staging** (`AisleSharedCanvasPilot.jsx`, env `VITE_SHARED_CANVAS_STAGE`): experimental path to render multiple products in one canvas; staged `off | pilot | featured | all`.
- **Sprite pipeline**: static PNG composites cover the zoom animation (see §6).
- **Performance instrumentation** (`performanceMonitor.js`): timers for hero-visible, time-to-enter-store, device routing, perf profile.
- **Frame discipline:** shelf canvases use `frameloop="demand"`; `preserveDrawingBuffer: true` retains last frame across hidden states.

---

# 13. Accessibility **[PARTIAL]**

- Storefront uses a real `<button>` with a visible focus ring. **[BUILT]**
- During transitions, repeat clicks and hover-timeline churn are disabled. **[BUILT]**
- `prefers-reduced-motion` (shorten durations, reduce blur/zoom) — **[VISION]**, not yet wired.
- Non-3D / keyboard-navigable content path beyond the unsupported panel — **[VISION]**.

---

# 14. Emotional Goals & Success Criteria **[unchanged intent]**

**Feel:** "This is different" → "I want to click every package" → "Each product tells me something about Ethan" → "Technically skilled *and* creatively thoughtful."

**Succeeds if:** immediately recognizable as a grocery store; every product clearly maps to a part of Ethan; the shelf feels tangible; animation feels premium; the site stays performant; and visitors mention it after they leave.

---

# 15. Open Gaps (v2.0 → v3.0 roadmap)

| Item | Status | Note |
|---|---|---|
| Replace demo product copy with real projects/skills/contact | [PARTIAL] | Edit `src/data/aisles.js` |
| Add Experience/Education + Resume products | [VISION] | Decide: 5th aisle vs. fold into Featured |
| Front/back panel real content (bio, fun facts, nutrition parody) | [PARTIAL] | Wire into flip modal |
| `prefers-reduced-motion` support | [VISION] | §13 |
| Mobile/tablet experience (currently gated out) | [VISION] | §12 |
| Exit-flash polish on focus return | [PARTIAL] | Tracked in `project notes` |

---

## Authoritative source files

| Concern | File |
|---|---|
| Top-level flow (hero ↔ shelf, transitions, loading) | `src/App.jsx` |
| 3D store, aisles, nav, focus/modal/flip logic | `src/components/GroceryStore3D.jsx` |
| **Portfolio content** (aisles & products) | `src/data/aisles.js` |
| Shelf product render | `src/components/3D/ShelfProduct3D.jsx` |
| Focused render + sprite + capture harness | `src/components/3D/FocusedProduct3D.jsx`, `FocusedProductSprite.jsx`, `src/SpriteCaptureApp.jsx` |
| Device gating / fallback | `src/utils/deviceDetection.js`, `src/utils/forced3D.js` |
| Canonical tokens & motion tables | `portfolio_design_spec.md` |
