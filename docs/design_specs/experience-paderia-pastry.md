# Design Spec — Paderia Bakehouse (pastry box, food-origin story)

> **Status (2026-07-14):** this product is currently OFF the shelf per the owner. Spec kept for a possible return.


## 1. Asset identity

- **Product id:** `TODO:` (not yet added to `aisles.js` — proposed
  `exp-paderia`, experience aisle)
- **Product type:** pastry box (front + back labels)
- **What it represents:** Ethan's Baker role at Paderia Bakehouse, Irvine
  CA, Apr 2022 – Oct 2022 — the food-nerd origin story that ties the whole
  grocery-store metaphor together. Per `PORTFOLIO_CONTENT_PLAN.md`, keep
  the tone light.

## 2. Deliverable

- **Format:** front + back label PNGs, 1024x1280 each, for a pastry-box
  GLB (new model — a shallow, wide bakery-box shape, distinct from the
  cereal box and milk carton).
- **Export:** full-bleed (no transparency), or transparent if the box
  model uses a die-cut window on the lid (optional; not required).

## 3. Brand voice

Per `_TEMPLATE.md`, but warmer and more playful than the other experience
cartons — bakery-box string-and-stamp conventions (a circular ink stamp,
twine-tied flap) instead of a nutrition-panel-only look.

## 4. Front face layout

- **Masthead:** "PADERIA BAKEHOUSE" in Bungee, ink on mustard, styled like
  a bakery box stamp/logo.
- **Hero visual:** a flat pop-art laminated-pastry/croissant cross-section
  icon, layered like a chunky illustrated cutaway — simple, appetizing,
  not photorealistic.
- **Tagline:** "Where the food-nerd energy started."
- **Badge:** starburst "+20% EFFICIENCY!" (true: new workflows Ethan
  introduced improved production efficiency by 20% per resume).

## 5. Back face layout

Nutrition-facts panel (bakery-box ingredient-list convention):

| Line | Value |
|------|-------|
| Role | Baker |
| Location | Irvine, CA |
| Dates | Apr 2022 – Oct 2022 |
| Ingredients | New production workflows |
| Result | +20% production efficiency |
| Also | Trained new hires |

Story paragraph: before the code, there was the bakery — new workflows
that pushed production efficiency up 20% and a habit of training new
hires, which is basically onboarding docs with butter in them.

## 6. Copy table

| Slot | Text |
|------|------|
| Name | PADERIA BAKEHOUSE |
| Sub-line | Baker |
| Tagline | Where the food-nerd energy started. |
| Badge | +20% EFFICIENCY! |
| Back bullets | New workflows → +20% production efficiency · trained new hires |

## 7. Color assignment for THIS product

Dominant mustard `#F4C542` (warm, bakery), cream `#FFF5E0` box body, ink
`#2B1B17` text/stamp linework, accent `#F0544F` on the starburst badge
only. `TODO:` no `color` yet exists in `aisles.js` for this product.

## 8. Reference

No existing pastry-box GLB in the repo — new model. Match the 1024x1280
front-panel canvas convention of the other shelf products until a bespoke
UV layout exists.
