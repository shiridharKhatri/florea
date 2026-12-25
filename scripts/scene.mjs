// Writes every catalogue bouquet as plain geometry, so Blender photographs exactly what the live
// engine builds: the same stems, leaves, fitted paper and ribbon placement.
import fs from 'node:fs'
import path from 'node:path'
import * as T from 'three'
import { bouquets, recipe } from '../src/data/bouquets.js'
import { byId, colors } from '../src/data/flowers.js'
import { floor, girth, leafGeometry, leaves, pose, stemPoints } from '../src/engine/stems.js'
import { mount, wrapping } from '../src/engine/wrapping.js'
const dir = process.argv[2]
if (!dir) throw new Error('Usage: node scripts/scene.mjs <folder>')
fs.mkdirSync(dir, { recursive: true })
const save = (name, data) => fs.writeFileSync(path.join(dir, name + '.json'), JSON.stringify(data))
const short = (list, k = 1e5) => Array.from(list, (v) => Math.round(v * k) / k)
save('leaf', leafGeometry(10, 22))
for (const p of bouquets) {
  const d = recipe(p),
    foot = floor(d.wrap),
    sheet = wrapping(d, 1.35)
  save(p.id, {
    wrap: d.wrap,
    ribbon: d.ribbon,
    wrapColor: colors[d.wrapColor],
    ribbonColor: colors[d.ribbonColor],
    mount: mount(d),
    stems: d.stems.map((s, i) => ({
      flower: s.flower,
      foliage: byId[s.flower].category === 'Foliage',
      color: colors[s.color],
      look: byId[s.flower].look,
      tone: s.variation,
      stage: s.stage,
      scale: s.scale,
      position: s.position,
      turn: new T.Quaternion().setFromEuler(pose(s)).toArray(),
      girth: girth(s),
      line: stemPoints(s, i, 18, foot).map((v) => short(v.toArray())),
    })),
    leaves: leaves(d).map((l) => short(l.matrix.elements, 1e6)),
    sheet: sheet && {
      position: short(sheet.position),
      uv: short(sheet.uv),
      index: sheet.index,
      groups: sheet.groups,
    },
  })
}
