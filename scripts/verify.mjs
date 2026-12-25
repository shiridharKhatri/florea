import fs from 'node:fs'
import path from 'node:path'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { products } from '../src/services/local.js'
import { routes } from '../src/data/routes.js'
import { check } from './fitting.mjs'
import assert from 'node:assert/strict'
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const models = fs
  .readdirSync('public/models', { recursive: true })
  .filter((file) => file.endsWith('.glb'))
for (const f of models) {
  const b = fs.readFileSync('public/models/' + f)
  const { scene } = await loader.parseAsync(
    b.buffer.slice(b.byteOffset, b.byteOffset + b.length),
    '',
  )
  let meshes = 0
  scene.traverse((mesh) => {
    if (!mesh.isMesh) return
    meshes++
    mesh.geometry.computeBoundingSphere()
    assert.ok(Number.isFinite(mesh.geometry.boundingSphere.radius), f)
  })
  assert.ok(meshes > 0)
}
console.log(models.length, 'GLBs parsed and bounds checked')
const { count, faults } = await check()
assert.deepEqual(faults, [], 'petals come through the paper')
console.log(count, 'wrapped bouquets checked petal by petal, nothing comes through the paper')
for (const p of products)
  for (const name of [p.thumbnail, p.model, ...p.gallery])
    assert.ok(fs.existsSync('public' + name), name)
let n = 0
const urls = new Set()
for (const page of [
  '',
  ...routes.map((r) => r.path + '/'),
  'florist/',
  'builder/',
  'virtual-florist/',
  '404.html',
]) {
  const html = fs.readFileSync('out/' + page + (page.endsWith('.html') ? '' : 'index.html'), 'utf8')
  assert.ok(html.includes('<title>'), page)
  for (const [, link] of html.matchAll(/(?:href|src)="(\/[^"]+)"/g)) {
    let url = link.split(/[?#]/)[0]
    if (url.endsWith('/')) url += 'index.html'
    urls.add(decodeURIComponent(url))
  }
  n++
}
for (const url of urls) assert.ok(fs.existsSync(path.join('out', url)), url)
console.log(n, 'pages,', urls.size, 'static link targets and all product assets verified')
