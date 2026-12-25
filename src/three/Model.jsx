import { useGLTF, useTexture } from '@react-three/drei'
import { useMemo, useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as T from 'three'
import { byId } from '../data/flowers.js'
import { golden, random } from '../engine/placement.js'
import { arrival, floor, girth, pose, stemPoints } from '../engine/stems.js'
import { mount, tag, wrapping } from '../engine/wrapping.js'
import {
  maps,
  object,
  paper,
  paperMaps,
  plant,
  stem as stemMaterial,
  upright,
} from './materials.js'
const clamp = (x) => Math.max(0, Math.min(1, x))
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const role = (mesh) => mesh.material.name.split('.')[0]
export function useBotanical() {
  return useTexture(maps, upright)
}
function Head({ f, s, selected, low, mode, progress }) {
  const { scene } = useGLTF(low ? f.lod : f.model, false, true),
    tex = useBotanical()
  const ob = useMemo(() => {
    const copy = scene.clone()
    copy.traverse((mesh) => {
      if (!mesh.isMesh) return
      // The original keeps its exported slot name, so later clones can still find their role.
      mesh.userData.role ??= role(mesh)
      mesh.castShadow = mesh.receiveShadow = true
      mesh.material = plant(
        mesh.userData.role,
        {
          tint: s.color,
          look: { ...f.look, id: f.id },
          foliage: f.category === 'Foliage',
          selected,
          tone: s.variation,
          fine: !low,
        },
        tex,
      )
    })
    return copy
  }, [scene, s.color, s.variation, selected, low, tex, f])
  const previous = useMemo(() => ({ current: null }), [ob]),
    rest = s.stage === 'Bud' ? 0.96 : s.stage === 'Opening' ? 0.46 : 0
  useFrame(() => {
    let v = rest
    if (mode === 'hero' && !calm())
      v = 0.07 * (1 + Math.sin(performance.now() * 0.00045 + s.variation * 2))
    if (mode === 'macro') v = 0.64 * (1 - T.MathUtils.smoothstep(progress.current, 0.04, 0.72))
    if (previous.current === v) return
    previous.current = v
    ob.traverse((m) => {
      if (m.morphTargetInfluences) m.morphTargetInfluences[0] = v
    })
  })
  return <primitive object={ob} dispose={null} />
}
function shoot(s, index, low, foot) {
  const curve = new T.CatmullRomCurve3(stemPoints(s, index, 10, foot), false, 'centripetal'),
    g = new T.TubeGeometry(curve, low ? 14 : 28, girth(s), low ? 5 : 8, false),
    n = g.attributes.position.count,
    color = new Float32Array(n * 3),
    part = new Float32Array(n * 2).fill(random(index + 2))
  for (let i = 0; i < n; i++) {
    // Stems darken under the canopy.
    const y = g.attributes.position.getY(i)
    color.fill(y > 0 ? 0.62 - 0.4 * clamp(y / 0.2) : 0.62, i * 3, i * 3 + 3)
  }
  g.setAttribute('color', new T.BufferAttribute(color, 3))
  g.setAttribute('uv1', new T.BufferAttribute(part, 2))
  return g
}
export function Branch({
  s,
  index,
  quality,
  selected,
  onPick,
  onDrag,
  mode,
  progress,
  motion,
  locked,
  wrap,
}) {
  const f = byId[s.flower],
    ref = useRef(),
    head = useRef(),
    age = useRef(0),
    tex = useBotanical()
  const current = useRef(new T.Vector3(...s.position))
  const target = useMemo(() => new T.Vector3(...s.position), [...s.position])
  const low = quality === 'Low' || quality === 'Medium',
    foot = floor(wrap)
  const tube = useMemo(
    () => shoot(s, index, low, foot),
    [...s.position, ...s.rotation, s.variation, s.flower, index, low, foot],
  )
  useEffect(() => () => tube.dispose(), [tube])
  useFrame(({ invalidate }, dt) => {
    if (!ref.current || !head.current) return
    const p = progress?.current || 0
    age.current += Math.min(dt, age.current ? 0.28 : 0.05)
    let n = motion ? clamp(age.current / 0.69) : 1
    if (mode === 'assembly') n = clamp((p - arrival(index, s.flower)) / 0.095)
    const t = (1 - n) ** 3 - 0.031 * Math.sin(n * Math.PI * 3) * Math.sin(n * Math.PI)
    if (!motion || s.manual) current.current.copy(target)
    current.current.lerp(target, 1 - Math.exp(-dt * 11))
    if (current.current.distanceToSquared(target) > 1e-8) invalidate()
    ref.current.visible = n > 0
    ref.current.position
      .set(t * Math.sin(index * golden) * 0.34, t * 0.42, t * 0.13)
      .add(current.current)
      .sub(target)
    ref.current.scale.setScalar(0.001 + 0.999 * clamp(n * 3))
    head.current.scale.setScalar(s.scale * (selected ? 1.04 : 1))
    if (n < 1 && mode !== 'assembly') invalidate()
  })
  return (
    <group ref={ref}>
      <mesh geometry={tube} material={stemMaterial(tex)} castShadow receiveShadow />
      <group
        position={s.position}
        rotation={pose(s)}
        ref={head}
        onPointerDown={
          onPick
            ? (e) => {
                e.stopPropagation()
                onPick(s.id)
                if (locked) onDrag(e, s)
              }
            : undefined
        }
      >
        <Head f={f} s={s} selected={selected} low={low} mode={mode} progress={progress} />
      </group>
    </group>
  )
}
function Sheets({ d, low, mode, progress }) {
  const tex = useTexture(paperMaps(d.wrap)),
    before = useRef(null),
    age = useRef(1),
    { invalidate } = useThree()
  const cut = useMemo(() => wrapping(d, low ? 0.72 : 1), [d.stems, d.wrap, low])
  const layers = useMemo(() => {
    // Refit gently: the last shape becomes a morph target that fades out.
    const from =
      mode !== 'assembly' && before.current?.length === cut.position.length
        ? before.current
        : cut.folded
    age.current = mode !== 'assembly' && from !== cut.folded ? 0 : 1
    before.current = cut.position
    const whole = new T.BufferGeometry()
    whole.setAttribute('position', new T.Float32BufferAttribute(cut.position, 3))
    whole.setIndex(cut.index)
    whole.computeVertexNormals()
    const shared = {
      position: whole.attributes.position,
      normal: whole.attributes.normal,
      uv: new T.Float32BufferAttribute(cut.uv, 2),
      uv1: new T.Float32BufferAttribute(
        new Float32Array((cut.position.length / 3) * 2).fill(0.5),
        2,
      ),
      color: new T.Float32BufferAttribute(cut.color, 3),
    }
    const morph = new T.Float32BufferAttribute(from, 3)
    return cut.groups.map(({ start, count, tone }) => {
      const g = new T.BufferGeometry()
      Object.entries(shared).forEach(([k, a]) => g.setAttribute(k, a))
      g.morphAttributes.position = [morph]
      g.setIndex(cut.index.slice(start, start + count))
      g.computeBoundingSphere()
      return { g, tone }
    })
  }, [cut, mode])
  useEffect(() => () => layers.forEach(({ g }) => g.dispose()), [layers])
  const root = useRef()
  useFrame((_, dt) => {
    let v = 0
    if (mode === 'assembly') v = 1 - clamp((progress.current - 0.6) / 0.15)
    else if (age.current < 1) {
      age.current = Math.min(1, age.current + Math.min(dt, 0.05) / 0.5)
      v = (1 - age.current) ** 3
      invalidate()
    }
    for (const m of root.current.children)
      if (m.morphTargetInfluences) m.morphTargetInfluences[0] = v
  })
  return (
    <group ref={root}>
      {layers.map(({ g, tone }) => (
        <mesh
          key={g.uuid}
          args={[g]}
          material={paper(d.wrap, d.wrapColor, tone, tex)}
          castShadow={d.wrap !== 3}
          receiveShadow={d.wrap !== 3}
          renderOrder={d.wrap === 3 ? 2 : 0}
        />
      ))}
    </group>
  )
}
// Opens a ribbon loop to a new radius without making the ribbon itself any thicker.
const loops = new WeakMap()
function widen(mesh, radius) {
  if (!loops.has(mesh)) loops.set(mesh, mesh.geometry)
  const own = loops.get(mesh)
  if (mesh.geometry !== own) mesh.geometry.dispose()
  mesh.geometry = own.clone()
  const p = mesh.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      r = Math.hypot(x, z),
      k = (r + radius - 0.03) / r
    p.setXYZ(i, x * k, p.getY(i), z * k)
  }
  mesh.geometry.computeBoundingSphere()
}
function Part({ path, tint, variant, place }) {
  const { scene } = useGLTF(path, false, true)
  const ob = useMemo(() => {
    const copy = scene.clone()
    copy.traverse((mesh) => {
      if (!mesh.isMesh) return
      mesh.userData.role ??= role(mesh)
      mesh.material = object(mesh.userData.role, tint, variant)
      const clear = ['Glass', 'Water'].includes(mesh.userData.role)
      mesh.castShadow = mesh.receiveShadow = !clear
      mesh.renderOrder = clear ? 2 : 0
    })
    return copy
  }, [scene, tint, variant])
  useEffect(() => {
    if (place) for (const child of ob.children) place(child)
  }, [ob, place])
  return <primitive object={ob} dispose={null} />
}
export function Finish({ d, mode, progress, quality }) {
  const wrap = useRef(),
    bow = useRef(),
    low = quality === 'Low' || quality === 'Medium'
  const fit = useMemo(() => mount(d), [d.stems, d.wrap]),
    note = useMemo(() => tag(d, fit), [fit])
  const place = useMemo(
    () => (child) => {
      if (child.name.startsWith('Band')) {
        child.visible = fit.tie > 0
        child.scale.y = fit.bow
        child.traverse((mesh) => mesh.isMesh && widen(mesh, fit.tie || 0.03))
      } else {
        child.position.z = fit.front
        child.rotation.x = fit.tilt || 0
        child.scale.setScalar(fit.bow)
      }
    },
    [fit],
  )
  useFrame(() => {
    const p = mode === 'assembly' ? progress.current : 1
    if (wrap.current) wrap.current.scale.setScalar(0.0001 + clamp((p - 0.57) / 0.07))
    if (bow.current) bow.current.scale.setScalar(0.0001 + clamp((p - 0.75) / 0.14))
  })
  return (
    <>
      {d.wrap > 0 && (
        <group ref={wrap}>
          {d.wrap < 8 ? (
            <Sheets d={d} low={low} mode={mode} progress={progress} />
          ) : (
            <group scale={[fit.width, 1, fit.width]}>
              <Part
                path={'/models/wrapping/' + d.wrap + '.glb'}
                variant={d.wrap}
                tint={d.wrapColor}
              />
            </group>
          )}
        </group>
      )}
      {d.ribbon > 0 && (
        <group ref={bow} position={[0, fit.y, 0]}>
          <Part
            path={'/models/ribbons/' + d.ribbon + '.glb'}
            variant={d.ribbon}
            tint={d.ribbonColor}
            place={place}
          />
        </group>
      )}
      {d.card && (
        <group position={note.position} rotation={[-note.lean, note.turn, -0.05, 'YXZ']}>
          <Part path="/models/accessories/card.glb" />
        </group>
      )}
    </>
  )
}
