import { useMemo } from 'react'
import { byId, colors } from '../data/flowers'
import { outline } from '../engine/framing'
import { floor, stemPoints } from '../engine/stems'
import { hem, mount } from '../engine/wrapping'
// A layered picture of a custom bouquet for browsers without WebGL, using the same measurements.
const cos = 0.872,
  sin = 0.489
const flat = ([x, y, z]) => [x * 1000, (z * sin - y * cos) * 1000]
const path = (list) =>
  list.map((p, i) => (i ? 'L' : 'M') + p.map((n) => n.toFixed(1))).join('') + 'Z'
export default function Drawn({ d }) {
  const art = useMemo(() => {
    const points = outline(d).points.map(flat),
      [xs, ys] = [0, 1].map((k) => points.map((p) => p[k])),
      low = Math.min(...ys),
      side = Math.max(Math.max(...ys) - low, 2 * Math.max(...xs.map(Math.abs))) * 1.08,
      rim = hem(d),
      neck = 26 + 1.5 * Math.sqrt(d.stems.length)
    return {
      box: [-side / 2, (low + Math.max(...ys)) / 2 - side / 2, side, side],
      stems: d.stems.map((s, i) =>
        stemPoints(s, i, 12, floor(d.wrap)).map((p) => flat(p.toArray())),
      ),
      back:
        rim.length &&
        path([[-neck, 0], ...[...rim.slice(rim.length / 2), rim[0]].map(flat), [neck, 0]]),
      front:
        rim.length && path([[neck, 0], ...rim.slice(0, rim.length / 2 + 1).map(flat), [-neck, 0]]),
      skirt:
        rim.length &&
        path([
          [-neck, 0],
          [neck, 0],
          [neck * 1.9, 150],
          [-neck * 1.9, 150],
        ]),
      neck,
      vessel: d.wrap > 7 && mount(d).width * 1000 * ({ 10: 0.082, 11: 0.06 }[d.wrap] || 0.117),
    }
  }, [d.stems, d.wrap])
  const paper = colors[d.wrapColor],
    ribbon = colors[d.ribbonColor],
    glass = d.wrap === 11 || d.wrap === 3
  return (
    <svg className="still" role="img" aria-label={d.name} viewBox={art.box.join(' ')}>
      {art.back && <path d={art.back} fill={paper} opacity={glass ? 0.25 : 1} />}
      {art.back && !glass && <path d={art.back} fill="#fff" opacity=".28" />}
      {art.stems.map((line, i) => (
        <polyline key={i} points={line.join(' ')} fill="none" stroke="#4f6a2c" strokeWidth="4.6" />
      ))}
      {d.stems
        .slice()
        .sort(
          (a, b) =>
            a.position[2] * cos + a.position[1] * sin - b.position[2] * cos - b.position[1] * sin,
        )
        .map((s) => {
          const f = byId[s.flower],
            leafy = f.category === 'Foliage',
            r = f.radius * s.scale * 1000 * (leafy ? 1.7 : 1.12),
            [u, v] = flat(s.position)
          return (
            <image
              key={s.id}
              href={'/thumbnails/heads/' + s.flower + '.webp'}
              x={u - r}
              y={v - r * (leafy ? 1.5 : 1.3)}
              width={r * 2}
              height={r * 2}
              transform={`rotate(${((-s.rotation[2] * 180) / Math.PI) * 0.6} ${u} ${v})`}
            >
              <title>{s.color + ' ' + f.name}</title>
            </image>
          )
        })}
      {art.front && <path d={art.front} fill={paper} opacity={glass ? 0.3 : 1} />}
      {art.skirt && <path d={art.skirt} fill={paper} opacity={glass ? 0.3 : 1} />}
      {art.skirt && !glass && <path d={art.skirt} fill="#2b1512" opacity=".07" />}
      {art.vessel && (
        <rect
          x={-art.vessel}
          y={d.wrap === 10 || d.wrap === 11 ? -70 : -115}
          width={art.vessel * 2}
          height={d.wrap === 10 || d.wrap === 11 ? 215 : 185}
          rx={d.wrap === 10 ? 70 : 14}
          fill={paper}
          opacity={glass ? 0.4 : 1}
        />
      )}
      {d.ribbon > 0 && (
        <g fill={ribbon} transform={art.vessel ? 'translate(0 -30)' : undefined}>
          <path d="M0 0C-26 -34 -78 -30 -72 2C-68 26 -24 18 0 0C26 -34 78 -30 72 2C68 26 24 18 0 0Z" />
          <path d="M-4 4C-10 50 -26 84 -40 118L-22 112L-12 124C-4 88 2 50 4 4ZM4 4C10 46 18 90 36 128L20 124L10 136C4 90 -2 50 -4 4Z" />
          <rect
            x={-Math.min(art.neck, 40)}
            y="-9"
            width={Math.min(art.neck, 40) * 2}
            height="18"
            rx="5"
          />
          <ellipse rx="13" ry="12" stroke="#2b151230" strokeWidth="2" />
        </g>
      )}
    </svg>
  )
}
