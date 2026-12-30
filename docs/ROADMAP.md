# Roadmap

Based on an audit of the production build on 2026-12-29. The table below is from
before the speed work in Phase 1.

## Where it stands

**The site is offline.** https://okethan35.github.io returns a 404. GitHub Pages
serves the root of `main`, but the app is in `portfolio/` and has to be built
first. Nothing builds it.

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
- [ ] Switch the Pages source from "branch" to "GitHub Actions"
- [ ] Merge this branch into `main`
- [ ] Replace the Vite icon and missing description, and
      add a social preview image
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

- [x] Ethan box, back: "Limited Editon" is now "Limited Edition".
- [x] Dayger box: "five agents" is now six. The panels still list five, because the
      sixth is the orchestrator that runs them.
- [ ] Dayger box: "no bullshit" on the front;
      5:31 AM on the front but 8:31 AM on the back.
- [ ] Kaylin box: "Scan for case studies" sits beside what looks like a fake QR code.

The 4.7-second entrance stays: Ethan likes it.

## Phase 2: Make it look finished

1. [x] **Tell visitors the boxes turn.** Added a "Turn it around" button and dragging.
2. [ ] **Phones and tablets.** Shelves are images now, so they can run anywhere. Scale the
       storefront to the screen, show one shelf column, and open products as a full
       page. This removes the "coming to mobile" panel.
3. [ ] **Storefront.** It floats on a plain red page. Add a sidewalk, sky or
       neighboring shops, something visible through the glass, and a cue to click.
4. [ ] **Empty shelves.** Experience has one box alone on its bottom shelf and
       Ingredients has two bare shelves. Fill
       them with decorative stock or use shorter cabinets.
5. [ ] **Spice rack preview.** The shelf image is blurry, has visible background
       squares and doesn't match the real rack. Render it from the actual 3D rack.
6. [ ] **Shelf labels.** Put a name tag under each product so visitors can scan the
       shelf without opening every box.
7. [ ] **Checkout.** Fill the empty counter and blank register keys, and make the
       magazine text readable.
8. [ ] **Room seams.** The parallax background shows a dark band mid-wall in aisles 02
       and 03.
9. [ ] **Opened products.** "Back to Shelf" covers the navigation sign. Fade the sign
       out while a product is open.

## Phase 3: Finish the products

Make **one shape per family and one art file per product**, as the spice jars already
do (see [3D_MODELS.md](3D_MODELS.md)). Every face needs art, since boxes turn.

| # | Product | Shape | New shape? | Brief | Blocked by |
|---|---|---|---|---|---|
| 1 | Boardify | Cereal box | Script exists | [Ready](design_specs/boardify-box.md) | |
| 2 | Tunnl Vision | Cereal box | No | [Ready](design_specs/tunnl-vision-box.md) | |
| 3 | hubIQ | Carton | Yes | Not written | Duties, dates, branding |
| 4 | Flute Technologies | Carton | No | [Ready](design_specs/experience-flute-carton.md) | |
| 5 | UCLA Bionics Lab | Carton | No | [Ready](design_specs/experience-bionics-lab-carton.md) | |
| 6 | UCLA Law School | Carton | No | [Ready](design_specs/experience-ucla-law-carton.md) | End date |
| 7 | Break Through Tech | Carton | No | [Ready](design_specs/experience-btt-carton.md) | Keep it? It's not on the latest resume |
| 8 | UCLA + OCC | Diploma box | Yes | [Ready](design_specs/experience-ucla-diploma.md) | |
| 9 | Sous Chef | Stock carton | No | [Draft](design_specs/experience-sous-chef-box.md) | Dates, kitchen, duties |

Optional additions from the latest resume: [Customer Churn](design_specs/customer-churn-can.md)
as a can, and **gocache**, the Go key-value store, which has no brief yet.

The nine products need two new shapes: a carton and a diploma box. The June design doc
proposed coffee bags for jobs. The July content plan replaced them with cartons, and
this roadmap follows July.

**How they get made**

1. Run Blender from scripts, starting from the existing `build_cereal_box.py`. Copy the
   Blender sources into the repository first, since they exist in one place only.
2. Lay out all six faces as HTML and SVG using the design tokens, then export one 2048²
   atlas with Playwright. Text stays editable.
3. **Make Boardify first and approve it** before the rest, so style changes happen once.
4. Do the carton family next, then the diploma box.

**Done when** every clickable product has its own art on every side, and the Ethan box
appears only as About the Maker and its decorative copy.

## Phase 4: Polish

- [ ] Respect `prefers-reduced-motion`. A helper exists but nothing calls it
- [ ] Close products with Escape, and keep keyboard focus inside the open panel
- [ ] Add a plain-text version of the content for search engines and screen readers
- [ ] Run the shelf check in GitHub Actions
- [ ] Delete the remaining old debug scripts and `ShelfScreen.backup.jsx`

## Needed from Ethan

| Item | Why |
|---|---|
| hubIQ start date, duties, tools and branding | The product only says "Software engineer at hubIQ" |
| UCLA Law School end date, if it ended | The resume says "Present" but predates hubIQ |
| Sous Chef end date, kitchen and duties | The product has almost no copy |
| Keep Break Through Tech? | It isn't on the latest resume, and its duties overlap with UCLA Law |
| Add gocache or Customer Churn? | Both are on the resume but not in the store |
| Current résumé PDF, with or without a phone number | The Résumé magazine has nothing to link to |
| Tunnl Vision repository or demo link | The product has no link |
