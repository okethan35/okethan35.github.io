# Portfolio Content Plan — the full store

Owner-approved direction from 2026-07-11 session: fill the store with real
content, make every aisle mean one thing, mix clickable hero products with
non-clickable decorative fill, and turn Contact into a checkout counter.
Facts come ONLY from `CONTENT_FACTS.md` — anything not there is a `TODO:`.

## The metaphor, sharpened

| Aisle | Was | Becomes | Meaning |
|-------|-----|---------|---------|
| 01 FEATURED | 6 placeholder boxes + Dayger | **FEATURED** — branded product boxes | *What I've shipped* (projects) |
| 02 SKILLS | 2 dummy "LANGUAGES/FRAMEWORKS" cards | **EXPERIENCE** — pantry staples | *Where I've cooked* (roles, education) |
| 03 INGREDIENTS | spice rack | **INGREDIENTS** — spice rack (unchanged) | *What I cook with* (raw technologies) |
| 04 CONTACT | 1 dummy card | **CHECKOUT** — counter + magazine rack | *Take me home* (contact channels) |

The old skills/ingredients confusion is resolved by making SKILLS →
EXPERIENCE: roles and education are *staples* (milk, oats, bread — things a
kitchen runs on), while INGREDIENTS stays the raw-tech spice rack. Update the
aisle `label` in `aisles.js`; the nav sign is data-driven.

## Product-type system (shelf language)

| Type | Used for | Interactive? | Art pipeline |
|------|----------|--------------|--------------|
| Cereal box | Hero projects | Yes — modal | GLB box (existing template) or custom per design spec |
| Milk carton | Roles/internships | Yes — modal | needs GLB + label art (design spec) |
| Canned good | Data/ML projects | Yes — modal | needs GLB + label art (design spec) |
| Jam/sauce jar | Small side projects | Yes — modal | reuse spice-jar GLB w/ new label |
| Spice jar | One technology | Yes — spice rack panel | exists |
| Diploma/certificate box | Education | Yes — modal | design spec |
| Magazine / flyer | Contact channel | Yes — external link | flat art (design spec) |
| Decorative dupes | Filled-shelf look | **No** (`decorative: true`) | duplicate existing art, dimmed |
| Shelf talkers / price tags | Wit + retro flavor | No | CSS/SVG, optional later |

Until custom GLBs exist, non-cereal types render with `previewImage` flat art
or the Ethan box, `cereal_box_ethan.glb`, with a `TODO:` comment — never invent
fake "final" art.

## Aisle 01 — FEATURED (target: 3 rows, ~3 products + fill per row)

Interactive (all `useModal: true`):
1. **Dayger** (exists, project-3) — LA Hacks 2026, keep; 2nd facing becomes decorative.
2. **Grocery Store Portfolio** (exists, project-8).
3. **Kaylin Tran — Product** (exists, project-7) — client work.
4. **Boardify** (new) — Spotify boarding-pass generator; public repo.
5. **Tunnl Vision** (new) — accessibility reading app, 2nd/30 at hackathon.
6. **LuckyLi** (new) — P2P payments platform, Lead Dev, in progress.
7. **About the Maker** (exists, project-2) — keep in featured row 0.

Cut: project-1 ("FEATURED PROJECT" placeholder), project-5/6 ("ROW 3 A/B").
Fill remaining slots with decorative duplicates (dimmed) so rows read full.

## Aisle 02 — EXPERIENCE (pantry staples)

Interactive (all `useModal: true`, real bullets from CONTENT_FACTS):
1. **UCLA Bionics Lab — Research Assistant** (Mar 2025–present): Python
   preprocessing → ML models on patient data; stroke-patient experiments.
2. **Flute Technologies — Full-Stack Intern** (Jul–Sep 2025).
3. **Break Through Tech — Student Assistant** (Sep 2024–Jun 2025): Apps
   Script automation.
4. **UCLA — B.A. Linguistics & Computer Science** (2024–2026) + Orange Coast
   College A.S. (2022–2024).
5. **Paderia Bakehouse — Baker** (2022) — the food-nerd origin story; ties
   the whole grocery metaphor together. Light tone.
6. **LuckyLi — Lead Dev** lives in FEATURED (it's a project), not here.

Fill with decorative staples once art exists; until then decorative dupes.

## Aisle 03 — INGREDIENTS (unchanged content)

Spice rack stays the single hero. Optional later: a second decorative rack
row. No content changes this round.

## Aisle 04 — CHECKOUT (new build; replaces the shelf unit for `contact`)

A checkout-counter scene in the same illustrated CSS style as the shelf:
- **Conveyor-belt counter** along the bottom.
- **Magazine rack** with 3–4 slots; each magazine = one contact channel,
  clickable, opens the external link in a new tab:
  - "ETHAN WEEKLY" → mailto:ethanmtran35@gmail.com
  - "THE NETWORKER" → LinkedIn profile
  - "COMMIT DIGEST" → github.com/okethan35
  - "THE RÉSUMÉ" → TODO: hosted resume PDF URL (owner to provide)
- **Receipt** taped to the register: printed contact summary (name, email,
  LinkedIn, GitHub, Los Angeles CA). No phone number — owner decision needed
  before publishing it (`TODO:`).
- Implementation: new `CheckoutContact.jsx` rendered by the world-strip when
  `aisleId === 'contact'` instead of the shelf cabinet; magazines are DOM
  elements (no 3D needed), keyboard-accessible buttons/links, retro hard
  shadows per design tokens. Magazine cover art: flat CSS/SVG placeholder
  covers now (title + masthead typography), design specs for real art later.

## Clickable vs decorative rule of thumb

Per row: at most 3 interactive products, pad with `decorative: true` dupes.
Decorative items are dimmed (`brightness(0.75)`), `pointer-events: none`,
`aria-hidden` — the pattern already used by the spice-rack dupes.

## Design specs for art (see `design_specs/`)

One markdown spec per art asset, written for a design
tool: canvas size, palette tokens, typography, front/back
layout, copy, and export target (label PNG vs full box render). Template at
`design_specs/_TEMPLATE.md`.

## Verification bar (every change)

`scripts/verify-shelf.mjs` at 1280x720 / 1600x900 / 1920x1080 — `problems: []`
required, plus reading the screenshots. Modal products get a `--click` check.
