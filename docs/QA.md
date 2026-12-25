# Validation notes

## How to reproduce

Build first. Run `npm test`, `node scripts/verify.mjs`, then `npm run e2e`. The six browser scripts are plain Playwright programs. They create isolated headless Chromium sessions. Every page request is fulfilled from out/ using an internal HTTPS test origin. No external order, customer record or payment is created. Test screenshots, diagnostics and Lighthouse data are written to test-results/. For an audit, install optional Lighthouse 13.5.0 and Puppeteer 25.16.0 locally, point CHROME at a compatible executable and run `node scripts/audit.mjs`.

1. journey.mjs filters flowers, toggles a wishlist item, reloads it, opens Blushing Hour, changes stem counts, undoes and redoes, changes tint, stage, variation, wrapping and ribbon, adds tea and card text, saves and restores, follows a shared link, rotates, zooms, drags and downloads. It edits the bag, applies a coupon, checks required fields, places a demo order, accepts it, advances it to delivered and verifies persisted history.
2. responsive.mjs disables WebGL, requests reduced motion and checks 13 pages across 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 and 2560 px widths plus 844 × 390 landscape. It checks document width, visible page content and purchase-button position. This is viewport emulation, not a physical-device certification.
3. motion.mjs exercises the optional live hero, scroll assembly in both directions, the macro view, mobile menu, mobile wrap tab and 5, 20 and 50 stems. It deliberately fails a GLB request and verifies the fallback still allows adding to the bag. This last step deliberately logs browser errors for the blocked asset.
4. secondary.mjs checks the three suggested designs, reopening a suggestion, florist stock overrides, a direct product-page navigation, layout switching, quick view, the drawer, Escape and narrow-screen navigation.
5. living.mjs leaves and revisits the 3D sections of the home page, checks that they are ready at once, moves a pointer through a bouquet, waits for it to come to rest, and checks that reduced motion keeps it still.
6. story.mjs uses every control of the home page story, checks six screen sizes for broken words, controls off screen and text without room beside the bouquet, follows the design into the builder, and repeats the steps with reduced motion. It also checks that writing, card colour and ribbon colour show on the bouquet, and that a changed wrap looks the same as one opened afresh. responsive.mjs fails on any italic text.
5. verify.mjs parses each compressed model with the same GLTFLoader and Meshopt decoder as the viewer, computes mesh bounds, checks every petal of the wrapped catalogue bouquets against the real paper, validates product asset paths, and resolves static links found in the exported HTML.

## Interpreting measurements

The browser suites can use the computer's own GPU, for example `ANGLE=metal CHROME=/path/to/chrome-headless-shell node tests/e2e/journey.mjs` on a Mac. They do not depend on each other and can run at the same time. Use this mode for the detailed flowers, since screenshots time out with software rendering.

The first build was tested in a sandbox that disallowed localhost binding, npm registry access and ordinary multiprocess Chrome startup. Those checks used Chromium Headless Shell 156.0.8078.47 with its single-process software renderer, ordinary page interactions, and local request interception. Software rasterisation is substantially slower than device GPUs. The early Lighthouse scores were also taken this way, on uncompressed files and without a robots.txt fetch, so they read lower than a real host would. The audit now uses scripts/serve.mjs, which compresses text and answers for robots.txt. It is still a local server with simulated mobile throttling, so measure again on the deployed host. Run audits one at a time on an idle computer.

The recorded browser checks do not establish Safari or Android compatibility, touch hardware behaviour, peak memory use, production CDN timings or the target 45–60 FPS on phones. Verify those on real devices. Use the same exported files, compare auto and low quality with 5, 20, 30 and 50 stems, test pinch and portrait/landscape rotation, and record frame pacing and GPU memory across repeated visits. Confirm clipping with extreme manual poses and both vase styles.

living.mjs also turns the wheel over the 3D views of the home page. The page must glide the full distance without a jump.
