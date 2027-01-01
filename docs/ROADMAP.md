# Roadmap

Based on an audit of the production build on 2026-12-29. The table below is from
before the speed work in Phase 1.

## Where it stands

**The site is live** at https://okethan35.github.io. Every push to `main` checks,
builds and deploys it.

| Finding | Measured |
|---|---|
| Live 3D canvases on the shelves | 13, near the browser limit of about 16 |
| Texture data uploaded to the GPU for the shelves | About 530 MB with 12 products, because each canvas uploads its own copy |
| Canvas for an opened product | 2400 × 3000 pixels, redrawn on every frame even when nothing moves |
| Smoothness on an RTX 3070 | Good: 95% of frames within 13.4 ms while opening, turning and closing |
| JavaScript loaded before the storefront is usable | 1.3 MB (about 390 KB compressed), including all of Three.js |
| Time from clicking the door to using the store | About 4.7 s of animation |
| 3D products showing the generic Ethan box instead of their own | 9 of 13 |
| What phone visitors get | A cropped storefront, then a "coming to mobile" panel |

The animation is fine on a gaming PC. The risk is on ordinary laptops, where the
memory and constant redrawing matter. That hasn't been tested on one yet.

## Phase 0: Go live

- [x] Add a GitHub Actions workflow that lints, builds `portfolio/` and deploys
- [x] Switch the Pages source from "branch" to "GitHub Actions"
- [x] Merge this branch into `main`
- [x] Add a tab icon, a description and a social preview image
- [x] Update outdated copy from the latest resume

**Done when** the storefront loads at okethan35.github.io and a push to `main`
updates it.

## Phase 1: Make it fast (done 2026-12-29)

Shelves are now images, and one live model appears only while a product is open.
Details are in [ARCHITECTURE.md](ARCHITECTURE.md).

| | Before | After |
|---|---:|---:|
| 3D canvases while browsing | 13 | 0 |
| 3D canvases with a product open | 14 | 1 |
| Shelf textures on the graphics card | About 530 MB | 0 |
| Redraws per second with a product open and still | 76 | 0 |
| First script file | 1,324 KB | 334 KB |
| Model files | 5.0 MB | 1.0 MB |

Laptops without good 3D now get the full store with front and back images.

**Left for later**

- [ ] Test on an ordinary laptop with integrated graphics. Only an RTX 3070 has been
      measured.
- [x] Shrink the remaining PNG images. They went from about 4 MB to 0.75 MB.

**Second round (2026-12-29).** Four test passes covered speed, looks, behavior and
code. `npm run verify` now checks what they found.

| Longest freeze, RTX 3070 | Before | After |
|---|---:|---:|
| Store appearing, first visit | About 350 ms | 51–69 ms |
| Opening the spice rack | 310–430 ms | 142–244 ms |

**Box art to correct** (needs Ethan's decision, then `npm run sprites`)

- [x] Ethan box: redrawn from scratch as a cereal box, `art/ethan/box.html`.
- [x] Dayger box: "five agents" is now six. The panels still list five, because the
      sixth is the orchestrator that runs them.
- [ ] Dayger box: "no bullshit" on the front;
      5:31 AM on the front but 8:31 AM on the back.
- [x] Kaylin box: new art, and its QR code opens her site.

The 4.7-second entrance stays: Ethan likes it.

## Phase 2: Make it look finished

1. [x] **Tell visitors the boxes turn.** Added a "Turn it around" button and dragging.
2. [x] **Phones and tablets.** Everyone gets the store now. Phones show two products per
       shelf, open them over an info sheet, and swipe between aisles. Checked in an
       emulator only, so try it on a real iPhone and Android phone.
3. [x] **Storefront.** It now sits on a tiled street with a sidewalk, two window
       displays and a "Come on in" cue. The store was redrawn to match, and the doors
       open onto stocked shelves.
4. [x] **Empty shelves.** Everyday groceries fill every shelf around Ethan's products, made
       the same way so they blend in. Only the name tags show what opens. Each aisle sells one
       kind of thing: cereal, milk and juice, pantry goods.
5. [x] **Spice rack preview.** The shelf shows a photo of the real 3D rack, between racks of
       ordinary spices.
6. [x] **Shelf labels.** Each product has a name tag on the shelf edge.
7. [x] **Checkout.** One checkout lane: a magazine rack, a belt with the products you opened,
       and a register that prints them on a receipt with contact links.
8. [x] **Room seams.** The wall is one piece now, and the light stays with the window.
9. [x] **Walking between aisles** past a column with signs, instead of a flash. Each aisle has
       its own colors.
10. [x] **Entrance.** The whole street moves, and the doors open onto the real shelves.
11. [x] **Tote.** A canvas bag of groceries with the store on the front and a shopping list of
       the tools on the back.
12. [ ] **Opened products.** "Back to Shelf" covers the navigation sign. Fade the sign
       out while a product is open.

## Phase 3: Finish the products

Make **one shape per family and one art file per product**, as the spice jars already
do (see [3D_MODELS.md](3D_MODELS.md)). Every face needs art, since boxes turn.

| # | Product | Shape | New shape? | Brief | Blocked by |
|---|---|---|---|---|---|
| 1 | Boardify | Cereal box | No | [Built](design_specs/boardify-box.md) | |
| 2 | Tunnl Vision | Cereal box | No | [Built](design_specs/tunnl-vision-box.md) | Ethan's approval |
| 3 | HubIQ | Carton | Yes, from known facts | Built | Duties, branding |
| 4 | Flute Technologies | Carton | No | [Built](design_specs/experience-flute-carton.md) | |
| 5 | UCLA Bionics Lab | Carton | No | [Built](design_specs/experience-bionics-lab-carton.md) | |
| 6 | UCLA Law School | Carton | No | [Built](design_specs/experience-ucla-law-carton.md) | |
| 7 | UCLA + OCC | Carton | No | [Built](design_specs/experience-ucla-occ-carton.md) | |
| 8 | Sous Chef | Carton | Yes, from known facts | [Draft](design_specs/experience-sous-chef-box.md) | Dates, kitchen, duties |

Optional additions from the latest resume: [Customer Churn](design_specs/customer-churn-can.md)
as a can, and **gocache**, the Go key-value store, which has no brief yet.

The carton was the only new shape needed. UCLA + OCC was going to be a diploma box, but a
half-and-half carton fits the milk shelf. The June design doc proposed coffee bags for jobs. The July content plan replaced them with cartons, and
this roadmap follows July.

**How they get made**

1. Lay out all six faces as HTML and SVG in `portfolio/art/<name>/box.html`. Text
   stays editable.
2. Run `node scripts/build-box.mjs <name>` to build the model. No Blender needed (see
   [3D_MODELS.md](3D_MODELS.md#boxes-and-cartons)).

**Done when** every clickable product has its own art on every side, and the Ethan box
appears only as About the Maker.

## Phase 4: Polish

- [x] Respect `prefers-reduced-motion`
- [ ] Close products with Escape, and keep keyboard focus inside the open panel
- [ ] Add a plain-text version of the content for search engines and screen readers
- [ ] Run the shelf check in GitHub Actions
- [ ] Delete the remaining old debug scripts and `ShelfScreen.backup.jsx`

## Needed from Ethan

| Item | Why |
|---|---|
| HubIQ duties, tools and branding | The product only says "Software engineer at HubIQ" |
| Sous Chef end date, kitchen and duties | The product has almost no copy |
| Add gocache or Customer Churn? | Both are on the resume but not in the store |
| Current résumé PDF, with or without a phone number | The Résumé magazine stays off the rack until it has a link |

