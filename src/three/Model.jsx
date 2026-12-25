import { useGLTF, useTexture } from '@react-three/drei'
import { useMemo, useEffect, useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as T from 'three'
import { byId } from '../data/flowers.js'
import { cards } from '../data/options.js'
import { ink, letter, SHEET } from '../engine/lettering.js'
import { golden, random } from '../engine/placement.js'
import { bend, TOP } from '../engine/physics.js'
import { arrival, floor, girth, pose, stemPoints } from '../engine/stems.js'
import { CARD, lay, unroll, mount, tag, wall, wrapping } from '../engine/wrapping.js'
import { hang, loosen } from './ribbon.js'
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
const up = new T.Vector3(0, 1, 0),
  way = new T.Vector3(),
  level = new T.Quaternion()
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const role = (mesh) => mesh.material.name.split('.')[0]
export function useBotanical() {
  return useTexture(maps, upright)
}
function Head({ f, s, selected, low, mode, progress, sim }) {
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
  const petals = useMemo(() => {
    const list = []
    ob.traverse((m) => m.morphTargetInfluences && list.push(m))
    return list
  }, [ob])
  const previous = useMemo(() => ({ current: null }), [ob]),
    rest = s.stage === 'Bud' ? 0.96 : s.stage === 'Opening' ? 0.46 : 0
  useFrame(() => {
    let v = rest
    if (mode === 'hero' && !calm())
      v = 0.07 * (1 + Math.sin(performance.now() * 0.00045 + s.variation * 2))
    if (mode === 'macro') v = 0.64 * (1 - T.MathUtils.smoothstep(progress.current, 0.04, 0.72))
    // Petals close and open a little as the bloom is shaken.
    v += (sim.heads.get(s.id)?.flex || 0) * (1 - 0.6 * v)
    if (previous.current === v) return
    previous.current = v
    for (const m of petals) m.morphTargetInfluences[0] = v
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
  // One shape per direction, each a full metre of movement at the bloom and none at the tie.
  g.morphTargetsRelative = true
  g.morphAttributes.position = [0, 1, 2].map((axis) => {
    const list = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const y = g.attributes.position.getY(i)
      list[i * 3 + axis] = bend(Math.min(1, y / Math.max(0.05, s.position[1])))
    }
    return new T.BufferAttribute(list, 3)
  })
  return g
}
const tilt = new T.Quaternion(),
  angles = new T.Euler()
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
  sim,
  lead,
}) {
  const f = byId[s.flower],
    ref = useRef(),
    head = useRef(),
    rod = useRef(),
    // Stems that are there when the view opens are already in the bouquet. Later ones drop in.
    age = useRef(sim.opened ? 0 : 1),
    last = useRef(1),
    grown = useRef(null),
    stand = useRef(null),
    tex = useBotanical()
  const low = quality === 'Low' || quality === 'Medium',
    foot = floor(wrap)
  const tube = useMemo(
    () => shoot(s, index, low, foot),
    [...s.position, ...s.rotation, s.variation, s.flower, index, low, foot],
  )
  // Turns and places the stem so that it stands upright on the middle of its shadow.
  const line = useMemo(() => {
    const [base] = stemPoints(s, index, 24, foot),
      turn = new T.Quaternion().setFromUnitVectors(
        way
          .set(...s.position)
          .sub(base)
          .normalize(),
        up,
      )
    return { turn, shift: base.clone().applyQuaternion(turn).setY(0).negate() }
  }, [...s.position, s.variation, s.flower, index, foot])
  const held = useMemo(() => new T.Quaternion().setFromEuler(pose(s)), [...s.rotation, s.variation])
  useLayoutEffect(() => {
    rod.current.updateMorphTargets()
    return () => tube.dispose()
  }, [tube])
  useFrame(({ invalidate }, dt) => {
    if (!ref.current || !head.current) return
    const p = progress?.current || 0
    age.current += Math.min(dt, age.current ? 0.28 : 0.05)
    let n = motion ? clamp(age.current / 0.69) : 1
    const h = sim.heads.get(s.id)
    if (mode === 'assembly') {
      // Follows the scroll, but a stem that is called or sent away still takes a moment.
      const goal = Math.min(1.5, Math.max(0, (p - arrival(index, s.flower, lead)) / 0.095)),
        was = grown.current ?? goal,
        most = Math.min(dt, 0.05) / 0.28,
        stood = stand.current,
        tall = lead ? 1 - T.MathUtils.smoothstep(p, 0.07, 0.2) : 0
      grown.current = motion ? was + Math.max(-most, Math.min(most, goal - was)) : goal
      stand.current =
        stood === null || !motion ? tall : T.MathUtils.damp(stood, tall, 11, Math.min(dt, 0.05))
      if (Math.abs(stand.current - tall) < 0.002) stand.current = tall
      n = Math.min(1, grown.current)
      if (h) {
        h.grown = grown.current
        h.waits = grown.current === goal
        // The lead stem stands straight on its own and leans into its place as others join.
        h.turn = stand.current
          ? (h.turn || new T.Quaternion()).slerpQuaternions(level, line.turn, stand.current)
          : null
      }
      if (grown.current !== was || stand.current !== stood) {
        sim.fresh = 2
        sim.moves = (sim.moves || 0) + 1
        invalidate()
      }
    }
    const t = (1 - n) ** 3 - 0.031 * Math.sin(n * Math.PI * 3) * Math.sin(n * Math.PI)
    if (n < 1 && mode !== 'assembly') sim.fresh = 2
    // The others make room as it comes in.
    if (n > 0.6 && last.current <= 0.6) sim.land(s.id)
    last.current = n
    ref.current.visible = n > 0
    // On the home page stems gather from all around. In a finished bouquet a new one slides down
    // along its own line, so it passes through the opening and never through the paper.
    const from = ref.current.position
    if (mode === 'assembly') from.set(Math.sin(index * golden) * 0.34, 0.42, 0.13)
    else from.set(s.position[0], s.position[1], s.position[2]).setLength(0.4)
    from.multiplyScalar(t)
    if (stand.current) from.addScaledVector(line.shift, stand.current)
    ref.current.scale.setScalar(0.001 + 0.999 * clamp(n * 3))
    head.current.scale.setScalar(s.scale * (selected ? 1.04 : 1))
    const [x, y, z] = s.position
    if (h) {
      ref.current.quaternion.copy(h.turn || level)
      h.in = n
      h.ax = from.x
      h.ay = from.y
      h.az = from.z
      head.current.position.set(x + h.dx, y + h.dy, z + h.dz)
      head.current.quaternion.copy(held)
      if (h.tx || h.tz)
        head.current.quaternion.premultiply(tilt.setFromEuler(angles.set(h.tx, 0, h.tz)))
      const bent = rod.current.morphTargetInfluences
      bent[0] = h.dx
      bent[1] = h.dy
      bent[2] = h.dz
    }
    if (n < 1 && mode !== 'assembly') invalidate()
  })
  return (
    <group ref={ref}>
      <mesh ref={rod} geometry={tube} material={stemMaterial(tex)} castShadow receiveShadow />
      <group
        position={s.position}
        rotation={pose(s)}
        ref={head}
        onPointerDown={
          onPick
            ? (e) => {
                e.stopPropagation()
                onPick(s.id)
                sim.touch(s.id)
                if (locked) onDrag(e, s)
              }
            : undefined
        }
      >
        <Head f={f} s={s} selected={selected} low={low} mode={mode} progress={progress} sim={sim} />
      </group>
    </group>
  )
}
function Sheets({ d, low, mode, progress, sim }) {
  const tex = useTexture(paperMaps(d.wrap)),
    shown = useRef(null),
    age = useRef(1),
    laid = useRef(1),
    { invalidate } = useThree()
  const cut = useMemo(() => wrapping(d, low ? 0.72 : 1), [d.stems, d.wrap, low])
  const sheet = useMemo(() => {
    // Refit gently: the shape on screen becomes a morph target that fades out.
    const grows = mode !== 'assembly' && shown.current?.length === cut.position.length,
      from = grows ? shown.current : cut.position
    const g = new T.BufferGeometry(),
      n = cut.position.length / 3
    g.setAttribute('position', new T.Float32BufferAttribute(cut.position, 3))
    g.setIndex(cut.index)
    g.computeVertexNormals()
    g.setAttribute('uv', new T.Float32BufferAttribute(cut.uv, 2))
    g.setAttribute('uv1', new T.Float32BufferAttribute(new Float32Array(n * 2).fill(0.5), 2))
    g.setAttribute('color', new T.Float32BufferAttribute(cut.color, 3))
    // Targets: the last shape, a lean to each side and two ripples that run round the rim.
    const shapes = Array.from({ length: 5 }, () => new Float32Array(n * 3))
    for (let i = 0; i < n * 3; i += 3) {
      const [x, y, z] = [cut.position[i], cut.position[i + 1], cut.position[i + 2]],
        lean = bend(y / TOP),
        free = T.MathUtils.smoothstep(y, 0.09, 0.3) ** 1.5,
        r = Math.hypot(x, z),
        a = Math.atan2(z, x)
      for (let c = 0; c < 3; c++) shapes[0][i + c] = from[i + c] - cut.position[i + c]
      shapes[1][i] = shapes[2][i + 2] = lean
      for (const [k, wave] of [Math.cos(3 * a), Math.sin(3 * a)].entries()) {
        shapes[3 + k][i] = (x / r) * wave * free
        shapes[3 + k][i + 2] = (z / r) * wave * free
      }
    }
    g.morphTargetsRelative = true
    g.morphAttributes.position = shapes.map((list) => new T.BufferAttribute(list, 3))
    cut.groups.forEach(({ start, count }, i) => g.addGroup(start, count, i))
    g.userData.grows = grows
    g.userData.normal = g.attributes.normal.array.slice()
    return g
  }, [cut, mode])
  useLayoutEffect(() => {
    // Only once the new sheet is really on screen. A render can be thrown away while models load.
    age.current = sheet.userData.grows ? 0 : 1
    shown.current = cut.position
    laid.current = 1
    return () => sheet.dispose()
  }, [sheet])
  const root = useRef()
  useFrame((_, dt) => {
    let v = 0
    if (mode === 'assembly') {
      const at = lay(progress.current)
      // Drawn once far below the picture while the scene gets ready, so its arrival does not stutter.
      root.current.visible = at.t > 0 || !sim.opened
      if (at.t !== laid.current) {
        const { position, normal } = sheet.attributes
        laid.current = at.t
        sim.fresh = 2
        unroll(cut, sheet.userData.normal, at, position.array, normal.array)
        position.needsUpdate = normal.needsUpdate = true
        root.current.position.set(at.x, at.t > 0 ? at.y : -9, at.z)
      }
    } else if (age.current < 1) {
      age.current = Math.min(1, age.current + Math.min(dt, 0.05) / 0.5)
      v = (1 - age.current) ** 3
      invalidate()
    }
    if (v) sim.fresh = 2
    const shape = root.current.morphTargetInfluences
    shape[0] = v
    shape[1] = sim.bx
    shape[2] = sim.bz
    shape[3] = sim.ripple[0]
    shape[4] = sim.ripple[1]
  })
  return (
    <mesh
      ref={root}
      key={sheet.uuid}
      frustumCulled={false}
      args={[sheet]}
      material={cut.groups.map(({ tone }) => paper(d.wrap, d.wrapColor, tone, tex))}
      castShadow={d.wrap !== 3}
      receiveShadow={d.wrap !== 3}
      renderOrder={d.wrap === 3 ? 2 : 0}
    />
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
function useObject(path, tint, variant) {
  const { scene } = useGLTF(path, false, true)
  return useMemo(() => {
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
}
function Part({ path, tint, variant }) {
  return <primitive object={useObject(path, tint, variant)} dispose={null} />
}
function Ribbon({ d, fit, sim }) {
  const ob = useObject('/models/ribbons/' + d.ribbon + '.glb', d.ribbonColor, d.ribbon),
    back = useMemo(() => wall(d, fit), [fit]),
    bow = useRef(),
    kind = useRef()
  useLayoutEffect(() => {
    for (const child of ob.children)
      if (child.name.startsWith('Band')) {
        child.visible = fit.tie > 0
        child.scale.y = fit.bow
        child.traverse((mesh) => mesh.isMesh && widen(mesh, fit.tie || 0.03))
      } else {
        child.position.z = fit.front
        child.rotation.x = fit.tilt || 0
        child.scale.setScalar(fit.bow)
        child.traverse((mesh) => {
          if (!mesh.isMesh) return
          if (!loops.has(mesh)) loops.set(mesh, mesh.geometry)
          bow.current = loosen(mesh, loops.get(mesh), sim, fit, back, !!d.card)
        })
      }
    // A new ribbon falls into place.
    if (kind.current && kind.current !== d.ribbon) sim.flick(0.16)
    kind.current = d.ribbon
    return () => bow.current?.g.dispose()
  }, [ob, fit, sim, !!d.card, d.ribbon])
  useFrame(() => bow.current && hang(bow.current, sim))
  return <primitive object={ob} dispose={null} />
}
// The message, written on the front of the card only. The writing is a mask over a thin copy of the
// sheet, so a new letter never touches the rest of the bouquet.
function Writing({ sheet, text, color, under }) {
  const { invalidate, gl } = useThree()
  const [face, page, mask] = useMemo(() => {
    // The front of the card faces the viewer, and from behind the card itself hides the writing.
    const p = sheet.attributes.position,
      at = new Float32Array(p.count * 3),
      uv = new Float32Array(p.count * 2),
      face = new T.BufferGeometry()
    for (let i = 0; i < p.count; i++) {
      at.set([p.getX(i), p.getY(i), p.getZ(i) + 0.0004], i * 3)
      uv.set([p.getX(i) / CARD.wide, p.getY(i) / CARD.tall], i * 2)
    }
    face.setIndex(sheet.index)
    face.setAttribute('position', new T.BufferAttribute(at, 3))
    face.setAttribute('uv', new T.BufferAttribute(uv, 2))
    const page = document.createElement('canvas')
    page.width = SHEET.wide
    page.height = SHEET.tall
    const mask = new T.CanvasTexture(page)
    mask.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
    return [face, page, mask]
  }, [sheet, gl])
  useEffect(
    () => () => {
      face.dispose()
      mask.dispose()
    },
    [face, mask],
  )
  useLayoutEffect(() => {
    let on = true
    const g = page.getContext('2d'),
      font = (size) => '400 ' + size + 'px Instrument, Georgia, serif'
    const write = () => {
      if (!on) return
      g.fillStyle = '#000'
      g.fillRect(0, 0, page.width, page.height)
      g.font = font(100)
      const { size, lines, at } = letter(text, (t) => g.measureText(t).width / 100, under)
      g.font = font(size)
      g.fillStyle = '#fff'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      lines.forEach((line, i) => g.fillText(line, ...at[i]))
      mask.needsUpdate = true
      invalidate()
    }
    write()
    // The first letter may come before the typeface has loaded.
    if (!document.fonts.check(font(100), text))
      document.fonts.load(font(100), text).then(write, () => {})
    return () => (on = false)
  }, [page, mask, text, under, invalidate])
  return (
    <mesh geometry={face} renderOrder={1}>
      <meshBasicMaterial
        color={ink(color)}
        alphaMap={mask}
        side={T.DoubleSide}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  )
}
function Card({ note, sim, text, color = cards[0] }) {
  const ref = useRef(),
    ob = useObject('/models/accessories/card.glb', color),
    sheet = useMemo(() => {
      let found
      ob.traverse((mesh) => mesh.userData.role === 'Card' && (found = mesh.geometry))
      return found
    }, [ob])
  useFrame(() => {
    const { out, turn } = sim.swing()
    ref.current.rotation.set(-note.lean + out, note.turn + turn, -0.05, 'YXZ')
  })
  return (
    <group ref={ref} position={note.position} rotation={[-note.lean, note.turn, -0.05, 'YXZ']}>
      <primitive object={ob} dispose={null} />
      <Writing sheet={sheet} text={text} color={color} under={note.under} />
    </group>
  )
}
export function Finish({ d, mode, progress, quality, sim }) {
  const bow = useRef(),
    pinned = useRef(),
    tied = useRef(1),
    low = quality === 'Low' || quality === 'Medium'
  const fit = useMemo(() => mount(d), [d.stems, d.wrap]),
    note = useMemo(() => tag(d, fit), [fit, !d.ribbon])
  useFrame(() => {
    const p = mode === 'assembly' ? progress.current : 1,
      t = clamp((p - 0.75) / 0.14)
    if (bow.current) bow.current.scale.setScalar(0.0001 + t)
    if (pinned.current) pinned.current.visible = t > 0.5
    // The tails swing out as the bow is pulled tight.
    if (t > 0.5 && tied.current <= 0.5) sim.flick(0.3)
    tied.current = t
  })
  return (
    <>
      {d.wrap > 0 && (
        <group>
          {d.wrap < 8 ? (
            <Sheets d={d} low={low} mode={mode} progress={progress} sim={sim} />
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
          <Ribbon d={d} fit={fit} sim={sim} />
        </group>
      )}
      {d.card && (
        <group ref={pinned}>
          <Card note={note} sim={sim} text={d.card} color={d.cardColor} />
        </group>
      )}
    </>
  )
}
