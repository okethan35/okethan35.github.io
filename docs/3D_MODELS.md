# 3D models

## Inventory

| File | Used by | Size | Texture | Status |
|---|---|---:|---|---|
| `carton_hubiq.glb`, `carton_sous_chef.glb` | HubIQ, Sous Chef | 118 KB, 95 KB | 2048² | Only confirmed facts. Art: `art/hubiq/`, `art/sous_chef/` |
| `cereal_box_ethan.glb` | About the Maker | 236 KB | 2048² | Final. Art: `art/ethan/` |
| `cereal_box_dayger.glb` | Dayger | 212 KB | 2048² | Redrawn from the original. Art: `art/dayger/` |
| `cereal_box_boardify.glb` | Boardify | 218 KB | 2048² | Final |
| `cereal_box_kaylin.glb` | Kaylin Tran | 178 KB | 2048² | New art, waiting for approval |
| `cereal_box_tunnl_vision.glb` | Tunnl Vision | 216 KB | 2048² | Waiting for approval |
| `carton_flute.glb` | Flute Technologies | 130 KB | 2048² | Final |
| `carton_bionics_lab.glb` | UCLA Bionics Lab | 150 KB | 2048² | Final |
| `carton_ucla_law.glb` | UCLA Law School | 140 KB | 2048² | Final |
| `carton_ucla_occ.glb` | UCLA + OCC | 160 KB | 2048² | Final |
| `bag_tote.glb` | This site | 435 KB | 2048² | Final |
| `spice_jar.glb` | Nothing now | 70 KB | | The first spice jar. The 15 glass jars are shaped in code (`src/utils/jarShape.js`), with art from `art/spices/jar.js`: `npm run spices` |

Files live in `portfolio/public/models/`. The list of models still to make is in
[ROADMAP.md](ROADMAP.md#phase-3-finish-the-products).

## Requirements

- glTF 2.0 binary (`.glb`), no Draco compression
- Transforms applied. The site centers the model itself
- Matte lit materials. No transmission, no emission
- Textures 2048² at most, and under 500 KB per file
- **Every side designed.** Opening a product and clicking it turns it 180°, which
  shows the back and one narrow side on the way round

## One shape, many products

The spice rack uses one jar model for 15 products and swaps the art at runtime. New
products should work the same way: **one model per shape, one art file per product.**
A copy change then means a new image, not a new export.

- **Jars** swap two images: a `wrap` that goes all the way around, and the top of the `lid`.
  They are drawn flat, with a dark outline and a hard shadow, like the rest of the store.
- **Boxes and cartons** need art on every face, so each product gets one full atlas.

### Boxes and cartons

To design a box in HTML, copy `portfolio/art/boardify/` and edit `box.html`, which has
one section per side. Then run this from `portfolio/`:

```bash
node scripts/build-box.mjs <name>
```

It writes `public/models/cereal_box_<name>.glb`. To start from finished images instead,
use the script it calls:

`portfolio/scripts/build_cereal_box.py` turns six flat images into a finished `.glb`. It
needs Python and Pillow, not Blender. From `portfolio/`:

```bash
python scripts/build_cereal_box.py --sizes
python scripts/build_cereal_box.py <art folder> public/models/cereal_box_<name>.glb
```

The first command prints the size to draw each image at. The second reads `front`,
`back`, `left`, `right`, `top` and `bottom` from the folder. Draw each one upright, as
seen facing that side. The script adds the 8 px bleed, and stops if a side is missing,
stretched or see-through.

The default is 8 × 12 × 2.5, the same as the Dayger and Kaylin boxes, so use
`modelScale: 0.18` and `modelRotation: [0, 0, 0]`. For another shape, add
`--size WIDTH HEIGHT DEPTH`.

### Milk cartons

Jobs and school in the Experience aisle are milk cartons. Copy `portfolio/art/flute/` and run the
same command. A `#roof` section in `box.html` makes it a carton, saved as
`carton_<name>.glb`. Cartons have `#roof`, `#gable` and `#fin` instead of `#top`, and
share their fonts and sizes through `art/carton.css`. The roof and gable are cut to a
slope, so keep their text near the middle. Use `modelScale: 0.18` and
`modelRotation: [0, 0, 0]`.

### The tote bag

The store's tote is `portfolio/art/tote/box.html`, built with the same command. A `#strap`
section makes it a bag. `scripts/build_tote.py` bends the cloth, handles and groceries into
shape, and shades them in the vertex colors. The site centers models on their full width, so
keep the groceries even on both sides or the bag slides off its nail.

## Source files

These are only on Ethan's computer, in `Downloads/`, and aren't backed up by this
repository:

- `portfolio/*.blend`: Dayger, the old Kaylin box, jar and old tote
- `ethan_cereal_box.blend`: the first Ethan box
- `build_cereal_box.py`: the old Blender version, replaced by the script above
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

## Shelf stock

The groceries around Ethan's products are images only. Their art is
`portfolio/art/stock/stock.html`, and `src/data/shelfStock.js` says which shelf gets what.
Their shadows are part of the pictures, because CSS filters on this many items slow the
opening zoom. The spice racks are photos of the 3D rack (`src/RackCaptureApp.jsx`), so run it after
changing a jar too. After changing the art, run `npm run stock` with the dev server running, then bump
`STOCK_VERSION`. Keep brand names and claims about Ethan off them.
`ShelfUnit` only places whole items, slightly crooked and in mixed sizes (`STOCK_SIZE`), and adds cabinets on both sides to fill the window.
