# Design Spec — Break Through Tech (experience carton)

> **Status (2026-12-31):** off the shelf per the owner. Spec kept for a possible return.

## 1. Asset identity

- **Product id:** `TODO:` (not yet added to `aisles.js` — proposed
  `exp-btt`, experience aisle)
- **Product type:** milk carton (front + back labels)
- **What it represents:** Ethan's Student Assistant role at Break Through
  Tech, Sep 2024 – Jun 2025 — supporting women and underserved groups in
  tech, with data logging/validation/payroll and Google Apps Script
  automation.

## 2. Deliverable

- **Format:** front + back label PNGs, 1024x1280 each, for a milk-carton
  GLB (same new carton model as the other experience cartons — see
  `experience-bionics-lab-carton.md` for the shared model note).
- **Export:** full-bleed (no transparency) on the flat panel faces.

## 3. Brand voice

Per `_TEMPLATE.md`, "pantry staple" experience-aisle framing — plain,
dependable carton packaging, nutrition-panel convention for the back.
Community/support tone should read warm, not corporate.

## 4. Front face layout

- **Masthead:** "BREAK THROUGH TECH" in Bungee, ink on cream.
- **Hero visual:** a flat pop-art icon of a simple gear turning alongside
  a checklist/clipboard — represents automation + operational support work,
  kept abstract rather than depicting people.
- **Tagline:** "Automated the busywork, kept the program running."
- **Badge:** small corner tag "SEP 2024 – JUN 2025" (true: role dates).

## 5. Back face layout

Nutrition-facts panel:

| Line | Value |
|------|-------|
| Role | Student Assistant |
| Dates | Sep 2024 – Jun 2025 |
| Mission | Support for women & underserved groups in tech |
| Ingredients | Data logging, validation, payroll |
| Tool | Google Apps Script (task automation) |

Story paragraph: supported a program serving women and underserved groups
in tech by handling data logging, validation, and payroll, and automating
recurring tasks with Google Apps Script.

## 6. Copy table

| Slot | Text |
|------|------|
| Name | BREAK THROUGH TECH |
| Sub-line | Student Assistant |
| Tagline | Automated the busywork, kept the program running. |
| Badge | SEP 2024 – JUN 2025 |
| Back bullets | Data logging/validation/payroll · Google Apps Script automation · support for women & underserved groups in tech |

## 7. Color assignment for THIS product

Dominant mustard `#F4C542` (warm, community-oriented within the allowed
palette), cream `#FFF5E0` carton body, ink `#2B1B17` text/rules. Keep it
visually quieter than the featured-aisle boxes, per the plan's "pantry
staple" framing. `TODO:` no `color` yet exists in `aisles.js` for this
product.

## 8. Reference

Shares the new milk-carton GLB proposed in
`experience-bionics-lab-carton.md`; match its label-panel proportions
(1024x1280 front) so all experience cartons render consistently at the
same `modelScale`.
