# Design Spec Template — shelf product art

Copy this file per asset. These specs are written to be pasted into a design
tool to produce sprite/box art for the
3D grocery-store portfolio. Keep every field; mark unknowns `TODO:`.

---

## 1. Asset identity

- **Product id:** (matches `aisles.js`)
- **Product type:** cereal box | milk carton | canned good | jar label | magazine cover | flyer
- **What it represents:** one sentence.

## 2. Deliverable

- **Format:** front+back label PNGs for an existing GLB | full flat
  previewImage PNG | magazine cover PNG
- **Canvas:** front 1024x1280 (4:5) for boxes; 512x768 for jar labels
  (matches `public/models/spices/label_*.webp`); magazine covers 800x1040.
- **Export:** transparent background unless the art fills the canvas.

## 3. Brand voice

**Owner's rule (2026-07-14): a PROJECT box adopts the showcased project's
own design language** — pull its real palette, type, and motifs from that
project's repo/live site (see `kaylin-portfolio-box.md` for the exemplar).
The store unifies through physical format instead: box proportions,
front/back panel structure, and the nutrition-facts gag. Experience,
checkout, and store-brand items still use the store tokens below.

- **Style (store default):** retro mid-century cereal-box / pop-art
  packaging. Flat color blocks, chunky shapes, subtle halftone grain, hard
  offset shadows (no soft realism).
- **Palette tokens** (from `portfolio_design_spec.md`): hero red `#C2352B`,
  cream `#FFF5E0`, accent `#F0544F`, teal `#1FA9A4`, mustard `#F4C542`,
  ink `#2B1B17`, deep charcoal `#2F3236`.
- **Typography:** display = Bungee (chunky, all-caps mastheads); body/small
  = Work Sans. Fake-nutrition-label micro text is welcome.
- **Recurring motifs:** "NET WEIGHT: 1 DEV", version numbers as vintage
  price tags, starburst badges ("NEW!", "2ND PLACE!"), barcode gags.

## 4. Front face layout

- **Masthead (top ~25%):** product name.
- **Hero visual (middle ~50%):** describe the illustration subject.
- **Tagline (bottom ~25%):** one line, witty, true.
- **Badge(s):** optional starburst; text must be a real fact.

## 5. Back face layout (boxes only)

- "Nutrition facts"-style panel listing real stats (tech stack, dates,
  role); a short story paragraph; QR-code-style block is decorative only.

## 6. Copy (all text that appears on the art — real facts only)

| Slot | Text |
|------|------|
| Name | |
| Tagline | |
| Badge | |
| Back panel bullets | |

## 7. Color assignment for THIS product

Pick 2–3 tokens max + cream/ink. State which is dominant.

## 8. Reference

- Existing art to rhyme with: `public/models/` (ethan_cereal_box GLB,
  cereal_box_dayger GLB, spices/label_*.webp).
