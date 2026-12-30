# Design Spec — Customer Churn (canned good, ML project)

## 1. Asset identity

- **Product id:** `TODO:` (not yet added to `aisles.js` — proposed
  `project-customer-churn`; could sit in featured aisle or a future data
  projects shelf per `PORTFOLIO_CONTENT_PLAN.md`'s canned-good type)
- **Product type:** canned good (wraparound label)
- **What it represents:** a logistic-regression customer-churn prediction
  project (Jupyter), Jan 2026.

## 2. Deliverable

- **Format:** wraparound label PNG, 1024x1280 (unrolled cylinder label —
  matches the box canvas convention until a can-specific UV export size is
  confirmed), for a canned-good GLB (new model — a simple tin-can
  silhouette, not yet in the repo).
- **Export:** full-bleed (no transparency).

## 3. Brand voice

Per `_TEMPLATE.md`, with a canned-goods twist: a classic tin-can label
band (top/bottom rim rings in a solid color, main label wrap in the
middle) instead of a box-front layout. The "nutrition facts" convention
here doubles as an actual data/model spec — the joke writes itself for an
ML project.

## 4. Front face layout

- **Masthead:** "CUSTOMER CHURN" in Bungee, cream on deep charcoal, on the
  main label band.
- **Hero visual:** a flat pop-art funnel/drain icon with small figure
  shapes disappearing into it — represents churn (customers leaving),
  paired with a simple ascending bar-chart icon for the predictive model.
- **Tagline:** "Predicting who's about to walk."
- **Badge:** small can-top stamp "LOGISTIC REGRESSION" (true: model type
  used, per `CONTENT_FACTS.md`).

## 5. Back face layout

Nutrition-facts panel (data-spec convention):

| Line | Value |
|------|-------|
| Model | Logistic regression |
| Notebook | Jupyter |
| Built | Jan 2026 |
| Serving | 1 prediction |
| Repo | github.com/okethan35/customer-churn |

Story paragraph: a churn-prediction model built in a Jupyter notebook —
logistic regression on customer data to flag who's likely to leave before
they do.

## 6. Copy table

| Slot | Text |
|------|------|
| Name | CUSTOMER CHURN |
| Sub-line | Churn Prediction (ML) |
| Tagline | Predicting who's about to walk. |
| Badge | LOGISTIC REGRESSION |
| Back bullets | Logistic regression · Jupyter · Jan 2026 · public repo |

## 7. Color assignment for THIS product

Dominant deep charcoal `#2F3236` (data/serious tone, tin-can rim), teal
`#1FA9A4` accent on the chart/funnel icon, cream `#FFF5E0` label
background, ink `#2B1B17` text. No hero red or mustard — keep this
visually distinct from the food-origin products. `TODO:` no `color` yet
exists in `aisles.js` for this product.

## 8. Reference

No existing canned-good GLB in the repo — new model. Reuse the box canvas
convention (1024x1280) for the wraparound label until a can-specific UV
layout/export size is confirmed.
