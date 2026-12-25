import { useMemo, useRef, useLayoutEffect, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { arrival, leaves, leafGeometry } from '../engine/stems'
import { plant } from './materials'
import { useBotanical } from './Model'
const grow = new T.Matrix4(),
  size = new T.Vector3()
// Every stem leaf is one instance of a single serrated blade.
export default function Foliage({ d, progress, mode, low }) {
  const ref = useRef(),
    drawn = useRef(null),
    tex = useBotanical(),
    list = useMemo(() => leaves(d), [d.stems])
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
    if (!ref.current) return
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
  }, [list, geometry])
  useFrame(() => {
    if (!ref.current || mode !== 'assembly' || drawn.current === progress.current) return
    const p = (drawn.current = progress.current)
    // Each leaf unfurls once its own stem has settled.
    list.forEach((leaf, i) => {
      const t = (p - arrival(leaf.stem, d.stems[leaf.stem].flower) - 0.055) / 0.08
      grow.makeScale(1, 1, 1).scale(size.setScalar(T.MathUtils.smoothstep(t, 0, 1) + 1e-4))
      ref.current.setMatrixAt(i, grow.premultiply(leaf.matrix))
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
