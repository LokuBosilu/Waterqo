# Waterqo 3D

A 3D website for [Waterqo Swimming Pools](https://waterqoswimmingpools.com/), a company that designs, builds and repairs pools in Sri Lanka. You scroll to watch a pool being built, then design your own in 3D and ask for a quote.

![The opening view: a house and pool at sunset](docs/hero.jpg)

## What it does

- **Water you can touch.** Move the mouse or a finger over the pool. It makes ripples and pushes the float.
- **A pool built as you scroll.** Seven steps, from an empty garden to the first evening, with real Waterqo photos beside the 3D.
- **A pool designer.** Choose the type, size, depth, tile, Jacuzzi, water blade and lights, by day or evening. The 3D pool changes in real size, and the page shows pools Waterqo has already built close to that size. Every design has its own link to share.
- **56 finished pools.** Filter them, open the photos, and start a design from any of them.
- **A quote form.** It checks the details and writes a ready WhatsApp message or email with the design in it. The visitor presses send. The site stores nothing.
- **Works for more people.** It has layouts for phones (upright and sideways) and tablets, keyboard support and a calmer version for people who turn off motion. If 3D is not available, it shows photos instead.

![Four of the building steps: digging, steel, tiles and water](docs/build.jpg)

![The designer with three different pools, and the finished pools](docs/design.jpg)

<details>
<summary>More pictures</summary>

![The page ends at the visitor's own pool in the evening](docs/footer.jpg)

![Phone layout](docs/phone.jpg)

</details>

## Run it

You need [Node.js](https://nodejs.org/) 22.18 or newer.

```bash
git clone https://github.com/LokuBosilu/Waterqo.git
cd Waterqo
npm install
npm run build
npm start
```

Then open http://localhost:4210. To use another port, set `PORT` before `npm start`.

Add `?no3d` to the address to see the version without 3D.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Shows your changes as you save, at http://localhost:4211. Run `npm start` in another window too, for the form |
| `npm run build` | Checks the types and builds the site into `dist` |
| `npm start` | Runs the built site |
| `npm test` | Checks the pool sums, the server and the form, and goes through the site like a buyer. Build first |
| `npm run test:smooth` | Measures how smooth the 3D is. Close other heavy programs first |

The browser tests use Google Chrome, so it must be installed. They were written on Windows and use its graphics system (Direct3D 11). Other systems may need different browser settings in `tests/browser.ts` and `tests/smooth.mjs`.

## Where things are

| Path | What is inside |
| --- | --- |
| `src/world` | The 3D scene. `basin.ts` and `glsl.ts` draw the pool and water, `sim.ts` the ripples, `garden.ts` the house and garden, `world.ts` the building steps and camera |
| `src/ui` | The page sections: designer, finished pools, services, form |
| `src/content.ts` | Words for the steps, equipment, reviews and questions |
| `shared/pool.ts` | Pool sizes, types and sums, used by the page and the server |
| `shared/enquiry.ts` | Form rules and the written message |
| `shared/projects.json` | The 56 finished pools |
| `server/index.js` | The Node.js server |
| `public` | Logo, photos and 3D textures |
| `scripts` | Tools that prepared the logo, photos, textures and pool list |
| `tests` | All the tests |

Some tools in `scripts` need raw downloads that are not in this repo. You do not need them to run the site, because their results are already in `public` and `shared`.

## The server

| Address | What it gives |
| --- | --- |
| `GET /api/projects` | The finished pools |
| `GET /api/design?kind=infinity&l=40&w=16` | A design in words, its water in litres, and the closest finished pools |
| `POST /api/enquiry` | Checks a quote request and returns the written message with WhatsApp and email links |

## Built with

TypeScript, React, Three.js with custom shaders, Vite, Node.js and Express. Tested with Vitest, Playwright and axe.

## Limits

- Tested in Chrome, Edge and WebKit (the engine in Safari) on one Windows laptop. Real phones, real Safari and Firefox still need a check.
- The first visit can take about 7 seconds on a basic laptop, because the browser has to prepare the 3D. Later visits are faster.
- The 3D pool is a picture of an idea, not a building plan. The litres are an estimate.

## Credits

- Textures and skies: [Poly Haven](https://polyhaven.com/), CC0
- Fonts: Poppins and Satisfy

The Waterqo name, logo, photos, text and reviews belong to Waterqo Swimming Pools (Pvt) Ltd and their owners. This repo gives no right to reuse them, so ask Waterqo first. No open-source licence has been chosen for the code.
