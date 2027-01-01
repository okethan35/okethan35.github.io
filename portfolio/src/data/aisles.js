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
 *   checkout?: { name, location, contacts: [{...}], magazines: [{...}] } (contact aisle only —
 *     rendered by CheckoutContact.jsx instead of the shelf cabinet),
 * }>
 *
 * Edit this file to add or update portfolio items.
 * Referenced exclusively by GroceryStore3D.jsx.
 */
import { getStockUrl } from './shelfStock.js';

// Bump after `npm run spices`, so browsers don't reuse cached labels.
const SPICE_VERSION = 2;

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
          'Hey, I\'m Ethan. I\'m a software engineer at HubIQ, and I studied ' +
          'Linguistics and Computer Science at UCLA. I like working on ' +
          'software, accessibility and ML, and I\'m a big food nerd. So far ' +
          'I\'ve built reading tools for people with dyslexia, accessibility ' +
          'maps for campus and data pipelines for a biomechanics lab. When ' +
          'I\'m not coding I\'m probably trying to make a better pastry, ' +
          'planning a snowboard trip or spending way too long picking a font.',
        tech: ['Full-Stack Web', 'Accessibility', 'ML & Data', 'React', 'Python', 'TypeScript'],
        shelfPosition: { row: 0, col: 0 },
        modelPath: '/models/cereal_box_ethan.glb',
        modelScale: 0.18,
        modelRotation: [0, 0, 0],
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
          'You\'re standing in it. I wanted my portfolio to feel like walking ' +
          'into a grocery store, so every project gets its own box on the ' +
          'shelf. Pick one up and turn it around, the back is worth reading. ' +
          'It\'s React and Three.js, with GSAP doing the animation. If your ' +
          'device can\'t handle the 3D, you get pictures instead.',
        tech: ['React 19', 'Three.js', 'React Three Fiber', 'GSAP', 'Tailwind CSS v4', 'Vite', 'Playwright'],
        placement: 'hanging-left',
        // Art and shape: art/tote/box.html, built with scripts/build-box.mjs.
        modelPath: '/models/bag_tote.glb',
        modelScale: 0.22,
        modelRotation: [0, 0, 0],
        githubUrl: 'https://github.com/okethan35/okethan35.github.io',
      },
      {
        // Boardify — Spotify-based "boarding pass" summary graphics.
        // Facts: CONTENT_FACTS.md "Projects" (Feb–Mar 2025; public repo).
        // Box art: art/boardify/box.html, built with scripts/build-box.mjs.
        id: 'boardify',
        title: 'Boardify',
        subtitle: 'Your Spotify as a boarding pass',
        color: '#803125',
        description:
          'Connect your Spotify and Boardify turns your taste into a boarding ' +
          'pass. You fly from your top artist to your fifth, and your top ' +
          'track comes along for the ride. Save it or post it to the feed for ' +
          'friends. Four of us built it for a class at UCLA, and I did most ' +
          'of the backend.',
        tech: ['React', 'MongoDB', 'Node.js', 'Express', 'Spotify API'],
        shelfPosition: { row: 0, col: 2 },
        modelPath: '/models/cereal_box_boardify.glb',
        modelScale: 0.18,
        modelRotation: [0, 0, 0],
        githubUrl: 'https://github.com/okethan35/Boardify',
      },
      {
        // Dayger — flagship project. This copy opens the full detail modal.
        id: 'project-3',
        title: 'Dayger',
        subtitle: 'Six agents plan your morning',
        color: '#F0544F',
        description:
          'Mornings have too many decisions, so we got six AI agents to make ' +
          'them. Give Dayger one prompt and it sorts out your weather, ' +
          'outfit, music, energy and meals. If one agent breaks, the rest ' +
          'still show up. Built at LA Hacks 2026.',
        tech: ['Fetch.ai uAgents', 'React', 'Vite', 'Express', 'PostgreSQL', 'Spotify API', 'OpenWeatherMap', 'Mapbox'],
        shelfPosition: { row: 1, col: 0 },
        modelPath: '/models/cereal_box_dayger.glb',
        modelScale: 0.18,
        modelRotation: [0, 0, 0],
        githubUrl: 'https://github.com/jiangalan21/Los-Agentles-2026',
      },
      {
        // Facts: CONTENT_FACTS.md "Projects", checked against the team's code.
        // Box art: art/tunnl_vision/box.html, built with scripts/build-box.mjs.
        // TODO: owner to confirm linking the team repo (it is on a teammate's account).
        id: 'tunnl-vision',
        title: 'Tunnl Vision',
        subtitle: 'Reading app · 2nd of 30 teams',
        color: '#1976D2',
        description:
          'Some pages are just hard to read. Take a photo of one and Tunnl ' +
          'Vision finds the text, swaps it into a font made for dyslexia and ' +
          'reads it out loud. We built it at a hackathon in February 2025 and ' +
          'got 2nd out of 30 teams. The mole was not optional.',
        tech: ['React', 'Node.js', 'Express', 'Firebase', 'Google Cloud Vision', 'Google Text-to-Speech'],
        githubUrl: 'https://github.com/EdmundYau/Dyslexia',
        shelfPosition: { row: 1, col: 1 },
        modelPath: '/models/cereal_box_tunnl_vision.glb',
        modelScale: 0.18,
        modelRotation: [0, 0, 0],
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
        title: 'Kaylin Tran',
        subtitle: 'Client Portfolio & Blog',
        // Sage from her design system (design_specs/kaylin-portfolio-box.md §7)
        color: '#4A5C46',
        description:
          'Kaylin is going into product management in beauty and wellness and ' +
          'needed a site for her case studies and blog. I built it so she ' +
          'never has to ask me to change anything. She edits the page right ' +
          'where she sees it and hits publish.',
        tech: ['Next.js', 'React', 'TypeScript', 'TinaCMS', 'Resend', 'Vercel'],
        shelfPosition: { row: 2, col: 0 },
        // Box art: art/kaylin/box.html, built with scripts/build-box.mjs.
        modelPath: '/models/cereal_box_kaylin.glb',
        modelScale: 0.18,
        modelRotation: [0, 0, 0],
        // The source repo (github.com/okethan35/kaylin_portfolio) is a private
        // client repo (404 for unauthenticated visitors), so githubUrl stays
        // omitted; the modal's CTA is the live production site instead.
        liveUrl: 'https://kaylin-portfolio.vercel.app',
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
        // TODO: owner to supply 1-2 duties, tools and brand colors.
        // Only confirmed facts are rendered.
        // Box art: art/hubiq/box.html, built with scripts/build-box.mjs.
        id: 'hubiq',
        title: 'HubIQ',
        subtitle: 'Software Engineer · Dec 2026 to now',
        color: '#D9622F',
        description:
          'This is where I work now, as a software engineer. I started in ' +
          'December 2026.',
        tech: [], // TODO: owner to list tools used in the role
        shelfPosition: { row: 0, col: 0 },
        modelPath: '/models/carton_hubiq.glb',
        modelScale: 0.18,
        modelRotation: [0, 0, 0],
      },
      {
        // Facts: CONTENT_FACTS.md "Professional experience" — Flute Technologies.
        // Box art: art/flute/box.html, built with scripts/build-box.mjs.
        id: 'flute-tech',
        title: 'FLUTE TECHNOLOGIES',
        // End date extended per owner (2026-07-14): internship ran through Jan 2026.
        subtitle: 'Full-Stack Intern · Jul 2025 to Jan 2026 · Remote',
        color: '#BC7E01',
        description:
          'Flute is the app that buys you drinks. I worked on both the ' +
          'frontend and the backend and got them talking to each other. I ' +
          'also cleaned up and sped up older code, fixed bugs and worked with ' +
          'the designers so everything looked like it came from one place.',
        tech: ['Full-Stack', 'Frontend', 'Backend', 'UI/UX'],
        shelfPosition: { row: 0, col: 1 },
        modelPath: '/models/carton_flute.glb',
        modelScale: 0.18,
        modelRotation: [0, 0, 0],
      },
      {
        // Facts: CONTENT_FACTS.md "Professional experience" — UCLA Bionics Lab.
        // Box art: art/bionics_lab/box.html, built with scripts/build-box.mjs.
        id: 'bionics-lab',
        title: 'UCLA BIONICS LAB',
        subtitle: 'Research Assistant · Mar 2025 to Dec 2025',
        color: '#1FA9A4',
        description:
          'I wrote the Python scripts that got patient data ready for the ' +
          'lab\'s machine learning models. I also helped run experiments with ' +
          'stroke patients to collect that data.',
        tech: ['Python', 'Data Preprocessing', 'Machine Learning'],
        shelfPosition: { row: 0, col: 2 },
        modelPath: '/models/carton_bionics_lab.glb',
        modelScale: 0.18,
        modelRotation: [0, 0, 0],
        // githubUrl intentionally omitted per owner (2026-07-14) — the
        // bionics-lab repo link is not shown on the site.
      },
      {
        // Facts: CONTENT_FACTS.md "Professional experience" — UCLA Law School.
        id: 'ucla-law',
        title: 'UCLA LAW SCHOOL',
        subtitle: 'Student Assistant · Sep 2025 to now',
        color: '#B5362C',
        description:
          'The office had a lot of repetitive work, so I automated it with ' +
          'Google Apps Script and AI tools. I also logged and checked data ' +
          'and helped with payroll.',
        tech: ['Google Apps Script', 'Automation', 'AI Tools', 'Data Validation'],
        shelfPosition: { row: 1, col: 0 },
        modelPath: '/models/carton_ucla_law.glb',
        modelScale: 0.18,
        modelRotation: [0, 0, 0],
      },
      {
        // Facts: provided by owner. Started 2023, ended by 2026-12-29.
        // Keeps the kitchen thread of the grocery metaphor.
        // TODO: owner to supply the end date, the kitchen/restaurant name and 1-2 bullets.
        // Box art: art/sous_chef/box.html, built with scripts/build-box.mjs.
        id: 'sous-chef',
        title: 'SOUS CHEF',
        subtitle: 'Kitchen · Started 2023',
        color: '#F4C542',
        // TODO: expand once the owner supplies the kitchen name + duties —
        // only confirmed facts are rendered; never ship TODO text to visitors.
        description:
          'Before software took over, I was a sous chef. It\'s a big part of ' +
          'why my portfolio is a grocery store.',
        tech: [], // TODO: owner to list e.g. line management, prep systems
        shelfPosition: { row: 1, col: 1 },
        modelPath: '/models/carton_sous_chef.glb',
        modelScale: 0.18,
        modelRotation: [0, 0, 0],
      },
      {
        // Facts: CONTENT_FACTS.md "Education".
        id: 'education',
        title: 'UCLA + OCC',
        subtitle: 'B.A. Linguistics & CS · A.S. Computer Science',
        color: '#2A5D9F',
        description:
          'I got my B.A. in Linguistics and Computer Science at UCLA (2024 to ' +
          '2026). Before that I did an A.S. in Computer Science at Orange ' +
          'Coast College (2022 to 2024, 3.8 GPA). At UCLA I took NLP, ' +
          'computational linguistics, machine learning, databases, theory of ' +
          'computation, algorithms and software construction.',
        tech: ['Linguistics', 'Computer Science', 'NLP', 'Machine Learning'],
        shelfPosition: { row: 2, col: 0 },
        modelPath: '/models/carton_ucla_occ.glb',
        modelScale: 0.18,
        modelRotation: [0, 0, 0],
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
          'Everything I cook with. Hover a jar to see what it is, or click it ' +
          'to see where I\'ve used it.',
        tech: [],
        shelfPosition: { row: 1, col: 0 },
        fillsRow: true, // racks of ordinary spices fill the rest of its shelf

        // Shelf icon — a 2D preview image of the rack. Clicking it opens the
        // interactive 3D spice rack (SpiceRackFocus). The jar GLB is used only
        // inside that focus view (preloaded by SpiceRack3D), not on the shelf.
        previewImage: getStockUrl('rack_ethan'), // built with `npm run stock`

        // Shared jar assets — every jar uses the one `spice_jar.glb` template;
        // each spice's `labelTexture` / `lidTexture` is swapped onto the Label
        // and LidTop meshes at runtime.
        jarAssets: {
          jarModel: '/models/spice_jar.glb',
          sign: `/models/spices/sign.webp?v=${SPICE_VERSION}`,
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
        // `color` is the jar, its lid and its panel; `label` is a shorter name for the
        // jar. Add a tech = add an entry and a logo, then `npm run spices`.
        spices: [
          // Row 0 — Languages
          { id: 'python', name: 'Python', type: 'LANGUAGE', color: '#24508C', url: 'https://www.python.org', blurb: 'What I reach for first, mostly for data and ML.', usedIn: ['Bionics Lab', 'Dayger', 'Customer Churn'], rackSlot: { row: 0, col: 0 }, labelTexture: `/models/spices/label_python.webp?v=${SPICE_VERSION}`, lidTexture: `/models/spices/lid_python.webp?v=${SPICE_VERSION}` },
          { id: 'javascript', name: 'JavaScript', type: 'LANGUAGE', color: '#F2B632', url: 'https://developer.mozilla.org/docs/Web/JavaScript', blurb: 'In every website I make.', usedIn: ['This portfolio', 'Boardify'], rackSlot: { row: 0, col: 1 }, labelTexture: `/models/spices/label_javascript.webp?v=${SPICE_VERSION}`, lidTexture: `/models/spices/lid_javascript.webp?v=${SPICE_VERSION}` },
          { id: 'typescript', name: 'TypeScript', type: 'LANGUAGE', color: '#1FA9A4', url: 'https://www.typescriptlang.org', blurb: 'JavaScript that catches my mistakes early.', usedIn: ['Dayger', 'Kaylin Tran portfolio'], rackSlot: { row: 0, col: 2 }, labelTexture: `/models/spices/label_typescript.webp?v=${SPICE_VERSION}`, lidTexture: `/models/spices/lid_typescript.webp?v=${SPICE_VERSION}` },
          { id: 'cpp', name: 'C++', type: 'LANGUAGE', color: '#E2483D', url: 'https://isocpp.org', blurb: 'How I learned data structures and algorithms.', usedIn: ['UCLA coursework'], rackSlot: { row: 0, col: 3 }, labelTexture: `/models/spices/label_cpp.webp?v=${SPICE_VERSION}`, lidTexture: `/models/spices/lid_cpp.webp?v=${SPICE_VERSION}` },
          { id: 'htmlcss', name: 'HTML / CSS', label: 'HTML/CSS', type: 'LANGUAGE', color: '#DE6E2C', url: 'https://developer.mozilla.org/docs/Web/HTML', blurb: 'Still the most fun part of building a site.', usedIn: ['This portfolio'], rackSlot: { row: 0, col: 4 }, labelTexture: `/models/spices/label_html-css.webp?v=${SPICE_VERSION}`, lidTexture: `/models/spices/lid_html-css.webp?v=${SPICE_VERSION}` },

          // Row 1 — Frontend / runtime
          { id: 'react', name: 'React', type: 'FRAMEWORK', color: '#E2483D', url: 'https://react.dev', blurb: 'How I build pretty much every interface.', usedIn: ['This portfolio', 'Dayger', 'Kaylin Tran portfolio'], rackSlot: { row: 1, col: 0 }, labelTexture: `/models/spices/label_react.webp?v=${SPICE_VERSION}`, lidTexture: `/models/spices/lid_react.webp?v=${SPICE_VERSION}` },
          { id: 'vite', name: 'Vite', type: 'TOOL', color: '#DE6E2C', url: 'https://vite.dev', blurb: 'Starts fast, so I stay focused.', usedIn: ['This portfolio', 'Dayger'], rackSlot: { row: 1, col: 1 }, labelTexture: `/models/spices/label_vite.webp?v=${SPICE_VERSION}`, lidTexture: `/models/spices/lid_vite.webp?v=${SPICE_VERSION}` },
          { id: 'tailwind', name: 'Tailwind', type: 'FRAMEWORK', color: '#24508C', url: 'https://tailwindcss.com', blurb: 'Lets me style things without leaving the file.', usedIn: ['This portfolio'], rackSlot: { row: 1, col: 2 }, labelTexture: `/models/spices/label_tailwind.webp?v=${SPICE_VERSION}`, lidTexture: `/models/spices/lid_tailwind.webp?v=${SPICE_VERSION}` },
          { id: 'node', name: 'Node.js', type: 'RUNTIME', color: '#4F8A4B', url: 'https://nodejs.org', blurb: 'JavaScript, but on the server.', usedIn: ['Dayger', 'Boardify'], rackSlot: { row: 1, col: 3 }, labelTexture: `/models/spices/label_node.webp?v=${SPICE_VERSION}`, lidTexture: `/models/spices/lid_node.webp?v=${SPICE_VERSION}` },
          { id: 'express', name: 'Express', type: 'FRAMEWORK', color: '#F2B632', url: 'https://expressjs.com', blurb: 'Small, simple APIs on top of Node.', usedIn: ['Dayger', 'Boardify'], rackSlot: { row: 1, col: 4 }, labelTexture: `/models/spices/label_express.webp?v=${SPICE_VERSION}`, lidTexture: `/models/spices/lid_express.webp?v=${SPICE_VERSION}` },

          // Row 2 — Data / cloud / tools
          { id: 'sql', name: 'SQL', type: 'DATABASE', color: '#1FA9A4', url: 'https://en.wikipedia.org/wiki/SQL', blurb: 'For data that has to line up. MySQL and PostgreSQL.', usedIn: ['Dayger'], rackSlot: { row: 2, col: 0 }, labelTexture: `/models/spices/label_sql.webp?v=${SPICE_VERSION}`, lidTexture: `/models/spices/lid_sql.webp?v=${SPICE_VERSION}` },
          { id: 'supabase', name: 'Supabase', type: 'PLATFORM', color: '#4F8A4B', url: 'https://supabase.com', blurb: 'Postgres with logins already figured out.', usedIn: ['Side projects'], rackSlot: { row: 2, col: 1 }, labelTexture: `/models/spices/label_supabase.webp?v=${SPICE_VERSION}`, lidTexture: `/models/spices/lid_supabase.webp?v=${SPICE_VERSION}` },
          { id: 'cloud', name: 'Google Cloud', label: 'Cloud', type: 'PLATFORM', color: '#F2B632', url: 'https://cloud.google.com', blurb: 'Where I run things too big for my laptop.', usedIn: ['Side projects'], rackSlot: { row: 2, col: 2 }, labelTexture: `/models/spices/label_cloud.webp?v=${SPICE_VERSION}`, lidTexture: `/models/spices/lid_cloud.webp?v=${SPICE_VERSION}` },
          { id: 'firebase', name: 'Firebase', type: 'PLATFORM', color: '#E2483D', url: 'https://firebase.google.com', blurb: 'Logins and file storage without much setup.', usedIn: ['Tunnl Vision'], rackSlot: { row: 2, col: 3 }, labelTexture: `/models/spices/label_firebase.webp?v=${SPICE_VERSION}`, lidTexture: `/models/spices/lid_firebase.webp?v=${SPICE_VERSION}` },
          { id: 'git', name: 'Git', type: 'TOOL', color: '#24508C', url: 'https://git-scm.com', blurb: 'The undo button for everything I make.', usedIn: ['Everything'], rackSlot: { row: 2, col: 4 }, labelTexture: `/models/spices/label_git.webp?v=${SPICE_VERSION}`, lidTexture: `/models/spices/lid_git.webp?v=${SPICE_VERSION}` },
        ],
      },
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
    color: '#24508C',
    products: [],
    checkout: {
      name: 'Ethan Tran',
      location: 'Los Angeles, CA',
      // TODO: the phone number is on the resume but the owner has not approved
      // publishing it (CONTENT_FACTS.md). Do not add it without explicit sign-off.
      contacts: [
        { id: 'email', label: 'Email', text: 'ethanmtran35@gmail.com', href: 'mailto:ethanmtran35@gmail.com', canCopy: true },
        { id: 'linkedin', label: 'LinkedIn', text: 'in/ethan-tran-5748b025b', href: 'https://linkedin.com/in/ethan-tran-5748b025b/' },
        { id: 'github', label: 'GitHub', text: 'github.com/okethan35', href: 'https://github.com/okethan35' },
      ],
      // One magazine per contact channel. A magazine without a link stays off the rack.
      magazines: [
        {
          id: 'magazine-weekly',
          title: 'Ethan Weekly',
          label: 'Email',
          tagline: 'This issue: just email me.',
          coverImage: '/models/magazine_ethan.webp',
          href: 'mailto:ethanmtran35@gmail.com',
        },
        {
          id: 'magazine-networker',
          title: 'The Networker',
          label: 'LinkedIn',
          tagline: "This issue: let's connect.",
          coverImage: '/models/magazine_networker.webp',
          href: 'https://linkedin.com/in/ethan-tran-5748b025b/',
        },
        {
          id: 'magazine-digest',
          title: 'Commit Digest',
          label: 'GitHub',
          tagline: 'This issue: every repo, unfiltered.',
          coverImage: '/models/magazine_commit-digest.webp',
          href: 'https://github.com/okethan35',
        },
        {
          id: 'magazine-resume',
          title: 'The Résumé',
          label: 'Résumé',
          tagline: 'This issue: the whole résumé, no paywall.',
          coverImage: '/models/magazine_resume.webp',
          href: null, // TODO: the owner has not provided a PDF to host (CONTENT_FACTS.md)
        },
      ],
    },
  },
];
