// Measures the outline of every bloom, so paper and vases are fitted to its real petals.
// Each row lists [height along the stem axis, widest reach there] in units of the bloom radius.
import fs from 'node:fs/promises'
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { flowers } from '../src/data/flowers.js'
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),
  STEP = 0.2
const rows = await Promise.all(
  flowers
    .filter((f) => f.category !== 'Foliage')
    .map(async (f) => {
      const file = await fs.readFile('public' + f.lod),
        { scene } = await loader.parseAsync(
          file.buffer.slice(file.byteOffset, file.byteOffset + file.length),
          '',
        ),
        bins = new Map(),
        v = new T.Vector3()
      scene.updateMatrixWorld(true)
      scene.traverse((m) => {
        if (!m.isMesh) return
        const p = m.geometry.attributes.position
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).divideScalar(f.radius)
          const k = Math.floor(v.y / STEP)
          bins.set(k, Math.max(bins.get(k) || 0, Math.hypot(v.x, v.z)))
        }
      })
      const list = [...bins].sort((a, b) => a[0] - b[0]).filter(([, w]) => w > 0.08)
      return [f.id, list.map(([k, w]) => [+((k + 0.5) * STEP).toFixed(1), +w.toFixed(2)])]
    }),
)
await fs.writeFile(
  'src/data/shapes.js',
  '// Written by scripts/shapes.mjs from the exported blooms. Do not edit by hand.\nexport const shapes = {\n' +
    rows.map(([id, list]) => `  '${id}': ${JSON.stringify(list)},`).join('\n') +
    '\n}\n',
)
console.log(rows.length, 'bloom outlines measured')
