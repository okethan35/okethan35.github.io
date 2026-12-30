# Design Spec — UCLA + OCC Education (diploma/certificate box)

## 1. Asset identity

- **Product id:** `TODO:` (not yet added to `aisles.js` — proposed
  `exp-education`, experience aisle)
- **Product type:** diploma/certificate box (front + back labels)
- **What it represents:** Ethan's education — UCLA B.A., Linguistics &
  Computer Science (Sept 2024 – June 2026), plus Orange Coast College A.S.,
  Computer Science (June 2022 – Aug 2024, GPA 3.8).

## 2. Deliverable

- **Format:** front + back label PNGs, 1024x1280 each, for a
  diploma/certificate-box GLB (new model — a flatter, wider box than the
  cereal-box template, evoking a certificate presentation case).
- **Export:** full-bleed (no transparency).

## 3. Brand voice

Per `_TEMPLATE.md`, but more formal than the other shelf products — this
is the "credentials" item. Keep the retro pop-art flatness but reference
diploma-seal conventions (a ribboned seal badge, serif-adjacent display
type restraint) without breaking from Bungee for the masthead.

## 4. Front face layout

- **Masthead:** "UCLA" in Bungee, cream on deep charcoal, with "B.A.
  LINGUISTICS & COMPUTER SCIENCE" as a smaller sub-line.
- **Hero visual:** a flat pop-art laurel/seal shape (starburst-adjacent,
  but styled as a diploma seal rather than a "NEW!" badge) centered on the
  panel, with "ORANGE COAST COLLEGE — A.S. COMPUTER SCIENCE" noted as a
  secondary ribbon beneath it.
- **Tagline:** "Two schools, one syntax tree."
- **Badge:** small seal text "CLASS OF 2026" (true: graduated June 2026).

## 5. Back face layout

Nutrition-facts panel:

| Line | Value |
|------|-------|
| Institution | UCLA |
| Degree | B.A., Linguistics & Computer Science |
| Dates | Sept 2024 – June 2026 |
| Institution | Orange Coast College |
| Degree | A.S., Computer Science |
| Dates | June 2022 – Aug 2024 |
| GPA (OCC) | 3.8 |
| Coursework | Natural Language Processing, Theory of Computation, Database Management Systems, Machine Learning, Data Structures & Algorithms, Computational Linguistics, Software Construction |

Story paragraph: two degrees that explain the site's whole voice — CS for
the engineering, Linguistics for the obsession with how the copy on every
box actually reads.

## 6. Copy table

| Slot | Text |
|------|------|
| Name | UCLA |
| Sub-line | B.A. Linguistics & Computer Science |
| Secondary | Orange Coast College — A.S. Computer Science |
| Tagline | Two schools, one syntax tree. |
| Badge | CLASS OF 2026 |
| Back bullets | UCLA Sept 2024–Jun 2026 · OCC Jun 2022–Aug 2024 (GPA 3.8) · coursework list above |

## 7. Color assignment for THIS product

Dominant deep charcoal `#2F3236` (formal, certificate-case tone) with teal
`#1FA9A4` seal/ribbon accents and cream `#FFF5E0` text panels; ink
`#2B1B17` body copy. No hero red or mustard — keep this the most
restrained-palette product on the shelf. `TODO:` no `color` yet exists in
`aisles.js` for this product.

## 8. Reference

No existing diploma-box GLB in the repo — new model, flatter/wider than
`ethan_cereal_box.glb`. Match its 1024x1280 front-panel canvas convention
until a bespoke UV layout exists.
