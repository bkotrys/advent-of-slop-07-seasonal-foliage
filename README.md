# Seasonal foliage

A Japanese maple grows on a rooftop above a fictional Tokyo. Orbit the tree to see its buds open, shoots extend, leaves change pigment and fall, and snow gather on the branches and deck. [Visit the rooftop](https://bkotrys.github.io/advent-of-slop-07-seasonal-foliage/).

The simulation opens in spring, on 16 April 2097, as the maple buds open. A year takes about two minutes at the default 1× speed. Choose 1.5× or 2× in View controls to advance the seasons faster. Wind and rainfall move in real time. Drag or use the arrow keys to orbit, pinch or scroll to zoom, and press Home with the scene focused to reset. The season buttons advance the same clock. Pause holds the tree at its current stage. View controls include weather motion, ambient sound and full screen. Reduced-motion preferences pause the clock and wind on arrival.

## How it was made

Codex used GPT-6.2-Astra, TypeScript, Three.js and Vite. Seeded geometry defines the trunk, roots, individual branches and city. Each instanced leaf shares an attachment point with a growing shoot. Its shader calculates unfolding, pigment, wind, abscission, descent and the final resting position. The weather model drives precipitation, puddle reflections and the depth and coverage of snow. Each rain streak shares its impact point with a ripple in pooled water. Leaf shading accounts for canopy shelter, backlighting and wetness, and the soil carries contact shading from the roots and rocks. The scene requires WebGL 2.

The local Codex text usage record from Day 7 setup through browser testing of the spring opening and clock speeds totaled 26,022,320 tokens, including 25,628,160 cached input tokens and 121,995 output tokens. Image-generation usage is separate.

## Sources

- The leaf shape and growth cycle were informed by the Japanese maple descriptions from [NC State Extension](https://plants.ces.ncsu.edu/plants/acer-palmatum/) and [Oregon State University](https://landscapeplants.oregonstate.edu/plants/acer-palmatum).
- OpenAI image generation supplied the bark, basalt, moss, metal and maple leaf surface textures. The architecture, signage and sky are generated in the renderer. [Material textures](./src/materials/) · [1200 × 630 browser screenshot](./public/preview.png).
- The renderer, orbit controls and planar reflections use [Three.js](https://threejs.org/). Ambient sound is synthesized locally with [Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API).
- [DM Sans](https://fontsource.org/fonts/dm-sans) and [IBM Plex Mono](https://fontsource.org/fonts/ibm-plex-mono) are bundled locally. The badge and deployment workflow come from the [Advent of AI Slop template](https://github.com/QuesmaOrg/advent-of-slop-template).

<details><summary>Image-generation prompts</summary>

**Surface atlas**

A square, high-resolution 2-by-2 game texture atlas, exactly four equal edge-to-edge square quadrants, directly overhead orthographic material scans, neutral diffuse light, flat albedo only, no shadows or directional gradients, no labels borders gutters or lettering, seamless texture inside each quadrant. Top left: very fine realistic vertically striated grey-brown bark of an old Japanese maple tree with delicate longitudinal ridges, flaking narrow strips and subtle lichen, full frame macro. Top right: dark damp basalt stone with believable very small lichen flecks and silvery rough mineral highlights; coherent charcoal natural texture. Bottom left: living velvety olive-green moss on forest soil, varied fine clumps, rich warm green, close-up. Bottom right: aged dark cool-grey metal rooftop siding with fine pitted patina and subtle oxidation, plain single material surface, no panels or screws. Well resolved, tactile, high-frequency but restrained contrast, photoreal PBR game asset textures. Four evenly cropped truly square swatches, all fill their entire quadrant.

**Macro specimen sheet** (the summer specimen supplies the blade texture and cutout)

A precise 2 by 2 contact sheet, exactly four independent square studio photographs with a single botanical specimen centered in each of four perfectly equal quadrants, flat black background edge to edge everywhere. No frames, no gutters, no captions, no text, no symbols, no marks, no people's hands. Each specimen fits entirely within the central 76 percent of its own square with black margin on all sides. A scientific dark-field macro photograph with translucent backlight exposing extraordinarily intricate fine texture, venation, forked veinlets, serrated edges. (1) TOP LEFT: one tiny, freshly unfurled Japanese maple leaf, pale peach pink and lime at its folded tips and slender stem, seen from above. (2) TOP RIGHT: one mature lush emerald green seven-pointed Japanese maple leaf, slender sharply pointed lobes, glowing fine green-gold veins and stem, natural wrinkles. (3) BOTTOM LEFT: one beautiful fiery copper-orange and red autumn seven-lobed Japanese maple leaf, glowing delicate pale-golden complex veins radiating from petiole, naturally asymmetrical and slightly curled at the tips, long thin copper petiole points toward bottom left. (4) BOTTOM RIGHT: one single elegant small bare piece of reddish Japanese maple twig with a pair of tiny dormant pointed reddish buds and glistening white frost crystals, diagonally positioned. All four have striking cyan-hued edge lights as if under futuristic botanical laboratory scanning equipment. A photographic physical archive, exceptionally precise specimen photography on true pure black. Entire image square, minimal. No trees or branch clusters. No illustration, checkerboards or labels.

</details>

## Run locally

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Run `pnpm build` to type-check and build. GitHub Actions publishes pushes to `main`.
