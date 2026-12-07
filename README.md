# Seasonal foliage · Canopy OS

One Japanese maple grows on a rooftop above Tokyo in 2097. Choose a season to change the tree, weather and ambient sound. The city and readings are fictional. [Visit the observatory](https://bkotrys.github.io/advent-of-slop-07-seasonal-foliage/).

- Use **Compare** to lay the preceding season over the current one. Drag across the picture or focus the divider and use the arrow keys.
- **Scan specimen** saves the current leaf or twig to the field journal. Collect all four to follow a year of growth. The collection is stored in the current browser.
- **Play cycle** moves through the seasons. The animation and sound controls work independently. Sound starts muted, and the station respects reduced-motion preferences.

## How it was made

Codex used GPT-6.2-Astra, TypeScript, Vite, Canvas 2D and Web Audio. The built-in OpenAI image generator made the autumn scene, edited it into the other three seasons, and produced the macro specimen sheet. Cropped and compressed WebP files ship with the app. Browser tests covered touch, keyboard controls, journal persistence, and restricted storage.

The local text-model usage record from Day 7 setup through the first complete browser playtest totaled 4,649,987 tokens, including 4,578,816 cached input tokens and 26,815 output tokens. Image-generation usage is separate.

## Sources and artwork

- Maple morphology and seasonal field notes draw on [NC State Extension](https://plants.ces.ncsu.edu/plants/acer-palmatum/) and [Oregon State University’s Landscape Plants](https://landscapeplants.oregonstate.edu/plants/acer-palmatum).
- Generated rooftop views, thumbnails and macro plates are in [src/art](./src/art/). The [share preview](./public/preview.png) is a 1200 × 630 browser screenshot.
- Fonts are bundled locally from [Barlow Condensed](https://fontsource.org/fonts/barlow-condensed), [IBM Plex Mono](https://fontsource.org/fonts/ibm-plex-mono), and [DM Sans](https://fontsource.org/fonts/dm-sans).
- The browser synthesizes ambient and scanner sounds using [Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API). The badge and Pages workflow are adapted from the [Advent of AI Slop template](https://github.com/QuesmaOrg/advent-of-slop-template).

<details>
<summary>Image-generation prompts</summary>

**Autumn rooftop**

Create a striking high-end cinematic cyberpunk environmental photograph, extra wide 2.4:1 landscape composition (ideally 2400×1000 or larger). One mature Japanese maple tree with dramatically twisting dark bark and a broad, tiered, magnificent canopy of thousands of distinguishable brilliant vermilion, orange, and scarlet autumn maple leaves, on a rain-slick rooftop botanical observation deck in a dense near-future Tokyo at blue hour. Trunk rooted on low mossy basalt on a broad thin round dark raised platform, outlined by a subtle electric cyan light tracing a broken circular rim. Precise composition: root center x=61% y=80%, tree crown centered x=59% y=35%, tree reaches from x=31% to 85%, as iconic legible silhouette. Show the full elegant canopy including fine leaf edges, the entire tree and a little sky above; it's the luminous dominant subject, wind gently lifting a few maple leaves. Surrounding city is close, towering and dark navy with a captivating thicket of monumental industrial high-rises, neon cyan, pinpoints of warm lit windows, hanging wires, narrow magenta vertical neon tubes, atmospheric rain, light reflecting across wet slate roof tiles, fine mist against industrial ducts. Far left third is quite dark blue and is quieter to allow UI title to be overlaid later, but contains interesting distant silhouetted city details. Strong warm rim and front light under the red canopy, coral against deep indigo and cyan. Live-action film art direction, subtle analog film grain, intricate complex real organic bark and foliage, focused on the tree, calibrated exposure, realistic lighting with luminous contrast and spectacular color. The color palette balances night blue, muted petrol, and radiant maple red. A beautifully composed atmospheric Tokyo future landscape, not illustration or pixel art. Image only. No people, no legible words, no UI, no watermarks, no panels, no frame, no logos, no typography.

**Seasonal edits**

Each edit used the autumn rooftop as its reference and began with the following instruction.

Edit this photograph into a different time of year for a matched four-season timelapse. Preserve the EXACT same fixed lens, ultrawide landscape framing, city architecture, cyan-trimmed circular deck, rocky mound, rooftop railing, trunk twists, placement, size and aspect ratio. Same cinematic photographic realism. No typography, interface or frames.

- **Spring.** Early spring in this rooftop Japanese maple sanctuary. Thin delicate fresh lime-green leaves opening at copper pink-tipped buds, noticeably airy leaf cover with visible twigs, tiny discreet pendulous red maple flowers; a Japanese maple, no cherry blossoms. Damp fresh moss, old red fallen leaves gone, muted lavender and blush pink in the sky at early dawn, light mist and pink city light behind delicate chartreuse foliage. Dew on the fresh leaves. Neighborhood lights still visible. Capture the quiet first flush. Keep gorgeous lighting and a distinct pale spring palette.
- **Summer.** High summer after a thunderstorm, tree filled out with luxuriant dark emerald and jade green mature Japanese maple leaves, layered abundant foliage, muscular trunk still clearly visible. Green moss on damp rock, green-gold fireflies in the clear warm summer night, peach-gold glow breaking through clouds at the far horizon, midnight ultramarine shadows, saturated cyan, jade and yellow foliage highlights. Urban architecture and neon lights still highly visible. Remove any red fallen leaves, no autumn orange foliage. Premium movie still.
- **Winter.** Deep midwinter blue hour. The tree is fully deciduous, a beautiful completely leafless finely intricate filigree of organic maple branches with fine snow along upper surfaces, only a couple of shriveled copper samara seed pairs. Show the same twisted dark trunk; quiet snowflakes and frost; fresh snow coats the moss and deck rim, cyan light shines through surface ice; original city seen through the branches as atmospheric dark blue, icy violet and glacial teal towers. Snow muted reflections on the wet dark rooftop. Cold morning sky, strong soft silver rimlight across the crown, wintry and beautiful. No red canopy or summer leaves anywhere.

**Macro specimen sheet**

A precise 2 by 2 contact sheet, exactly four independent square studio photographs with a single botanical specimen centered in each of four perfectly equal quadrants, flat black background edge to edge everywhere. No frames, no gutters, no captions, no text, no symbols, no marks, no people's hands. Each specimen fits entirely within the central 76 percent of its own square with black margin on all sides. A scientific dark-field macro photograph with translucent backlight exposing extraordinarily intricate fine texture, venation, forked veinlets, serrated edges. (1) TOP LEFT: one tiny, freshly unfurled Japanese maple leaf, pale peach pink and lime at its folded tips and slender stem, seen from above. (2) TOP RIGHT: one mature lush emerald green seven-pointed Japanese maple leaf, slender sharply pointed lobes, glowing fine green-gold veins and stem, natural wrinkles. (3) BOTTOM LEFT: one beautiful fiery copper-orange and red autumn seven-lobed Japanese maple leaf, glowing delicate pale-golden complex veins radiating from petiole, naturally asymmetrical and slightly curled at the tips, long thin copper petiole points toward bottom left. (4) BOTTOM RIGHT: one single elegant small bare piece of reddish Japanese maple twig with a pair of tiny dormant pointed reddish buds and glistening white frost crystals, diagonally positioned. All four have striking cyan-hued edge lights as if under futuristic botanical laboratory scanning equipment. A photographic physical archive, exceptionally precise specimen photography on true pure black. Entire image square, minimal. No trees or branch clusters. No illustration, checkerboards or labels.

</details>

## Run locally

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Run `pnpm build` to type-check and produce the static site. GitHub Actions publishes pushes to `main`.
