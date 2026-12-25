// Rebuilds every texture, model and photograph. Blender jobs share the GPU, so they run in turn.
import './recipes.mjs'
import './textures.mjs'
import { execFileSync } from 'node:child_process'
const blender = (job, env = {}) =>
  execFileSync('sh', ['blender/scripts/run.sh', job], {
    stdio: 'inherit',
    env: { ...process.env, NODE: process.execPath, ...env },
  })
blender('botany', { DETAIL: 'high' })
blender('botany', { DETAIL: 'low' })
blender('finishing')
await import('./pack.mjs')
await import('./shapes.mjs')
blender('studio')
blender('bouquets')
await import('./photos.mjs')
