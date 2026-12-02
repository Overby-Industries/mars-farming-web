# GamePix

`npm run gamepix` builds `dist/mars-farming-gamepix.zip`, the game as GamePix takes it. This page says how that build meets GamePix's submission
guidelines (<https://partners.gamepix.com/guidelines/submission>, version 1.2.35 when last read on 2026-12-02), what is left to do in the
GamePix dashboard, and gives text for the listing.

## How each guideline is met

| Guideline | In this game |
| --- | --- |
| Sound stops during ads, when the browser is paused or a call comes in | The only sound is the tutorial's spoken coach, in the browser's own voice. It stops when GamePix pauses the game and when the page is hidden or left. There is no music or effects. |
| The game pauses during ads | GamePix's pause and resume events hold the game: time stops and clicks are blocked. |
| Ads between levels only, none on a timer | The game asks for no ads. |
| No external links | None in the GamePix build: the button back to Overby Industries is left out, and `npm run gamepix` stops if a link, an itch.io mention or an address of that site gets in. A test scans the source for stray addresses. |
| Resources by relative path | Every file loads by a relative path (checked when the ZIP is made, and played from a sub-folder). |
| No analytics, ads or third-party SDKs | None; the GamePix SDK is the only one, and the ZIP builder checks for analytics. |
| Works in a 640x480 frame | Played through at 640x480. Below 980 px wide or 560 px tall the layout is the compact one. |
| A loading screen | The game has its own, with a bar, which stays until the 3D scene is drawn. GamePix is told 0, 50 and 100%. If the scene cannot start, it says so, with a Try again button. |
| No quit button | None. |
| No system pop-ups | None; a test scans the source. |
| One name everywhere | "Mars Farming" in the page title, the loading screen and the intro card. |
| Complete games only, no demos | A mission with stars and a win screen; the ZIP builder stops if the word "Lite" or "demo" is in the page. The word is only on the ordinary website. |
| English if the language is not supported | English only, and the page says so (`lang="en"`). |
| No religious content | None. |
| Viewport with `user-scalable=NO` | In the GamePix build (the ordinary website keeps pinch zoom). |
| `touch-action: none` and `-ms-touch-action: none` on the body | Yes, in every build. |
| Both orientations, no "rotate your device" prompt | Yes: the layout follows the size of the frame. |
| Pause and resume with the page's visibility | The game holds while the page is hidden and resumes when it is shown again. It never reacts to focus or blur, so a click outside the frame does not stop it. |

## Still to do in the GamePix dashboard

- Upload `dist/mars-farming-gamepix.zip` (it has `index.html` at the top).
- Declare the SDK integration if the dashboard asks: the game reports loading, the start of play and a won mission, and handles pause and resume.
- Choose whether to allow distribution to other sites.
- Provide the icon and cover images. They must show the game and carry the title "Mars Farming" exactly.

## Text for the listing

**Title:** Mars Farming

**Short:** Grow food in a glass dome greenhouse on Mars and feed its first crew.

**Description:** You are the farmer of a glass dome on Mars. Sow any of 29 crops in the dome's growing bed, from lettuce and potatoes to wheat, lentils and soybeans, keep the bed watered and fed, and harvest what ripens. Your mission is to feed the dome's first crew: harvest lettuce, radish and tomato, and 2 kg of food in all. You earn a star for finishing, a star for losing no plants and a star for finishing by sol 130, and the game remembers your best round.

**How to play:** Tap or click the + over an empty slot to sow the crop picked under "+ sows" (its tabs sort the 29 crops into groups: greens, roots, fruit, grains and legumes). When a plant needs something, the button over it says Water, Feed, Harvest or Clear: press it. Speed time up with 16x and 64x while all is well, and drag to look around. Press How to play for a short guided tutorial, or What now? at any time for the next thing to do.
