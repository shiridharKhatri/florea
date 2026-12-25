// Movement of a bouquet held at the tie. Every bloom is a weight on a springy stem, the paper bends
// with them, leaves flutter, and ribbon tails are hanging ropes. Turning the bouquet, brushing past
// it, scrolling or adding a stem gives them speed. Friction brings all of it back to rest.
// Lengths are metres, and the frame turns with the bouquet.
import { byId } from '../data/flowers.js'
import { girth } from './stems.js'
import { slack } from './wrapping.js'
const STEP = 1 / 120,
  G = 9.81,
  TAU = Math.PI * 2
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
// Follows v while it is small and can never pass the limit, however hard the bouquet is shaken.
export const soft = (v, limit) => limit * Math.tanh(v / limit)
// Share of the movement at height t: nothing at the tie, all of it at the top, straight on above.
export const bend = (t) => (t <= 0 ? 0 : t < 1 ? (t * t * (3 - t)) / 2 : 1.5 * t - 0.5)
// Height at which the lean of the whole bouquet is measured.
export const TOP = 0.28
export const NODES = 8
const spring = (hertz, ratio) => {
  const w = TAU * hertz
  return { k: w * w, c: 2 * ratio * w }
}
const lean = spring(1.35, 0.16),
  nod = spring(3.1, 0.2),
  petal = spring(4.4, 0.16),
  sheet = spring(4.8, 0.13),
  loop = spring(3.3, 0.14),
  note = spring(2.6, 0.13)
