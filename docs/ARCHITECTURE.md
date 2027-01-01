# Architecture

## Flow

```
main.jsx
└─ App.jsx                  loading screen, storefront, transition into the store
   ├─ StorefrontHero.jsx    SVG storefront; the doors open with GSAP
   └─ ShelfScreen.jsx       lazy-loaded
      └─ GroceryStore3D.jsx aisles, selection, zoom, modal
         ├─ ShelfUnit             wooden cabinet for aisles 01 to 03
         │  └─ ShelfProduct.jsx   one image per product
         ├─ CheckoutContact.jsx   aisle 04, plain HTML and CSS
         ├─ OpenedProduct.jsx     still image, then the live 3D model
         └─ SpiceRack3D.jsx       full-screen rack, 15 jars in one canvas
                                  (SpiceRackFlat.jsx without 3D)
```

In development, `?capture=shelf` and `?capture=1` load `ShelfCaptureApp.jsx` and
`SpriteCaptureApp.jsx` instead. `npm run sprites` photographs those pages.

**Shelves are images. Live 3D exists only while something is open**, in one canvas.
Three.js downloads in the background after the storefront appears, and each product's
model is fetched when the pointer or keyboard focus reaches it.

## Content

Everything on the shelves comes from `portfolio/src/data/aisles.js`. The field
list is in the comment at the top of that file. There is no CMS.

A product renders in one of three ways:

| Fields | Result |
|---|---|
| `modelPath` | Still image of the model; opens in 3D |
| `previewImage` | Flat image, clickable |
| `previewImage` and `decorative: true` | Flat image, not clickable |

## Opening a product

1. The card starts at the product's shelf position and scales up over 0.8 s.
2. A still image covers the zoom, so the browser isn't scaling a live canvas.
3. After 900 ms, once the model has drawn a frame, it replaces the still instantly.
   A turn requested earlier plays now, where it can be seen.
4. Visitors turn it by clicking, dragging or pressing "Turn it around". The canvas
   draws only while something moves.
5. Closing stops any zoom in progress, turns the product to the front and flies it
   back. The shelf image returns in the same tick the card disappears.

If 3D is missing, slow or crashes, the front and back stills flip over like a card instead.

`utils/openedLayout.js` sizes the product and its panel to the window so they never
overlap. It needs `openedSize` from `shelfFrames.js`.

Visitors who ask for reduced motion get short fades instead of the zoom and the aisle
slide, and a fade into the store instead of the entrance.

A product leaves and lands wearing its shelf picture, shadow included (`ShelfStill`,
used by both the shelf and `OpenedProduct`). It changes into the live model and back while
it moves, because a change that small only shows when nothing else is moving. At touchdown
the two pictures trade places in one frame. For that to be invisible they must line up:
`LANDINGS` in `shelfFrames.js` has the measured numbers for each shape, and
`npm run verify` checks them against the stills.

### How an opened product moves

`utils/heft.js` moves it with springs, so it has weight: it settles at a slight angle,
tilts toward the mouse, swings a little past on a turn, and keeps spinning after a flick.
The numbers to tune are at the top of that file. `ProductModel3D` asks for frames only
until it comes to rest. With reduced motion it stands flat and only follows a drag. The
stills that replace 3D on weak computers don't use any of this.

### A closer look

Clicking the front turns the product. Clicking the back, or "Look closer", brings it up to
fill the window (`getClosePosition`). It stands flat there, and can also rest on its narrow
sides. Escape, a click, or "Step back" returns it. The camera zooms in while the canvas
shrinks on the page by the same amount, so the print gets several times the pixels without
a bigger canvas. Text on a box should be at least 22px in its `box.html` to be readable
up close on a small laptop.

## Changing aisles

All four aisles sit side by side in one strip. GSAP slides the strip on the main
thread. One number (`walkRef.at`) places the shelves, floor, ceiling and wall, and the wall moves at 85% of the
speed for parallax.

The view behind the checkout (`StoreView.jsx`) is a still SVG in the same perspective as
the floor and ceiling. `utils/roomPerspective.js` holds the numbers it shares with the CSS.

## Links

Every aisle and product has an address, such as `#experience` or `#dayger`
(`utils/places.js`, made from the titles). `useStoreHistory` adds to the browser's history,
so Back closes a product and walks back. A link to somewhere inside skips the storefront.

## Sounds

`utils/sounds.js` makes every sound in code, so there are no audio files. The quiet room and the fridge's hum (`startRoom`) loop until the sound is off or the tab is hidden. Components call
`playSound(name)` from `utils/playSound.js`, which also holds the mute setting. Sounds only
follow something the visitor did. The checkout and entrance sounds are timed to their
animations, so change them together.

## Who gets 3D

| Device | Gets |
|---|---|
| Any device with a real GPU, phones included | The store, with live 3D products |
| Any device without one | The same store, with front and back images |

`utils/deviceDetection.js` decides. A strong GPU overrides low CPU and memory
readings, because privacy browsers under-report those.

## Phones

`utils/windowShape.js` names the window's shape: `phone` (upright), `short` (a phone held
sideways) or `full`. The media queries marked "phone" in the CSS files use the same sizes,
so change them together.

- **Shelves** (`ShelfUnit.jsx`): products are shared out evenly, two to a shelf when upright.
  Sideways there are two shelves instead of three. The tote stands in a row, because hanging
  it would cover a product. Narrow tablets do that too.
- **Opened products** (`openedLayout.js`): upright, the info is a sheet under the product.
- **Checkout** (`CheckoutContact.jsx`): a smaller stage without the belt, so the receipt
  stays readable.
- **Swiping** walks between aisles. It cancels the browser's own gesture, or the browser
  ignores the next tap after a quick flick.
- Use `dvh`, not `vh`. A phone's toolbars cover the bottom of `100vh`.

## Rules learned the hard way

- **Don't hide the store before the entrance.** `App.jsx` keeps it at 0.2% opacity so
  it is drawn early. Hidden, its first drawing froze the reveal for 350 ms.
- **Spice jars are picked with real buttons placed over the canvas.** `utils/rackView.js` works
  out the camera and where every jar is, so change sizes there and both stay together. The rack
  opens from its shelf photo, so keep the folded rack looking like the photo.
- **Keep images near their display size.** Spice jars' wraps are 1600 px wide and magazine
  covers 800 px.
- **Never use a drei `Environment` preset.** It crashes the WebGL context on
  Windows Chrome.
- **Browsers allow about 16 WebGL contexts.** Don't put live canvases on the shelves.
- **Keep `offsetSize: true` on the opened product's canvas.** Without it, the canvas
  measures its zoomed size and vanishes when the window is resized.
- **Keep the sprite swap instant.** Any crossfade shows both layers and flickers.
- **Keep the lighting equal in `FocusedProduct3D`, `SpriteCaptureApp` and
  `ShelfCaptureApp`**, then run `npm run sprites` and `npm run stock`. Otherwise the swap is visible.

Failed approaches are described in full in
[archive/PROJECT_NOTES_2026-08.md](archive/PROJECT_NOTES_2026-08.md).
