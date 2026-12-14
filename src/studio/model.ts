import { original, recipe } from './originals/catalog'
import { skySchema, shotSchema, type Sky, type Shot } from './views'
import { type GardenTool, terrain, botanical, fixture, prices } from './landSchema'
import { validateLand } from './land'
import { editablePatio } from './patioWalls'
import { editableFixtures } from './patioFixtures'
import { media, finish, fileId, defaultAsset, base, type Media, type Finish } from './finishes'
import { z } from 'zod'
import { ceilingSpec, screenSpec } from './ceilings'
import { stairSpec } from './stairs'
import { underlaySchema, type Underlay } from './underlay'
import { levelSchema, levelsOf, type Level } from './levels'
import { fixtureSpec } from './fixtures'
import { getLayout, mainLandscape, type Item, type Geometry, patioConfig } from '../model'
import { readSettings } from '../legacy'
import { parseBudgetState, type BudgetState } from '../budget-data'
import { readAsset } from '../catalog'
import { readGarden } from '../garden'
import {
  type Vec2 as V,
  add,
  sub,
  scale,
  centroid,
  polygonArea,
  pointInPolygon,
  closestOnSegment,
  dist,
} from './vendor/geometry'
import { faces } from './vendor/roomDetection'
import { measurementDistance, measurementPerimeter } from './vendor/measurement-geometry'

export type { V }
export const uid = () => crypto.randomUUID()
export const fmt = (v: number, n = 2) => v.toFixed(n).replace('.', ',')
export const round = (v: number) => Math.round(v * 1e6) / 1e6
const num = z.number().min(-1000).max(1000),
  size = z.number().min(0.001).max(200),
  id = z.string().regex(/^[a-zA-Z0-9-]{1,80}$/)
const shape = z.object({
  id,
  kind: z.enum([
    'wall',
    'floor',
    'window',
    'door',
    'opening',
    'column',
    'beam',
    'asset',
    'pot',
    'table',
    'bed',
    'lamp',
    'turf',
    'paver',
    'plant',
    'fixture',
    'zone',
    'ceiling',
    'stair',
    'slats',
  ]),
  label: z.string().max(100),
  x: num,
  z: num,
  width: size,
  depth: size,
  height: size,
  rotation: num,
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  patioWall: z
    .object({
      role: z.enum(['fondo', 'izquierdo', 'escalon', 'derecho', 'fachada', 'lateral', 'cierre']),
      adopted: z.boolean(),
      side: z.number().min(-1).max(1),
      posts: z.array(z.number().min(0).max(1)).max(32),
    })
    .optional(),
  glazing: z.enum(['slider', 'window', 'upper', 'bars']).optional(),
  zone: terrain.optional(),
  flora: botanical.optional(),
  light: fixture.optional(),
  host: id.optional(),
  offset: num.optional(),
  sill: num.optional(),
  scale: z.number().min(0.1).max(5).optional(),
  border: z.enum(['Concreto bajo', 'Bloques bajos', 'Sin borde']).optional(),
  garden: z.unknown().transform(readGarden).optional(),
  model: z
    .string()
    .regex(/^[a-zA-Z0-9_-]{1,80}$/)
    .optional(),
  originalVariant: z.string().max(90).optional(),
  locked: z.boolean().optional(),
  hidden: z.boolean().optional(),
  mirror: z.boolean().optional(),
  group: id.optional(),
  finishes: z.record(z.string().regex(/^(all|front|back|top|part[0-9]+)$/), finish).optional(),
  asset: z.unknown().transform(readAsset).optional(),
  ceiling: ceilingSpec.optional(),
  stair: stairSpec.optional(),
  screen: screenSpec.optional(),
  // Mueble paramétrico propio (cocina, closet, baño): ver fixtures.ts.
  furniture: fixtureSpec.optional(),
  // Planta del edificio (levels.ts); sin campo, la planta baja.
  level: z
    .string()
    .regex(/^l-[a-zA-Z0-9-]{1,40}$/)
    .optional(),
})
export type Piece = z.infer<typeof shape>
type Patio = {
  wallVersion?: 1
  fixtureVersion?: 1
  skippedOpenings?: number
  geometry: Geometry
  budget: BudgetState
  finish: string
  cloth: string
  paintedPots: boolean
}
export type Project = {
  schemaVersion: 3
  resources: Record<string, Media>
  floors: Record<string, Finish>
  palette: Record<string, Finish>
  id: string
  name: string
  pieces: Piece[]
  names: Record<string, string>
  night: boolean
  sky?: Sky
  shots?: Shot[]
  prices?: z.infer<typeof prices>
  patio?: Patio
  underlay?: Underlay
  levels?: Level[]
  updated: number
}
export type Tool =
  | GardenTool
  | 'select'
  | 'hand'
  | 'measure'
  | 'room'
  | 'floor'
  | 'wall'
  | 'door'
  | 'window'
  | 'opening'
  | 'column'
  | 'beam'
  | 'ceiling'
  | 'stair'
  | 'slats'
  | 'panel'
  | 'calibrate'
  | 'underlay'
  | `model:${string}`
  | `fx:${string}`
  | `new:${string}`
