# Design Spec — Tunnl Vision (new featured project)

> **Restyle before generating (owner rule, 2026-07-14):** project boxes now adopt the showcased project's own design language (see _TEMPLATE.md §3 and kaylin-portfolio-box.md). This spec's palette/type are still store-style — TODO: pull the project's real colors/typography (repo CSS or app screenshots) and update §3–§7 first.


## 1. Asset identity

- **Product id:** `TODO:` (not yet added to `aisles.js` — proposed
  `project-tunnl-vision`, featured aisle)
- **Product type:** cereal box (front + back labels)
- **What it represents:** a mobile reading-accessibility app — OCR on
  uploaded images, text-to-speech, and dyslexia-friendly fonts. Built at a
  Feb 2025 hackathon; placed 2nd of 30 teams.

## 2. Deliverable

- **Format:** front + back label PNGs, 1024x1280 each, for a box GLB
  (retextured `ethan_cereal_box.glb` or a new box model sized to match).
- **Export:** full-bleed (no transparency).

## 3. Brand voice

Per `_TEMPLATE.md`. Reading/accessibility theme: large legible type on the
box itself is the joke and the point — treat the masthead like an eye-test
chart or an open book, not a generic app icon.

## 4. Front face layout

- **Masthead:** "TUNNL VISION" in Bungee, cream on teal.
- **Hero visual:** a flat pop-art open book/page with a camera-scan beam
  passing over the text and a small speech-wave icon coming off the page
  (OCR → text-to-speech, illustrated simply, no literal screenshots).
- **Tagline:** "Point, scan, hear it read back."
- **Badge:** starburst "2ND OF 30 TEAMS!" (true: hackathon result from
  `CONTENT_FACTS.md`).

## 5. Back face layout

Nutrition-facts panel:

| Line | Value |
|------|-------|
| Serving | 1 page, read aloud |
| Input | OCR on uploaded images |
| Output | Text-to-speech |
| Typography | Dyslexia-friendly fonts |
| Frontend | React |
| Backend | Node.js, Firebase |
| AI | Gemini API |
| Built | Feb 2025 hackathon — 2nd of 30 teams |

Story paragraph: built for an accessibility-focused hackathon track — turns
any photographed page into audio, with type settings tuned for dyslexic
readers.

## 6. Copy table

| Slot | Text |
|------|------|
| Name | TUNNL VISION |
| Sub-line | Reading Accessibility App |
| Tagline | Point, scan, hear it read back. |
| Badge | 2ND OF 30 TEAMS! |
| Micro | NET WEIGHT: 1 CHAPTER · Feb 2025 |

## 7. Color assignment for THIS product

Dominant teal `#1FA9A4` (calm, legible), cream `#FFF5E0` page/body panels,
ink `#2B1B17` text, accent `#F0544F` only on the badge starburst. `TODO:` no
`color` yet exists in `aisles.js` for this product — when added, set it to
`#1FA9A4` to match this spec.

## 8. Reference

Rhyme with `ethan_cereal_box.glb` proportions so an existing `modelScale`
works if reused; repo is `TODO:` (not on Ethan's public GitHub list per
`CONTENT_FACTS.md`) — do not fabricate a URL for the back panel or modal
CTA until one is confirmed.
