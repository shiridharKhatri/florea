# FLOREA build record
## Investigation
Empty workspace. Blender 5.3.1, Node 22.19.0 and local npm packages available, registry DNS blocked. Reference reviewed across all 18s. 0–3.5s palette-led examples, 3.6–8.3s circular incremental stem choices, size and arranging fee changes, 8.3–9.5s card/send, 9.5–11.9s florist ticket with 3+3+4+3+2 stems and accept/decline. Remaining footage is promotional outro.
## In progress
Static app, botanical asset production and design. Verification pending.

## Asset and engine pass
Generated 70 botanical GLBs, 12 wrap/vessel meshes, eight ribbon meshes and a note. Three Blender source files. Inspected Cycles thumbnails, corrected bud shape key, adjusted tepal spacing and foliage. Created deterministic incremental placement, size tiers, itemised pricing, inventory guard and share format. Shopping views, integration and tests in progress.

## Integration pass
116 Next build entries generated. Browser tests run with local Chromium headless shell and Playwright route interception against the actual static output, without a listening socket. 15 unit tests pass. Checked 13 routes at ten requested widths plus landscape with WebGL intentionally disabled. No body overflows or console errors reported. WebGL customer journey passed through model selection, sharing, zoom, download and drag. Found same-page cart edit navigation defect, correction and retest in progress. Adjusted hero spacing, added petal UVs and normal detail, increased mesh resolution and revisited lighting.

## Realism pass, 25 December 2026
All 25 flowers and 10 foliage plants were modelled again, one recipe per species, with baked light in the folds and a Bud stage. The fixed paper wraps were replaced by sheets cut at runtime to fit each bouquet, and ribbons, boxes, vases and the basket were remade. Stems now join the back of each bloom and leaves below a vase rim are stripped. All 35 plant portraits and 30 bouquet photographs were rendered again from these models, with a close view for each product.

Found and fixed on the way:
- Petals, leaves and stems came through the paper. The sheet is now fitted to measured outlines, and verify.mjs checks every petal of the 20 wrapped catalogue bouquets.
- Large asymmetrical bouquets let blooms sink to the height of the ribbon.
- The garden rose close-up on the home page never opened, because its scroll range was measured before the pinned rail above it.
- Turning a tablet from wide to narrow left the home page's flower row off screen.
- The Detail tab repeated the portrait. Listing cards loaded full-size pictures.
- Custom bouquets without WebGL were loose overlapping cut-outs. They are now drawn from the bouquet's measurements.
- The menu test clicked a footer link hidden behind the open menu. The florist's out-of-stock setting survives opening a product page directly.
- The greeting card sank into round vases, and ribbon ends came through it. It now follows the wall of its container.
- A bouquet that began with greenery alone crashed the 3D view, because greenery has no separate stem leaves. secondary.mjs now covers this.

Results on the final build, on a Mac with its own GPU:
- 27 unit tests, verify.mjs and the four browser suites pass. The only console errors are from the model that motion.mjs blocks on purpose.
- About 1,400 random actions in the builder, on wide and phone-sized screens, raised no errors.
- Lighthouse 13.5.0 on the home page, mobile simulation with intercepted requests: performance 75, accessibility 100, best practices 100, SEO 92. Largest paint is simulated at 7.5 s, layout shift is 0. SEO loses its points because the audit cannot fetch robots.txt this way. The file is in the export.
- Measured shortly before the final build: while orbiting, 15 stems ran at 60 fps. 50 stems had a median frame of 16.8 ms and a 95th percentile of 31.5 ms.

Not verified: real phones, Safari and a deployed host.

## Home page speed, 25 December 2026
- The opening picture now comes in five AVIF sizes, with WebP as backup. Sharp phone screens used to load the 646 KB desktop file and now load 154 KB. The original portrait.webp stays in public/images as the source for scripts/photos.mjs.
- GSAP, ScrollTrigger, Lenis and Flip load after the page has been drawn, or at once when someone scrolls. Scripts in the first load went from 209 KB to 151 KB compressed. The entrance of the headline and bouquet is plain CSS.
- The room for the pinned flower row is kept by the stylesheet. Before, reloading further down lost the place in 17 of 24 tries, by 1,760 px. Now it is 0 of 24, and motion.mjs covers it.
- audit.mjs now audits the site through serve.mjs, which compresses files like a real host. The older score of 75 came from uncompressed files, so it cannot be compared with the scores below.

