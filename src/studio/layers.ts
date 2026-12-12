import { type Piece, type Project, type V, corners } from './model'
import { coords, ring, isSurface, baseY, topY } from './land'
import { bbox, signedArea, pointInPolygon, lerp, sub, dist } from './vendor/geometry'

const eps = 1e-8
const cross = ([x, y]: V, [u, v]: V) => x * v - y * u
// Split each edge at crossings. Only keep intervals whose inner side is
// shared. Their endpoints contain the extrema of any linear grade.
function clipEdges(a: V[], b: V[], out: V[]) {
  const winding = Math.sign(signedArea(a))
  for (let i = 0; i < a.length; i++) {
    const p = a[i],
      q = a[(i + 1) % a.length],
      d = sub(q, p),
      cuts = [0, 1]
    for (let j = 0; j < b.length; j++) {
      const u = b[j],
        f = sub(b[(j + 1) % b.length], u),
        v = sub(u, p),
        det = cross(d, f)
      if (Math.abs(det) < 1e-12) {
        if (Math.abs(cross(v, d)) < 1e-12) {
          const t = (v[0] * d[0] + v[1] * d[1]) / (d[0] ** 2 + d[1] ** 2)
          if (t > 0 && t < 1) cuts.push(t)
        }
        continue
      }
      const t = cross(v, f) / det,
        s = cross(v, d) / det
      if (t > 0 && t < 1 && s >= -eps && s <= 1 + eps) cuts.push(t)
    }
    cuts.sort((x, y) => x - y)
    const k = (winding * eps) / dist(p, q)
    for (let j = 1; j < cuts.length; j++) {
      const l = cuts[j - 1],
        r = cuts[j]
      if (r - l < 1e-10) continue
      const [x, y] = lerp(p, q, (l + r) / 2)
      if (pointInPolygon([x - k * d[1], y + k * d[0]], b)) out.push(lerp(p, q, l), lerp(p, q, r))
    }
  }
}
function overlap(a: V[], b: V[]) {
  const A = bbox(a),
    B = bbox(b)
  const pts: V[] = []
  if ([0, 1].some((i) => Math.min(A.max[i], B.max[i]) - Math.max(A.min[i], B.min[i]) <= eps)) return pts
  clipEdges(a, b, pts)
  clipEdges(b, a, pts)
  return pts
}
const outline = (a: Piece) => (a.zone ? ring(a) : corners(a))

export const peak = (a: Piece, p: Project) => topY(a, (Math.sign(a.zone?.grade || 0) * a.width) / 2, p)
export function layers(p: Project, a: Piece) {
  const pts = outline(a)
  const y = (item: Piece, pt: V) =>
    item.zone ? topY(item, coords(item, pt, true)[0], p) : baseY(item, p) + item.height
  const rows = p.pieces
    .filter((b) => isSurface(b) && !b.hidden)
    .flatMap((b) => {
      const shared = a.id === b.id ? pts : overlap(pts, outline(b))
      if (!shared.length) return []
      const delta = shared.map((pt) => y(b, pt) - y(a, pt))
      const high = Math.max(...delta),
        low = Math.min(...delta)
      const state =
        a.id === b.id
          ? 'Selección'
          : high <= -a.height + eps
            ? 'Debajo'
            : low >= b.height - eps
              ? 'Encima'
              : Math.max(Math.abs(high), Math.abs(low)) < eps
                ? 'Mismo nivel'
                : 'Se cruzan'
      const top = Math.max(...shared.map((pt) => y(b, pt)))
      return [{ item: b, state, top, support: baseY(a, p) + a.height + high }]
    })
    .reverse()
    .sort((u, v) => v.top - u.top)
  const lift = rows.reduce((n, row) => (row.item.id === a.id ? n : Math.max(n, row.support)), 0)
  const sill = a.kind === 'floor' ? Math.max(0, lift + a.height - 0.009) : lift
  return { rows, lift: Math.ceil((sill - 1e-10) * 1e6) / 1e6 }
}