export const angle = (p: Piece) => (-p.rotation * 180) / Math.PI
export const center = (p: Piece): V => [p.x, p.z]
export const at = (p: Piece, s: number): V =>
  add(center(p), [Math.cos(p.rotation) * (s - p.width / 2), -Math.sin(p.rotation) * (s - p.width / 2)])
export const ends = (p: Piece) => [at(p, 0), at(p, p.width)]
export const length = (a: V, b: V) => measurementDistance([a[0], 0, a[1]], [b[0], 0, b[1]])
export const corners = (p: Piece) => [
  ...ends(p).map((c) => add(c, scale([Math.sin(p.rotation), Math.cos(p.rotation)], p.depth / 2))),
  ...ends(p)
    .reverse()
    .map((c) => sub(c, scale([Math.sin(p.rotation), Math.cos(p.rotation)], p.depth / 2))),
]
// Habitaciones detectadas por planta: los muros de plantas distintas no se cruzan.
export function rooms(p: Project) {
  const first = levelsOf(p)[0].id
  return levelsOf(p).flatMap((l) =>
    roomsOf({ ...p, pieces: p.pieces.filter((a) => (a.level ?? first) === l.id) }).map((r) => ({ ...r, level: l.id })),
  )
}
function roomsOf(p: Project) {
  const pt = ([x, y]: V) => ({ x, y })
  const raw = faces(
    p.pieces.filter((a) => a.kind === 'wall').map((a) => ({ id: a.id, start: pt(at(a, 0)), end: pt(at(a, a.width)) })),
  )
  const all = raw.map((f) => {
    const ring = f.polygon.map(({ x, y }): V => [x, y])
    const key = 'r-' + f.room.walls.sort().join('-')
    return {
      id: key,
      ring,
      area: polygonArea(ring),
      label: p.names[key] || 'Habitación',
      c: centroid(ring),
      perimeter: measurementPerimeter(ring.map(([x, y]) => [x, 0, y])),
    }
  })
  return all.map((r) => {
    const inside = all.filter((s) => s.area < r.area && s.ring.every((pt) => pointInPolygon(pt, r.ring)))
    const holes = inside.filter((s) => !inside.some((t) => t.area > s.area && pointInPolygon(s.ring[0], t.ring)))
    return { ...r, holes: holes.map((h) => h.ring), area: r.area - holes.reduce((a, h) => a + h.area, 0) }
  })
}
export function piece(
  kind: Piece['kind'],
  label: string,
  x: number,
  z: number,
  width: number,
  depth: number,
  height: number,
  color = '#e0ded9',
): Piece {
  return { kind, label, id: uid(), x, z, width, depth, height, color, rotation: 0 }
}
export function line(a: V, b: V, h = 2.7, d = 0.15): Piece {
  const [x, z] = scale(add(a, b), 0.5)
  return {
    ...piece('wall', 'Muro', x, z, round(length(a, b)), d, h),
    rotation: -Math.atan2(b[1] - a[1], b[0] - a[0]) || 0,
  }
}
export function rectangle(a: V, b: V, h = 2.7, d = 0.15) {
  const pts: V[] = [a, [b[0], a[1]], b, [a[0], b[1]]]
  return pts.map((pt, i) => line(pt, pts[(i + 1) % 4], h, d))
}
export function aperture(w: Piece, kind: 'door' | 'window' | 'opening', pt: V): Piece {
  const win = kind === 'window',
    width = win ? 1.2 : 0.9,
    sill = win ? Math.min(0.9, w.height * 0.45) : 0
  return attached(
    {
      ...piece(
        kind,
        win ? 'Ventana' : kind === 'door' ? 'Puerta' : 'Abertura',
        0,
        0,
        width,
        w.depth,
        Math.min(win ? 1.1 : 2.1, w.height - sill),
        win ? '#93b8c9' : '#ac845e',
      ),
      host: w.id,
      sill,
      offset: closestOnSegment(pt, at(w, 0), at(w, w.width)).t * w.width,
    },
    w,
    true,
  )
}
export function attached(p: Piece, w: Piece, clamp = false): Piece {
  let s = p.offset ?? 0
  if (clamp) s = Math.max(p.width / 2, Math.min(w.width - p.width / 2, s))
  const [x, z] = at(w, s)
  return { ...p, x, z, offset: s, rotation: w.rotation, depth: w.depth }
}
// Altura de la cara superior de un piso suelto. Respeta la elevación (sill) y, si otro piso
// anterior a la misma elevación se solapa, lo levanta 3 mm por cada uno para que el último
// dibujado quede siempre encima, igual que en el plano, sin parpadeo en 3D.
export function floorTop(p: Project, a: Piece) {
  const base = a.sill ?? 0
  const box = (o: Piece) => {
    const c = corners(o)
    return [0, 1].flatMap((i) => [Math.min(...c.map((v) => v[i])), Math.max(...c.map((v) => v[i]))])
  }
  const [x0, x1, z0, z1] = box(a)
  let rank = 0
  for (const o of p.pieces) {
    if (o === a || o.id === a.id) break
    if (o.kind !== 'floor' || o.hidden || Math.abs((o.sill ?? 0) - base) > 0.0005) continue
    const [u0, u1, v0, v1] = box(o)
    if (u0 < x1 - 0.0001 && x0 < u1 - 0.0001 && v0 < z1 - 0.0001 && z0 < v1 - 0.0001) rank++
  }
  return base + 0.009 + rank * 0.003
}
export function clash(a: Piece, b: Piece) {
  const y = a.sill ?? 0,
    v = b.sill ?? 0
  return (
    Math.abs(a.offset! - b.offset!) < (a.width + b.width) / 2 - 0.00001 &&
    Math.min(y + a.height, v + b.height) > Math.max(y, v) + 0.00001
  )
}
export function normalized(p: Project): Project {
  if (p.sky && !skySchema.safeParse(p.sky).success) throw Error('Revisa la configuración de luz y cámara.')
  if (
    p.shots &&
    (!z.array(shotSchema).max(32).safeParse(p.shots).success ||
      p.shots.some((o) => Math.hypot(o.x - o.tx, o.y - o.ty, o.z - o.tz) < 0.05))
  )
    throw Error('Revisa la cámara y su objetivo. Máximo 32 cámaras.')
  if (p.prices && !prices.safeParse(p.prices).success) throw Error('Revisa las cantidades y precios.')
  const byId = new Map(p.pieces.map((a) => [a.id, a]))
  if (
    byId.size !== p.pieces.length ||
    p.pieces.filter((o) => !(p.patio && (o.glazing || (o.patioWall && !o.patioWall.adopted)))).length > 500 ||
    p.pieces.length > 1024
  )
    throw Error('Identificadores repetidos o más de 500 piezas.')
  if (p.pieces.filter((a) => a.kind === 'fixture' && a.light?.on).length > 10)
    throw Error('Máximo 10 luminarias activas. Apaga otra para continuar.')
  const floorsOf = new Set(levelsOf(p).map((l) => l.id))
  if (floorsOf.size !== levelsOf(p).length) throw Error('Plantas repetidas.')
  const GROUND_OF = levelsOf(p)[0].id
  for (const a of p.pieces) if (a.level && (!p.levels || !floorsOf.has(a.level))) throw Error('Planta desconocida.')
  const walls = p.pieces.filter((a) => a.kind === 'wall')
  for (const [i, a] of walls.entries()) {
    if (a.width < 0.05 || a.depth < 0.02 || a.height < 0.05) throw Error('Revisa las dimensiones del muro.')
    for (const b of walls.slice(i + 1)) {
      if ((a.level ?? GROUND_OF) !== (b.level ?? GROUND_OF)) continue
      if (Math.abs(Math.sin(b.rotation - a.rotation)) > 0.00001) continue
      const [dx, dz] = sub(center(b), center(a))
      if (
        Math.abs(dx * Math.sin(a.rotation) + dz * Math.cos(a.rotation)) < (a.depth + b.depth) / 2 - 0.0001 &&
        Math.abs(dx * Math.cos(a.rotation) - dz * Math.sin(a.rotation)) < (a.width + b.width) / 2 - 0.0001
      )
        throw Error('Ya hay un muro en ese tramo.')
    }
  }
  const validateFinish = (f: Finish) => {
    if (!base(f.key) && p.resources[f.key]?.type !== 'image') throw Error('Falta la textura seleccionada.')
  }
  if (Object.values(p.resources).reduce((n, r) => n + r.bytes, 0) > 32 * 1024 * 1024)
    throw Error('Máximo 32 MB de recursos por proyecto.')
  if (p.underlay && p.resources[p.underlay.key]?.type !== 'image')
    throw Error('Falta la imagen del plano de referencia.')
  Object.values(p.floors).forEach(validateFinish)
  Object.values(p.palette).forEach(validateFinish)
  const pieces = p.pieces.map((a) => {
    validateLand(a)
    if (
      ![a.x, a.z, a.height, a.width, a.depth, a.rotation].every(Number.isFinite) ||
      Math.min(a.width, a.depth, a.height) < 0.001 ||
      Math.max(a.width, a.depth, a.height) > 200 ||
      Math.max(Math.abs(a.x), Math.abs(a.z)) > 1000
    )
      throw Error('Revisa las medidas. El máximo por pieza es de 200 m.')
    if (a.kind === 'asset' && !a.asset && !a.model && !a.furniture) throw Error('Modelo inválido.')
    if (
      a.model &&
      (a.kind !== 'asset' || a.asset || !defaultAsset(p.resources, a.model) || p.resources[a.model]?.type === 'image')
    )
      throw Error('Modelo desconocido.')
    if (a.originalVariant !== undefined && (!a.model || recipe(a.originalVariant)?.base.id !== a.model))
      throw Error('La configuración no corresponde al modelo.')
    if (a.kind === 'asset' && ((a.sill ?? 0) < 0 || (a.sill ?? 0) > 200))
      throw Error('La elevación debe estar entre 0 y 200 m.')
    if (a.kind !== 'asset' && (a.group || a.locked || a.hidden)) throw Error('Selección incompatible.')
    if ((a.ceiling && a.kind !== 'ceiling') || (a.screen && a.kind !== 'slats') || (a.stair && a.kind !== 'stair') ||
      (a.furniture && (a.kind !== 'asset' || a.model || a.asset)))
      throw Error('Acabado incompatible.')
    Object.values(a.finishes || {}).forEach(validateFinish)
    if (
      a.kind === 'bed' &&
      (!a.garden || a.width < 0.15 || a.depth < 0.08 || a.width > 10 || a.depth > 10 || a.height > 1)
    )
      throw Error('La franja requiere de 15 cm a 10 m de largo, de 8 cm a 10 m de fondo y hasta 1 m de espesor.')
    if (a.kind === 'asset' && Math.max(a.width, a.height, a.depth) > 12)
      throw Error('El máximo para este objeto es de 12 m.')
    if (['beam', 'floor', 'ceiling', 'slats'].includes(a.kind) && ((a.sill ?? 0) < 0 || (a.sill ?? 0) > 200))
      throw Error('La elevación debe estar entre 0 y 200 m.')
    if (!['door', 'window', 'opening'].includes(a.kind)) {
      if (a.host) throw Error('Asociación inválida.')
      return a
    }
    const w = byId.get(a.host || ''),
      s = a.offset ?? -1
    if (
      !w ||
      w.kind !== 'wall' ||
      s < a.width / 2 - 0.00001 ||
      s + a.width / 2 > w.width + 0.00001 ||
      (a.sill ?? 0) < 0 ||
      (a.sill ?? 0) + a.height > w.height + 0.00001
    )
      throw Error('El hueco debe caber en el muro. Revisa ancho, altura y posición.')
    if (p.pieces.some((b) => b !== a && a.host === b.host && clash(a, b))) throw Error('Hay otro hueco en ese tramo.')
    // El hueco siempre está en la planta de su muro.
    return { ...attached(a, w), level: w.level }
  })
  return { ...p, pieces }
}
export function change(p: Project, target: Piece) {
  const old = p.pieces.find((a) => a.id === target.id)!
  const pieces = p.pieces.map((a) => {
    if (a === old) return target
    if (old.kind !== 'wall' || a.kind !== 'wall') return a
    const next = ends(a).map((pt) => {
      const i = ends(old).findIndex((e) => dist(e, pt) < 0.001)
      return i < 0 ? pt : ends(target)[i]
    })
    return { ...a, ...line(next[0], next[1], a.height, a.depth), id: a.id, color: a.color, label: a.label }
  })
  return normalized({ ...p, pieces })
}
export function move(p: Project, a: Piece, point: V) {
  if (a.host) {
    const w = p.pieces.find((b) => b.id === a.host)!
    return attached({ ...a, offset: closestOnSegment(point, at(w, 0), at(w, w.width)).t * w.width }, w, true)
  }
  const placement=original(a.model)?.placement
  if(placement==='opening'){
    const opening=p.pieces.find(o=>o.kind==='opening'&&!o.hidden&&dist([o.x,o.z],point)<.45)
    if(opening)return {...a,x:opening.x,z:opening.z,rotation:opening.rotation,sill:opening.sill??0}
  }
  if (placement==='wall' || (a.kind === 'fixture' && a.light?.type === 'wall')) {
    let nearest = 0.45,
      result: Piece | undefined
    for (const w of p.pieces) {
      if (w.kind !== 'wall' || w.hidden || w.width < a.width) continue
      const edge=placement==='wall'?a.width/2:0
      const q = closestOnSegment(point, at(w, edge), at(w, w.width-edge)).point
      const distance = dist(point, q)
      if (distance >= nearest) continue
      nearest = distance
      const nx = Math.sin(w.rotation),
        nz = Math.cos(w.rotation)
      const sign = (w.x - point[0]) * nx + (w.z - point[1]) * nz >= 0 ? 1 : -1
      const offset = sign * ((w.depth + a.depth) / 2 + 0.01)
      result = {
        ...a,
        x: q[0] - nx * offset,
        z: q[1] - nz * offset,
        rotation: w.rotation + (sign < 0 ? Math.PI : 0),
        sill: Math.max(0, Math.min(a.sill ?? 1.32, w.height - a.height - 0.07)),
      }
    }
    if (result) return result
  }
  return { ...a, x: point[0], z: a.kind === 'lamp' && p.patio ? 5.55 : point[1] }
}
export function blank(name = 'Proyecto sin título'): Project {
  return {
    schemaVersion: 3,
    resources: {},
    floors: {},
    palette: {},
    id: uid(),
    updated: Date.now(),
    name,
    pieces: [],
    names: {},
    night: false,
  }
}
export function sample() {
  const pieces = rectangle([0, 0], [6, 4])
  pieces.push(aperture(pieces[0], 'door', [1, 0]), aperture(pieces[2], 'window', [3, 4]))
  return { ...blank('Estudio'), pieces }
}
export function patioProject(data?: unknown): Project {
  const s = readSettings(data),
    g = s.geometry,
    k = data ? s.mainProposal : 'A'
  const items: Item[] = mainLandscape(getLayout(k, g, 0, 0), k, g.doorX)
  items.push({
    kind: 'bed',
    label: 'Chispa pintada de blanco',
    id: 'strip',
    x: 3.95,
    z: 5.36,
    width: 7.5,
    depth: 0.468,
    border: s.border,
    garden: { width: 7.5, depth: 0.468, thickness: 0.033, stone: 'painted' },
  })
  if (s.solar)
    for (const n of [1, 2])
      items.push({
        kind: 'lamp',
        label: 'Aplique solar ' + n,
        id: 'solar-' + n,
        x: n === 1 ? 1.48 : 6.42,
        z: 5.55,
        width: 0.17,
        depth: 0.11,
      })
  const pieces = items
    .filter((i) => s.table || i.kind !== 'table')
    .map((i) => {
      const m = s.moves['principal-' + k + '/' + i.id]
      const scale = i.kind === 'turf' || i.kind === 'bed' ? 1 : (m?.scale ?? 1)
      const a = { ...i, ...m, scale }
      return {
        ...a,
        label: i.label || i.kind,
        rotation: a.rotation || 0,
        width: (a.garden?.width ?? i.width) * scale,
        depth: (a.garden?.depth ?? i.depth) * scale,
        height:
          a.garden?.thickness ?? (i.kind === 'table' ? 0.75 : i.kind === 'pot' ? 1 : i.kind === 'lamp' ? 0.23 : 0.023),
        color: i.kind === 'turf' ? '#72954e' : '#e6e1d5',
      }
    })
  return editableFixtures(editablePatio({
    ...blank('Patio residencial'),
    pieces,
    night: s.night,
    patio: { geometry: g, budget: s.budget, paintedPots: true, finish: 'Grafito', cloth: 'Lino crudo' },
  }))
}
export const patio = patioConfig.patio
const schema = z.object({
  schemaVersion: z.literal(3),
  resources: z.record(fileId, media),
  floors: z.record(z.string().regex(/^r-[a-zA-Z0-9-]+$/), finish),
  palette: z.record(z.string().min(1).max(48), finish),
  id,
  name: z.string().min(1).max(100),
  updated: z.number(),
  night: z.boolean(),
  pieces: z.array(shape).max(1024),
  names: z.record(z.string(), z.string().max(100)),
  sky: skySchema.optional(),
  shots: z.array(shotSchema).max(32).optional(),
  prices: prices.optional(),
  underlay: underlaySchema.optional(),
  levels: z.array(levelSchema).min(2).max(12).optional(),
  patio: z
    .object({
      wallVersion: z.literal(1).optional(),
      fixtureVersion: z.literal(1).optional(),
      skippedOpenings: z.number().optional(),
      geometry: z.unknown(),
      budget: z.unknown(),
      finish: z.string(),
      cloth: z.string(),
      paintedPots: z.boolean(),
    })
    .optional(),
})
export function decode(value: unknown): Project {
  if (
    value &&
    typeof value === 'object' &&
    'schemaVersion' in value &&
    value.schemaVersion === 1 &&
    'geometry' in value
  )
    return patioProject(value)
  const result = schema.safeParse(migrateV2(value))
  if (!result.success) throw Error('Archivo incompatible. Abre un JSON de Trazo o Patio en estudio.')
  const { patio, ...rest } = result.data
  return editableFixtures(editablePatio(
    normalized({
      ...rest,
      patio: patio && { ...patio, geometry: readSettings(patio).geometry, budget: parseBudgetState(patio.budget) },
    }),
  ))
}

export function migrateV2(value: unknown) {
  return value && typeof value === 'object' && 'schemaVersion' in value && value.schemaVersion === 2
    ? { ...value, schemaVersion: 3, resources: {}, floors: {}, palette: {} }
    : value
}
