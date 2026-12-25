// Serves the finished site the way a static host does, with compression and cache headers.
import http from 'node:http'
import { promisify } from 'node:util'
import { gzip } from 'node:zlib'
import { readFile } from 'node:fs/promises'
import { extname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const pack = promisify(gzip)
const types = {
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.xml': 'application/xml',
}
const text = ['.js', '.css', '.html', '.svg', '.txt', '.xml']
export function serve(port = 3482, folder = 'out') {
  const root = resolve(folder),
    packed = new Map()
  const server = http.createServer(async (req, res) => {
    try {
      const url = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
      if (!extname(url) && !url.endsWith('/')) {
        res.writeHead(308, { Location: url + '/' })
        res.end()
        return
      }
      const f = resolve(root, '.' + url + (url.endsWith('/') ? 'index.html' : ''))
      if (!f.startsWith(root + '/')) throw Error()
      let content = await readFile(f)
      const type = extname(f)
      res.setHeader('Content-Type', types[type] || 'application/octet-stream')
      res.setHeader(
        'Cache-Control',
        url.startsWith('/_next/static/')
          ? 'public, max-age=31536000, immutable'
          : 'public, max-age=0, must-revalidate',
      )
      if (text.includes(type) && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
        // Keyed by content, so a rebuild is never served from an old copy.
        const key = f + content.length + content.subarray(-64).toString('latin1')
        if (!packed.has(key)) packed.set(key, await pack(content))
        content = packed.get(key)
        res.setHeader('Content-Encoding', 'gzip')
        res.setHeader('Vary', 'Accept-Encoding')
      }
      res.end(content)
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(await readFile(root + '/404.html').catch(() => ''))
    }
  })
  return new Promise((done, fail) => {
    server.once('error', fail)
    server.listen(port, '127.0.0.1', () =>
      done({
        origin: 'http://127.0.0.1:' + server.address().port,
        close: () => {
          server.closeAllConnections()
          server.close()
        },
      }),
    )
  })
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  serve().then(({ origin }) => console.log(origin))
