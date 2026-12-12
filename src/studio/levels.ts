import { z } from 'zod'
import type { Piece, Project } from './model'

// Plantas del edificio (1F, 2F…), de abajo hacia arriba. La primera es la planta baja y es la que tienen
// las piezas sin campo `level`. Altura = de piso a piso; forjado = espesor de la losa bajo la planta.
export const levelSchema = z.object({
  id: z.string().regex(/^l-[a-zA-Z0-9-]{1,40}$/),
  name: z.string().min(1).max(40),
  height: z.number().min(2).max(12),
  slab: z.number().min(0.05).max(1),
})
export type Level = z.infer<typeof levelSchema>
export const GROUND = 'l-0'
export const ground = (): Level => ({ id: GROUND, name: 'Planta baja', height: 2.82, slab: 0.12 })
export type Storey = Level & { elevation: number; index: number }

export function levelsOf(p: Pick<Project, 'levels'>): Storey[] {
  const list = p.levels?.length ? p.levels : [ground()]
  let elevation = 0
  return list.map((l, index) => {
    const s = { ...l, elevation, index }
    elevation += l.height
    return s
  })
}
export const levelId = (p: Pick<Project, 'levels'>, a: Pick<Piece, 'level'>) => a.level ?? levelsOf(p)[0].id
export const storey = (p: Pick<Project, 'levels'>, id?: string) => {
  const all = levelsOf(p)
  return all.find((l) => l.id === id) ?? all[0]
}
export const elevationOf = (p: Pick<Project, 'levels'>, a: Pick<Piece, 'level'>) => storey(p, levelId(p, a)).elevation
export const multi = (p: Pick<Project, 'levels'>) => (p.levels?.length ?? 0) > 1

// Proyecto con solo las piezas de una planta. Las plantas altas no llevan el patio de referencia.
export function onLevel(p: Project, id: string): Project {
  if (!multi(p)) return p
  const first = levelsOf(p)[0].id
  const pieces = p.pieces.filter((a) => (a.level ?? first) === id)
  return id === first ? { ...p, pieces } : { ...p, pieces, patio: undefined }
}
export const scoped = (p: Project, a: Pick<Piece, 'level'>) => onLevel(p, levelId(p, a))

// Altura habitual de los muros nuevos en una planta: hasta la losa de la planta de arriba.
export function wallHeight(p: Project, id: string) {
  const all = levelsOf(p),
    i = all.findIndex((l) => l.id === id),
    l = all[Math.max(0, i)]
  const above = all[i + 1]
  return Math.round((l.height - (above?.slab ?? 0.12)) * 100) / 100
}

// Nueva planta encima de la más alta; la planta baja se ajusta a los muros que ya tiene.
export function addLevel(p: Project): { next: Project; id: string } {
  const all = p.levels?.length ? p.levels : [ground()]
  const list = [...all]
  if (!p.levels?.length) {
    const top = Math.max(0, ...p.pieces.filter((a) => a.kind === 'wall' && !a.level).map((a) => a.height))
    if (top) list[0] = { ...list[0], height: Math.min(12, Math.max(2, Math.round((top + 0.12) * 100) / 100)) }
  }
  let n = list.length
  while (list.some((l) => l.id === 'l-' + n)) n++
  const id = 'l-' + n
  list.push({ id, name: 'Planta ' + (list.length + 1), height: 2.82, slab: 0.12 })
  return { next: { ...p, levels: list }, id }
}
export function changeLevel(p: Project, id: string, patch: Partial<Omit<Level, 'id'>>): Project {
  const list = (p.levels?.length ? p.levels : [ground()]).map((l) => (l.id === id ? { ...l, ...patch } : l))
  return { ...p, levels: list }
}
// Quita una planta alta con sus piezas (Ctrl+Z la recupera).
export function removeLevel(p: Project, id: string): Project {
  const all = levelsOf(p)
  if (all[0].id === id) throw Error('La planta baja no se puede eliminar.')
  const levels = all.filter((l) => l.id !== id).map(({ id, name, height, slab }) => ({ id, name, height, slab }))
  return {
    ...p,
    levels: levels.length > 1 ? levels : undefined,
    pieces: p.pieces.filter((a) => a.level !== id).map((a) => (levels.length > 1 ? a : { ...a, level: undefined })),
  }
}
// Copia los muros de la planta de abajo a una planta vacía, con la altura de esta planta.
export function copyWallsFromBelow(p: Project, id: string, make: () => string): Project {
  const all = levelsOf(p),
    i = all.findIndex((l) => l.id === id)
  if (i < 1) return p
  const below = all[i - 1].id,
    h = wallHeight(p, id)
  const walls = p.pieces.filter((a) => a.kind === 'wall' && levelId(p, a) === below)
  if (!walls.length) throw Error('La planta de abajo no tiene muros.')
  return {
    ...p,
    pieces: [
      ...p.pieces,
      ...walls.map((w) => ({ ...w, id: make(), level: id, height: h, finishes: w.finishes, locked: undefined })),
    ],
  }
}
// Las piezas nuevas (sin planta) van a la planta activa.
export function placeOn(prev: Project, next: Project, id: string): Project {
  if (!multi(next) || id === levelsOf(next)[0].id) return next
  const known = new Set(prev.pieces.map((a) => a.id))
  const host = (a: Piece) => next.pieces.find((w) => w.id === a.host)
  return {
    ...next,
    pieces: next.pieces.map((a) =>
      known.has(a.id) || a.level ? a : { ...a, level: a.host ? (host(a)?.level ?? id) : id },
    ),
  }
}
// Junta el resultado de editar una planta (proyecto filtrado con onLevel) con el resto del edificio.
export function mergeLevel(p: Project, id: string, view: Project, next: Project): Project {
  if (!multi(p)) return next
  const first = levelsOf(p)[0].id
  const mine = new Set(view.pieces.map((a) => a.id))
  const others = p.pieces.filter((a) => !mine.has(a.id) && (a.level ?? first) !== id)
  const placed = placeOn(view, next, id)
  return { ...placed, patio: p.patio, pieces: [...others, ...placed.pieces] }
}
