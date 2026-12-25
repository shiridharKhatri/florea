// Compress exported GLBs with Meshopt. Rounding happens at a fraction of a pixel, far below view.
import fs from 'node:fs'
import { MeshoptEncoder as M } from 'meshoptimizer'
await M.ready
const ext = 'EXT_meshopt_compression'
const u32 = (x) => {
  const b = Buffer.alloc(4)
  b.writeUInt32LE(x)
  return b
}
const pad = (b, c = 0) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4, c)])
// Mantissa bits kept per kind of float attribute.
const bits = { POSITION: 13, NORMAL: 8, TEXCOORD_0: 10, TEXCOORD_1: 7 }
let before = 0,
  after = 0
for (const name of fs
  .readdirSync('public/models', { recursive: true })
  .filter((x) => x.endsWith('.glb'))) {
  const path = 'public/models/' + name,
    b = fs.readFileSync(path),
    end = 20 + b.readUInt32LE(12),
    json = JSON.parse(b.subarray(20, end)),
    source = b.subarray(end + 8)
  if (json.extensionsRequired?.includes(ext)) continue
  before += b.length
  const use = {}
  for (const mesh of json.meshes)
    for (const p of mesh.primitives)
      for (const set of [p.attributes, ...(p.targets || [])])
        for (const [k, i] of Object.entries(set)) use[i] = k
  const blocks = []
  let offset = 0
  for (const [i, v] of json.bufferViews.entries()) {
    const id = json.accessors.findIndex((ac) => ac.bufferView === i),
      a = json.accessors[id],
      raw = source.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)
    if (!a) {
      const p = pad(raw)
      v.byteOffset = offset
      offset += p.length
      blocks.push(p)
      continue
    }
    const mode = v.target === 34963 ? 'TRIANGLES' : 'ATTRIBUTES',
      count = a.count,
      byteStride = v.byteLength / count,
      keep = mode === 'ATTRIBUTES' && a.componentType === 5126 && bits[use[id]]
    let input = new Uint8Array(raw)
    if (keep) {
      const floats = new Float32Array(input.buffer, 0, input.byteLength / 4)
      input = M.encodeFilterExp(floats, count, byteStride, keep, 'SharedVector')
    }
    const data = M.encodeGltfBuffer(input, count, byteStride, mode)
    v.extensions = {
      [ext]: {
        buffer: 0,
        byteOffset: offset,
        byteLength: data.length,
        byteStride,
        mode,
        count,
        ...(keep ? { filter: 'EXPONENTIAL' } : {}),
      },
    }
    v.buffer = 1
    const part = pad(Buffer.from(data))
    offset += part.length
    blocks.push(part)
  }
  json.buffers = [
    { byteLength: offset },
    { ...json.buffers[0], extensions: { [ext]: { fallback: true } } },
  ]
  for (const k of ['extensionsUsed', 'extensionsRequired']) json[k] = [...(json[k] || []), ext]
  const chunk = pad(Buffer.from(JSON.stringify(json)), 32)
  const file = Buffer.concat([
    b.subarray(0, 8),
    u32(28 + chunk.length + offset),
    u32(chunk.length),
    Buffer.from('JSON'),
    chunk,
    u32(offset),
    Buffer.from('BIN\x00'),
    ...blocks,
  ])
  after += file.length
  fs.writeFileSync(path, file)
}
console.log('Packed', (before / 1e6).toFixed(1), 'MB into', (after / 1e6).toFixed(1), 'MB')
