// Thumbnails are expendable. The order itself always contains the entire design.
function cache(key, image) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('florea-previews', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('images')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result,
        txn = db.transaction('images', image ? 'readwrite' : 'readonly'),
        store = txn.objectStore('images')
      const op = image ? store.put(image, key) : store.get(key)
      txn.oncomplete = () => {
        db.close()
        resolve(op.result)
      }
      txn.onabort = () => {
        db.close()
        reject(txn.error)
      }
    }
  })
}
export function withPreview(d, controls) {
  const canvas = controls.current?.canvas
  if (!canvas || !canvas.width || !globalThis.indexedDB) return d
  const target = document.createElement('canvas')
  target.width = target.height = 360
  const ctx = target.getContext('2d'),
    scale = 360 / Math.max(canvas.width, canvas.height)
  const w = canvas.width * scale,
    h = canvas.height * scale
  ctx.drawImage(canvas, (360 - w) / 2, (360 - h) / 2, w, h)
  const key = d.id + '-' + Date.now()
  target.toBlob(
    (blob) => {
      if (blob) cache(key, blob).catch(() => {})
    },
    'image/webp',
    0.86,
  )
  return { ...d, previewKey: key }
}
export const getPreview = (key) => cache(key)
