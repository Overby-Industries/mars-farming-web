# Mars Farming Lite (browser edition)

Grow food in a glass dome greenhouse on Mars, free in the browser. This is the **Lite** edition: one dome with one growing bed of eight
slots, four crops (lettuce, radish, tomato and potato), and the day and night of a Martian greenhouse. The full game for Windows is on
itch.io: <https://overby-industries.itch.io/mars-farming>.

Sow a slot with **+**. When a plant needs something, the button over it says **Water**, **Feed**, **Harvest** or **Clear**. Click or tap a
slot to see how its plant is doing, drag to turn the view, scroll or pinch to zoom.

## How it is built

- **Next.js** (App Router, exported as a static site), **React** and **TypeScript**, styled with **Tailwind CSS**.
- **Three.js** through react-three-fiber and drei for the 3D scene.
- The farm rules are the C++ library [farming-shared-rules-library](https://github.com/Overby-Industries/farming-shared-rules-library),
  compiled to single-threaded **WebAssembly**. They run in the browser and need no special server headers. The built files are in
  `public/wasm/`, so building the site needs no C++ tools.
- The plants are drawn by a TypeScript port of the desktop game's C++ plant code. A test checks them against meshes the desktop code
  made (`tests/fixtures/plants-desktop.json`).
- The bed, LED bar, ice tank, supply crates and airlock are the desktop game's Blender models (`public/models/`).

```
src/app/         the page
src/components/  the panels and the floating slot buttons (ordinary page elements)
src/game/        the game around the rules: time, actions, slot buttons (no three.js or React, so the tests can play it)
src/rules/       typed access to the WebAssembly rules
src/scene/       the 3D dome (Three.js)
tests/           node --test
```

## Run it

Node.js 24 or newer.

```sh
npm install
npm run dev      # http://localhost:3000
npm test         # the game, the rules, the plants and the layout
npm run typecheck
npm run build    # the static site, in out/
```

Any static web host can serve `out/`. It must send `.mjs` files as JavaScript (the common hosts do).

## Updating the rules

Build them in the shared library (`scripts/build-wasm.sh`), then run `npm run sync-rules`. It expects the library next to this
repository, or set `FARM_RULES_DIR` to its `dist` folder. `public/wasm/build-info.json` records which library commit they came from.

## Licence

See [LICENSE](LICENSE).
