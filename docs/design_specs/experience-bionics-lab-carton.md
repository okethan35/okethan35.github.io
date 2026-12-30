# Design Spec — UCLA Bionics Lab (experience carton)

## 1. Asset identity

- **Product id:** `TODO:` (not yet added to `aisles.js` — proposed
  `exp-bionics-lab`, experience aisle)
- **Product type:** milk carton (front + back labels)
- **What it represents:** Ethan's Research Assistant role at the UCLA
  Bionics Lab — Python data preprocessing feeding ML models that analyze
  patient data, plus assisting stroke-patient data-collection experiments.

## 2. Deliverable

- **Format:** front + back label PNGs, 1024x1280 each, for a milk-carton
  GLB (new model — no existing carton template in `public/models/` yet;
  size to a standard half-gallon carton silhouette).
- **Export:** full-bleed (no transparency) on the carton's flat panel
  faces; the gabled top can stay a solid color, no art required there.

## 3. Brand voice

Per `_TEMPLATE.md`, adapted for the "pantry staple" experience-aisle
framing from `PORTFOLIO_CONTENT_PLAN.md`: roles read as things the kitchen
runs on — plain, dependable packaging (milk-carton nutrition-panel
convention) rather than a hero cereal box.

## 4. Front face layout

- **Masthead:** "UCLA BIONICS LAB" in Bungee, ink on cream — carton-label
  style, not a loud starburst treatment.
- **Hero visual:** a flat pop-art icon combining a data/signal waveform
  with a simple lab-flask silhouette — represents biomech data pipelines,
  not literal medical imagery.
- **Tagline:** "Data in, insight out."
- **Badge:** small corner tag "MAR–DEC 2025" (true: role dates).

## 5. Back face layout

Nutrition-facts panel (role-as-nutrition-label convention for this
product type):

| Line | Value |
|------|-------|
| Role | Research Assistant |
| Dates | Mar 2025 – Dec 2025 |
| Ingredients | Python, data preprocessing |
| Feeds | ML models analyzing patient data |
| Also | Stroke-patient experiment data collection |

Story paragraph: wrote Python preprocessing scripts that fed ML models
analyzing patient data, and assisted with data-collection experiments
involving stroke patients.

## 6. Copy table

| Slot | Text |
|------|------|
| Name | UCLA BIONICS LAB |
| Sub-line | Research Assistant |
| Tagline | Data in, insight out. |
| Badge | MAR–DEC 2025 |
| Back bullets | Python preprocessing → ML models · patient data · stroke-patient experiments |

## 7. Color assignment for THIS product

Dominant teal `#1FA9A4` (clinical/scientific within the allowed palette),
cream `#FFF5E0` carton body, ink `#2B1B17` text/rules. No accent red — keep
this carton visually quieter than the featured-aisle boxes, per the plan's
"pantry staple" framing. `TODO:` no `color` yet exists in `aisles.js` for
this product.

## 8. Reference

No existing milk-carton GLB in the repo yet — this is a new model. Match
the box-art proportions of `ethan_cereal_box.glb`'s label panels (1024x1280
front) until a carton-specific UV layout exists.
