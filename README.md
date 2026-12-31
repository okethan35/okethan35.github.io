# Ethan Tran's Grocery

My portfolio, built as a small grocery store. You walk in through a storefront
and browse the aisles, where every product on the shelf is a project, a job or
a tool I use.

![The storefront](docs/images/storefront.jpg)

| Featured projects | Spice rack of technologies | Checkout |
|---|---|---|
| ![Featured aisle](docs/images/featured.jpg) | ![Spice rack](docs/images/spice-rack.jpg) | ![Checkout](docs/images/checkout.jpg) |

## The aisles

| Aisle | What's on the shelf |
|---|---|
| 01 Featured | Projects |
| 02 Experience | Jobs and education |
| 03 Ingredients | A spice rack with one jar per technology |
| 04 Checkout | Contact links, as magazines and on a receipt |

## Built with

React 19, Three.js with React Three Fiber, GSAP, Tailwind CSS v4 and Vite.
Playwright captures the product images and tests the store.

## Run it locally

```bash
cd portfolio
npm install
npm run dev
```

The site opens at http://localhost:5173.

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Build to `portfolio/dist/` |
| `npm run preview` | Serve the build |
| `npm run lint` | Run ESLint |
| `npm run sprites` | Re-capture product images (needs the dev server) |
| `npm run preview:image` | Re-capture the link preview and phone icon (needs the dev server) |
| `npm run verify` | Click through the store in a real browser (needs the dev server) |

## Where things are

| Path | Contents |
|---|---|
| `portfolio/` | The app |
| `portfolio/src/data/aisles.js` | All products and copy |
| [docs/ROADMAP.md](docs/ROADMAP.md) | What's next |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How the app works |
| [docs/3D_MODELS.md](docs/3D_MODELS.md) | Making and adding 3D products |
| [docs/README.md](docs/README.md) | Index of every document |
