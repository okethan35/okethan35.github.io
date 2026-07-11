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
 *     modelRotation?: [number, number, number], useModal?: boolean,
 *   }>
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
        id: 'project-1',
        title: 'FEATURED PROJECT',
        subtitle: 'My Flagship Work',
        color: '#F0544F',
        description: 'This is a detailed description of my featured project. It showcases my skills in full-stack development, problem-solving, and creating user-friendly applications.',
        tech: ['React', 'Node.js', 'PostgreSQL', 'TypeScript'],
        shelfPosition: { row: 0, col: 0 },
        modelPath: '/models/ethan_cereal_box.glb',
        modelScale: 0.06,
        modelRotation: [0, 180, 0],
        useModal: true,
      },
      {
        id: 'project-2',
        title: 'SKILLS SHOWCASE',
        subtitle: 'Technical Expertise',
        color: '#1FA9A4',
        description: 'A comprehensive display of my technical skills and experience across various technologies and frameworks.',
        tech: ['JavaScript', 'TypeScript', 'Python', 'React'],
        shelfPosition: { row: 0, col: 1 },
        modelPath: '/models/ethan_cereal_box.glb',
        modelScale: 0.06,
        modelRotation: [0, 180, 0],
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
        useModal: true,
      },
      {
        // Dayger — second facing, no modal (inline focus card only).
        id: 'project-4',
        title: 'Dayger',
        subtitle: 'multi-agent morning planner',
        color: '#F0544F',
        description:
          'Six AI agents decide your morning so you don\'t have to — weather, ' +
          'outfit, music, energy, and meals, served before coffee. ' +
          'Built at LA Hacks 2026.',
        tech: ['Fetch.ai uAgents', 'React', 'Vite', 'Express', 'PostgreSQL', 'Spotify API', 'OpenWeatherMap', 'Mapbox'],
        shelfPosition: { row: 1, col: 1 },
        modelPath: '/models/cereal_box_dayger.glb',
        modelScale: 0.18,
        modelRotation: [0, 0, 0],
        githubUrl: 'https://github.com/jiangalan21/Los-Agentles-2026',
      },
      {
        id: 'project-5',
        title: 'ROW 3 A',
        subtitle: 'Shelf Level 3',
        color: '#F0544F',
        description: 'Demo item on third shelf level.',
        tech: ['Demo'],
        shelfPosition: { row: 2, col: 0 },
        modelPath: '/models/ethan_cereal_box.glb',
        modelScale: 0.06,
        modelRotation: [0, 180, 0],
      },
      {
        id: 'project-6',
        title: 'ROW 3 B',
        subtitle: 'Shelf Level 3',
        color: '#1FA9A4',
        description: 'Demo item on third shelf level.',
        tech: ['Demo'],
        shelfPosition: { row: 2, col: 1 },
        modelPath: '/models/ethan_cereal_box.glb',
        modelScale: 0.06,
        modelRotation: [0, 180, 0],
      },
    ],
  },
  {
    id: 'skills',
    label: 'SKILLS',
    number: '02',
    num: '02',
    color: '#1FA9A4',
    products: [
      {
        id: 'skill-1',
        title: 'LANGUAGES',
        subtitle: 'Programming Languages',
        color: '#1FA9A4',
        description: 'JavaScript, TypeScript, Python, and more.',
        tech: ['JavaScript', 'TypeScript', 'Python', 'SQL'],
        shelfPosition: { row: 0, col: 0 },
      },
      {
        id: 'skill-2',
        title: 'FRAMEWORKS',
        subtitle: 'Tech Frameworks',
        color: '#1FA9A4',
        description: 'React, Node.js, Express, and more.',
        tech: ['React', 'Node.js', 'Express', 'Next.js'],
        shelfPosition: { row: 0, col: 1 },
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
        useModal: false,

        // Shared jar assets — every jar uses the one `spice_jar.glb` template;
        // each spice's `labelTexture` / `lidTexture` is swapped onto the Label
        // and LidTop meshes at runtime.
        jarAssets: {
          jarModel: '/models/spice_jar.glb',
          lidColor: '#1A1A1A', // matte black lid + lid-top
          // Cheap transparent standard material on the shelf path — NO
          // MeshPhysicalMaterial transmission (heavy + ANGLE-risky, see project notes).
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
          { id: 'python', name: 'Python', type: 'LANGUAGE', contentsColor: '#D9A404', level: 5, years: 4, url: 'https://www.python.org', blurb: 'Primary language for ML, data work, and scripting.', usedIn: ['Bionics Lab', 'Hackathon agents'], rackSlot: { row: 0, col: 0 }, labelTexture: '/models/spices/label_python.png', lidTexture: '/models/spices/lid_python.png' },
          { id: 'javascript', name: 'JavaScript', type: 'LANGUAGE', contentsColor: '#E3B505', level: 5, years: 5, url: 'https://developer.mozilla.org/docs/Web/JavaScript', blurb: 'The backbone of every web project I build.', usedIn: ['This portfolio', 'Flute internship'], rackSlot: { row: 0, col: 1 }, labelTexture: '/models/spices/label_javascript.png', lidTexture: '/models/spices/lid_javascript.png' },
          { id: 'typescript', name: 'TypeScript', type: 'LANGUAGE', contentsColor: '#8B4513', level: 4, years: 3, url: 'https://www.typescriptlang.org', blurb: 'Typed JS for safer, larger codebases.', usedIn: ['Flute internship'], rackSlot: { row: 0, col: 2 }, labelTexture: '/models/spices/label_typescript.png', lidTexture: '/models/spices/lid_typescript.png' },
          { id: 'cpp', name: 'C++', type: 'LANGUAGE', contentsColor: '#6F4E37', level: 3, years: 3, url: 'https://isocpp.org', blurb: 'Systems work and data structures & algorithms.', usedIn: ['UCLA coursework'], rackSlot: { row: 0, col: 3 }, labelTexture: '/models/spices/label_cpp.png', lidTexture: '/models/spices/lid_cpp.png' },
          { id: 'htmlcss', name: 'HTML / CSS', type: 'LANGUAGE', contentsColor: '#C1440E', level: 5, years: 5, url: 'https://developer.mozilla.org/docs/Web/HTML', blurb: 'Semantic markup and modern responsive CSS.', usedIn: ['This portfolio'], rackSlot: { row: 0, col: 4 }, labelTexture: '/models/spices/label_html-css.png', lidTexture: '/models/spices/lid_html-css.png' },

          // Row 1 — Frontend / runtime
          { id: 'react', name: 'React', type: 'FRAMEWORK', contentsColor: '#B0301E', level: 5, years: 3, url: 'https://react.dev', blurb: 'Component model + hooks for everything UI.', usedIn: ['This portfolio', 'Flute internship'], rackSlot: { row: 1, col: 0 }, labelTexture: '/models/spices/label_react.png', lidTexture: '/models/spices/lid_react.png' },
          { id: 'vite', name: 'Vite', type: 'TOOL', contentsColor: '#7E2811', level: 4, years: 2, url: 'https://vite.dev', blurb: 'Lightning-fast dev server and build tooling.', usedIn: ['This portfolio'], rackSlot: { row: 1, col: 1 }, labelTexture: '/models/spices/label_vite.png', lidTexture: '/models/spices/lid_vite.png' },
          { id: 'tailwind', name: 'Tailwind', type: 'FRAMEWORK', contentsColor: '#3F7B8B', level: 4, years: 2, url: 'https://tailwindcss.com', blurb: 'Utility-first CSS for fast, consistent UI.', usedIn: ['This portfolio'], rackSlot: { row: 1, col: 2 }, labelTexture: '/models/spices/label_tailwind.png', lidTexture: '/models/spices/lid_tailwind.png' },
          { id: 'node', name: 'Node.js', type: 'RUNTIME', contentsColor: '#5E6B2F', level: 4, years: 3, url: 'https://nodejs.org', blurb: 'Server runtime for APIs and tooling.', usedIn: ['Flute internship'], rackSlot: { row: 1, col: 3 }, labelTexture: '/models/spices/label_node.png', lidTexture: '/models/spices/lid_node.png' },
          { id: 'express', name: 'Express', type: 'FRAMEWORK', contentsColor: '#3B342E', level: 4, years: 2, url: 'https://expressjs.com', blurb: 'Minimal HTTP APIs on Node.', usedIn: ['Flute internship'], rackSlot: { row: 1, col: 4 }, labelTexture: '/models/spices/label_express.png', lidTexture: '/models/spices/lid_express.png' },

          // Row 2 — Data / cloud / tools
          { id: 'sql', name: 'SQL', type: 'DATABASE', contentsColor: '#CC8E35', level: 4, years: 3, url: 'https://en.wikipedia.org/wiki/SQL', blurb: 'Relational data modeling and queries (MySQL, PostgreSQL).', usedIn: ['Flute internship', 'Side projects'], rackSlot: { row: 2, col: 0 }, labelTexture: '/models/spices/label_sql.png', lidTexture: '/models/spices/lid_sql.png' },
          { id: 'supabase', name: 'Supabase', type: 'PLATFORM', contentsColor: '#3E7B4F', level: 3, years: 1, url: 'https://supabase.com', blurb: 'Postgres backend with auth and realtime.', usedIn: ['Side projects'], rackSlot: { row: 2, col: 1 }, labelTexture: '/models/spices/label_supabase.png', lidTexture: '/models/spices/lid_supabase.png' },
          { id: 'cloud', name: 'Google Cloud', type: 'PLATFORM', contentsColor: '#B08C4F', level: 3, years: 2, url: 'https://cloud.google.com', blurb: 'Cloud compute, storage, and deploys.', usedIn: ['Side projects'], rackSlot: { row: 2, col: 2 }, labelTexture: '/models/spices/label_cloud.png', lidTexture: '/models/spices/lid_cloud.png' },
          { id: 'firebase', name: 'Firebase', type: 'PLATFORM', contentsColor: '#E1A100', level: 4, years: 2, url: 'https://firebase.google.com', blurb: 'Auth, Firestore, and hosting.', usedIn: ['Side projects'], rackSlot: { row: 2, col: 3 }, labelTexture: '/models/spices/label_firebase.png', lidTexture: '/models/spices/lid_firebase.png' },
          { id: 'git', name: 'Git', type: 'TOOL', contentsColor: '#A52A1E', level: 5, years: 5, url: 'https://git-scm.com', blurb: 'Version control for everything I ship.', usedIn: ['Everything'], rackSlot: { row: 2, col: 4 }, labelTexture: '/models/spices/label_git.png', lidTexture: '/models/spices/lid_git.png' },
        ],
      },
      // Decorative duplicates (right of the real rack) — see the two on the left above.
      { id: 'spice-rack-decor-3', decorative: true, title: 'Spice Rack', previewImage: '/models/spice_rack_preview.png', shelfPosition: { row: 0, col: 3 } },
      { id: 'spice-rack-decor-4', decorative: true, title: 'Spice Rack', previewImage: '/models/spice_rack_preview.png', shelfPosition: { row: 0, col: 4 } },
    ],
  },
  {
    id: 'contact',
    label: 'CONTACT',
    number: '04',
    num: '04',
    color: '#2F6FED',
    products: [
      {
        id: 'contact-1',
        title: 'GET IN TOUCH',
        subtitle: 'Contact Me',
        color: '#2F6FED',
        description: 'Email, LinkedIn, GitHub links.',
        tech: ['Email', 'LinkedIn', 'GitHub'],
        shelfPosition: { row: 0, col: 0 },
      },
    ],
  },
];
