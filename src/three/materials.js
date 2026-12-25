// Botanical and paper shading. The petal model mirrors blender/scripts/look.py so the live scene
// and the studio photographs agree.
import * as T from 'three'
import { colors } from '../data/flowers.js'
// Twelve steady taps in place of five dithered ones, which left a woven pattern on pale petals.
T.ShaderChunk.shadowmap_pars_fragment = T.ShaderChunk.shadowmap_pars_fragment.replace(
  /float phi = interleavedGradientNoise[^;]*;\s*shadow = \([\s\S]*?\) \* 0\.2;/,
  `shadow = 0.0;
  for (int i = 0; i < 12; i++)
    shadow += texture(shadowMap, vec3(shadowCoord.xy + vogelDiskSample(i, 12, 0.7) * radius, shadowCoord.z));
  shadow /= 12.0;`,
)
const fixed = {
  Stem: ['#6f8a4c', 0.62],
  Style: ['#aebf67', 0.55],
  Pollen: ['#eaa31c', 0.85],
  Ink: ['#1f1722', 0.7],
  Anther: ['#83360f', 0.9],
  Disc: ['#3f2412', 0.9],
  Lip: ['#b0215a', 0.5],
  Pale: ['#f4efd9', 0.5],
  Fruit: ['#3e3a3f', 0.32],
  Seed: ['#cdb68a', 0.85],
  Card: ['#fbf1dd', 0.75],
  Gold: ['#c7a15f', 0.35],
}
const LEAF = '#4a6a34'
const plain = { throat: '', reach: 0, edge: 0.2, core: 0.2, vein: 0.25, mark: '#1d1216', heart: '' }
// Shared by petals and leaves: baked occlusion, colour bleeding in the folds and light from behind.
const light = /* glsl */ `
#include <lights_fragment_end>
{
  vec3 tone = diffuseColor.rgb;
  vec3 bounce = max(vec3(shade), ((shade * (2.0404 * tone - 0.3324) + (0.6417 - 4.7951 * tone)) * shade + (2.7552 * tone + 0.6903)) * shade);
  reflectedLight.indirectDiffuse *= bounce;
  reflectedLight.directDiffuse *= mix(vec3(1.0), bounce, 0.62);
  reflectedLight.directSpecular *= shade;
  reflectedLight.indirectSpecular *= shade * shade;
  #if NUM_DIR_LIGHTS > 0
    vec3 through = vec3(0.0);
    for (int i = 0; i < NUM_DIR_LIGHTS; i++) {
      float behind = dot(-normal, directionalLights[i].direction);
      through += directionalLights[i].color * (max(behind, 0.0) + 0.22 * max(1.0 - abs(behind) * 2.0, 0.0));
    }
    reflectedLight.directDiffuse += through * RECIPROCAL_PI * tone * mix(tone, vec3(1.0), 0.35) * glow * shade;
  #endif
}`
const head = {
  vertex: /* glsl */ `
#ifndef USE_UV1
attribute vec2 uv1;
#endif
varying vec2 vPart;
varying vec2 vSkin;
#include <common>`,
  fragment: /* glsl */ `
varying vec2 vPart;
varying vec2 vSkin;
uniform sampler2D uSkin;
// Edge samples may overshoot the baked range, and a negative base turns pow() into a black speck.
#define BAKED (gl_FrontFacing ? clamp(vColor.r, 0.0, 1.0) : clamp(vColor.g, 0.0, 1.0))
uniform float glow;
float shade = 1.0;
#include <common>`,
}
function extend(mat, uniforms, colour, key) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', head.vertex)
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvPart = uv1; vSkin = uv;')
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        Object.entries(uniforms)
          .filter(([k]) => !['uSkin', 'glow'].includes(k))
          .map(([k, u]) => `uniform ${typeof u.value === 'number' ? 'float' : 'vec3'} ${k};`)
          .join('\n') + head.fragment,
      )
      .replace('#include <color_fragment>', colour)
      .replace('#include <lights_fragment_end>', light)
  }
  mat.customProgramCacheKey = () => key
  return mat
}
const petalColour = /* glsl */ `
{
  vec3 C = diffuse, deep = 0.93 * pow(C, vec3(1.5)), pale = mix(C, vec3(1.0), 0.34);
  // White petals scatter so much light that they mottle less and their folds turn to warm cream.
  float fair = smoothstep(0.55, 0.9, dot(C, vec3(0.3, 0.6, 0.1)));
  deep *= mix(vec3(1.0), vec3(1.03, 1.0, 0.84), fair);
  vec3 skin = texture2D(uSkin, vSkin).rgb;
  float v = clamp(1.0 - vSkin.y, 0.0, 1.0), layer = 1.0 - vPart.y, rim = max(v, pow(abs(vSkin.x * 2.0 - 1.0), 1.6));
  vec3 c = mix(deep, C, smoothstep(0.05, 0.75, v));
  c = mix(c, uEdge > 0.0 ? pale : deep, smoothstep(0.5, 1.0, rim) * abs(uEdge));
  c = mix(c, deep, (1.0 - smoothstep(0.0, 0.7, layer)) * uCore);
  c = mix(c, uHeart, (1.0 - smoothstep(0.0, 0.34, layer)) * uHearted);
  c = mix(uThroat, c, uReach > 0.0 ? smoothstep(uReach * 0.25, uReach, v + (skin.g - 0.5) * 0.16) : 1.0);
  c *= (1.0 - skin.r * uVein * 0.5) * mix(0.80 + 0.40 * skin.g, 0.91 + 0.18 * skin.g, fair) * mix(0.87 + 0.24 * vPart.x, 0.93 + 0.13 * vPart.x, fair);
  c = mix(c, pale, smoothstep(0.45, 1.0, vPart.x) * 0.34);
  c = mix(c, uMark, vColor.b * uMarked);
  if (!gl_FrontFacing) c = mix(c, pale, 0.22);
  diffuseColor.rgb = c;
  shade = mix(0.20, 1.0, pow(BAKED, 0.72));
}`
const leafColour = /* glsl */ `
{
  vec3 C = diffuse, deep = 0.92 * pow(C, vec3(1.42));
  vec3 skin = texture2D(uSkin, vSkin).rgb;
  vec3 c = mix(deep, C, 0.12 + 0.85 * skin.g);
  c = mix(c, C * vec3(1.25, 1.2, 1.02) + vec3(0.05, 0.06, 0.01), skin.r * 0.42);
  c *= 0.84 + 0.30 * vPart.x;
  if (!gl_FrontFacing) c = mix(c, C * vec3(1.1, 1.0, 1.1) + vec3(0.06, 0.07, 0.05), 0.4);
  diffuseColor.rgb = c;
  shade = mix(0.16, 1.0, pow(BAKED, 0.8));
}`
const plainColour = /* glsl */ `
diffuseColor.rgb *= 0.72 + 0.56 * vPart.x;
shade = mix(0.18, 1.0, pow(BAKED, 0.8));`
const paperColour = /* glsl */ `
{
  vec3 skin = texture2D(uSkin, vSkin).rgb;
  diffuseColor.rgb *= uPrint > 0.5 ? skin : vec3(0.93 + 0.11 * skin.g);
  shade = BAKED;
}`
const cache = new Map()
const linear = (hex) => {
  const c = new T.Color(hex || '#ffffff')
  return new T.Vector3(c.r, c.g, c.b)
}
function remember(key, make) {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key)
}
// Plant geometry follows the glTF convention: V runs down the image, so petal tips sit at V = 0.
export const upright = (list) => {
  for (const t of list)
    if (t.flipY) {
      t.flipY = false
      t.needsUpdate = true
    }
}
export const maps = [
  '/textures/petal.webp',
  '/textures/petal-normal.webp',
  '/textures/leaf.webp',
  '/textures/leaf-normal.webp',
]
const glowing = (mat, on) => {
  if (on) {
    mat.emissive.set('#8a3a1c')
    mat.emissiveIntensity = 0.2
  }
  return mat
}
export function plant(role, { tint, look, foliage, selected, tone = 1, fine = true }, tex) {
  const own = role === 'Petal' || (role === 'Leaf' && foliage),
    key = [
      role,
      own ? tint : '',
      own && look ? look.id : '',
      own ? tone : '',
      selected,
      fine,
    ].join()
  return remember(key, () => {
    const side = T.DoubleSide,
      base = { side, vertexColors: true }
    if (role === 'Petal') {
      const l = { ...plain, ...look }
      const mat = new T.MeshPhysicalMaterial({
        ...base,
        color: colors[tint],
        roughness: 0.6,
        specularIntensity: 0.45,
        sheen: fine ? 0.3 : 0,
        sheenRoughness: 0.45,
        normalMap: tex[1],
        normalScale: new T.Vector2(0.32, -0.32),
      })
      mat.color.offsetHSL(0, 0, (tone - 1) * 0.018)
      mat.sheenColor.set(colors[tint]).lerp(new T.Color('#ffffff'), 0.4)
      return glowing(
        extend(
          mat,
          {
            uSkin: { value: tex[0] },
            glow: { value: 0.62 },
            uThroat: { value: linear(l.throat) },
            uReach: { value: l.throat ? l.reach : 0 },
            uEdge: { value: l.edge },
            uCore: { value: l.core },
            uVein: { value: l.vein },
            uHeart: { value: linear(l.heart) },
            uHearted: { value: l.heart ? 0.8 : 0 },
            uMark: { value: linear(l.mark) },
            uMarked: { value: 0.94 },
          },
          petalColour,
          'petal',
        ),
        selected,
      )
    }
    if (role === 'Leaf') {
      const mat = new T.MeshStandardMaterial({
        ...base,
        color: foliage ? colors[tint] : LEAF,
        roughness: foliage ? 0.58 : 0.5,
        normalMap: tex[3],
        normalScale: new T.Vector2(0.6, -0.6),
      })
      return glowing(
        extend(mat, { uSkin: { value: tex[2] }, glow: { value: 0.45 } }, leafColour, 'leaf'),
        selected,
      )
    }
    const [color, roughness] = fixed[role] || ['#ffffff', 0.7]
    return glowing(
      extend(
        new T.MeshStandardMaterial({
          ...base,
          color,
          roughness,
          metalness: role === 'Gold' ? 0.7 : 0,
        }),
        {
          uSkin: { value: tex[0] },
          glow: { value: ['Pollen', 'Style'].includes(role) ? 0.25 : 0 },
        },
        plainColour,
        'plain',
      ),
      selected,
    )
  })
}
// Two uses on stems drawn at runtime, which carry no baked data of their own.
// Their material is separate from the stems inside a bloom because these ones also bend.
export function stem(tex) {
  return plant('Stem', { fine: 'live' }, tex)
}
export const paperMaps = (kind) => {
  const cloth = kind === 5 ? 'linen' : 'paper'
  return [
    `/textures/${kind === 6 ? 'newsprint' : cloth}.webp`,
    `/textures/${cloth}-normal.webp`,
    `/textures/${cloth}.webp`,
  ]
}
export function paper(kind, tint, layer, tex) {
  return remember(['paper', kind, tint, layer].join(), () => {
    for (const t of tex) {
      t.wrapS = t.wrapT = T.RepeatWrapping
      t.anisotropy = 4
    }
    const film = kind === 3,
      color = new T.Color(colors[tint])
    // Tone 0 is a lighter tissue of the same colour, 2 a cream lining, 1 the sheet itself.
    if (layer === 0) color.lerp(new T.Color('#fffaf2'), 0.45)
    if (layer === 2) color.set('#f7efe1')
    if (film)
      return new T.MeshPhysicalMaterial({
        color: '#ffffff',
        roughness: 0.07,
        transparent: true,
        opacity: 0.2,
        side: T.DoubleSide,
        depthWrite: false,
        normalMap: tex[1],
        normalScale: new T.Vector2(1.3, 1.3),
        specularIntensity: 1,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        envMapIntensity: 2.2,
      })
    const mat = new T.MeshStandardMaterial({
      color,
      roughness: kind === 5 ? 0.95 : kind === 4 ? 0.7 : 0.82,
      side: T.DoubleSide,
      vertexColors: true,
      normalMap: tex[1],
      normalScale: new T.Vector2(1, 1).multiplyScalar(layer === 2 ? 0.35 : kind === 5 ? 0.7 : 0.5),
    })
    const printed = kind === 6 && layer === 1
    return extend(
      mat,
      {
        uSkin: { value: printed ? tex[0] : tex[2] },
        glow: { value: layer === 1 ? 0.22 : 0.5 },
        uPrint: { value: printed ? 1 : 0 },
      },
      paperColour,
      'paper',
    )
  })
}
const ribbonRoughness = [0, 0.34, 0.4, 0.95, 0.95, 0.5, 0.42, 0.36, 0.5]
export function object(role, tint, variant) {
  return remember([role, tint, variant].join(), () => {
    const color = colors[tint] || '#ffffff',
      side = T.DoubleSide
    if (role === 'Ribbon') {
      const soft = variant === 3
      const mat = new T.MeshPhysicalMaterial({
        color,
        side,
        roughness: ribbonRoughness[variant],
        sheen: soft ? 1 : 0.5,
        sheenRoughness: soft ? 0.35 : 0.25,
        sheenColor: new T.Color(color).lerp(new T.Color('#ffffff'), soft ? 0.25 : 0.55),
        transparent: variant === 5,
        opacity: variant === 5 ? 0.62 : 1,
      })
      if (variant === 4) mat.color.lerp(new T.Color('#b08a5a'), 0.45)
      return mat
    }
    if (role === 'Glass')
      return new T.MeshPhysicalMaterial({
        color: '#f4fbf8',
        side,
        roughness: 0.03,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
        envMapIntensity: 2.4,
      })
    if (role === 'Water')
      return new T.MeshPhysicalMaterial({
        color: '#dbeae4',
        roughness: 0.04,
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
        envMapIntensity: 1.4,
      })
    if (role === 'Ceramic')
      return new T.MeshPhysicalMaterial({
        color,
        side,
        roughness: 0.42,
        clearcoat: 0.35,
        clearcoatRoughness: 0.3,
      })
    if (role === 'Weave')
      return new T.MeshStandardMaterial({ color, side, roughness: 0.88, vertexColors: true })
    if (fixed[role])
      return new T.MeshStandardMaterial({
        color: role === 'Card' ? color : fixed[role][0],
        side,
        roughness: fixed[role][1],
        metalness: role === 'Gold' ? 0.75 : 0,
      })
    return new T.MeshStandardMaterial({ color, side, roughness: 0.78, vertexColors: true })
  })
}
