# Design Spec — Flute Technologies (experience carton)

## 1. Asset identity

- **Product id:** `TODO:` (not yet added to `aisles.js` — proposed
  `exp-flute`, experience aisle)
- **Product type:** milk carton (front + back labels)
- **What it represents:** Ethan's Full Stack Intern role at Flute
  Technologies, remote, Jul 2025 – Sep 2025.

## 2. Deliverable

- **Format:** front + back label PNGs, 1024x1280 each, for a milk-carton
  GLB (same new carton model as the other experience cartons — see
  `experience-bionics-lab-carton.md` for the shared model note).
- **Export:** full-bleed (no transparency) on the flat panel faces.

## 3. Brand voice

Per `_TEMPLATE.md`, "pantry staple" experience-aisle framing — plain,
dependable carton packaging, nutrition-panel convention for the back.

## 4. Front face layout

- **Masthead:** "FLUTE TECHNOLOGIES" in Bungee, ink on cream.
- **Hero visual:** a flat pop-art icon of two puzzle-piece-like panels
  (frontend/backend) locking together — represents full-stack integration
  work, kept abstract/geometric rather than a literal app screenshot.
- **Tagline:** "Frontend and backend, in tune."
- **Badge:** small corner tag "REMOTE · SUMMER 2025" (true: Jul–Sep 2025,
  remote).

## 5. Back face layout

Nutrition-facts panel:

| Line | Value |
|------|-------|
| Role | Full Stack Intern |
| Dates | Jul 2025 – Sep 2025 |
| Location | Remote |
| Ingredients | Frontend + backend integration |
| Also | Refactored/optimized existing codebase |
| Also | UI/UX consistency work with product designers |
| Also | Features, bug fixes, workflow polish |

Story paragraph: integrated frontend and backend work, refactored and
optimized the existing codebase, and partnered with product designers to
keep UI/UX consistent across features, bug fixes, and workflow
improvements.

## 6. Copy table

| Slot | Text |
|------|------|
| Name | FLUTE TECHNOLOGIES |
| Sub-line | Full Stack Intern |
| Tagline | Frontend and backend, in tune. |
| Badge | REMOTE · SUMMER 2025 |
| Back bullets | Frontend+backend integration · codebase refactor/optimization · designer collaboration · bug fixes & polish |

## 7. Color assignment for THIS product

Dominant accent `#F0544F`, cream `#FFF5E0` carton body, ink `#2B1B17`
text/rules. Keep it visually quieter than the featured-aisle boxes (no
starburst treatment on the masthead), per the plan's "pantry staple"
framing. `TODO:` no `color` yet exists in `aisles.js` for this product.

## 8. Reference

Shares the new milk-carton GLB proposed in
`experience-bionics-lab-carton.md`; match its label-panel proportions
(1024x1280 front) so all experience cartons render consistently at the
same `modelScale`.
