import { Canvas, useFrame, useThree } from '@react-three/fiber'
import {
  OrbitControls,
  AdaptiveDpr,
  Environment,
  Lightformer,
  useGLTF,
  useProgress,
  useTexture,
} from '@react-three/drei'
import {
  Suspense,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { byId } from '../data/flowers.js'
import Foliage from './Foliage'
import { maps, paperMaps } from './materials.js'
import { Branch, Finish } from './Model'
import { turned } from '../engine/wrapping'
import { frame, outline } from '../engine/framing.js'
import { Sway } from '../engine/physics.js'
import * as T from 'three'
const views = { Front: [0, 0.56, 1], Back: [0, 0.38, -1], Side: [1, 0.45, 0], Top: [0, 1, 0.001] }
// Key light, sky fill and warmth for each studio backdrop.
const moods = {
  'Soft pink': { key: 2.1, tint: '#ffe3dd', fill: 0.95 },
  'Natural daylight': { key: 2.7, tint: '#fffaf0', fill: 1.1 },
  'Botanical green': { key: 2.0, tint: '#fff4e2', fill: 0.8 },
  'Dark luxury': { key: 1.9, tint: '#ffe9cf', fill: 0.5 },
}
const mood = (name) => moods[name] || { key: 2.3, tint: '#fff3e4', fill: 1 }
// A portrait lens keeps the outer blooms in proportion. The macro sequence stays wide and close.
const LENS = 28
// Large soft boxes, drawn once into a small reflection map. No image download is needed.
function Softboxes({ fill }) {
  return (
    <Environment resolution={128} frames={1} environmentIntensity={fill}>
      <color attach="background" args={['#8d8781']} />
      <Lightformer
        form="rect"
        intensity={3.4}
        color="#fff6ea"
        position={[-3, 3, 3]}
        scale={[4, 4, 1]}
      />
      <Lightformer
        form="rect"
        intensity={1.5}
        color="#ffe9dc"
        position={[4, 0.6, 2]}
        scale={[3, 5, 1]}
      />
      <Lightformer
        form="rect"
        intensity={2.6}
        color="#f1f6ff"
        position={[0, 5, -1]}
        rotation-x={Math.PI / 2}
        scale={[6, 5, 1]}
      />
      <Lightformer
        form="rect"
        intensity={1.9}
        color="#ffffff"
        position={[1, 2, -4]}
        scale={[5, 3, 1]}
      />
      <Lightformer
        form="rect"
        intensity={1.5}
        color="#f3e6dc"
        position={[0, -4, 0]}
        rotation-x={-Math.PI / 2}
        scale={[8, 8, 1]}
      />
    </Environment>
  )
}
// A soft contact shadow, drawn at the height the piece stands on.
const halo = () => {
  const c = document.createElement('canvas'),
    g = c.getContext('2d')
  c.width = c.height = 128
  const fade = g.createRadialGradient(64, 64, 8, 64, 64, 64)
  fade.addColorStop(0, 'rgba(58,28,22,.24)')
  fade.addColorStop(0.35, 'rgba(58,28,22,.135)')
  fade.addColorStop(0.7, 'rgba(58,28,22,.036)')
  fade.addColorStop(1, 'rgba(58,28,22,0)')
  g.fillStyle = fade
  g.fillRect(0, 0, 128, 128)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  return t
}
function Ground({ base, foot, progress }) {
  const map = useMemo(halo, []),
    ref = useRef()
  // While stems are still arriving the shadow grows with them.
  useFrame(() => {
    const t = progress ? T.MathUtils.smoothstep(progress.current, 0.1, 0.8) : 1
    ref.current.scale.setScalar(0.34 + 0.66 * t)
  })
  useEffect(() => () => map.dispose(), [map])
  return (
    <mesh ref={ref} position={[0, base - 0.002, 0]} rotation-x={-Math.PI / 2} renderOrder={-1}>
      <planeGeometry args={[foot * 2 + 0.2, foot * 2 + 0.2]} />
      <meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  )
}
// Feeds the physics with everything that can move a bouquet: turning it, the page carrying it and a
// pointer passing through. It also decides which frames need their shadows drawn again.
const eye = new T.Quaternion(),
  spun = new T.Quaternion(),
  ray = new T.Raycaster(),
  from = new T.Vector3(),
  way = new T.Vector3(),
  pace = new T.Vector3()
function useSway({ d, rig, base, mode, motion, watch }) {
  const { camera, gl, invalidate, size } = useThree(),
    macro = mode === 'macro',
    sim = useMemo(() => new Sway({ still: !motion, close: macro }), [])
  const was = useRef({ turn: new T.Quaternion(), speed: new T.Vector3(), top: null, rise: 0 }),
    hand = useRef({ x: 0, y: 0, dx: 0, dy: 0, moved: false }),
    frames = useRef(0)
  useLayoutEffect(() => {
    sim.arrange(d)
    invalidate()
  }, [d.stems, d.wrap, !!d.card])
  // Anything that is redrawn for another reason gets new shadows as well.
  useLayoutEffect(() => {
    sim.fresh = 3
    invalidate()
  }, watch)
  useEffect(() => {
    gl.shadowMap.autoUpdate = false
    if (!motion) return
    if (mode === 'hero') sim.breeze = true
    sim.wake(mode === 'hero' ? 1 : 0.7)
    const h = hand.current,
      scroll = () => {
        h.scrolled = true
        invalidate()
      }
    const move = (e) => {
      // Dragging turns the whole bouquet, so only a free pointer brushes past.
      if (e.buttons || e.pointerType === 'touch') return (h.seen = false)
      const r = gl.domElement.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        return (h.seen = false)
      if (h.seen) {
        h.dx += e.clientX - h.x
        h.dy += e.clientY - h.y
        h.moved = true
        invalidate()
      }
      Object.assign(h, { seen: true, x: e.clientX, y: e.clientY, r })
    }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('scroll', scroll, { passive: true })
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('scroll', scroll)
    }
  }, [sim, gl])
  function step(delta) {
    const dt = Math.min(0.05, Math.max(0.008, delta)),
      w = was.current,
      h = hand.current
    // How the bouquet has turned since the last frame, in its own frame, as the viewer sees it.
    eye.copy(camera.quaternion).invert().multiply(rig.current.quaternion)
    spun.copy(w.turn).invert().multiply(eye)
    w.turn.copy(eye)
    if (spun.w < 0) spun.set(-spun.x, -spun.y, -spun.z, -spun.w)
    const angle = 2 * Math.acos(Math.min(1, spun.w))
    // A jump to another view is a cut, not a movement.
    if (frames.current > 1 && angle < 0.7) {
      const k = angle > 1e-6 ? angle / Math.sin(angle / 2) / dt : 0
      pace.set(spun.x * k, spun.y * k, spun.z * k).clampLength(0, 9)
      w.speed.lerp(pace, 0.55)
      if (w.speed.length() < 0.01) w.speed.set(0, 0, 0)
      sim.spin(w.speed.x, w.speed.y, w.speed.z)
    }
    const metre =
      (2 * camera.position.length() * Math.tan((camera.fov * Math.PI) / 360)) / size.height
    if (h.scrolled || w.rise) {
      const { top } = gl.domElement.getBoundingClientRect(),
        rise = w.top === null ? 0 : T.MathUtils.clamp(((w.top - top) * metre) / dt, -1.6, 1.6)
      sim.lift((rise - w.rise) * 0.34)
      w.top = top
      w.rise = Math.abs(rise) < 0.002 ? 0 : rise
      h.scrolled = false
    }
    if (h.moved) {
      ray.setFromCamera(
        { x: ((h.x - h.r.left) / h.r.width) * 2 - 1, y: 1 - ((h.y - h.r.top) / h.r.height) * 2 },
        camera,
      )
      base.current.updateWorldMatrix(true, false)
      from.copy(ray.ray.origin)
      base.current.worldToLocal(from)
      spun.copy(rig.current.quaternion).invert()
      way.copy(ray.ray.direction).applyQuaternion(spun)
      pace
        .set((h.dx * metre) / dt, (-h.dy * metre) / dt, 0)
        .clampLength(0, 1.3)
        .applyQuaternion(camera.quaternion)
        .applyQuaternion(spun)
      sim.brush(from, way, pace)
      h.dx = h.dy = 0
      h.moved = false
    }
    const awake = sim.step(delta)
    if (sim.fresh > 0) sim.fresh--
    // Small swaying shadows are drawn every other frame. That nearly halves the work of a frame.
    gl.shadowMap.needsUpdate = sim.fresh > 0 || (awake && frames.current % 2 === 0)
    if (++frames.current > 3) sim.opened = true
    if (awake || sim.fresh > 0 || w.rise || frames.current < 5) invalidate()
  }
  return [sim, step]
}
function Stage({
  d,
  quality,
  mode,
  progress,
  motion,
  controls,
  drag,
  onPick,
  selected,
  manual,
  studio,
  lead,
}) {
  const { camera, size, invalidate, gl } = useThree()
  const rig = useRef(),
    orbit = useRef(),
    pointer = useRef([0, 0])
  const low = quality === 'Low' || quality === 'Medium',
    look = mood(studio),
    macro = mode === 'macro',
    pad = mode === 'product' ? 0.085 : mode === 'hero' ? 0.07 : mode === 'assembly' ? 0.06 : 0.045
  // On the home page the drawing reaches out under the words on both sides, so the open paper is
  // never cut off. The bouquet itself keeps to its own column.
  const aspect = useMemo(() => {
    const over =
      mode === 'assembly'
        ? parseFloat(getComputedStyle(gl.domElement.closest('.preview')).marginLeft) || 0
        : 0
    return (size.width + 2 * Math.min(0, over)) / Math.max(1, size.height)
  }, [size.width, size.height, mode, gl])
  const shape = useMemo(() => outline(d), [d.stems, d.wrap])
  const { height, distance } = useMemo(
    () => frame(shape.points, views.Front, LENS, aspect, pad),
    [shape, aspect, pad],
  )
  const center = macro ? 0.262 : height,
    base = useRef()
  const [sim, sway] = useSway({
    d,
    rig,
    base,
    mode,
    motion,
    watch: [d, quality, studio, selected, size],
  })
  useEffect(() => {
    const control = orbit.current
    function view(name = 'Front') {
      const from = views[name] || views.Front,
        far = from === views.Front ? distance : frame(shape.points, from, LENS, aspect, pad, height)
      camera.position
        .set(...from)
        .normalize()
        .multiplyScalar(far.distance || far)
      camera.zoom = 1
      camera.updateProjectionMatrix()
      camera.lookAt(0, 0, 0)
      control?.update()
      invalidate()
    }
    if (controls)
      controls.current = {
        view,
        canvas: gl.domElement,
        zoom(v) {
          camera.position.multiplyScalar(v)
          control?.update()
          invalidate()
        },
      }
    if (!control || !camera.userData.fitted) view()
    else {
      camera.position.multiplyScalar(distance / camera.userData.fitted)
      control.update()
    }
    camera.userData.fitted = distance
    return () => {
      if (controls) controls.current = null
    }
  }, [distance, camera, invalidate, gl, controls])
  useEffect(() => {
    if (progress) progress.draw = invalidate
    const move = (e) => {
      pointer.current = [e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5]
      invalidate()
    }
    if (mode === 'hero' && motion) window.addEventListener('pointermove', move)
    return () => {
      if (progress) delete progress.draw
      window.removeEventListener('pointermove', move)
    }
  }, [invalidate, motion, progress, mode])
  useFrame(({ clock }, dt) => {
    if (!rig.current) return
    // Glide to a new height when the bouquet grows, and start in place.
    const y = base.current.position.y,
      goal = y ? T.MathUtils.damp(y, -center, 9, Math.min(dt, 0.05)) : -center
    base.current.position.y = Math.abs(goal + center) < 1e-4 ? -center : goal
    if (base.current.position.y !== -center) invalidate()
    const p = progress?.current ?? 1
    if (progress && progress.shown !== p) {
      progress.shown = p
      sim.fresh = 2
    }
    if (mode === 'assembly') {
      rig.current.rotation.y = turned(p)
      // Step back while the paper is open, so it stays clear of the words beside it.
      const open =
        T.MathUtils.smoothstep(p, 0.47, 0.54) * (1 - T.MathUtils.smoothstep(p, 0.63, 0.74))
      rig.current.scale.setScalar(1 + (1 - Math.min(1, p * 2)) * 0.18 - open * 0.17)
    }
    if (macro) {
      // From the side of the closed cup, up and over into the heart.
      const t = T.MathUtils.smoothstep(p, 0, 0.9)
      camera.position.set(0, 0.085 + 0.115 * t, 0.2 - 0.1 * t)
      // Narrow screens need a step back to keep the open petals in view.
      camera.position.multiplyScalar(1 + (Math.max(1, 0.8 / aspect) - 1) * t)
      camera.lookAt(0, 0.026 - 0.004 * t, 0)
      rig.current.rotation.y = 0.5 * p
    }
    if (mode === 'hero' && motion) {
      rig.current.rotation.y = T.MathUtils.damp(
        rig.current.rotation.y,
        pointer.current[0] * 0.47 + Math.sin(clock.elapsedTime * 0.5) * 0.036,
        4,
        dt,
      )
      rig.current.rotation.x = T.MathUtils.damp(
        rig.current.rotation.x,
        pointer.current[1] * 0.21,
        4,
        dt,
      )
      sim.fresh = 2
      invalidate()
    }
    sway(dt)
    // Before the blooms, which read the result in the same frame.
  }, -1)
  function begin(e, s) {
    const el = gl.domElement,
      rect = el.getBoundingClientRect(),
      plane = new T.Plane().setFromNormalAndCoplanarPoint(
        camera.getWorldDirection(new T.Vector3()),
        e.point,
      )
    const start = e.point.clone(),
      ray = new T.Raycaster()
    function move(ev) {
      ray.setFromCamera(
        {
          x: ((ev.clientX - rect.left) / rect.width) * 2 - 1,
          y: 1 - ((ev.clientY - rect.top) / rect.height) * 2,
        },
        camera,
      )
      const p = ray.ray.intersectPlane(plane, new T.Vector3())
      if (p)
        drag(
          s.id,
          p
            .sub(start)
            .add(new T.Vector3(...s.position))
            .clamp(new T.Vector3(-0.39, 0.09, -0.39), new T.Vector3(0.39, 0.48, 0.39))
            .toArray(),
        )
    }
    function finish() {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointercancel', finish)
      window.removeEventListener('pointerup', finish)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', finish)
    window.addEventListener('pointercancel', finish)
  }
  return (
    <>
      <Softboxes fill={look.fill} />
      <directionalLight
        castShadow
        shadow-radius={7}
        shadow-mapSize={low ? [1024, 1024] : [2048, 2048]}
        shadow-camera-left={-0.44}
        shadow-camera-right={0.44}
        shadow-camera-top={0.44}
        shadow-camera-bottom={-0.44}
        shadow-camera-near={0.2}
        shadow-camera-far={8}
        shadow-normalBias={0.0012}
        shadow-bias={-0.0002}
        position={[-2.2, 3.6, 2.8]}
        intensity={look.key}
        color={look.tint}
      />
      <directionalLight position={[2.4, 2.4, -3]} color="#f3f6ff" intensity={0.9} />
      <group ref={rig}>
        <group ref={base}>
          {!macro && d.stems.length > 0 && (
            <Ground {...shape} progress={mode === 'assembly' ? progress : null} />
          )}
          {d.stems.length > 0 && mode !== 'macro' && (
            <Foliage d={d} mode={mode} progress={progress} low={low} sim={sim} />
          )}
          {d.stems.map((s, i) => (
            <Branch
              key={s.id}
              s={s}
              index={i}
              wrap={d.wrap}
              quality={quality}
              motion={motion}
              mode={mode}
              progress={progress}
              lead={lead === s.id}
              selected={selected === s.id}
              onPick={onPick}
              locked={manual}
              onDrag={begin}
              sim={sim}
            />
          ))}
          {!!d.stems.length && (
            <Finish d={d} mode={mode} progress={progress} quality={quality} sim={sim} />
          )}
        </group>
      </group>
      {!['assembly', 'macro'].includes(mode) && (
        <OrbitControls
          ref={orbit}
          enableRotate={!manual}
          enablePan={false}
          // Only the builder zooms with the wheel, because its page does not scroll. Everywhere else
          // the wheel belongs to the page. Pinching works on every touch screen.
          enableZoom={!!onPick || matchMedia('(pointer: coarse)').matches}
          minDistance={0.17}
          maxDistance={distance * 2.4}
          enableDamping
          dampingFactor={0.12}
        />
      )}
      <AdaptiveDpr />
    </>
  )
}
// Shaders are built in the background and two frames are drawn before the scene is shown, so it
// never appears half finished and never stalls the page while it scrolls into view.
function Ready({ step, visible, next }) {
  const { gl, scene, camera, invalidate } = useThree(),
    frames = useRef(0)
  useEffect(() => {
    let on = true
    const go = () => on && next(1)
    gl.compileAsync(scene, camera).then(go, go)
    return () => (on = false)
  }, [])
  useEffect(() => invalidate(), [step, visible, invalidate])
  useFrame(() => {
    if (step !== 1) return
    if (++frames.current === 2) next(2)
    else invalidate()
  })
  return null
}
// Holds the last complete bouquet on screen while the models of the next one are fetched.
function Current(props) {
  const d = useDeferredValue(props.d),
    quality = useDeferredValue(props.quality)
  return <Stage {...props} d={d} quality={quality} />
}
export function preload(d) {
  const low = tier(d) === 'Medium'
  useTexture.preload([...maps])
  for (const id of new Set(d.stems.map((s) => s.flower)))
    useGLTF.preload(low ? byId[id].lod : byId[id].model, false, true)
  if (d.wrap > 0 && d.wrap < 8) useTexture.preload(paperMaps(d.wrap))
  if (d.wrap > 7) useGLTF.preload('/models/wrapping/' + d.wrap + '.glb', false, true)
  if (d.ribbon) useGLTF.preload('/models/ribbons/' + d.ribbon + '.glb', false, true)
}
const tier = (d) => (d.stems.length > 24 || window.innerWidth < 700 ? 'Medium' : 'High')
export default function Scene(props) {
  const { quality = 'Auto', d, mode, visible, ready, onReady, onFail } = props
  const q = quality === 'Auto' ? tier(d) : quality
  const [step, next] = useState(0),
    { loaded, total } = useProgress(),
    alive = useRef(false)
  const [motion] = useState(
    () => !props.settled && !matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    // Taking a scene down also ends its graphics context. That is not a failure.
    alive.current = true
    return () => (alive.current = false)
  }, [])
  useEffect(() => {
    if (step === 2) onReady(true)
  }, [step])
  return (
    <>
      <Canvas
        shadows={q === 'Low' ? false : { type: T.PCFShadowMap }}
        frameloop={step === 1 || (step === 2 && visible) ? 'demand' : 'never'}
        dpr={[0.8, { Low: 1, Medium: 1.25, High: 1.65, Ultra: 2 }[q]]}
        camera={{ fov: mode === 'macro' ? 42 : LENS, position: [0, 0.6, 1.2], near: 0.01, far: 12 }}
        gl={{
          preserveDrawingBuffer: true,
          alpha: true,
          antialias: q !== 'Low',
          toneMapping: T.NeutralToneMapping,
          toneMappingExposure: 1,
        }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', () => alive.current && onFail())
        }}
      >
        <Suspense fallback={null}>
          <Current
            {...props}
            progress={motion || mode === 'assembly' ? props.progress : { current: 1 }}
            quality={q}
            motion={motion}
          />
          <Ready step={step} visible={visible} next={next} />
        </Suspense>
      </Canvas>
      {!ready && (
        <span className="loading" role="status">
          Arranging {total ? Math.round((100 * loaded) / total) + '%' : '…'}
        </span>
      )}
    </>
  )
}
