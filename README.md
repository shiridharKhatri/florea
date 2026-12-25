# FLOREA
Flowers, made personal.

A static Next.js App Router boutique and WebGL2 bouquet worktable. All prices, delivery windows, business details, availability and orders are examples. No checkout transaction, message, sign-in or external data submission occurs. Use invented customer details because anyone using the same browser profile can view its orders.

## Start locally

Use Node.js 22 (tested with 22.19.0). The source distribution includes web-ready assets and does not need Blender for normal development.

```sh
npm install
npm run dev
```

Visit http://localhost:3000. In the development workspace the dependencies are already present. The local build used existing packages because registry DNS was unavailable. The manifest pins direct versions. A fresh online install and lockfile resolution have not been verified.

## Static deployment

```sh
NEXT_PUBLIC_BASE_URL=https://your-domain.example npm run build
node scripts/verify.mjs
npm run preview
```

The preview script serves the export on http://127.0.0.1:3482 with gzip and cache headers. It is optional. Deploy **the contents of out/** to the root of a static host. Use an origin with no trailing slash for the build variable. The fallback is https://florea.example. Serve directory index.html files, preserve the App Router text payloads, map missing pages to 404.html, and use HTTPS. Opening index.html with a file URL is insufficient. Use model/gltf-binary for GLBs, font/woff2 for fonts and image/webp and image/avif for photos. Enable Brotli or gzip for text and Javascript. Cache Next's content-hashed assets immutably and revalidate HTML, models and unhashed images on release.

## Try the customer journey

1. Go to /bouquets/blushing-hour/ and choose Customise this bouquet to recreate the reference's 15-stem recipe. Use /builder/ for a blank worktable or the most recent local draft.
2. Select a bloom on the canvas or through Edit individual stem. Change the tint, opening, scale, height and angle. Enable Move stems for direct dragging. Turn it off to orbit. Use View for presets and the plus and minus lenses for zoom. On a phone, expand the tray to search or filter.
3. Under Wrap, choose paper or a vessel and one of eight ties. Extras includes the greeting card. Review shows the cost breakdown and the editable name. The bookmark saves the current design. A copied share link contains the card as well as the arrangement. Treat it as public once shared.
4. Add to bag. Edit the bag line or use BLOOM10 or FLOREA15 on /cart/. Choose a delivery city. Enter dummy ten-digit phone numbers, a future date and a demo payment option.
5. Open /florist/ in the same browser after checkout. Review quantities and delivery, accept or decline, advance to delivered, print, or export the 3D canvas. Use /orders/ to see the local status. Settings affect new designs and draft prices. Previously placed orders keep their original totals.
6. Try /virtual-florist/ for three guided alternatives. /profile/ stores sample contact preferences. /saved/ and /wishlist/ are separate collections. The contact form downloads an unsent draft. Newsletter preferences are local. Clear site data to reset the demo.

## Regenerate assets

```sh
npm run assets
# Alternative installation
BLENDER=/path/to/blender npm run assets
```

The default is /Applications/Blender.app/Contents/MacOS/Blender. Blender 5.3.1 was used. The scripts run in background mode with five CPU threads and use the GPU for photographs. The full process regenerates the textures, source scenes, models, vessels and ribbons, measured bloom outlines, studio renders and WebPs. Run it on its own, since two Blender jobs sharing the GPU can produce black pictures. To redo a few pictures only, use `ONLY=peony,tulip sh blender/scripts/run.sh studio` or `ONLY=blushing-hour sh blender/scripts/run.sh bouquets`, then `node scripts/photos.mjs`. Regeneration overwrites generated assets. Save manual sculpt edits to separate files. The Blender PNG intermediates are disposable. The three source projects in blender/projects are included, along with the scripts and input data.

## Tests

```sh
npm test
npm run build
node scripts/verify.mjs
npx playwright install chromium
npm run e2e
node tests/e2e/screens.mjs / /,390,844 /builder/ /shop/ /bouquets/blushing-hour/
```

The browser runner serves exported files internally using Playwright route interception at a test origin. CHROME may point to a compatible local Chromium executable. ANGLE=metal uses the real GPU on a Mac and is the quickest way to run them. SINGLE=1 is for a constrained headless shell only. Tests use an isolated profile. The optional scripts/audit.mjs starts the same server on a free port and accepts a directory of installed Lighthouse and Puppeteer packages in AUDIT_MODULES. OUT points it at another build folder for comparison. Results and screenshots go to test-results/.

See [engine notes](docs/ENGINE.md), [integration guide](docs/BACKEND.md), [asset provenance](ASSET_CREDITS.md), [direction](docs/direction.md), [design tokens](DESIGN.md) and [verification record](PROJECT_STATUS.md).
