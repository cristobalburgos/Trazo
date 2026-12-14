import data from './manifest.json'
import type { Piece, Project, Tool, V } from '../model'

export type Original = (typeof data.records)[number]
export type Dims = Pick<Piece, 'width' | 'depth' | 'height'>
export type Choice = Dims & { base: Original; profile: number; finish: number; id: string }
export const designs = data.records
const registry = new Map(designs.map((b) => [b.id, b]))
export const original = (id?: string) => (id ? registry.get(id) : undefined)
export const palette = (b: Original) => data.palettes[b.family as keyof typeof data.palettes]
const code = (n: number) => String(n + 1).padStart(2, '0')
export function choice(base: Original, profile = 1, finish = 0, custom?: Dims): Choice {
  const { width, depth, height } = custom ?? base.profiles[profile]
  return { base, profile, finish, width, depth, height, id: base.id + '-p' + code(profile) + '-f' + code(finish) }
}
export function recipe(key: string) {
  const m = /^([a-z0-9_-]+)-p(\d\d)-f(\d\d)$/.exec(key)
  if (!m) return
  const b = original(m[1]),
    p = +m[2] - 1,
    f = +m[3] - 1
  if (b?.profiles[p] && palette(b)[f]) return choice(b, p, f)
}
export function selectionFor(a: Piece) {
  const b = original(a.model)
  if (!b) return
  const v = recipe(a.originalVariant || '')
  return choice(b, v?.profile, v?.finish, a)
}
export const dimensions = ({ width, height, depth }: Dims) => ({ width, height, depth })
export const sameSize = (a: Dims, b: Dims) => a.width === b.width && a.depth === b.depth && a.height === b.height
export const customSize = (v: Choice) => !sameSize(v, v.base.profiles[v.profile])
export const configuredKey = (v: Choice) => v.id + (customSize(v) ? '~' + [v.width, v.depth, v.height].join(',') : '')
export const toolFor = (v: Choice): Tool => `model:${configuredKey(v)}`
export function fromKey(key: string) {
  const [id, custom, ...extra] = key.split('~')
  const b = original(id)
  const v = b ? choice(b) : recipe(id)
  if (!v || extra.length) return
  if (custom === undefined) return v
  const values = custom.split(',').map(Number)
  if (values.length !== 3 || !values.every((n) => Number.isFinite(n) && n >= 0.001 && n <= 200)) return
  const [width, depth, height] = values
  return { ...v, width, depth, height }
}
export const mounting: Record<string, string> = {
  floor: 'Suelo',
  surface: 'Superficie',
  wall: 'Pared',
  opening: 'Vano existente',
  ceiling: 'Techo',
}
function covers(a: Piece, [x, z]: V) {
  const dx = x - a.x,
    dz = z - a.z,
    c = Math.cos(a.rotation),
    s = Math.sin(a.rotation)
  return Math.abs(dx * c - dz * s) <= a.width / 2 && Math.abs(dx * s + dz * c) <= a.depth / 2
}
export function mountingHeight(p: Project, v: Choice, point: V) {
  const type = v.base.placement
  if (type === 'ceiling') {
    const ceiling = p.pieces.find((a) => a.kind === 'ceiling' && !a.hidden && covers(a, point))
    return Math.max(0, (ceiling?.sill ?? 2.7) - v.height)
  }
  if (type === 'wall') return Math.max(0.1, (v.base.id === 'aplique-duo' ? 1.8 : 1.5) - v.height / 2)
  if (type === 'surface')
    return Math.max(
      0,
      ...p.pieces
        .filter((a) => !a.hidden && ['asset', 'table'].includes(a.kind) && covers(a, point))
        .map((a) => (a.sill ?? 0) + a.height),
    )
  return 0
}
export function updateOriginal(a: Piece, v: Choice) {
  const next = { ...a, ...dimensions(v), originalVariant: v.id }
  if (v.base.placement === 'ceiling') next.sill = Math.max(0, (a.sill ?? 0) + a.height - v.height)
  // Un cambio de acabado conserva los ajustes manuales en los demás componentes.
  if (selectionFor(a)?.finish !== v.finish && a.finishes) {
    const parts = { ...a.finishes }
    v.base.slots.forEach((slot, i) => {
      if (v.base.targets.includes(slot)) delete parts['part' + i]
      else if (parts.all) parts['part' + i] ??= parts.all
    })
    delete parts.all
    next.finishes = parts
  }
  return next
}
