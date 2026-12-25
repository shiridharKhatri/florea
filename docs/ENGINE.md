# Bouquet engine

## Botanical pipeline

The inventory in src/data/flowers.js defines radii, category, available colours, stock, colour behaviour (`look`) and both detail paths in metres. scripts/recipes.mjs exports that data to the Blender jobs.

- blender/scripts/petals.py is the modelling kit. A petal is a grid bent along its midrib by a list of angles, cupped across it, then given a crease, curled or rolled margins, notches, teeth and ruffles from a seeded generator. Tubes, lathed parts, beads, leaves and sepals share the same builder.
- species.py holds one recipe per flower and greens.py one per foliage. Each recipe follows how that plant grows: spirals for roses, two nested whorls for tulips, standards and bearded falls for irises, disc and ray florets for daisies and sunflowers.
- botany.py builds them at two densities, bakes ambient occlusion and exports GLBs. The crown origin is the base of the flower head. Frame 58 is the open bloom, and most heads carry a Bud morph.
- look.py holds the studio, lights, camera framing and materials. Its petal colour model is the same as the one in src/three/materials.js, so photographs and the live view agree.
- finishing.py builds ribbons as a Band and a Bow, plus boxes, vases, a basket and the card. Paper wraps are not files. They are cut at runtime, see below.
- studio.py photographs each plant on its own cut stem. bouquets.py photographs the 30 catalogue bouquets from geometry written by scripts/scene.mjs, which calls the same engine as the browser.

Vertex data on every GLB: `COLOR_0` red is the light reaching the front of a petal, green the light reaching its back, blue a mask for markings. `TEXCOORD_0` runs across and along the petal. `TEXCOORD_1` holds a random value per petal and its layer from heart to outside. glTF stores V upside down compared with Blender, and the shaders account for that.

scripts/textures.mjs draws the petal, leaf, paper, linen and newsprint maps. scripts/pack.mjs compresses models with Meshopt. scripts/photos.mjs converts renders to WebP. `npm run assets` runs everything in order. Blender jobs share the GPU and must run one at a time. Two at once can return black frames, so the renderer checks each picture and retries.

## Placement and pricing

A v1 design contains a seed, style, individual stable stem IDs, palette keys, variation index, opening stage, transform and optional manual lock. A saved snapshot adds grouped quantities, pricing, dates and preview references. The grouped list is derived, never the placement authority. Adding stems is capped at 50. An exact head transform is data, so saved designs do not depend on a future random reroll.

src/engine/placement.js scores 149 deterministic polar candidates for each insertion after the first. Radius, category, head scale, bloom stage, colour proximity and silhouette affect their scores. Classic and luxury begin on rings. Other profiles use golden-angle sampling, vertical scatter, wider or narrower axes and tilted height fields. Manually locked heads are inserted first. A bounded relaxation pass pushes the incoming head away from its neighbours. Heads sit on a shallow dome and lean outward. Closed cups such as tulips get extra room, and foliage is tucked under the outer blooms. This favours stable edits. Heads are treated as spheres, so neighbouring petals may touch, as they do in a real bouquet. Auto arrange explicitly clears locks. Changing style or randomising retains locked stems.

src/engine/stems.js draws each stem from its foot, through the binding point, to the back of its bloom, and sets the leaves. Leaves below a vessel's rim are stripped.

src/engine/wrapping.js cuts the paper. For every direction round the bouquet it finds the angle needed to clear the stems, leaves and blooms there, and how far out the widest of them reaches. The sheet leaves the tie at that angle, then turns up to hug the blooms. Widening always happens before smoothing, so smoothing cannot cut back into the flowers. All layers are sampled at the same angles with a fixed gap, so they cannot cross. Blooms are fitted from their measured outlines in src/data/shapes.js, which scripts/shapes.mjs writes from the exported models. `breach(d)` measures how far any stem, leaf or bloom comes through the paper and the unit tests require it to stay negative for every recipe, style and count. scripts/fitting.mjs, run by verify.mjs, repeats the check with every petal vertex of the real models. Vessels are scaled to the stems at their rim.

src/engine/framing.js places the camera from the real outline of the finished piece. Without WebGL, src/components/Drawn.jsx draws the same measurements as SVG with photographed blooms.

The span determines the size tier. Grand starts at 25 stems or span over 27 cm. Classic starts at nine stems or span over 19 cm. Smaller designs use Petite. The cutoffs and sample NPR charges are design assumptions. Oversize designs automatically move to the appropriate tier. The pricing module sums integer line costs, applies a percentage discount rounded down once, then adds city delivery. Stock validation aggregates repeated stems across all bag lines.

