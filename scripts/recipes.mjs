import { flowers, colors } from '../src/data/flowers.js'
import { bouquets, recipe } from '../src/data/bouquets.js'
import { dimensions } from '../src/engine/placement.js'
import fs from 'node:fs'
for (const [name, data] of Object.entries({
  flowers,
  colors,
  recipes: bouquets.map((p) => {
    const d = recipe(p)
    return { ...d, ...dimensions(d) }
  }),
}))
  fs.writeFileSync('blender/' + name + '.json', JSON.stringify(data))
