// Checks every petal of every wrapped catalogue bouquet against the real paper geometry.
import fs from 'node:fs'
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { bouquets, recipe } from '../src/data/bouquets.js'
import { byId } from '../src/data/flowers.js'
import { pose } from '../src/engine/stems.js'
import { wrapping } from '../src/engine/wrapping.js'
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),
  TURN = 192,
  ACROSS = TURN + 46,
  UP = 34,
  models = new Map()
async function vertices(id) {
  if (models.has(id)) return models.get(id)
  const file = fs.readFileSync('public' + byId[id].lod),
    { scene } = await loader.parseAsync(
      file.buffer.slice(file.byteOffset, file.byteOffset + file.length),
      '',
    ),
    list = []
  scene.updateMatrixWorld(true)
  scene.traverse((mesh) => {
    if (!mesh.isMesh) return
    const p = mesh.geometry.attributes.position
    for (let i = 0; i < p.count; i++)
      list.push(new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld))
  })
  models.set(id, list)
  return list
}
const slot = (x, z) => (Math.round((Math.atan2(z, x) / (2 * Math.PI)) * TURN) + TURN) % TURN
// Lists what comes through the paper as "flower depth-in-millimetres".
export async function piercing(d) {
  const { position, groups } = wrapping(d),
    columns = Array.from({ length: TURN }, () => []),
    found = new Map()
  groups.forEach((_, layer) => {
    const base = layer * (ACROSS + 1) * (UP + 1)
    for (let i = 0; i <= ACROSS; i++) {
      const line = Array.from({ length: UP + 1 }, (_, j) => {
        const k = (base + j * (ACROSS + 1) + i) * 3
        return [position[k + 1], Math.hypot(position[k], position[k + 2])]
      })
      const k = (base + i) * 3
      columns[slot(position[k], position[k + 2])].push(line)
    }
  })
  for (const s of d.stems) {
    if (byId[s.flower].category === 'Foliage') continue
    const place = new T.Matrix4().compose(
        new T.Vector3(...s.position),
        new T.Quaternion().setFromEuler(pose(s)),
        new T.Vector3().setScalar(s.scale),
      ),
      p = new T.Vector3()
    for (const v of await vertices(s.flower)) {
      p.copy(v).applyMatrix4(place)
      if (p.y < 0.02) continue
      const reach = Math.hypot(p.x, p.z)
      for (const line of columns[slot(p.x, p.z)]) {
        const j = line.findIndex((q) => q[0] >= p.y)
        if (j < 1) continue
        const [a, b] = [line[j - 1], line[j]],
          r = a[1] + ((b[1] - a[1]) * (p.y - a[0])) / (b[0] - a[0] || 1)
        if (reach > r) found.set(s.flower, Math.max(found.get(s.flower) || 0, (reach - r) * 1000))
      }
    }
  }
  return [...found].map(([id, mm]) => id + ' ' + mm.toFixed(1) + ' mm')
}
export async function check() {
  let count = 0
  const faults = []
  for (const p of bouquets) {
    const d = recipe(p)
    if (!d.wrap || d.wrap > 7) continue
    count++
    for (const f of await piercing(d)) faults.push(p.id + ': ' + f)
  }
  return { count, faults }
}
