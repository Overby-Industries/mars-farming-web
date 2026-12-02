# Mars Farming Lite (browser edition)

Grow food in a glass dome greenhouse on Mars, free in the browser. This is the **Lite** edition: one dome with one growing bed of eight
slots, 29 crops (lettuce, radish, tomato and potato, and wheat, rice, maize, lentils, chickpeas, soybeans and many more), and the day and
night of a Martian greenhouse. The full game for Windows is on itch.io: <https://overby-industries.itch.io/mars-farming>.

**The mission:** feed the dome's first crew. Harvest lettuce, radish and tomato, and 2 kg of food in all; a round takes a few minutes
at 16x. It earns a star each for finishing, for losing no plants and for finishing by sol 130, and the browser remembers your best
round. After winning you can keep growing in the same dome or start a new one.

Sow a slot with **+**; it plants the crop picked under **+ sows**. When a plant needs something, the button over it says **Water**,
**Feed**, **Harvest** or **Clear**. Click or tap a slot to see how its plant is doing, drag to turn the view, scroll or pinch to zoom.

The picker sorts the 29 crops into five groups, so any of them is two taps away: leafy greens, roots and tubers, fruit and vegetables,
grains and seeds, and beans, peas and lentils. Each crop has its own look, growing time, yield and food value (calories per kilogram),
all from the shared rules. The mission asks only for lettuce, radish and tomato; the rest are yours to try.

**How to play** runs the full game's six-lesson tutorial on a practice bed: sow, grow, water, harvest, check on a plant, and ask
what to do next. A coach reads it aloud in the browser's own voice (male, female or off; the words are always on screen), **Show me**
does a step with a pointer on the real controls, **Watch it all** plays the whole thing, and the waiting can be skipped. Your own farm is
put aside and comes back when it ends. **What now?**, beside the speeds, says the most useful thing to do at any time.
**← Overby Industries**, at the top, leads back to the main site.

## How it is built

- **Next.js** (App Router, exported as a static site), **React** and **TypeScript**, styled with **Tailwind CSS**.
- **Three.js** through react-three-fiber and drei for the 3D scene.
- The farm rules are the C++ library [farming-shared-rules-library](https://github.com/Overby-Industries/farming-shared-rules-library),
  compiled to single-threaded **WebAssembly**. They run in the browser and need no special server headers. The built files are in
  `public/wasm/`, so building the site needs no C++ tools.
- The plants are drawn by a TypeScript port of the desktop game's C++ plant code (`src/scene/plants/`: `plantMesh.ts` draws the first
  four crops and chooses the drawing of the rest, `cropRecipes.ts` has the other 25, `plantParts.ts` the parts they share). A test
  checks all 29 crops, in twelve states of growth and health each, against meshes the desktop code made
  (`tests/fixtures/plants-desktop.json`); the triangles matched to within a micrometre when the fixture was made.
- The bed, LED bar, ice tank, supply crates and airlock are the desktop game's Blender models (`public/models/`).

```
src/app/         the page
src/components/  the panels and the floating slot buttons (ordinary page elements)
src/game/        the game around the rules: time, actions, slot buttons, the mission, the tutorial and the hints (no three.js or React,
                 so the tests can play it; training.ts and advisor.ts are the same in both browser sims, place.ts holds what differs)
src/rules/       typed access to the WebAssembly rules
src/scene/       the 3D dome (Three.js)
tests/           node --test
```

## Run it

Node.js 24 or newer.

```sh
npm install
npm run dev      # http://localhost:3000
npm test         # the game, the mission, the rules, the plants and the layout
npm run typecheck
npm run build    # the static site, in out/
```

Any static web host can serve `out/`. It must send `.mjs` files as JavaScript (the common hosts do).

## GamePix upload

```sh
npm run gamepix  # builds dist/mars-farming-gamepix.zip
```

The ZIP is the game as [GamePix](https://partners.gamepix.com/guidelines/submission) asks for it: `index.html` at the top, every file
loaded by a relative path (it runs from any folder), the [GamePix SDK](https://partners.gamepix.com/sdk/doc/javascript) ahead of the
game (it reports loading, the start of play and a won mission, and pauses when GamePix asks; the game requests no ads itself), the
title "Mars Farming" without the button back to Overby Industries, and no outside links (GamePix allows none). The coach's voice stops
when GamePix pauses the game. The command leaves that build in `out/` too; `npm run build` puts the ordinary one back.
How each of GamePix's guidelines is met, what is left to do in its dashboard and text for the listing are in [docs/gamepix.md](docs/gamepix.md).

## Updating the rules

Build them in the shared library (`scripts/build-wasm.sh`), then run `npm run sync-rules`. It expects the library next to this
repository, or set `FARM_RULES_DIR` to its `dist` folder. `public/wasm/build-info.json` records which library commit they came from.

## Licence

See [LICENSE](LICENSE).
