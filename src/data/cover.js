// Widths of the opening picture, written by scripts/photos.mjs.
export const cover = { avif: [480, 640, 840, 1120, 1254], webp: [640, 840, 1254] }
export const coverSet = (type) =>
  cover[type].map((w) => `/images/portrait-${w}.${type} ${w}w`).join(', ')
// The bouquet is a square held by the height of the window on phones and by the width beside the text.
export const coverSizes =
  '(max-width: 740px) min(100vw, 44vh), (max-aspect-ratio: 4/5) min(100vw, 44vh), min(54vw, 90vh)'
