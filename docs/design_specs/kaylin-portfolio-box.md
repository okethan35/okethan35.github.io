# Design Spec — Kaylin Tran Portfolio (client project box)

> **Style rule (owner, 2026-07-14):** project boxes adopt the *showcased
> project's own design language*, not the store's pop-art tokens. The store
> looks unify through physical format (box proportions, front/back panels,
> nutrition-facts gag), while the "packaging brand" is the project itself.
> This spec uses Kaylin's real design system, read from
> `kaylin_portfolio/app/globals.css` and `design_handoff_portfolio_cms/`.

## 1. Asset identity

- **Product id:** `project-7`
- **Product type:** cereal box (front + back labels)
- **What it represents:** client work — a portfolio/blog site with a
  self-serve CMS built for Kaylin Tran, an aspiring product manager in
  beauty/wellness/lifestyle.

## 2. Deliverable

- **Format:** front + back label PNGs, 1024x1280 each, for a box GLB
  (retextured copy of `ethan_cereal_box.glb` or a new box model).
- **Export:** full-bleed (no transparency).

## 3. Brand voice — Kaylin's design system (authoritative)

- **Style:** soft, editorial, warm — beauty-magazine calm, NOT the store's
  chunky pop-art. Generous whitespace, thin rules, italic serif display.
  Halftone grain may be applied *very* lightly so the box still feels
  printed, but keep her airiness.
- **Palette (from her `globals.css`):** cream `#F5E8DF` (base),
  sage `#4A5C46` / sage-deep `#3A5038`, ink `#2A3428`,
  blush `#DFA898` / blush-deep `#C87860`, butter yellow `#E8D48C`,
  warm text `#5C5040`.
- **Signature element:** her gradient rule — a thin horizontal line fading
  blush `#DFA898` → sage `#4A5C46` → yellow `#E8D48C`. Use it as the divider
  motif on both faces.
- **Typography:** display = **Gloock**, serif, *italic*, weight 400 (her
  headline voice; card titles 600). Body/micro = **DM Sans** (300–600).
  Do NOT use Bungee on this box — that's the store's voice, not hers.

## 4. Front face layout

- **Masthead (top ~30%):** *Kaylin Tran* in Gloock italic, ink `#2A3428` on
  cream — lowercase-elegant, like her site's hero, with a small DM Sans
  caps eyebrow above: "PRODUCT · BEAUTY · LIFESTYLE".
- **Hero visual (middle ~45%):** soft flat-illustration vanity flat-lay
  (mirror, lipstick, notebook) in blush/sage/yellow on cream — rendered
  gently (thin outlines, muted fills), not chunky pop-art.
- **Divider:** the blush→sage→yellow gradient rule.
- **Tagline (bottom):** "Case studies, fresh daily." in DM Sans.
- **Badge:** small sage-deep circle sticker, DM Sans caps: "SELF-SERVE CMS"
  (true: TinaCMS visual editing). Quiet, not a starburst.

## 5. Back face layout

Nutrition-facts-style panel restyled to her system: cream `#FBF4EC` card,
thin sage rules, DM Sans table text, Gloock italic section header.

| Line | Value |
|------|-------|
| Serving | 1 client site |
| Framework | Next.js 16 + React 19 |
| CMS | TinaCMS (visual, self-serve) |
| Contact form | Resend |
| Hosting | Vercel |
| Status | Live — kaylin-portfolio.vercel.app |

Story paragraph (DM Sans, warm text `#5C5040`): built so the client edits
case studies, blog posts, and site copy without touching code.

## 6. Copy table

| Slot | Text |
|------|------|
| Eyebrow | PRODUCT · BEAUTY · LIFESTYLE |
| Name | Kaylin Tran (Gloock italic) |
| Sub-line | Portfolio & Blog |
| Tagline | Case studies, fresh daily. |
| Badge | SELF-SERVE CMS |
| Micro | NET WEIGHT: 1 CLIENT · v2026 |

## 7. Colors

Cream `#F5E8DF` dominant; sage `#4A5C46` structure/text accents; blush
`#DFA898` + yellow `#E8D48C` as the warmth pair; ink `#2A3428` for display
type. (The shelf entry's `color` in `aisles.js` may be updated to sage to
match once art ships.)

## 8. Reference

- Her live site: https://kaylin-portfolio.vercel.app (ground truth for feel)
- Tokens/fonts: `kaylin_portfolio/app/globals.css`,
  `design_handoff_portfolio_cms/README.md` (Gloock + DM Sans, palette above)
- Keep the box's physical proportions rhyming with `ethan_cereal_box.glb`
  so the same modelScale works.