## Rendering

The R3F canvas is lazy and demand-driven. Preview.jsx builds a scene shortly before it is needed, then keeps it and only pauses it off screen, up to four at a time. Shaders are compiled in the background and the scene appears once two frames are drawn. While the models of a changed design download, the last complete bouquet stays on screen. Orbit controls manage inertia and touch. During direct manipulation a view-aligned plane through the hit point maps pointer movement into bounded world coordinates. Leaves are instanced. Head meshes share cached geometry and materials are cached by role, colour and species. Baked occlusion darkens folds with a colour bounce, light from behind passes through petals, and one shadow light uses twelve steady samples. Reflections come from soft boxes drawn once into a small environment map, so no HDRI is downloaded. Medium and Low select cheaper geometry. Larger compositions and narrow devices switch automatically. The high and ultra settings cost more GPU time. An off-screen preview unmounts, which can reset the camera when returning to it.

The hero loads its photographic cover before the optional interactive scene. The assembly and macro sections have separate canvases. ScrollTrigger writes normalized progress for reversible object transforms. Each stem settles at an independent phase. Leaves unfurl as each stem settles, the paper opens from a closed cone through a morph, then the bow appears. The macro camera rises from the side of a closed cup to look into the open heart. Reduced motion shows the finished arrangement. Browser WebGL failures retain the HTML editor, shopping controls and a still fallback. Without a captured image this fallback is a simplified front view and cannot reproduce every tint, wrapper or camera angle.

## Extension points

Add inventory rows with stable slugs and material conventions, add a recipe to species.py or greens.py in the same order, give it a `look`, and regenerate assets. A recipe token is species index, count and optional palette index, separated by colons. Preserve existing indices when extending the library. To introduce a breaking design schema, migrate persisted drafts and shared payloads before permitting edits. Keep v1 import fixtures in the unit suite.

## Movement
src/engine/physics.js holds one simulation per scene, in fixed steps of 1/120 s so it behaves the same at any refresh rate. It has no drawing code and runs in the unit tests.
- Every bloom is a damped spring on its stem. Speed depends on its size and stem, so a peony swings slower than baby's breath. The neck and the petals follow a little later. Blooms that touch press on each other.
- The paper leans with the bouquet as a morph target. Leaves ride on their stems and flutter.
- Ribbon tails are hanging ropes of eight points. src/three/ribbon.js finds the tails and loops in the model by their connected pieces and bends the cloth and its normals. Tails collide with the flared paper foot or the vase wall, and with each other.
- The greeting card can only knock outwards.

Turning the bouquet, scrolling the page, a passing pointer, a tapped bloom, and adding or removing a stem all give it speed. Each bloom's travel is limited to the room `slack()` measures between it and the paper. Once everything is slower than the eye can follow, drawing stops. Reduced motion switches the simulation off.

Shadows are redrawn every other frame while the bouquet only sways, and not at all while only the camera moves.

## The bouquet story on the home page
src/components/Assembly.jsx pairs each scroll step with a working control: the stem on stage, the palette, the paper, and the ribbon with its card. The scroll position is still the only clock. The step names scroll to a step, and Finish this bouquet loads the same design into the builder.
- arrival() in stems.js says when each stem joins. The chosen stem leads: it stands upright on its own and leans into its place as the others arrive.
- lay() and unroll() in wrapping.js bring the paper. The finished sheet is bent open about the middle of its back, rises behind the flowers, slides in and closes left side first. Every slice keeps its length, so it moves like paper. tests/unit/story.test.js follows it past every stem, leaf and petal for each paper on offer.
- Without motion the section is one screen tall and the controls switch between still pictures.

## The greeting card
src/engine/lettering.js sets the message as large as it fits, keeps chosen line breaks and stays clear of the bow where it covers the card. Model.jsx draws it on a mask over the front of the card, so typing redraws one small picture and leaves the bouquet alone. cardColor in a design is one of the six papers in options.js, and older designs without it get the first. Dark papers are written in cream.

## Scrolling over 3D views
The home page smooths the wheel everywhere, also over a canvas. A canvas that opts out makes the page switch between smoothed and plain scrolling as it passes under the pointer, which shows as jitter. Only the builder zooms with the wheel. Other pages use the zoom buttons, or a pinch on touch screens.
