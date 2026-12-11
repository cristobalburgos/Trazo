import {
  type Piece,
  type Project,
  type V,
  at,
  ends,
  line,
  piece,
  normalized,
  patio,
  round,
  attached,
  clash,
} from './model'
import { sampleFinish } from './finishes'

// Use the construction axes of the former scene. Measurements remain provisional.
export function editablePatio(p: Project): Project {
  if (!p.patio || p.patio.wallVersion) return p
  const g = p.patio.geometry
  const { width: W, depth: D } = patio
  const {
    leftPassageWidth: L,
    rightPassageWidth,
    wallThickness: t,
    houseHeight: H,
    leftPassageLength: l,
    rightPassageLength: r,
  } = g
  const R = W - rightPassageWidth,
    B = -Math.max(l, r) - 0.28
  const split = Math.max(-l + 0.05, Math.min(D - 0.05, g.leftGrayWallEndZ))
  const pieces = p.pieces.map((o) => ({ ...o }))
  const originals = pieces.filter((o) => o.kind === 'wall')
  const ids = new Set(pieces.map((o) => o.id))
  function key(name: string) {
    let id = 'patio-' + name
    for (let i = 2; ids.has(id); i++) id = 'patio-' + name + '-' + i
    ids.add(id)
    return id
  }
  type Role = NonNullable<Piece['patioWall']>['role']
  function run(role: Role, label: string, a: V, b: V, h: number, posts: number[] = [], side = 1) {
    const axis = line(a, b, h, t)
    const horizontal = a[1] === b[1],
      k = horizontal ? 0 : 1,
      lo = a[k],
      hi = b[k]
    const spans: { start: number; end: number; w: Piece }[] = []
    // Preserve even reversed and partial user walls. Never replace user dimensions or finishes.
    for (const w of originals) {
      if (Math.abs(Math.sin(w.rotation - axis.rotation)) > 0.035) continue
      const xy = ends(w).map((pt) => pt[k])
      const start = Math.max(lo, Math.min(...xy)),
        end = Math.min(hi, Math.max(...xy))
      if (end - start < 0.00001) continue
      const normal = Math.abs(horizontal ? w.z - axis.z : w.x - axis.x)
      if (normal > (t + w.depth) / 2 + 0.08) continue
      spans.push({ start, end, w })
    }
    const add = (start: number, end: number) => {
      if (end - start < 0.05 - 1e-7) return
      const w = line(at(axis, start - lo), at(axis, end - lo), h, t)
      w.id = key(role)
      w.label = label
      w.color = '#ffffff'
      if (posts.length) w.finishes = { all: sampleFinish('plaster') }
      pieces.push(w)
      spans.push({ start, end, w })
    }
    let cursor = lo
    for (const s of [...spans].sort((a, b) => a.start - b.start)) {
      add(cursor, s.start)
      cursor = Math.max(cursor, s.end)
    }
    add(cursor, hi)
    for (const { start, end, w } of spans) {
      const dir = Math.cos(w.rotation - axis.rotation) > 0 ? 1 : -1
      const project = (v: number) => Math.min(w.width, Math.max(0, round((v - ends(w)[0][k]) * dir)))
      const positions = posts.filter((v) => v >= start && v < end).map((v) => project(v) / w.width)
      w.patioWall = {
        role,
        adopted: originals.includes(w),
        side: side * dir,
        posts: [...(w.patioWall?.posts || []), ...positions],
      }
    }
    return (
      name: string,
      kind: 'door' | 'window',
      center: number,
      width: number,
      height: number,
      sill: number,
      style: Piece['glazing'],
    ) => {
      const span = spans.find(
        (s) =>
          center - width / 2 >= s.start - 1e-6 &&
          center + width / 2 <= s.end + 1e-6 &&
          height + sill <= s.w.height + 1e-6,
      )
      if (!span) return false
      const w = span.w
      const offset = round(Math.abs(center - ends(w)[0][k]))
      const o = attached(
        {
          ...piece(kind, name, 0, 0, width, w.depth, height, '#34414b'),
          id: key(role + '-' + kind),
          host: w.id,
          offset,
          sill,
          glazing: style,
        },
        w,
      )
      if (pieces.some((b) => b.host === w.id && clash(o, b))) return false
      pieces.push(o)
      return true
    }
  }
  run('fondo', 'Muro del fondo', [0, D + t / 2], [W, D + t / 2], g.backWallHeight, [
    g.pillarWidth / 2,
    g.backPillarLeftX,
    g.backPillarRightX,
    W - g.pillarWidth / 2,
  ])
  const leftPosts = [0.7, D * 0.53, -l * 0.52]
  run('izquierdo', 'Muro izquierdo · lavandería', [-t / 2, -l], [-t / 2, split], g.leftWallHeight, leftPosts)
  run(
    'escalon',
    'Muro izquierdo · fondo',
    [-t / 2, split],
    [-t / 2, D],
    Math.min(g.backWallHeight * 0.89, g.leftWallHeight * 0.76),
    leftPosts,
  )
  run(
    'derecho',
    'Muro derecho',
    [W + t / 2, -r],
    [W + t / 2, D],
    g.rightWallHeight,
    [0.7, D * 0.53, -r * 0.52],
    -1,
  )
  const front = run('fachada', 'Fachada del patio', [L, -t / 2], [R, -t / 2], H)
  const laundry = run('lateral', 'Vivienda · lavandería', [L + t / 2, B], [L + t / 2, -t], H)
  run('lateral', 'Vivienda · pasillo derecho', [R - t / 2, B], [R - t / 2, -t], H)
  run('cierre', 'Vivienda · cierre posterior', [L + t, B + t / 2], [R - t, B + t / 2], H)
  const openings = [
    front('Puerta corrediza', 'door', g.doorX, g.doorWidth, g.doorHeight, 0.08, 'slider'),
    front(
      'Ventana baja',
      'window',
      g.lowerWindowX,
      g.lowerWindowWidth,
      g.lowerWindowHeight,
      g.lowerWindowSill,
      'window',
    ),
    front(
      'Ventana alta izquierda',
      'window',
      g.upperWindowLeftX,
      g.upperWindowWidth,
      g.upperWindowHeight,
      g.upperWindowSill,
      'upper',
    ),
    front(
      'Ventana alta derecha',
      'window',
      g.upperWindowRightX,
      g.upperWindowWidth,
      g.upperWindowHeight,
      g.upperWindowSill,
      'bars',
    ),
    laundry('Puerta de lavandería', 'door', -Math.min(l * 0.51, 2.1), 0.78, 2.01, 0.11, 'window'),
  ]
  return normalized({
    ...p,
    pieces,
    patio: { ...p.patio, wallVersion: 1, skippedOpenings: openings.filter((ok) => !ok).length },
  })
}