Same method for both builds, home page:

| | Before | After |
| --- | --- | --- |
| Lighthouse 13.5.0 mobile performance, median of 3 | 84 | 92 |
| Accessibility, best practices, SEO | 100, 100, 100 | 100, 100, 100 |
| Main picture, Lighthouse simulation | 4.4 s | 3.4 s |
| Main picture, throttled 1.6 Mbps and 4x CPU, 390 px at 3x | 5.1 s | 2.4 s |
| Main picture, same throttling, 412 px at 1.75x | 2.7 s | 2.2 s |
| Main picture, same throttling, 1440 px at 2x | 5.1 s | 2.9 s |

With the older uncompressed method the same change reads 75 before and 77 after (measured once, before the reload fix). What remains is mostly React and Next.js, 113 KB compressed.

## Fast 3D sections and movement, 25 December 2026
Reported: the 3D sections kept showing "Arranging" and loaded slowly every time.
- Cause: a scene was thrown away whenever it left the screen or the tab was hidden. Throwing it away also ends its graphics context, and the page took that for a crash, so the section never came back by itself. Scenes are now kept and paused.
- Scenes are built once the visitor does something on the page and the section is near. The photograph of a bouquet stays in place until its 3D view is drawn.
- A new flower used to blank the whole bouquet while its model loaded. The last bouquet now stays until the next one is complete.
- Blooms, leaves, paper, ribbons and the card now move. docs/ENGINE.md explains how.
- Also fixed: ribbon tails were hidden inside the paper foot of large bouquets, a new stem slid in through the side of the paper, and the empty builder showed a grey shadow.
- The red issue badge in development could be reproduced with the attribute Edge adds to buttons and fields. layout.jsx removes that attribute in development only.
- package-lock.json was added.

| | Before | After |
| --- | --- | --- |
| Return to a 3D section on the home page | not within 15 s | 0 to 8 ms |
| Jump straight to the first 3D section, development server | 1,118 ms | 40 ms |
| 50 stems while turning, 95th percentile frame | 31.5 ms | 18.6 ms |
| Lighthouse home page performance, four alternating runs | 90 to 91 | 90 to 91 |

Results: 40 unit tests, verify.mjs and the five browser suites pass. About 1,400 random actions in the builder raised no errors. On a phone-sized page with the processor slowed four times, no frame took longer than 34 ms. The graphics chip was still that of the Mac.

Not verified: real phones, Safari, Edge itself and a deployed host.

## Home page story, 25 December 2026
Reported: the Find your colours section looked empty, the text was too big and touched the flowers, and stems and leaves stuck out of the paper as it arrived.
- The bouquet moved to the middle of the screen with working controls beside it. Before, each step only changed the heading.
- The heading went from 7.6% to 4.3% of the screen width. The bouquet keeps to its own column.
- The paper used to swell out of the middle of the stems, so everything outside it showed through. It now folds round them from behind.
- The scene kept drawing for as long as the first steps were on screen. It now stops once nothing moves.
- The red issue badge came from the ColorZilla browser extension, which writes an attribute on the page body. layout.jsx allows that on the html and body elements only.

## Greeting card and lettering, 25 December 2026
Reported: the colour did not change, nothing could be written on the card, italic lettering and unwanted texts.
- The card on the bouquet was always blank. It now shows the message as it is typed, on the home page, in the builder and in downloaded pictures.
- The colour dots above the card only changed the ribbon. Ribbon and card are now labelled and the card has six colours of its own.
- A wrap changed in the builder kept the leaves of the previous one, and some stuck through the wall of a box or basket. They are now placed again.
- All lettering stands upright. The italic typeface is gone.
- Removed: Scroll to discover, the bouquet name and counter in the opening, the step numbers, the footer tagline and the taglines on the studio, care, wedding, work, privacy and terms pages.