// Heavy blooms on thin stems swing slowly, light sprays quickly.
function pace(s) {
  const f = byId[s.flower],
    light = ['Filler', 'Foliage'].includes(f.category) ? 0.9 : 0,
    own = 1 + (((s.variation || 1) * 7.3) % 1) * 0.14
  return clamp(2.45 - 14 * f.radius * s.scale + 170 * (girth(s) - 0.0021) + light, 1.35, 3.2) * own
}
const boxes = [8, 9, 12]
// Depth of the surface behind point n of a tail that has moved dx sideways, in the ribbon's measure.
export function behind({ y, z, scale, tilt = 0, wall }, t, n, dx = 0) {
  const s = Math.sin(tilt),
    c = Math.cos(tilt),
    h = y + scale * (t.y[n] * c - t.z[n] * s),
    x = (t.x[n] + dx) * scale,
    half = 0.007 * scale
  return (
    (Math.max(wall(x, h), wall(x - half, h), wall(x + half, h)) - z - scale * t.y[n] * s) /
    (scale * c)
  )
}
// Where cloth ends up after its lower points moved: it does not stretch, so it is drawn up.
export function drawn(long, lx, lz) {
  const flat = long / NODES
  return flat - Math.sqrt(Math.max(flat * flat * 0.2, flat * flat - lx * lx - lz * lz))
}
export class Sway {
  constructor({ still = false, close = false } = {}) {
    this.still = still
    // The macro scene looks from a few centimetres away, so the same movement would seem huge.
    this.close = close
    this.heads = new Map()
    this.list = []
    this.bx = this.bz = this.now = 0
    this.ripple = [0, 0]
    this.lean = { x: 0, z: 0, vx: 0, vz: 0 }
    this.sheet = [0, 0, 0, 0]
    this.loops = [
      { a: 0, v: 0 },
      { a: 0, v: 0 },
    ]
    this.card = { a: 0, v: 0, t: 0, w: 0 }
    this.tails = []
    this.leaves = null
    this.turn = [0, 0, 0]
    this.air = 0
    this.time = 0
    this.rest = 0
    this.awake = false
    this.fresh = 3
  }
  // Matches the blooms to a design. Known stems keep their movement.
  arrange(d) {
    const room = slack(d),
      before = this.heads,
      first = !before.size
    this.heads = new Map()
    this.paper = d.wrap > 0 && d.wrap < 8
    this.vessel = d.wrap > 7
    this.noted = d.card
    this.wrap = d.wrap
    const small = this.close ? 0.35 : 1
    this.list = d.stems.map((s, i) => {
      const f = byId[s.flower],
        [x, y, z] = s.position,
        R = f.radius * s.scale,
        out = Math.hypot(x, z)
      const h = before.get(s.id) || {
        x: 0,
        z: 0,
        vx: 0,
        vz: 0,
        nx: 0,
        nz: 0,
        wx: 0,
        wz: 0,
        q: 0,
        p: 0,
        sx: 0,
        sy: 0,
        sz: 0,
        dx: 0,
        dy: 0,
        dz: 0,
        tx: 0,
        tz: 0,
        flex: 0,
        in: 1,
        ax: 0,
        ay: 0,
        az: 0,
        px: x,
        y,
        pz: z,
      }
      // A stem that was moved starts from its old place and is carried to the new one. One that is
      // being dragged is already there, and its bloom trails behind the hand.
      const part = s.manual ? 0.12 : 1
      if (part < 1) {
        h.vx -= (x - h.px) * 3
        h.vz -= (z - h.pz) * 3
      }
      h.sx = part * (h.sx + h.px - x)
      h.sy = part * (h.sy + h.y - y)
      h.sz = part * (h.sz + h.pz - z)
      Object.assign(h, spring(pace(s), 0.13))
      h.id = s.id
      // A bloom that changes colour nods, as if it had just been swapped for another.
      if (h.color && h.color !== s.color && !this.still) {
        h.p += 0.7
        h.vx += 0.05 * (i % 2 ? 1 : -1)
      }
      h.color = s.color
      // Direction out of the bouquet. Outwards the paper is in the way, inwards the neighbours.
      h.ox = out > 0.004 ? x / out : 1
      h.oz = out > 0.004 ? z / out : 0
      h.out = out
      h.px = x
      h.y = y
      h.py = Math.max(0.05, y)
      h.pz = z
      h.R = R
      const gap = room ? room[i] - 0.0018 : boxes.includes(d.wrap) ? 0.011 : d.wrap ? 0.02 : 0.03
      h.limit = clamp(0.42 * gap, 0.0008, 0.013) * small
      h.side = clamp(0.62 * gap, 0.0015, 0.013) * small
      h.tilt = clamp((0.3 * gap) / R, 0.008, 0.11) * (this.close ? 0.6 : 1)
      this.heads.set(s.id, h)
      return h
    })
    this.pairs = []
    this.list.forEach((a, i) => {
      for (let j = i + 1; j < this.list.length; j++) {
        const b = this.list[j],
          x = b.px - a.px,
          z = b.pz - a.pz
        if (Math.hypot(x, b.py - a.py, z) > (a.R + b.R) * 1.04) continue
        const l = Math.hypot(x, z) || 1
        this.pairs.push({ a, b, x: x / l, z: z / l })
      }
    })
    // Taking a stem out lets the ones around it fall into the gap.
    if (!first)
      for (const [id, gone] of before) if (!this.heads.has(id)) this.push(gone, -0.1, 0.11)
    this.fresh = 3
    if (!first) this.wake()
  }
  wake(air = 0) {
    if (this.still) return
    this.awake = true
    this.rest = 0
    this.air = Math.max(this.air, air)
  }
  // Moves the blooms around one point away from it, or towards it when the speed is negative.
  push(at, speed, reach) {
    for (const h of this.list) {
      if (h === at) continue
      const x = h.px - at.px,
        z = h.pz - at.pz,
        far = Math.hypot(x, h.py - at.py, z)
      if (far > reach) continue
      const k = (speed * (1 - far / reach)) / (Math.hypot(x, z) || 1)
      h.vx += x * k
      h.vz += z * k
    }
    this.wake()
  }
  // A stem has just been pushed into the bunch.
  land(id) {
    const h = this.heads.get(id)
    if (!h || this.still) return
    this.push(h, 0.13, 0.13)
    h.p += 0.5
    this.lean.vx += 0.018 * h.ox
    this.lean.vz += 0.018 * h.oz
    this.flick(0.09)
  }
  touch(id, x = 0, z = 0) {
    const h = this.heads.get(id)
    if (!h || this.still) return
    h.vx += x || -0.08 * h.ox
    h.vz += z || -0.08 * h.oz
    h.p += 0.6
    this.push(h, 0.05, 0.1)
  }
  flick(speed) {
    if (this.still) return
    this.tails.forEach((t, i) => {
      for (let n = 1; n <= NODES; n++) t.v[n * 3] += (i ? 1 : -1) * speed * (n / NODES)
    })
    this.loops.forEach((l) => (l.v += speed * 9))
    this.card.v += speed * 3
    this.wake()
  }
  // Takes the ribbon that is on the bouquet: where the knot is, how each tail hangs at rest and
  // the surface behind it.
  tie(knot, tails) {
    this.knot = knot
    this.tails = tails.map((rest, i) => {
      const old = this.tails[i]
      return {
        ...rest,
        d: old?.d || new Float64Array(3 * (NODES + 1)),
        v: old?.v || new Float64Array(3 * (NODES + 1)),
        back: new Float64Array(NODES + 1),
      }
    })
    this.fresh = 3
  }
  // New turning speed of the bouquet, as seen by the camera. Everything soft lags behind a change.
  spin(x, y, z) {
    const ax = x - this.turn[0],
      ay = y - this.turn[1],
      az = z - this.turn[2]
    this.turn = [x, y, z]
    if (this.still || Math.abs(ax) + Math.abs(ay) + Math.abs(az) < 0.004) return
    const part = 0.42
    for (const h of this.list) {
      h.vx -= part * (ay * h.pz - az * h.py)
      h.vz -= part * (ax * h.py - ay * h.px)
    }
    const l = this.lean
    l.vx += 0.3 * az * TOP
    l.vz -= 0.3 * ax * TOP
    this.sheet[2] += 0.02 * ay
    this.sheet[3] += 0.02 * (ax - az)
    if (this.knot) {
      const { y: ky, z: kz, scale } = this.knot
      for (const t of this.tails)
        for (let n = 1; n <= NODES; n++) {
          const ry = ky - (t.long * scale * n) / NODES,
            rz = kz + 0.03,
            k = 0.8 / scale
          t.v[n * 3] -= k * (ay * rz * 1.6 - az * ry)
          t.v[n * 3 + 2] -= k * ax * ry
        }
      this.loops[0].v += 1.5 * ay - 1.2 * ax
      this.loops[1].v += -1.5 * ay - 1.2 * ax
      this.card.v += 0.35 * Math.abs(ax) + 0.12 * Math.abs(ay)
      this.card.w -= 0.3 * ay
    }
    this.wake()
  }
  // The page carries the bouquet up or down with it.
  lift(dv) {
    if (this.still || Math.abs(dv) < 0.004) return
    for (const h of this.list) {
      const k = 0.5 * dv * (h.out / h.py)
      h.vx += h.ox * k
      h.vz += h.oz * k
      h.wx += dv * h.oz * 1.2
      h.wz -= dv * h.ox * 1.2
      h.p += dv * 0.8
    }
    for (const t of this.tails)
      for (let n = 1; n <= NODES; n++) {
        t.v[n * 3 + 2] += Math.abs(dv) * 0.25 * (n / NODES)
        t.v[n * 3] += dv * 0.14 * t.hand * (n / NODES)
      }
    this.loops.forEach((l) => (l.v -= dv * 7))
    this.card.v += Math.abs(dv) * 1.4
    this.wake()
  }
  // A hand or pointer passing through: a ray from the eye and the speed it moves sideways.
  brush(from, way, speed) {
    if (this.still) return
    const near = (x, y, z, r) => {
      const a = x - from.x,
        b = y - from.y,
        c = z - from.z,
        t = a * way.x + b * way.y + c * way.z,
        q = (a - way.x * t) ** 2 + (b - way.y * t) ** 2 + (c - way.z * t) ** 2
      return Math.exp(-q / (r * r))
    }
    let sum = 0
    for (const h of this.list) {
      // Blooms on the far side are shielded by the ones in front.
      const facing = -(h.px * way.x + h.pz * way.z),
        k = near(h.px, h.py, h.pz, h.R + 0.012) * (facing < -0.03 ? 0.35 : 1)
      if (k < 0.03) continue
      sum += k
      h.vx += k * 0.22 * (speed.x - h.vx)
      h.vz += k * 0.22 * (speed.z - h.vz)
      h.wx += k * 0.9 * speed.z
      h.wz -= k * 0.9 * speed.x
    }
    const l = this.lean,
      share = 0.05 * Math.min(1, sum)
    l.vx += share * speed.x
    l.vz += share * speed.z
    if (this.knot) {
      const { y, z, scale } = this.knot
      for (const t of this.tails)
        for (let n = 1; n <= NODES; n++) {
          const k = near(
            t.x[n] * scale,
            y - (t.long * scale * n) / NODES,
            z + t.z[n] * scale,
            0.022,
          )
          if (k < 0.03) continue
          sum += k
          t.v[n * 3] += (k * 0.3 * speed.x) / scale
          t.v[n * 3 + 2] += (k * 0.3 * speed.z) / scale
        }
      this.loops.forEach((q, i) => {
        q.v += near((i ? 1 : -1) * 0.045 * scale, y, z + 0.015, 0.03) * speed.y * 9
      })
    }
    if (sum > 0.03) this.wake(0.4)
  }
  step(delta) {
    if (this.still || !this.awake) return false
    this.time += Math.min(delta, 0.05)
    const glide = Math.exp(-Math.min(delta, 0.05) * 11)
    for (const h of this.list) {
      h.sx *= glide
      h.sy *= glide
      h.sz *= glide
    }
    // Fixed steps give the same movement on a 60 Hz phone and a 120 Hz tablet.
    let steps = 0
    while (this.time >= STEP && steps++ < 7) {
      this.time -= STEP
      this.tick()
    }
    this.settle()
    return this.awake
  }
  tick() {
    const dt = STEP,
      now = (this.now += dt),
      l = this.lean,
      air = this.air
    this.air = air < 0.01 ? 0 : air * (this.breeze ? 1 : 1 - dt / 2.6)
    // Air drifts across the bouquet as slow uneven gusts.
    const gust = air * (0.55 + 0.45 * Math.sin(now * 0.53) * Math.sin(now * 0.31 + 1))
    const wind = (x, z, s) =>
      gust *
      (Math.sin(now * 1.25 + x * 11 + z * 5 + s) + 0.6 * Math.sin(now * 2.9 - x * 17 + s * 2))
    if (!this.vessel) {
      l.vx += (-lean.k * l.x - lean.c * l.vx + 0.13 * wind(0, 0, 0)) * dt
      l.vz += (-lean.k * l.z - lean.c * l.vz + 0.08 * wind(0, 0, 2)) * dt
      l.x += l.vx * dt
      l.z += l.vz * dt
    } else l.x = l.z = l.vx = l.vz = 0
    // Blooms that touch press on each other and drag each other along.
    for (const { a, b, x, z } of this.pairs) {
      const vx = b.vx - a.vx,
        vz = b.vz - a.vz,
        shut = (b.x - a.x) * x + (b.z - a.z) * z
      const drag = 2.2 * dt,
        press = shut < 0 ? -520 * shut * dt : 0
      a.vx += vx * drag - press * x
      a.vz += vz * drag - press * z
      b.vx -= vx * drag - press * x
      b.vz -= vz * drag - press * z
    }
    let shake = 0
    for (const h of this.list) {
      // Past the limit the paper or the next bloom stops it, and most of the speed is lost.
      const over = Math.hypot(h.x, h.z) > h.side * 1.6 ? 9 : 0,
        ax = -h.k * h.x - (h.c + over) * h.vx + 0.3 * wind(h.px, h.pz, h.R * 90),
        az = -h.k * h.z - (h.c + over) * h.vz + 0.2 * wind(h.pz, h.px, h.R * 60)
      h.vx += ax * dt
      h.vz += az * dt
      h.x += h.vx * dt
      h.z += h.vz * dt
      // The bloom itself is late again on its neck, and its petals are late on the bloom.
      h.wx += (-nod.k * h.nx - nod.c * h.wx - 7 * az) * dt
      h.wz += (-nod.k * h.nz - nod.c * h.wz + 7 * ax) * dt
      h.nx += h.wx * dt
      h.nz += h.wz * dt
      h.p += (-petal.k * h.q - petal.c * h.p + 3.2 * (ax * h.ox + az * h.oz)) * dt
      h.q += h.p * dt
      shake += Math.abs(h.vx) + Math.abs(h.vz)
    }
    const s = this.sheet
    for (let i = 0; i < 2; i++) {
      s[i + 2] +=
        (-sheet.k * s[i] -
          sheet.c * s[i + 2] +
          0.35 * wind(i, 1 - i, 4 + i) -
          1.2 * (i ? l.vz : l.vx)) *
        dt
      s[i] += s[i + 2] * dt
    }
    // Swung sideways, a tail meets a different part of the paper. A card on a vase is behind it.
    for (const t of this.tails)
      for (let n = 1; n <= NODES; n++)
        t.back[n] = clamp(
          behind(this.knot, t, n, t.d[n * 3]) - t.z[n],
          this.noted && this.vessel ? 0 : -0.012,
          0.05,
        )
    this.ropes(dt / 2, wind)
    this.ropes(dt / 2, wind)
    this.loops.forEach((q, i) => {
      q.v += (-loop.k * q.a - loop.c * q.v + 3 * wind(i * 0.2, 0, 7)) * dt
      q.a += q.v * dt
    })
    const c = this.card
    c.v += (-note.k * c.a - note.c * c.v + 0.8 * wind(0.1, 0, 5)) * dt
    c.a += c.v * dt
    // The card lies against the tails or the vase, so it can only knock and bounce off.
    if (c.a < 0) {
      c.a = 0
      c.v *= -0.35
    }
    c.w += (-note.k * c.t - note.c * c.w) * dt
    c.t += c.w * dt
    if (this.leaves) this.flutter(dt, wind)
    this.shake = shake / Math.max(1, this.list.length)
  }
  // Each tail is a hanging rope. The weight below a point is what pulls it straight again.
  ropes(dt, wind) {
    const { scale = 1 } = this.knot || {}
    for (const { d, v, long, hand, x, back, ahead } of this.tails) {
      const h = (long * scale) / NODES
      for (const axis of [0, 2])
        for (let n = 1; n <= NODES; n++) {
          const i = n * 3 + axis,
            t = n / NODES,
            up = (G * (NODES - n + 1)) / h,
            down = n < NODES ? (G * (NODES - n)) / h : 0
          const stiff = 26 * (1 - t) + 9,
            pull = up * (d[i - 3] - d[i]) + (n < NODES ? down * (d[i + 3] - d[i]) : 0)
          const gusts = axis ? 0.5 * wind(t, 0, 3) : wind(0, t * 0.12, 1 + hand)
          v[i] += (pull - stiff * d[i] - 2.3 * v[i] + 0.75 * t * gusts) * dt
        }
      for (let n = 1; n <= NODES; n++) {
        const i = n * 3,
          t = n / NODES
        d[i] += v[i] * dt
        d[i + 2] += v[i + 2] * dt
        // The paper is behind the tails and the card may be in front of them.
        const rear = back[n],
          front = Math.max(rear + 0.001, ahead * t)
        if (d[i + 2] < rear) {
          d[i + 2] = rear
          v[i + 2] *= -0.2
        } else if (d[i + 2] > front) {
          d[i + 2] = front
          v[i + 2] *= -0.2
        }
        const wide = (this.noted && this.wrap === 10 ? 0.0025 : 0.05) * t,
          over = Math.abs(d[i]) - 0.55 * wide
        // Further out it takes more and more force, so it slows down before it stops.
        if (over > 0) v[i] -= Math.sign(d[i]) * (over / wide) * (24 * t) * 120 * dt * wide * 6
        if (Math.abs(d[i]) > wide) {
          d[i] = Math.sign(d[i]) * wide
          v[i] *= -0.15
        }
        // Cloth does not stretch, so a tail that swings out is also drawn up.
        d[i + 1] = d[i - 2] + drawn(long, d[i] - d[i - 3], d[i + 2] - d[i - 1])
      }
    }
    // The two tails may touch but not pass through each other.
    const [a, b] = this.tails
    if (a && b)
      for (let n = 2; n <= NODES; n++) {
        const i = n * 3,
          gap = b.x[n] - a.x[n],
          near = 0.45 * gap - (gap + b.d[i] - a.d[i])
        if (gap <= 0 || near <= 0) continue
        a.d[i] -= near / 2
        b.d[i] += near / 2
        const mean = (a.v[i] + b.v[i]) / 2
        a.v[i] = b.v[i] = mean
      }
  }
  grow(list) {
    this.leaves = list.map((l) => ({ a: 0, v: 0, ...spring(2.9 + 1.7 * l.shade, 0.12), ...l }))
  }
  flutter(dt, wind) {
    const { vx, vz } = this.lean
    for (const l of this.leaves) {
      const h = this.list[l.stem]
      if (!h) continue
      l.v +=
        (-l.k * l.a -
          l.c * l.v -
          34 * ((h.vx + vx) * l.fx + (h.vz + vz) * l.fz) +
          2.6 * wind(l.fx * 0.2, l.fz * 0.2, l.shade * 6)) *
        dt
      l.a += l.v * dt
    }
  }
  // Turns the raw springs into what is drawn, kept within the room each part really has.
  settle() {
    const most = this.paper ? 0.012 : 0.016,
      small = this.close ? 0.3 : 1,
      l = this.lean
    this.bx = soft(l.x, most) * small
    this.bz = soft(l.z, most) * small
    let live = Math.abs(l.vx) + Math.abs(l.vz) + 6 * (Math.abs(l.x) + Math.abs(l.z))
    for (const h of this.list) {
      const out = h.x * h.ox + h.z * h.oz,
        across = h.z * h.ox - h.x * h.oz,
        o = out > 0 ? soft(out, h.limit) : soft(out, h.side),
        c = soft(across, h.side),
        k = bend(h.py / TOP)
      h.dx = o * h.ox - c * h.oz + this.bx * k + h.sx
      h.dy = h.sy
      h.dz = o * h.oz + c * h.ox + this.bz * k + h.sz
      // The neck follows the curve of its stem.
      const slope = 1.5 / h.py
      h.tx = soft((o * h.oz + c * h.ox) * slope + h.nx, h.tilt) + this.bz * 1.5 * k * (1 / TOP)
      h.tz = -soft((o * h.ox - c * h.oz) * slope - h.nz, h.tilt) - this.bx * 1.5 * k * (1 / TOP)
      h.flex = soft(h.q, 0.055)
      live = Math.max(
        live,
        Math.abs(h.vx) + Math.abs(h.vz) + 6 * (Math.abs(h.x) + Math.abs(h.z)),
        0.05 * (Math.abs(h.wx) + Math.abs(h.wz)),
        10 * (Math.abs(h.sx) + Math.abs(h.sy) + Math.abs(h.sz)),
        // Stems still on their way. On the home page they wait for the scroll instead.
        h.in < 1 && !h.waits ? 1 : 0,
      )
    }
    const s = this.sheet
    this.ripple = [soft(s[0], 0.0016), soft(s[1], 0.0016)]
    live = Math.max(live, Math.abs(s[2]) + Math.abs(s[3]))
    for (const t of this.tails)
      for (let i = 3; i < t.v.length; i++)
        live = Math.max(live, 0.4 * Math.abs(t.v[i]) + 2 * Math.abs(t.d[i]) * (i % 3 === 0))
    for (const q of this.loops) live = Math.max(live, 0.04 * Math.abs(q.v) + 0.1 * Math.abs(q.a))
    live = Math.max(live, 0.04 * Math.abs(this.card.v))
    // Resting costs nothing: once all of it is slower than an eye can follow, drawing stops.
    this.rest = live < 0.0016 && !this.air ? this.rest + 1 : 0
    if (this.rest > 8) {
      this.awake = false
      this.turn = [0, 0, 0]
      this.fresh = 2
    }
  }
  flap(i) {
    return soft(this.loops[i].a, 0.13)
  }
  leaf(i) {
    return this.leaves?.[i] ? soft(this.leaves[i].a, this.paper ? 0.045 : 0.13) : 0
  }
  swing() {
    // On the ceramic vase the card stands right beside a tail, so it has next to no room.
    const k = this.wrap === 10 ? 0.12 : 1
    return { out: soft(this.card.a, 0.06) * k, turn: soft(this.card.t, 0.018) * k }
  }
}
