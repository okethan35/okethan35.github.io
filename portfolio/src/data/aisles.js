/**
 * AISLES — portfolio content configuration.
 *
 * Shape: Array<{
 *   id: string, label: string, number: string, num: string, color: string,
 *   products: Array<{
 *     id: string, title: string, subtitle: string, color: string,
 *     description: string, tech: string[],
 *     shelfPosition: { row: number, col: number },
 *     modelPath?: string, modelScale?: number,
 *     modelRotation?: [number, number, number],
 *     githubUrl?: string, liveUrl?: string (modal CTA links),
 *   }>,
 *   checkout?: { receipt: {...}, magazines: [{...}] } (contact aisle only —
 *     rendered by CheckoutContact.jsx instead of the shelf cabinet),
 * }>
 *
 * Edit this file to add or update portfolio items.
 * Referenced exclusively by GroceryStore3D.jsx.
 */
export const AISLES = [
  {
    id: 'featured',
    label: 'FEATURED',
    number: '01',
    num: '01',
    color: '#F0544F',
    products: [
      {
        // About-the-maker box. Bio copy sourced from the authored first-person
        // text of the original About section (now only in git history); skills reflect the skills-aisle spice data.
        id: 'project-2',
        title: 'ETHAN TRAN',
        subtitle: 'About the Maker',
        color: '#1FA9A4',
        description:
          'Hey, I\'m Ethan — a software engineer at hubIQ and a UCLA ' +
          'Linguistics & Computer Science grad who likes mixing ' +
          'software engineering with accessibility, ML, and a little ' +
          'bit of food-nerd energy. I\'ve built dyslexia-friendly reading ' +
          'tools, campus accessibility maps, and biomech data pipelines — I ' +
          'love turning messy real-world problems into interfaces and systems ' +
          'that feel delightful to use. When I\'m not coding, I\'m probably ' +
          'figuring out how to make a better pastry, planning a snowboard ' +
          'trip, or overthinking typography choices for projects like this one.',
        tech: ['Full-Stack Web', 'Accessibility', 'ML & Data', 'React', 'Python', 'TypeScript'],
        shelfPosition: { row: 0, col: 0 },
        modelPath: '/models/ethan_cereal_box.glb',
        modelScale: 0.06,
        modelRotation: [0, 180, 0],
        githubUrl: 'https://github.com/okethan35',
      },
      {
        // This site itself. Facts from portfolio/package.json;
        // the Ethan Tran brand box is genuinely this project's packaging.
        id: 'project-8',
        // The site itself, as official store merch: an "ETHAN'S GROCERY"
        // canvas tote (the only bag on a shelf of boxes/cartons/jars). Per
        // design_specs/grocery-store-portfolio-box.md it hangs from a nail on
        // the LEFT edge of the shelf cabinet, off the product rows —
        // `placement: 'hanging-left'` both excludes it from the rows and routes
        // it to the hanging slot (see ShelfUnit in GroceryStore3D.jsx).
        title: 'GROCERY STORE PORTFOLIO',
        subtitle: 'This Very Site',
        color: '#C2352B',
        description:
          'The site you\'re standing in — a retro cereal-box portfolio ' +
          'rendered as a 3D grocery store. React 19 + Vite with a React ' +
          'Three Fiber shelf scene, GSAP-driven storefront and camera ' +
          'transitions, Tailwind CSS v4 styling, device-capability detection ' +
          'with a 2D fallback, and a Playwright sprite-capture pipeline for ' +
          'smooth product zooms. Deployed on GitHub Pages.',
        tech: ['React 19', 'Three.js', 'React Three Fiber', 'GSAP', 'Tailwind CSS v4', 'Vite', 'Playwright'],
        placement: 'hanging-left',
        modelPath: '/models/tote_bag_grocery_store.glb',
        // The tote GLB's intrinsic units are much smaller than the cereal box's,
        // and raw units are scaled as is (no bbox normalization), so this is
        // far larger than a box's ~0.06. This drives the focused/modal + sprite size;
        // the shelf still compensates via shelfFrames.js. Tuned via verify-shelf.
        modelScale: 0.20,
        modelRotation: [0, 180, 0],
        // Return (fly-back) scale for the focused card. The tote's focused render
        // is smaller relative to its shelf render than a box's, so the default 0.7
        // lands too small and flickers; ~0.88 matches the shelf size on return.
        returnScale: 0.88,
        // The tote is top-anchored + centred in its frame, so its wrapper centre
        // already equals its model centre. Skip the bottom-anchor Y compensation
        // (default 50) that would otherwise push the zoom in/out target too low.
        focusYOffset: 0,
        githubUrl: 'https://github.com/okethan35/okethan35.github.io',
      },
      {
        // Boardify — Spotify-based "boarding pass" summary graphics.
        // Facts: CONTENT_FACTS.md "Projects" (Feb–Mar 2025; public repo).
        // TODO: no custom box art exists yet — reusing the generic
        // ethan_cereal_box.glb placeholder. Design spec for real label art
        // lives under portfolio/design_specs/ once written.
        id: 'boardify',
        title: 'Boardify',
        subtitle: 'Spotify boarding-pass generator',
        color: '#1FA9A4',
        description:
          'Turns your Spotify listening history into a shareable "boarding ' +
          'pass" graphic — top tracks and artists laid out like an airline ' +
          'ticket, complete with a scannable QR/barcode. Built Feb–Mar 2025.',
        tech: ['MongoDB', 'Node.js', 'Express', 'Spotify API'],
        shelfPosition: { row: 0, col: 2 },
        modelPath: '/models/ethan_cereal_box.glb',
        modelScale: 0.06,
        modelRotation: [0, 180, 0],
        githubUrl: 'https://github.com/okethan35/Boardify',
      },
      {
        // Dayger — flagship project. This copy opens the full detail modal.
        id: 'project-3',
        title: 'Dayger',
        subtitle: 'multi-agent morning planner',
        color: '#F0544F',
        description:
          'Six AI agents decide your morning so you don\'t have to — weather, ' +
          'outfit, music, energy, and meals, served before coffee. ' +
          'Built at LA Hacks 2026.',
        tech: ['Fetch.ai uAgents', 'React', 'Vite', 'Express', 'PostgreSQL', 'Spotify API', 'OpenWeatherMap', 'Mapbox'],
        shelfPosition: { row: 1, col: 0 },
        modelPath: '/models/cereal_box_dayger.glb',
        modelScale: 0.18,
        modelRotation: [0, 0, 0],
        githubUrl: 'https://github.com/jiangalan21/Los-Agentles-2026',
      },
      {
        // Tunnl Vision — accessibility reading app, 2nd/30 at a Feb 2025 hackathon.
        // Facts: CONTENT_FACTS.md "Projects". Repo not on okethan35's public
        // GitHub list — TODO: add githubUrl if/when the repo is located or made public.
        // TODO: no custom box art exists yet — reusing the generic
        // ethan_cereal_box.glb placeholder. Design spec for real label art
        // lives under portfolio/design_specs/ once written.
        id: 'tunnl-vision',
        title: 'Tunnl Vision',
        subtitle: 'reading-accessibility app · 2nd/30',
        color: '#F0544F',
        description:
          'A mobile reading-accessibility app built at a Feb 2025 hackathon — ' +
          'placed 2nd of 30 teams. OCR pulls text off uploaded images, then ' +
          'reads it aloud with text-to-speech and re-renders it in ' +
          'dyslexia-friendly fonts.',
        tech: ['React', 'Firebase', 'Node.js', 'Gemini API'],
        shelfPosition: { row: 1, col: 1 },
        modelPath: '/models/ethan_cereal_box.glb',
        modelScale: 0.06,
        modelRotation: [0, 180, 0],
      },
      // LuckyLi removed from the shelf per owner (2026-07-14). The project
      // stays documented in CONTENT_FACTS.md and design_specs/luckyli-box.md
      // if it ever returns.
      {
        // Real client project — Kaylin Tran's portfolio/blog site (built by me).
        // Facts verified directly in the kaylin_portfolio repo (README.md,
        // package.json, content/global/site.json, plan/PROGRESS.md) and via a
        // live fetch of the production URL — nothing here is invented.
        id: 'project-7',
        title: 'Kaylin Tran — Product',
        subtitle: 'Client Portfolio & Blog',
        // Sage from her design system (design_specs/kaylin-portfolio-box.md §7)
        color: '#4A5C46',
        description:
          'A client portfolio and blog built for Kaylin Tran, an aspiring ' +
          'product manager in beauty, wellness, and lifestyle. Next.js 16 + ' +
          'React 19 front end with TinaCMS wired in as a self-serve visual ' +
          'CMS, so the client can edit case studies, blog posts, and site ' +
          'copy without touching code — plus a Resend-backed contact form. ' +
          'Deployed on Vercel, live at kaylin-portfolio.vercel.app.',
        tech: ['Next.js', 'React', 'TypeScript', 'TinaCMS', 'Resend', 'Vercel'],
        shelfPosition: { row: 2, col: 0 },
        // Custom box art per design_specs/kaylin-portfolio-box.md — same
        // Blender box geometry as cereal_box_dayger.glb (8×12×2.5), so it
        // shares Dayger's scale/rotation.
        modelPath: '/models/cereal_box_kaylin.glb',
        modelScale: 0.18,
        modelRotation: [0, 0, 0],
        // The source repo (github.com/okethan35/kaylin_portfolio) is a private
        // client repo (404 for unauthenticated visitors), so githubUrl stays
        // omitted; the modal's CTA is the live production site instead.
        liveUrl: 'https://kaylin-portfolio.vercel.app',
      },
      {
        // Decorative — second Dayger facing (visual fluff only, not clickable).
        // Was project-4; kept as the non-interactive duplicate of project-3.
        // Decorative copy: trimmed art, dimmed and not clickable.
        id: 'project-4',
        decorative: true,
        title: 'Dayger',
        subtitle: 'multi-agent morning planner',
        color: '#F0544F',
        shelfPosition: { row: 2, col: 1 },
        previewImage: '/models/sprites/decor_dayger.webp', // alpha-trimmed via scripts/trim-sprite.mjs
        previewScale: 0.6,
        previewOffsetY: 0, // sit on the plank like the live-3D neighbors // match apparent size of live-3D shelf mates
      },
      {
        // Decorative — second Boardify facing (visual fluff only, not clickable),
        // sprite PNG for the same context-count reason as project-4 above.
        id: 'boardify-decor',
        decorative: true,
        title: 'Boardify',
        subtitle: 'Spotify boarding-pass generator',
        color: '#1FA9A4',
        shelfPosition: { row: 1, col: 2 }, // fills the slot LuckyLi vacated
        previewImage: '/models/sprites/decor_ethan.webp',
        previewScale: 0.6,
        previewOffsetY: 0, // sit on the plank like the live-3D neighbors
      },
      {
        // Decorative — extra Ethan Tran brand facing so the bottom row stays
        // full after LuckyLi's removal (owner, 2026-07-14).
        id: 'ethan-decor',
        decorative: true,
        title: 'Ethan Tran',
        subtitle: 'Built to Ship',
        color: '#1FA9A4',
        shelfPosition: { row: 2, col: 2 },
        previewImage: '/models/sprites/decor_ethan.webp',
        previewScale: 0.6,
        previewOffsetY: 0,
      },
    ],
  },
  {
    id: 'skills',
    label: 'EXPERIENCE',
    number: '02',
    num: '02',
    color: '#1FA9A4',
    products: [
      {
        // Facts: stated by owner 2026-12-29. Current role.
        // TODO: owner to supply start date, 1-2 duties, tools and brand colors.
        // Only confirmed facts are rendered.
        // TODO: no custom box art yet — generic ethan_cereal_box.glb.
        id: 'hubiq',
        title: 'hubIQ',
        subtitle: 'Software Engineer · Current role',
        color: '#1FA9A4',
        description: 'Software engineer at hubIQ.',
        tech: [], // TODO: owner to list tools used in the role
        shelfPosition: { row: 0, col: 0 },
        modelPath: '/models/ethan_cereal_box.glb',
        modelScale: 0.06,
        modelRotation: [0, 180, 0],
      },
      {
        // Facts: CONTENT_FACTS.md "Professional experience" — Flute Technologies.
        // TODO: no custom box art exists yet — reusing the generic
        // ethan_cereal_box.glb placeholder (see bionics-lab comment above for
        // why modelPath is used throughout this aisle).
        id: 'flute-tech',
        title: 'FLUTE TECHNOLOGIES',
        // End date extended per owner (2026-07-14): internship ran through Jan 2026.
        subtitle: 'Full-Stack Intern · Jul 2025–Jan 2026 (remote)',
        color: '#1FA9A4',
        description:
          'Worked across the frontend and backend, integrating features end ' +
          'to end. Refactored and optimized the existing codebase and ' +
          'partnered with product designers to keep the UI/UX consistent ' +
          'while shipping features, bug fixes, and workflow polish.',
        tech: ['Full-Stack', 'Frontend', 'Backend', 'UI/UX'],
        shelfPosition: { row: 0, col: 1 },
        modelPath: '/models/ethan_cereal_box.glb',
        modelScale: 0.06,
        modelRotation: [0, 180, 0],
      },
      {
        // Facts: CONTENT_FACTS.md "Professional experience" — UCLA Bionics Lab.
        id: 'bionics-lab',
        title: 'UCLA BIONICS LAB',
        subtitle: 'Research Assistant · Mar 2025–Dec 2025',
        color: '#1FA9A4',
        description:
          'Wrote Python scripts to preprocess data feeding machine-learning ' +
          'models that analyze patient data, and assisted with experiments ' +
          'collecting data from stroke patients.',
        tech: ['Python', 'Data Preprocessing', 'Machine Learning'],
        shelfPosition: { row: 0, col: 2 },
        // TODO: no custom "milk carton" box art exists yet for roles (see
        // PORTFOLIO_CONTENT_PLAN.md product-type table) — reusing the generic
        // ethan_cereal_box.glb placeholder, same as the FEATURED aisle
        // placeholders. Also empirically required: a no-modelPath ProductBox
        // in this aisle's row 0 renders with its top ~46px hidden behind the
        // fixed nav sign at all tested viewport sizes (1280x720/1600x900/
        // 1920x1080) — the 3D box render has enough headroom in-frame to
        // clear the nav, so modelPath is used for every product here.
        // Design spec for real label art lives under docs/design_specs/.
        modelPath: '/models/ethan_cereal_box.glb',
        modelScale: 0.06,
        modelRotation: [0, 180, 0],
        // githubUrl intentionally omitted per owner (2026-07-14) — the
        // bionics-lab repo link is not shown on the site.
      },
      {
        // Facts: CONTENT_FACTS.md "Professional experience" — UCLA Law School.
        // TODO: owner to confirm whether this ended at graduation. Only the
        // start date is shown until then.
        // TODO: no custom box art yet — generic ethan_cereal_box.glb.
        id: 'ucla-law',
        title: 'UCLA LAW SCHOOL',
        subtitle: 'Student Assistant · Started Sep 2025',
        color: '#1FA9A4',
        description:
          'Built automations in Google Apps Script for repetitive office ' +
          'work, used AI tools to streamline administrative workflows, and ' +
          'handled data logging, data validation and payroll processing.',
        tech: ['Google Apps Script', 'Automation', 'AI Tools', 'Data Validation'],
        shelfPosition: { row: 1, col: 0 },
        modelPath: '/models/ethan_cereal_box.glb',
        modelScale: 0.06,
        modelRotation: [0, 180, 0],
      },
      {
        // Facts: CONTENT_FACTS.md "Professional experience" — Break Through Tech.
        // TODO: no custom box art exists yet — reusing the generic
        // ethan_cereal_box.glb placeholder (see bionics-lab comment above).
        id: 'break-through-tech',
        title: 'BREAK THROUGH TECH',
        subtitle: 'Student Assistant · Sep 2024–Jun 2025',
        color: '#1FA9A4',
        description:
          'Supported a program for women and underserved groups entering ' +
          'tech — handled data logging, validation, and payroll, and ' +
          'automated recurring tasks with Google Apps Script.',
        tech: ['Google Apps Script', 'Data Validation', 'Automation'],
        shelfPosition: { row: 1, col: 1 },
        modelPath: '/models/ethan_cereal_box.glb',
        modelScale: 0.06,
        modelRotation: [0, 180, 0],
      },
      {
        // Facts: provided by owner. Started 2023, ended by 2026-12-29.
        // Keeps the kitchen thread of the grocery metaphor.
        // TODO: owner to supply the end date, the kitchen/restaurant name and 1-2 bullets.
        // TODO: no custom box art yet — generic ethan_cereal_box.glb.
        id: 'sous-chef',
        title: 'SOUS CHEF',
        subtitle: 'Kitchen · Started 2023',
        color: '#F4C542',
        // TODO: expand once the owner supplies the kitchen name + duties —
        // only confirmed facts are rendered; never ship TODO text to visitors.
        description:
          'Worked as a sous chef — the kitchen half of the food-nerd energy ' +
          'behind this grocery store.',
        tech: [], // TODO: owner to list e.g. line management, prep systems
        shelfPosition: { row: 1, col: 2 },
        modelPath: '/models/ethan_cereal_box.glb',
        modelScale: 0.06,
        modelRotation: [0, 180, 0],
      },
      {
        // Facts: CONTENT_FACTS.md "Education".
        // TODO: no custom "diploma box" art exists yet — reusing the generic
        // ethan_cereal_box.glb placeholder (see bionics-lab comment above).
        id: 'education',
        title: 'UCLA + OCC',
        subtitle: 'B.A. Linguistics & CS · A.S. Computer Science',
        color: '#1FA9A4',
        description:
          'B.A. in Linguistics & Computer Science at UCLA (Sept 2024–June ' +
          '2026), after an A.S. in Computer Science at Orange Coast College ' +
          '(June 2022–Aug 2024, GPA 3.8). UCLA coursework: Natural Language ' +
          'Processing, Theory of Computation, Database Management Systems, ' +
          'Machine Learning, Data Structures & Algorithms, Computational ' +
          'Linguistics, Software Construction.',
        tech: ['Linguistics', 'Computer Science', 'NLP', 'Machine Learning'],
        shelfPosition: { row: 2, col: 0 },
        modelPath: '/models/ethan_cereal_box.glb',
        modelScale: 0.06,
        modelRotation: [0, 180, 0],
      },
    ],
  },
  {
    id: 'ingredients',
    label: 'INGREDIENTS',
    number: '03',
    num: '03',
    color: '#F4C542',
    products: [
      // Decorative, non-clickable spice-rack duplicates spread across the top
      // shelf for visual fluff (the real interactive rack sits in the middle).
      { id: 'spice-rack-decor-1', decorative: true, title: 'Spice Rack', previewImage: '/models/spice_rack_preview.png', shelfPosition: { row: 0, col: 0 } },
      { id: 'spice-rack-decor-2', decorative: true, title: 'Spice Rack', previewImage: '/models/spice_rack_preview.png', shelfPosition: { row: 0, col: 1 } },
      {
        // ── The Spice Rack ──────────────────────────────────────────────
        // One focusable product. On the shelf it shows a single jar (the rack
        // model is not yet built — jar_react.glb stands in). Clicking it opens
        // the shared-canvas spice-rack focus (SpiceRack3D) holding every jar.
        id: 'spice-rack',
        kind: 'spice-rack',
        title: 'SPICE RACK',
        subtitle: 'Ingredients & Tools',
        color: '#F4C542',
        description:
          'The stack, jar by jar. Hover a spice to see what it is; ' +
          'click for where and how it gets used.',
        tech: [],
        shelfPosition: { row: 0, col: 2 }, // centered among the decorative duplicates

        // Shelf icon — a 2D preview image of the rack. Clicking it opens the
        // interactive 3D spice rack (SpiceRackFocus). The jar GLB is used only
        // inside that focus view (preloaded by SpiceRack3D), not on the shelf.
        previewImage: '/models/spice_rack_preview.png',

        // Shared jar assets — every jar uses the one `spice_jar.glb` template;
        // each spice's `labelTexture` / `lidTexture` is swapped onto the Label
        // and LidTop meshes at runtime.
        jarAssets: {
          jarModel: '/models/spice_jar.glb',
          lidColor: '#1A1A1A', // matte black lid + lid-top
          // Cheap transparent standard material on the shelf path — NO
          // MeshPhysicalMaterial transmission (heavy + ANGLE-risky).
          glass: {
            type: 'standard',
            opacity: 0.32,
            roughness: 0.12,
            color: '#FFFFFF',
          },
        },

        // Interaction tuning read by SpiceRack3D. Jars sit clumped and tilted
        // back (lids toward the camera); hovering lifts a jar, stands it upright,
        // and brings it forward so its label is readable.
        interaction: {
          sharedCanvas: true,
          hoverRaiseY: 0.55,        // world units lift on hover (jar ~1.2 tall)
          hoverRaiseDuration: 0.4,  // seconds, pairs with power2.out
          hoverScale: 1.08,
          dimOthers: 0.4,           // opacity of non-hovered jars
          openPanelOnClick: true,
          externalNavOnClick: false, // never leave the site
        },

        // The jars — 15 techs, each on the shared spice_jar.glb template with its
        // own front `labelTexture` and `lidTexture` (in /models/spices/).
        // `contentsColor` tints the inner Contents mesh a natural spice tone so
        // the rack also reads as a row of real spices. Add a tech = add an entry.
        spices: [
          // Row 0 — Languages
          { id: 'python', name: 'Python', type: 'LANGUAGE', contentsColor: '#D9A404', url: 'https://www.python.org', blurb: 'Primary language for ML, data work, and scripting.', usedIn: ['Bionics Lab', 'Dayger', 'Customer Churn'], rackSlot: { row: 0, col: 0 }, labelTexture: '/models/spices/label_python.webp', lidTexture: '/models/spices/lid_python.webp' },
          { id: 'javascript', name: 'JavaScript', type: 'LANGUAGE', contentsColor: '#E3B505', url: 'https://developer.mozilla.org/docs/Web/JavaScript', blurb: 'The backbone of every web project I build.', usedIn: ['This portfolio', 'Boardify'], rackSlot: { row: 0, col: 1 }, labelTexture: '/models/spices/label_javascript.webp', lidTexture: '/models/spices/lid_javascript.webp' },
          { id: 'typescript', name: 'TypeScript', type: 'LANGUAGE', contentsColor: '#8B4513', url: 'https://www.typescriptlang.org', blurb: 'Typed JS for safer, larger codebases.', usedIn: ['Dayger', 'Kaylin Tran portfolio'], rackSlot: { row: 0, col: 2 }, labelTexture: '/models/spices/label_typescript.webp', lidTexture: '/models/spices/lid_typescript.webp' },
          { id: 'cpp', name: 'C++', type: 'LANGUAGE', contentsColor: '#6F4E37', url: 'https://isocpp.org', blurb: 'Systems work and data structures & algorithms.', usedIn: ['UCLA coursework'], rackSlot: { row: 0, col: 3 }, labelTexture: '/models/spices/label_cpp.webp', lidTexture: '/models/spices/lid_cpp.webp' },
          { id: 'htmlcss', name: 'HTML / CSS', type: 'LANGUAGE', contentsColor: '#C1440E', url: 'https://developer.mozilla.org/docs/Web/HTML', blurb: 'Semantic markup and modern responsive CSS.', usedIn: ['This portfolio'], rackSlot: { row: 0, col: 4 }, labelTexture: '/models/spices/label_html-css.webp', lidTexture: '/models/spices/lid_html-css.webp' },

          // Row 1 — Frontend / runtime
          { id: 'react', name: 'React', type: 'FRAMEWORK', contentsColor: '#B0301E', url: 'https://react.dev', blurb: 'Component model + hooks for everything UI.', usedIn: ['This portfolio', 'Dayger', 'Kaylin Tran portfolio'], rackSlot: { row: 1, col: 0 }, labelTexture: '/models/spices/label_react.webp', lidTexture: '/models/spices/lid_react.webp' },
          { id: 'vite', name: 'Vite', type: 'TOOL', contentsColor: '#7E2811', url: 'https://vite.dev', blurb: 'Lightning-fast dev server and build tooling.', usedIn: ['This portfolio', 'Dayger'], rackSlot: { row: 1, col: 1 }, labelTexture: '/models/spices/label_vite.webp', lidTexture: '/models/spices/lid_vite.webp' },
          { id: 'tailwind', name: 'Tailwind', type: 'FRAMEWORK', contentsColor: '#3F7B8B', url: 'https://tailwindcss.com', blurb: 'Utility-first CSS for fast, consistent UI.', usedIn: ['This portfolio'], rackSlot: { row: 1, col: 2 }, labelTexture: '/models/spices/label_tailwind.webp', lidTexture: '/models/spices/lid_tailwind.webp' },
          { id: 'node', name: 'Node.js', type: 'RUNTIME', contentsColor: '#5E6B2F', url: 'https://nodejs.org', blurb: 'Server runtime for APIs and tooling.', usedIn: ['Dayger', 'Boardify'], rackSlot: { row: 1, col: 3 }, labelTexture: '/models/spices/label_node.webp', lidTexture: '/models/spices/lid_node.webp' },
          { id: 'express', name: 'Express', type: 'FRAMEWORK', contentsColor: '#3B342E', url: 'https://expressjs.com', blurb: 'Minimal HTTP APIs on Node.', usedIn: ['Dayger', 'Boardify'], rackSlot: { row: 1, col: 4 }, labelTexture: '/models/spices/label_express.webp', lidTexture: '/models/spices/lid_express.webp' },

          // Row 2 — Data / cloud / tools
          { id: 'sql', name: 'SQL', type: 'DATABASE', contentsColor: '#CC8E35', url: 'https://en.wikipedia.org/wiki/SQL', blurb: 'Relational data modeling and queries (MySQL, PostgreSQL).', usedIn: ['Dayger'], rackSlot: { row: 2, col: 0 }, labelTexture: '/models/spices/label_sql.webp', lidTexture: '/models/spices/lid_sql.webp' },
          { id: 'supabase', name: 'Supabase', type: 'PLATFORM', contentsColor: '#3E7B4F', url: 'https://supabase.com', blurb: 'Postgres backend with auth and realtime.', usedIn: ['Side projects'], rackSlot: { row: 2, col: 1 }, labelTexture: '/models/spices/label_supabase.webp', lidTexture: '/models/spices/lid_supabase.webp' },
          { id: 'cloud', name: 'Google Cloud', type: 'PLATFORM', contentsColor: '#B08C4F', url: 'https://cloud.google.com', blurb: 'Cloud compute, storage, and deploys.', usedIn: ['Side projects'], rackSlot: { row: 2, col: 2 }, labelTexture: '/models/spices/label_cloud.webp', lidTexture: '/models/spices/lid_cloud.webp' },
          { id: 'firebase', name: 'Firebase', type: 'PLATFORM', contentsColor: '#E1A100', url: 'https://firebase.google.com', blurb: 'Auth, Firestore, and hosting.', usedIn: ['Tunnl Vision'], rackSlot: { row: 2, col: 3 }, labelTexture: '/models/spices/label_firebase.webp', lidTexture: '/models/spices/lid_firebase.webp' },
          { id: 'git', name: 'Git', type: 'TOOL', contentsColor: '#A52A1E', url: 'https://git-scm.com', blurb: 'Version control for everything I ship.', usedIn: ['Everything'], rackSlot: { row: 2, col: 4 }, labelTexture: '/models/spices/label_git.webp', lidTexture: '/models/spices/lid_git.webp' },
        ],
      },
      // Decorative duplicates (right of the real rack) — see the two on the left above.
      { id: 'spice-rack-decor-3', decorative: true, title: 'Spice Rack', previewImage: '/models/spice_rack_preview.png', shelfPosition: { row: 0, col: 3 } },
      { id: 'spice-rack-decor-4', decorative: true, title: 'Spice Rack', previewImage: '/models/spice_rack_preview.png', shelfPosition: { row: 0, col: 4 } },
    ],
  },
  {
    // CHECKOUT — replaces the shelf cabinet with a checkout-counter scene
    // (CheckoutContact.jsx, rendered by GroceryStore3D's world-strip when
    // aisle.id === 'contact'). No shelf `products` here; the scene reads
    // `checkout` instead. Facts: CONTENT_FACTS.md "Identity & contact";
    // magazine copy: design_specs/checkout-magazines.md.
    id: 'contact',
    label: 'CHECKOUT',
    number: '04',
    num: '04',
    color: '#2F6FED',
    products: [],
    checkout: {
      receipt: {
        name: 'Ethan Tran',
        location: 'Los Angeles, CA',
        email: 'ethanmtran35@gmail.com',
        github: 'https://github.com/okethan35',
        linkedin: 'https://linkedin.com/in/ethan-tran-5748b025b/',
        // TODO: phone number exists on the resume but the owner has not
        // approved publishing it on the site (CONTENT_FACTS.md). Do not
        // add it to the receipt without explicit sign-off.
      },
      // Four magazine covers = four contact channels. `href: null` means
      // "render as a cover but do not wire a link" (used for the résumé
      // until a hosted PDF URL exists). Cover art: real 800x1040 PNGs per
      // design_specs/checkout-magazines.md §2 (`coverImage`); the CSS
      // fields below (kicker/icon/coverLines/featureLine/priceTag) are
      // kept as the fallback layout for any magazine without one.
      magazines: [
        {
          id: 'magazine-weekly',
          title: 'ETHAN WEEKLY',
          kicker: 'A GENERAL-INTEREST WEEKLY',
          icon: 'envelope',
          coverImage: '/models/magazine_ethan.webp',
          href: 'mailto:ethanmtran35@gmail.com',
          external: false,
          color: '#F0544F',
          onColor: '#FFF5E0',
          coverLines: ['INSIDE: HOW TO REACH ME', 'SPECIAL ISSUE: INBOX ZERO'],
          featureLine: 'ethanmtran35@gmail.com',
          tagline: 'This issue: just email me.',
          priceTag: '$0.00 — REPLIES INCLUDED',
        },
        {
          id: 'magazine-networker',
          title: 'THE NETWORKER',
          kicker: 'A TRADE MAGAZINE',
          icon: 'network',
          coverImage: '/models/magazine_networker.webp',
          href: 'https://linkedin.com/in/ethan-tran-5748b025b/',
          external: true,
          color: '#1FA9A4',
          onColor: '#FFF5E0',
          coverLines: ['INSIDE: CONNECT WITH ETHAN', 'TOP STORY: RESUME HIGHLIGHTS'],
          featureLine: 'linkedin.com/in/ethan-tran',
          tagline: "This issue: let's connect.",
          priceTag: '$0.00 — ENDORSEMENTS FREE',
        },
        {
          id: 'magazine-digest',
          title: 'COMMIT DIGEST',
          kicker: 'A PROGRAMMING MAGAZINE',
          icon: 'terminal',
          coverImage: '/models/magazine_commit-digest.webp',
          href: 'https://github.com/okethan35',
          external: true,
          color: '#2F3236',
          onColor: '#FFF5E0',
          coverLines: [
            'INSIDE: THE FULL COMMIT HISTORY',
            'FEATURING: Dayger, Boardify, Tunnl Vision, LuckyLi, and more',
          ],
          featureLine: 'github.com/okethan35',
          tagline: 'This issue: every repo, unfiltered.',
          priceTag: '$0.00 — OPEN SOURCE PRICING',
        },
        {
          id: 'magazine-resume',
          title: 'THE RÉSUMÉ',
          kicker: 'A GLOSSY PROFILE MAGAZINE',
          icon: 'document',
          coverImage: '/models/magazine_resume.webp',
          // TODO: hosted resume PDF URL — owner has not provided one yet
          // (CONTENT_FACTS.md: "Resume PDF hosting URL: TODO"). Render this
          // cover visually complete but non-clickable until the URL exists.
          href: null,
          external: true,
          color: '#F4C542',
          onColor: '#2B1B17',
          coverLines: ['INSIDE: THE FULL STORY', 'EDUCATION, EXPERIENCE, PROJECTS — ALL IN ONE ISSUE'],
          featureLine: 'the whole résumé, no paywall',
          tagline: 'This issue: the whole résumé, no paywall.',
          priceTag: 'COMING SOON',
        },
      ],
    },
  },
];
