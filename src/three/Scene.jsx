import { Canvas, useFrame, useThree } from '@react-three/fiber'
import {
  OrbitControls,
  AdaptiveDpr,
  Environment,
  Lightformer,
  useProgress,
} from '@react-three/drei'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import Foliage from './Foliage'
import { Branch, Finish } from './Model'
import { frame, outline } from '../engine/framing.js'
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
}) {
  const { camera, size, invalidate, gl } = useThree()
  const rig = useRef(),
    orbit = useRef(),
    pointer = useRef([0, 0])
  const low = quality === 'Low' || quality === 'Medium',
    look = mood(studio),
    macro = mode === 'macro',
    aspect = size.width / Math.max(1, size.height),
    pad = mode === 'product' ? 0.085 : mode === 'hero' ? 0.07 : 0.045
  const shape = useMemo(() => outline(d), [d.stems, d.wrap])
  const { height, distance } = useMemo(
    () => frame(shape.points, views.Front, LENS, aspect, pad),
    [shape, aspect, pad],
  )
  const center = macro ? 0.262 : height,
    base = useRef()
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
    const p = motion ? (progress?.current ?? 1) : 1
    if (mode === 'assembly') {
      rig.current.rotation.y =
        -0.55 + Math.min(1, Math.max(0, (p - 0.42) / 0.25)) * 0.85 - Math.max(0, p - 0.9) * 3
      rig.current.scale.setScalar(1 + (1 - Math.min(1, p * 2)) * 0.18)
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
      invalidate()
    }
  })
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
          {!macro && <Ground {...shape} progress={mode === 'assembly' ? progress : null} />}
          {d.stems.length > 0 && mode !== 'macro' && (
            <Foliage d={d} mode={mode} progress={progress} low={low} />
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
              selected={selected === s.id}
              onPick={onPick}
              locked={manual}
              onDrag={begin}
            />
          ))}
          {!!d.stems.length && <Finish d={d} mode={mode} progress={progress} quality={quality} />}
        </group>
      </group>
      {!['assembly', 'macro'].includes(mode) && (
        <OrbitControls
          ref={orbit}
          enableRotate={!manual}
          enablePan={false}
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
function Ready({ done }) {
  useEffect(() => done(true), [done])
  return null
}
export default function Scene(props) {
  const { quality = 'Auto', d, mode, onFail } = props
  const q =
    quality === 'Auto'
      ? d.stems.length > 24 || window.innerWidth < 700
        ? 'Medium'
        : 'High'
      : quality
  const [ready, set] = useState(false),
    { loaded, total } = useProgress()
  const [motion] = useState(
    () => !props.settled && !matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  return (
    <>
      <Canvas
        shadows={q === 'Low' ? false : { type: T.PCFShadowMap }}
        frameloop="demand"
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
          gl.domElement.addEventListener('webglcontextlost', onFail, { once: true })
        }}
      >
        <Suspense fallback={null}>
          <Stage
            {...props}
            progress={motion ? props.progress : { current: 1 }}
            quality={q}
            motion={motion}
          />
          <Ready done={set} />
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
