import { useMemo, useRef, useLayoutEffect, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { bend } from '../engine/physics'
import { leaves, leafGeometry, rims } from '../engine/stems'
import { plant } from './materials'
import { useBotanical } from './Model'
const place = new T.Matrix4(),
  turned = new T.Matrix4()
// Every stem leaf is one instance of a single serrated blade.
export default function Foliage({ d, progress, mode, low, sim }) {
  const ref = useRef(),
    drawn = useRef(null),
    tex = useBotanical(),
    // A container has no room for leaves below its rim, so another one needs another set.
    list = useMemo(() => leaves(d), [d.stems, rims[d.wrap]])
  const geometry = useMemo(() => {
    const { position, uv, index } = low ? leafGeometry(4, 8) : leafGeometry(),
      g = new T.BufferGeometry(),
      n = position.length / 3
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setAttribute('uv1', new T.Float32BufferAttribute(new Float32Array(n * 2).fill(0.5), 2))
    g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3))
    g.setIndex(index)
    g.computeVertexNormals()
    return g
  }, [low])
  useEffect(() => () => geometry.dispose(), [geometry])
  useLayoutEffect(() => {
    // Greenery on its own has no stem leaves, so there is nothing to place.
    if (!ref.current) return sim.grow([])
    const shade = new T.Color()
    drawn.current = null
    list.forEach((leaf, i) => {
      ref.current.setMatrixAt(i, leaf.matrix)
      // Occlusion travels in the instance colour: leaves deep inside receive less light.
      const open =
        0.3 + 0.55 * Math.min(1, Math.max(0, (leaf.tip.y - 0.1) / 0.14)) + 0.15 * leaf.shade
      ref.current.setColorAt(i, shade.setRGB(open, open, 1))
    })
    ref.current.instanceMatrix.needsUpdate = true
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true
    ref.current.computeBoundingSphere()
    ref.current.boundingSphere.radius += 0.03
    sim.grow(
      list.map(({ stem, shade, matrix: { elements: m } }) => {
        const l = Math.hypot(m[8], m[9], m[10])
        return { stem, shade, fx: m[8] / l, fz: m[10] / l }
      }),
    )
  }, [list, geometry, sim])
  useFrame(() => {
    const p = mode === 'assembly' ? progress.current : 1,
      stamp = p + ':' + sim.now + ':' + sim.moves
    if (!ref.current || drawn.current === stamp) return
    drawn.current = stamp
    list.forEach((leaf, i) => {
      const e = place.copy(leaf.matrix).elements,
        s = d.stems[leaf.stem],
        h = sim.heads.get(s.id),
        turn = sim.leaf(i)
      if (turn) {
        // Tips the blade about its own base.
        const c = Math.cos(turn),
          q = Math.sin(turn)
        for (let k = 4; k < 7; k++) {
          const up = e[k],
            face = e[k + 4]
          e[k] = up * c + face * q
          e[k + 4] = face * c - up * q
        }
      }
      if (mode === 'assembly') {
        // Each leaf unfurls once its own stem has settled.
        const t = ((h?.grown ?? 1.5) - 0.58) / 0.84,
          size = T.MathUtils.smoothstep(t, 0, 1) + 1e-4
        for (let k = 0; k < 11; k++) e[k] *= size
      }
      if (h) {
        // The base rides on its stem.
        const k = bend(Math.min(1, e[13] / h.py))
        e[12] += h.dx * k
        e[13] += h.dy * k
        e[14] += h.dz * k
        if (h.in < 1) {
          // Arrives together with its stem, which also grows from nothing at first.
          const size = Math.min(1, 0.001 + h.in * 3)
          for (let j = 0; j < 15; j++) if (j % 4 < 3) e[j] *= size
        }
        if (h.turn) place.premultiply(turned.makeRotationFromQuaternion(h.turn))
        e[12] += h.ax
        e[13] += h.ay
        e[14] += h.az
      }
      ref.current.setMatrixAt(i, place)
    })
    ref.current.instanceMatrix.needsUpdate = true
  })
  if (!list.length) return null
  return (
    <instancedMesh
      key={list.length + '-' + low}
      ref={ref}
      args={[geometry, plant('Leaf', {}, tex), list.length]}
      receiveShadow
      castShadow
    />
  )
}
