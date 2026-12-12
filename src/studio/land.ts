import { ceilingOf } from './ceilings'
import { z } from 'zod'
import { floorTop, piece, rooms, type Project, type Piece, type V } from './model'
import { base } from './finishes'
import { bbox, perimeter, polygonArea, pointInPolygon, dist, distToSegment } from './vendor/geometry'

import { zones, trees, emitters, terrain, fixture, defaultPrices, type GardenTool, type Zone } from './landSchema'
export * from './landSchema'
export const localRing = (a: Piece): V[] => a.zone!.points.map(([u, v]) => [u * a.width, v * a.depth])
export function coords(a: Piece, [x, z]: V, reverse = false): V {
  const c = Math.cos(a.rotation),
    s = Math.sin(a.rotation)
  if (reverse) {
    x -= a.x
    z -= a.z
    return [c * x - s * z, s * x + c * z]
  }
  return [a.x + c * x + s * z, a.z - s * x + c * z]
}
export const ring = (a: Piece) => localRing(a).map((pt) => coords(a, pt))
export function checkRing(pts: V[]) {
  if (pts.length < 3 || pts.length > 96 || polygonArea(pts) < 0.005)
    throw Error('Dibuja una superficie de al menos 0,005 m² con 3 a 96 puntos.')
  const side = (a: V, b: V, c: V) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i],
      b = pts[(i + 1) % pts.length]
    if (dist(a, b) < 0.01) throw Error('Separa los vértices al menos 1 cm.')
    for (let j = 0; j < pts.length; j++) {
      const c = pts[j],
        d = pts[(j + 1) % pts.length]
      if (
        (c !== a && c !== b && distToSegment(c, a, b) < 1e-6) ||
        (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0)
      )
        throw Error('El contorno se cruza o tiene puntos repetidos.')
    }
  }
}
export function reshape(a: Piece, pts: V[]): Piece {
  const local = pts.map((pt) => coords(a, pt, true)),
    { min, max } = bbox(local)
  const width = max[0] - min[0],
    depth = max[1] - min[1],
    cx = (max[0] + min[0]) / 2,
    cz = (max[1] + min[1]) / 2
  const [x, z] = coords(a, [cx, cz])
  return {
    ...a,
    x,
    z,
    width,
    depth,
    zone: { ...a.zone!, points: local.map(([u, v]) => [(u - cx) / (width || 1), (v - cz) / (depth || 1)]) },
  }
}
export function makeZone(type: Zone, pts: V[]) {
  checkRing(pts)
  const [name, key, h] = zones[type]
  const f = { ...base(key)!.default }
  if (key === 'grass' || key === 'turf') f.color = key === 'grass' ? '#68934a' : '#628443'
  if (key === 'gravel') f.color = '#e2d6c7'
  return reshape(
    {
      ...piece('zone', name, 0, 0, 1, 1, h, base(key)!.color),
      sill: 0,
      zone: { type, points: [], grade: 0, rim: type === 'garden' ? 'stone' : 'none', rise: 0.08 },
      finishes: { all: f },
    },
    pts,
  )
}
export const metrics = (a: Piece) => {
  const pts = localRing(a),
    area = polygonArea(pts),
    grade = a.zone!.grade / 100
  return {
    area,
    surface: area * Math.hypot(1, grade),
    edge: perimeter(pts.map(([x, y]) => [x * Math.hypot(1, grade), y])),
    volume: area * a.height,
  }
}
export function altitude(a: Piece, x: number) {
  return (a.sill || 0) + a.height + (x * a.zone!.grade) / 100 + Math.abs((a.width * a.zone!.grade) / 200)
}
export const isSurface = (a: Piece) => !!a.zone || a.kind === 'turf' || a.kind === 'floor' || a.kind === 'bed'
// Los pisos rectangulares conservan el nivel de acabado y el orden de dibujo de floorTop.
export const baseY = (a: Piece, p: Project) => (a.kind === 'floor' ? floorTop(p, a) - a.height : (a.sill ?? 0))
export const topY = (a: Piece, x: number, p: Project) => (a.zone ? altitude(a, x) : baseY(a, p) + a.height)
export function ground(p: Project, pt: V) {
  let y = 0
  for (const a of p.pieces)
    if (isSurface(a) && !a.hidden) {
      const local = coords(a, pt, true)
      if (
        a.zone
          ? pointInPolygon(local, localRing(a))
          : Math.abs(local[0]) <= a.width / 2 && Math.abs(local[1]) <= a.depth / 2
      )
        y = Math.max(y, topY(a, local[0], p))
    }
  return y
}
export function outdoor(t: GardenTool, a: V, b: V): Piece {
  const key = t.split(':')[1]
  if (t.startsWith('zona:')) return makeZone(key as Zone, [a, [b[0], a[1]], b, [a[0], b[1]]])
  if (t.startsWith('flora:')) {
    const type = key as keyof typeof trees,
      [name, w, h] = trees[type]
    return {
      ...piece('plant', name, ...a, w, w, h, '#44484b'),
      flora: { type, potted: ['pot', 'laurel', 'agave'].includes(type) },
      sill: 0,
    }
  }
  const type = key as keyof typeof emitters,
    [name, w, h, y] = emitters[type]
  return {
    ...piece('fixture', name, ...a, w, type === 'led' ? 0.04 : 0.14, h, '#25292c'),
    sill: y,
    light: { type, kelvin: 2800, power: type === 'led' ? 320 : 180, tilt: 45, on: true },
  }
}
export function validateLand(a: Piece) {
  if (
    (a.kind === 'zone') !== !!a.zone ||
    (a.kind === 'plant') !== !!a.flora ||
    (a.kind === 'lamp' ? a.light && a.light.type !== 'wall' : (a.kind === 'fixture') !== !!a.light)
  )
    throw Error('Datos de exterior incompatibles.')
  if (a.zone) {
    terrain.parse(a.zone)
    checkRing(localRing(a))
  }
  if (
    isSurface(a) &&
    a.kind !== 'floor' &&
    a.sill !== undefined &&
    (!Number.isFinite(a.sill) || a.sill > 100 || a.sill < 0)
  )
    throw Error('Revisa la elevación del piso.')
  if (a.light) fixture.parse(a.light)
  if ((a.zone || a.flora || a.light) && ((a.sill || 0) < 0 || (a.sill || 0) > 100))
    throw Error('Usa una elevación de 0 a 100 m.')
}
export function quantities(p: Project) {
  const opts = p.prices || defaultPrices
  const rows = new Map<string, { name: string; unit: string; qty: number }>()
  function add(name: string, unit: string, qty: number) {
    if (qty <= 0) return
    const key = name + ' · ' + unit
    rows.set(key, { name, unit, qty: qty + (rows.get(key)?.qty || 0) })
  }
  const finish = (key: string) => base(key)?.name || p.resources[key]?.name || 'Superficie'
  let walls = 0,
    length = 0,
    grass = 0,
    tiles = 0,
    groundArea = 0
  for (const r of rooms(p)) {
    add(p.floors[r.id] ? finish(p.floors[r.id].key) : 'Piso de recinto', 'm²', r.area)
    groundArea += r.area
  }
  for (const a of p.pieces) {
    if (a.hidden) continue
    if (a.kind === 'wall') {
      const m =
        a.width * a.height - p.pieces.filter((b) => b.host === a.id).reduce((s, b) => s + b.width * b.height, 0)
      walls += m
      length += a.width
    } else if (a.zone) {
      const { surface, edge, volume } = metrics(a),
        key = a.finishes?.all?.key || zones[a.zone.type][1]
      groundArea += surface
      if (key === 'turf' || key === 'grass') grass += surface
      if (key === 'floor-tile-gray' || key === 'brick') tiles += surface
      else if (['concrete', 'earth', 'crushed', 'gravel'].includes(key)) add(finish(key), 'm³', volume)
      else add(finish(key), 'm²', surface)
      if (a.zone.rim !== 'none')
        add('Borde de ' + { wood: 'madera', stone: 'piedra', steel: 'metal' }[a.zone.rim], 'm', edge)
    } else if (a.kind === 'turf') {
      grass += a.width * a.depth
      add('Césped existente', 'm²', a.width * a.depth)
    } else if (a.kind === 'floor') {
      groundArea += a.width * a.depth
      add(a.finishes?.all ? finish(a.finishes.all.key) : a.label, 'm²', a.width * a.depth)
    } else if (a.kind === 'ceiling') {
      add(a.finishes?.all ? 'Cielo ' + finish(a.finishes.all.key) : 'Cielo ' + a.label, 'm²', a.width * a.depth)
      const n = ceilingOf(a).lights
      if (n) add('Luz empotrada', 'ud', n)
    } else if (a.kind === 'slats') {
      add(a.label + (a.finishes?.all ? ' ' + finish(a.finishes.all.key) : ''), 'm²', a.width * a.height)
    } else if (a.kind === 'bed') {
      add(a.label, 'm³', a.width * a.depth * a.height)
      if (a.border && a.border !== 'Sin borde') add(a.border, 'm', 2 * (a.width + a.depth))
    } else if (!a.host && a.kind !== 'beam' && a.kind !== 'column') add(a.label, 'ud', 1)
  }
  add('Pintura de muros', 'L', (walls * opts.coats) / opts.coverage)
  add('Piezas de pavimento', 'ud', Math.ceil(tiles / (opts.tileW * opts.tileD) - 1e-8))
  const rate = opts.catalog[opts.provider]
  const items = [...rows].map(([key, r]) => ({
    ...r,
    key,
    price: rate?.[key],
    cost: rate?.[key] === undefined ? undefined : r.qty * rate[key],
  }))
  return { items, groundArea, grass, walls, length, tiles, total: items.reduce((s, r) => s + (r.cost || 0), 0) }
}
