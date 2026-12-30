# 3D models

## Inventory

| File | Used by | Size | Texture | Status |
|---|---|---:|---|---|
| `ethan_cereal_box.glb` | About the Maker, **and 9 products with no art of their own** | 488 KB | 2048² | Final for About only |
| `cereal_box_dayger.glb` | Dayger | 553 KB | 4096² | Final, texture too large |
| `cereal_box_kaylin.glb` | Kaylin Tran | 875 KB | 2048² | Final |
| `tote_bag_grocery_store.glb` | This site | 2.8 MB | 4096² and 2048² | Final, needs optimizing |
| `spice_jar.glb` | 15 jars | 70 KB | Swapped per jar | Final |

Files live in `portfolio/public/models/`. The list of models still to make is in
[ROADMAP.md](ROADMAP.md#phase-3-finish-the-products).

## Requirements

- glTF 2.0 binary (`.glb`), no Draco compression
- Origin at bottom center, transforms applied
- Matte lit materials. No transmission, no emission
- Textures 2048² at most, and under 500 KB per file
- **Every side designed.** Opening a product and clicking it turns it 180°, which
  shows the back and one narrow side on the way round

## One shape, many products

The spice rack uses one jar model for 15 products and swaps the art at runtime. New
products should work the same way: **one model per shape, one art file per product.**
A copy change then means a new image, not a new export.

- **Jars** swap two images, the label and the lid. Parts are found by mesh name
  (`Glass`, `Contents`, `Lid`, `Label`, `LidTop`).
- **Boxes and cartons** need art on every face, so each product gets one full atlas.

### Cereal box

12 × 8 × 2.5 inches. The script `build_cereal_box.py` maps it to a 2048² atlas
(pixels from the top left):

| Face | x | y |
|---|---|---|
| Right side | 0–243 | 243–1267 |
| Back | 243–1024 | 243–1267 |
| Left side | 1024–1267 | 243–1267 |
| Front | 1267–2048 | 243–1267 |
| Top | 243–1024 | 0–243 |
| Bottom | 1267–2048 | 1267–1510 |

Extend art 8 px past each edge so seams don't show.

The Dayger and Kaylin boxes were exported separately with their own scale and
rotation. Check the face mapping before reusing their art on a shared box.

## Source files

These are only on Ethan's computer, in `Downloads/`, and aren't backed up by this
repository:

- `portfolio/*.blend`: Dayger, Kaylin, jar and tote
- `ethan_cereal_box.blend`
- `build_cereal_box.py`
- `PRODUCT_DESIGN_DOC.md`: front and back panel anatomy, eight colorways

Blender 5.0 is installed and can run scripts without opening its window.

## Adding a product

1. Write the art brief from [design_specs/_TEMPLATE.md](design_specs/_TEMPLATE.md).
   Copy comes only from [CONTENT_FACTS.md](CONTENT_FACTS.md).
2. Make the label art, then the model if the shape is new.
3. Add the entry to `portfolio/src/data/aisles.js`.
4. For a new model, run `npm run sprites` with the dev server up, then raise
   `SPRITE_VERSION` in `portfolio/src/data/shelfFrames.js`. Products that reuse a
   model share its images and need nothing.
5. Run the shelf and product checks, then look at the screenshots.

For scale, placement and hanging items, copy the settings of a similar product in
`aisles.js`, then check it with `node scripts/verify-product.mjs`.

Keep textures at 2048² and in WebP. If a re-exported model still looks old,
hard-reload with the browser cache disabled.
