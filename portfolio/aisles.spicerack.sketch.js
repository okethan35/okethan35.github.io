// ─────────────────────────────────────────────────────────────────────────
// SKETCH v2: Ingredients aisle as a single "spice rack" of glass jars.
//
// Texture approach (matching the bamboo-lid glass-jar reference):
//   - Each jar paints ONLY a small front label panel (512x768). No 360 wrap.
//   - The lid is a separate small wood texture (256x256, or 512 with a logo).
//   - The glass body is a MATERIAL, not a texture.
//   - The "contents" are a colored inner cylinder tinted per-tech — this is
//     what gives each jar its identity at a glance, like the spice colors in
//     the reference photo (paprika red, turmeric yellow, etc.).
//
// Interaction:
//   - Click the rack → zoom in (existing focus flow).
//   - Hover a jar → it raises + a DOM name modal appears.
//   - Click a jar → in-experience detail panel. NEVER leaves the site;
//     the tech's url is shown INSIDE the panel as a normal link.
//
// Adjust field names to match what GroceryStore3D / the shared-canvas path
// actually read. Intent: component stays generic, you only edit this file.
// ─────────────────────────────────────────────────────────────────────────

// One jar, authored from a shared template. Per-jar you vary only:
//   - labelTexture (the 512x768 front panel PNG)
//   - contentsColor (the inner-cylinder tint = the jar's at-a-glance identity)
//   - copy (name, level, blurb, usedIn) + url for the detail panel
const makeSpice = ({
  id,
  name,             // hover modal + detail panel title
  contentsColor,    // tint of the inner "contents" cylinder (hex).
                    // Use the tech's brand color so the rack reads as a
                    // row of distinct colors, like the spice photo.
  level,            // "potency" 1–5 — drives a graphic on the front label
  years,            // optional, for the detail panel
  url,              // official site — rendered as a link INSIDE the panel,
                    // <a target="_blank" rel="noopener noreferrer">.
                    // Never used to auto-navigate away.
  usedIn = [],      // project ids/titles for the panel body
  blurb,            // 1–2 sentences for the panel
  rackSlot,         // {row, col} position WITHIN the rack
  labelTexture,     // path to the 512x768 front-label PNG
}) => ({
  id,
  name,
  contentsColor,
  level,
  years,
  url,
  usedIn,
  blurb,
  rackSlot,
  labelTexture,
});

export const ingredientsAisle = {
  id: 'ingredients',
  index: 3,
  label: 'INGREDIENTS',
  accent: '#F4C542', // yellow, per the spec's aisle color
  represents: 'Technical skill breakdown',

  // The aisle has ONE product: the rack. It behaves like any other focusable
  // shelf product (click → zoom), so it carries the usual product fields.
  products: [
    {
      id: 'spice-rack',
      title: 'Spice Rack',
      subtitle: 'Ingredients & Tools',
      color: '#F4C542',
      description:
        'The stack, jar by jar. Hover a spice to see what it is; ' +
        'click for where and how it gets used.',
      tech: [], // the techs live in `spices` below, not here
      shelfPosition: { row: 1, col: 1 }, // where the rack sits on the plank

      // 3D fields — the rack model itself.
      modelPath: '/models/spice_rack.glb',
      modelScale: 1.0,        // tune on shelf; remember focus renders * 0.5
      modelRotation: [0, 0, 0],
      useModal: false,        // detail lives at the jar level, not the rack

      // Marks this as the interactive rack so the component branches into the
      // shared-canvas hover/raise/label behavior, not the normal focus path.
      kind: 'spice-rack',

      // Shared jar assets — geometry + non-varying textures used by EVERY jar.
      // Only labelTexture and contentsColor differ per jar.
      jarAssets: {
        jarModel: '/models/spice_jar.glb', // one tall cylindrical jar, reused
        lidTexture: '/textures/spices/lid_bamboo.png', // 256x256 wood lid
        // Glass material: keep cheap on the shelf. A simple transparent
        // standard material. Avoid MeshPhysicalMaterial transmission here —
        // it's heavy and shader-dependent (see the ANGLE notes in project notes).
        glass: {
          type: 'standard',     // not 'physical'/transmission on shelf
          opacity: 0.35,
          roughness: 0.1,
          color: '#FFFFFF',
        },
      },

      // Interaction tuning (read by the rack component).
      interaction: {
        sharedCanvas: true,        // render rack + all jars in ONE canvas
        hoverRaiseY: 0.12,         // world-units lift on hover (tune to model)
        hoverRaiseDuration: 0.35,  // seconds, pairs with power2.out
        hoverScale: 1.04,          // subtle bump
        dimOthers: 0.6,            // opacity of non-hovered jars (0–1)
        openPanelOnClick: true,    // click → in-experience detail panel
        externalNavOnClick: false, // never leave the site
      },

      // The jars. Add a tech = add an entry. contentsColor is what makes the
      // rack read as a palette; labelTexture is the only painted surface.
      spices: [
        makeSpice({
          id: 'react',
          name: 'React',
          contentsColor: '#61DAFB',
          level: 5,
          years: 3,
          url: 'https://react.dev',
          usedIn: ['portfolio-3d', 'flute-internship'],
          blurb: 'Component model + hooks for everything UI.',
          rackSlot: { row: 0, col: 0 },
          labelTexture: '/textures/spices/react_label.png', // 512x768
        }),
        makeSpice({
          id: 'node',
          name: 'Node.js',
          contentsColor: '#83CD29',
          level: 4,
          years: 2,
          url: 'https://nodejs.org',
          usedIn: ['flute-internship'],
          blurb: 'Server runtime for APIs and tooling.',
          rackSlot: { row: 0, col: 1 },
          labelTexture: '/textures/spices/node_label.png',
        }),
        makeSpice({
          id: 'gsap',
          name: 'GSAP',
          contentsColor: '#0AE448',
          level: 4,
          years: 2,
          url: 'https://gsap.com',
          usedIn: ['portfolio-3d'],
          blurb: 'The animation engine behind every transition here.',
          rackSlot: { row: 0, col: 2 },
          labelTexture: '/textures/spices/gsap_label.png',
        }),
        makeSpice({
          id: 'three',
          name: 'Three.js',
          contentsColor: '#F4C542',
          level: 3,
          years: 1,
          url: 'https://threejs.org',
          usedIn: ['portfolio-3d'],
          blurb: 'WebGL scene graph powering this whole store.',
          rackSlot: { row: 1, col: 0 },
          labelTexture: '/textures/spices/three_label.png',
        }),
        // …add more jars here. Shared geometry, lid, and glass material;
        // only labelTexture + contentsColor + copy change per jar.
      ],
    },
  ],
};

// If aisles.js exports a single array, append `ingredientsAisle` to it.
// Kept as a named export here so the sketch is self-contained.
