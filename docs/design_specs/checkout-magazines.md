# Design Spec — Checkout Magazine Rack (4 covers, CONTACT aisle)

## 1. Asset identity

- **Product id:** `TODO:` (not yet added to `aisles.js` — the CONTACT
  aisle is planned to become a checkout-counter scene per
  `PORTFOLIO_CONTENT_PLAN.md` §"Aisle 04"; proposed ids `magazine-weekly`,
  `magazine-networker`, `magazine-digest`, `magazine-resume`, rendered by a
  new `CheckoutContact.jsx` component)
- **Product type:** magazine cover (four flat DOM/CSS covers, no GLB)
- **What it represents:** the checkout magazine rack — each cover is one
  contact channel, clickable, opening the external link in a new tab.

## 2. Deliverable

- **Format:** four magazine cover PNGs, 800x1040 each (per the template's
  magazine-cover canvas spec). These can ship as flat CSS/SVG placeholder
  covers first (per the content plan) and be swapped for these PNGs once
  produced — same 800x1040 canvas either way.
- **Export:** full-bleed (no transparency) — covers fill the rack slot
  edge to edge.

## 3. Brand voice (shared across all four covers)

Per `_TEMPLATE.md`. Each cover is a parody magazine masthead in the same
retro pop-art system as the boxes: chunky Bungee masthead across the top,
one big flat-illustration "cover story" in the middle, cover-line text
along the sides/bottom (Work Sans, small caps, "INSIDE:" style teases).
Barcode/price-tag corner gag optional per cover (magazines traditionally
carry a price + issue date box — reuse it as a joke price like "$0.00 —
FREE FOR RECRUITERS").

## 4. Per-cover specs

### 4a. ETHAN WEEKLY (channel: email)

- **Links to:** `mailto:ethanmtran35@gmail.com`
- **Masthead:** "ETHAN WEEKLY" in Bungee, ink on cream — a general-interest
  weekly-magazine parody.
- **Hero visual:** a flat pop-art envelope with a small "@" mark, laid out
  as the cover-story hero image.
- **Cover lines:** "INSIDE: HOW TO REACH ME", "SPECIAL ISSUE: INBOX ZERO",
  "ethanmtran35@gmail.com" printed as the issue's featured "recipe" title.
- **Tagline/cover blurb:** "This issue: just email me."
- **Price tag gag:** "$0.00 — REPLIES INCLUDED"
- **Dominant color:** accent `#F0544F`.

### 4b. THE NETWORKER (channel: LinkedIn)

- **Links to:** `https://linkedin.com/in/ethan-tran-5748b025b/`
- **Masthead:** "THE NETWORKER" in Bungee, cream on teal — a
  business/trade-magazine parody.
- **Hero visual:** a flat pop-art handshake or connecting-nodes icon
  (simple line-and-dot network graphic).
- **Cover lines:** "INSIDE: CONNECT WITH ETHAN", "TOP STORY: RESUME
  HIGHLIGHTS", "LinkedIn — ethan-tran".
- **Tagline/cover blurb:** "This issue: let's connect."
- **Price tag gag:** "$0.00 — ENDORSEMENTS FREE"
- **Dominant color:** teal `#1FA9A4`.

### 4c. COMMIT DIGEST (channel: GitHub)

- **Links to:** `https://github.com/okethan35`
- **Masthead:** "COMMIT DIGEST" in Bungee, cream on deep charcoal — a
  tech/programming-magazine parody.
- **Hero visual:** a flat pop-art terminal window or a simple git-branch
  diagram icon rendered as the cover illustration.
- **Cover lines:** "INSIDE: THE FULL COMMIT HISTORY",
  "github.com/okethan35", "FEATURING: Dayger, Boardify, Tunnl Vision,
  LuckyLi, and more".
- **Tagline/cover blurb:** "This issue: every repo, unfiltered."
- **Price tag gag:** "$0.00 — OPEN SOURCE PRICING"
- **Dominant color:** deep charcoal `#2F3236` with teal accent linework.

### 4d. THE RÉSUMÉ (channel: hosted resume PDF)

- **Links to:** `TODO:` hosted resume PDF URL — owner has not provided one
  yet (`CONTENT_FACTS.md`: "Resume PDF hosting URL: TODO"). Do not wire
  this cover to a link until the URL exists; leave it visually complete but
  functionally disabled (or omit from the rack) until then.
- **Masthead:** "THE RÉSUMÉ" in Bungee, ink on mustard — a
  glossy-profile-magazine parody ("person of the year" cover convention).
- **Hero visual:** a flat pop-art document/page icon with a simple
  checklist or seal, echoing the diploma-box seal motif from
  `experience-ucla-diploma.md` for series consistency.
- **Cover lines:** "INSIDE: THE FULL STORY", "EDUCATION, EXPERIENCE,
  PROJECTS — ALL IN ONE ISSUE".
- **Tagline/cover blurb:** "This issue: the whole résumé, no paywall."
- **Price tag gag:** "$0.00 — PDF DOWNLOAD"
- **Dominant color:** mustard `#F4C542`.

## 5. Back face layout

Not applicable — magazines are single-face DOM/CSS elements on the rack
(per `PORTFOLIO_CONTENT_PLAN.md`, "no 3D needed"); only the 800x1040 cover
face is produced.

## 6. Copy summary table

| Slot | ETHAN WEEKLY | THE NETWORKER | COMMIT DIGEST | THE RÉSUMÉ |
|------|--------------|----------------|----------------|-------------|
| Channel | Email | LinkedIn | GitHub | Resume PDF |
| Link | mailto:ethanmtran35@gmail.com | linkedin.com/in/ethan-tran-5748b025b/ | github.com/okethan35 | `TODO:` PDF URL |
| Tagline | This issue: just email me. | This issue: let's connect. | This issue: every repo, unfiltered. | This issue: the whole résumé, no paywall. |
| Dominant color | accent `#F0544F` | teal `#1FA9A4` | deep charcoal `#2F3236` | mustard `#F4C542` |

## 7. Color assignment across the set

Each cover uses one dominant token per section 4 above so the rack reads
as four distinct magazines at a glance, while all four share the same
cream `#FFF5E0` cover-line text blocks and ink `#2B1B17` body copy for
series cohesion — same rule the boxes use (2–3 tokens + cream/ink per
item), just one dominant token swapped per title.

## 8. Reference

New asset type — no existing magazine art in `public/models/` to rhyme
with; follow the 800x1040 canvas and general masthead/cover-line layout
convention described in `_TEMPLATE.md` §2 and §4. Keep proportions
consistent across all four so they sit evenly in the rack.
