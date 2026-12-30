# Design Spec — LuckyLi (new featured project, in progress)

> **Status (2026-07-14):** this product is currently OFF the shelf per the owner. Spec kept for a possible return.


## 1. Asset identity

- **Product id:** `TODO:` (not yet added to `aisles.js` — proposed
  `project-luckyli`, featured aisle)
- **Product type:** cereal box (front + back labels)
- **What it represents:** a mobile peer-to-peer money-transfer platform.
  Ethan is Lead Dev, June 2025–present; the product is real but still
  shipping (repo private/local, no public link yet).

## 2. Deliverable

- **Format:** front + back label PNGs, 1024x1280 each, for a box GLB
  (retextured `ethan_cereal_box.glb` or a new box model sized to match).
- **Export:** full-bleed (no transparency).

## 3. Brand voice

Per `_TEMPLATE.md`. Money/wallet motif kept flat and friendly (P2P transfer
between friends, not a bank-app feel) — coins, a simple send-arrow between
two phones, nothing that reads as a real financial-institution logo.

## 4. Front face layout

- **Masthead:** "LUCKYLI" in Bungee, cream on teal.
- **Hero visual:** a flat pop-art illustration of two stylized phones with
  a coin/arrow passing between them — onboarding-and-send gesture, simple
  shapes only.
- **Tagline:** "Send it, split it, done."
- **Badge:** starburst "IN THE OVEN" (true: product is in active
  development, not yet shipped — status from `CONTENT_FACTS.md`).

## 5. Back face layout

Nutrition-facts panel:

| Line | Value |
|------|-------|
| Serving | 1 transfer |
| Role | Lead Dev |
| Started | Jun 2025 — present |
| Mobile | React Native + Expo |
| Backend | Supabase, Node |
| Payments | Stripe |
| Styling | Tailwind |
| Status | In development (not yet public) |

Story paragraph: onboarding/auth/profile flows, media uploads,
transactions, and user verification for a P2P money-transfer app — Ethan
leads the build end to end.

## 6. Copy table

| Slot | Text |
|------|------|
| Name | LUCKYLI |
| Sub-line | P2P Money Transfer |
| Tagline | Send it, split it, done. |
| Badge | IN THE OVEN |
| Micro | NET WEIGHT: 1 TRANSFER · Jun 2025–Present |

## 7. Color assignment for THIS product

Dominant teal `#1FA9A4` (trust/fintech-adjacent within the allowed
palette), cream `#FFF5E0` panels, ink `#2B1B17` text, mustard `#F4C542`
accents on the coin motif. `TODO:` no `color` yet exists in `aisles.js` for
this product — when added, set it to `#1FA9A4` to match this spec.

## 8. Reference

Rhyme with `ethan_cereal_box.glb` proportions so an existing `modelScale`
works if reused. `TODO:` repo link — `CONTENT_FACTS.md` marks it
private/local; do not add a public URL to the modal CTA until the owner
provides one.
