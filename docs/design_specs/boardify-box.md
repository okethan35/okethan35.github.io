# Design Spec — Boardify (new featured project)

> **Restyle before generating (owner rule, 2026-07-14):** project boxes now adopt the showcased project's own design language (see _TEMPLATE.md §3 and kaylin-portfolio-box.md). This spec's palette/type are still store-style — TODO: pull the project's real colors/typography (repo CSS or app screenshots) and update §3–§7 first.


## 1. Asset identity

- **Product id:** `TODO:` (not yet added to `aisles.js` — proposed
  `project-boardify`, featured aisle)
- **Product type:** cereal box (front + back labels)
- **What it represents:** a Spotify-based "boarding pass" summary
  generator — turns a user's listening stats into a travel-boarding-pass
  style graphic.

## 2. Deliverable

- **Format:** front + back label PNGs, 1024x1280 each, for a box GLB
  (retextured `ethan_cereal_box.glb` or a new box model sized to match).
- **Export:** full-bleed (no transparency).

## 3. Brand voice

Per `_TEMPLATE.md`, with a travel/boarding-pass motif layered on top:
perforated-ticket edges, gate/seat-style label fields, barcode gags (the
template already calls for barcode gags — here they're load-bearing to the
concept, not just decoration).

## 4. Front face layout

- **Masthead:** "BOARDIFY" in Bungee, cream on mustard, styled like an
  airline boarding-pass header band.
- **Hero visual:** a flat pop-art boarding pass laid diagonally across the
  box — "PASSENGER: YOUR TOP ARTIST", "GATE: TOP GENRE", "SEAT: TOP TRACK"
  fields, a barcode strip along the bottom edge, torn/perforated divider.
- **Tagline:** "Your year in music, boarded."
- **Badge:** starburst "SCAN YOUR SOUND!" (true: generates a QR/barcode
  graphic from Spotify data).

## 5. Back face layout

Nutrition-facts panel:

| Line | Value |
|------|-------|
| Serving | 1 boarding pass |
| Data source | Spotify API |
| Backend | Node / Express APIs |
| Database | MongoDB |
| Extras | QR / barcode generation |
| Built | Feb–Mar 2025 |
| Repo | github.com/okethan35/Boardify (public) |

Story paragraph: pulls a listener's Spotify stats and repackages them as a
boarding-pass graphic — genre as destination, top track as seat assignment.

## 6. Copy table

| Slot | Text |
|------|------|
| Name | BOARDIFY |
| Sub-line | Spotify Boarding Pass Generator |
| Tagline | Your year in music, boarded. |
| Badge | SCAN YOUR SOUND! |
| Micro | NET WEIGHT: 1 TRIP · Feb–Mar 2025 |

## 7. Color assignment for THIS product

Dominant mustard `#F4C542` (ticket-stock gold), cream `#FFF5E0` boarding-pass
body, ink `#2B1B17` for the printed field labels/barcode, accent `#F0544F`
sparingly on the badge/stamp. `TODO:` no `color` yet exists in `aisles.js`
for this product — when added, set it to `#F4C542` to match this spec.

## 8. Reference

Rhyme with `ethan_cereal_box.glb` proportions so an existing `modelScale`
works if reused; if a bespoke box shape is built instead, keep it the same
approximate footprint as the other featured-aisle boxes.
