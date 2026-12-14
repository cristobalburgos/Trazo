import { fromKey } from './originals/catalog'
import { z } from 'zod'
import { defaultAsset } from './finishes'
import {
  type Piece,
  type Project,
  type V,
  aperture,
  attached,
  at,
  change,
  line,
  normalized,
  piece,
  rectangle,
  rooms,
  round,
} from './model'
import { dist } from './vendor/geometry'
import { insert } from './actions'

// Fase 5 · comandos tipados.
// Un lote de comandos se valida con Zod, se aplica sobre una copia del documento y devuelve
// el proyecto resultante con un resumen de cambios. El estudio decide si lo confirma en el
// historial. Ningún comando toca IndexedDB ni el historial: esta es la frontera que usarán
// después un adaptador MCP o un asistente.

const coord = z.number().min(-1000).max(1000)
const point = z.tuple([coord, coord]).describe('Punto [x, z] en metros sobre el plano')
const metres = (min: number, max: number) => z.number().min(min).max(max)
const ref = z
  .string()
  .regex(/^[a-zA-Z0-9_-]{1,40}$/)
  .describe('Alias para referirse a la pieza creada desde comandos posteriores del mismo lote')
const target = z.string().min(1).max(400).describe('Id de una pieza existente o alias creado en el lote')

export const commandSchema = z.discriminatedUnion('op', [
  z
    .object({
      op: z.literal('addWall'),
      from: point,
      to: point,
      height: metres(0.05, 200).optional(),
      thickness: metres(0.02, 5).optional(),
      ref: ref.optional(),
    })
    .describe('Dibuja un muro recto entre dos puntos'),
  z
    .object({
      op: z.literal('addRoom'),
      from: point,
      to: point,
      height: metres(0.05, 200).optional(),
      thickness: metres(0.02, 5).optional(),
      name: z.string().min(1).max(100).optional(),
      ref: ref
        .optional()
        .describe('Los cuatro muros reciben ref-s (z menor), ref-e (x mayor), ref-n (z mayor) y ref-o (x menor)'),
    })
    .describe('Dibuja una habitación rectangular con cuatro muros entre dos esquinas opuestas'),
  z
    .object({
      op: z.literal('addOpening'),
      kind: z.enum(['door', 'window', 'opening']),
      wall: target,
      offset: metres(0, 200).optional().describe('Distancia del centro del hueco al inicio del muro'),
      width: metres(0.1, 20).optional(),
      height: metres(0.1, 20).optional(),
      sill: metres(0, 20).optional().describe('Altura del antepecho'),
      ref: ref.optional(),
    })
    .describe('Inserta una puerta, ventana o abertura en un muro'),
  z
    .object({
      op: z.literal('addModel'),
      model: z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/),
      at: point,
      rotation: z.number().min(-360).max(360).optional().describe('Giro en grados'),
      elevation: metres(0, 200).optional(),
      ref: ref.optional(),
    })
    .describe('Coloca un modelo del catálogo o de la biblioteca del proyecto'),
  z
    .object({
      op: z.literal('addCeiling'),
      from: point,
      to: point,
      height: metres(0.3, 200).optional().describe('Altura de la cara inferior del cielo. Por defecto 2,6 m'),
      style: z.enum(['tablillas', 'liso', 'reticula']).optional(),
      finish: z.enum(['pvc-caoba', 'pvc-roble', 'pvc-nogal', 'floor-light-oak', 'floor-walnut']).optional(),
      lights: z.number().int().min(0).max(24).optional().describe('Luces empotradas'),
      ref: ref.optional(),
    })
    .describe('Techo o cielo rectangular entre dos esquinas: deck en tablillas, panel continuo o pérgola'),
  z
    .object({
      op: z.literal('addSlats'),
      from: point,
      to: point,
      height: metres(0.1, 20).optional(),
      backing: z.boolean().optional().describe('true: panel acanalado con fondo; false: celosía calada'),
      ref: ref.optional(),
    })
    .describe('Celosía de listones verticales o panel acanalado entre dos puntos'),
  z
    .object({
      op: z.literal('movePiece'),
      id: target,
      to: point.optional(),
      offset: metres(0, 200).optional().describe('Solo huecos: nueva distancia sobre el muro'),
      rotation: z.number().min(-360).max(360).optional().describe('Giro absoluto en grados'),
    })
    .describe('Mueve o gira una pieza'),
  z
    .object({
      op: z.literal('resizePiece'),
      id: target,
      width: metres(0.001, 200).optional(),
      depth: metres(0.001, 200).optional(),
      height: metres(0.001, 200).optional(),
      sill: metres(0, 200).optional(),
    })
    .describe('Cambia las medidas de una pieza'),
  z
    .object({
      op: z.literal('rename'),
      id: target.describe('Id de pieza o de habitación (r-…)'),
      name: z.string().min(1).max(100),
    })
    .describe('Cambia el nombre de una pieza o una habitación'),
  z
    .object({
      op: z.literal('removePieces'),
      ids: z.array(target).min(1).max(500),
    })
    .describe('Elimina piezas. Los huecos de un muro eliminado también se quitan. Requiere confirmación'),
  z
    .object({
      op: z.literal('setLighting'),
      night: z.boolean().optional(),
      exposure: z.number().min(0.15).max(3).optional(),
      azimuth: z.number().min(-180).max(180).optional(),
      altitude: z.number().min(5).max(90).optional(),
    })
    .describe('Ajusta día o noche, exposición y posición del sol'),
])
export type Command = z.infer<typeof commandSchema>
export const batchSchema = z.object({
  commands: z.array(commandSchema).min(1).max(200),
})

export type Change = { id: string; label: string; kind: Piece['kind'] }
export type Plan = {
  project: Project
  added: Change[]
  changed: Change[]
  removed: Change[]
  notes: string[]
  destructive: boolean
}
export class CommandError extends Error {
  constructor(
    public index: number,
    message: string,
  ) {
    super(index < 0 ? message : `Comando ${index + 1}: ${message}`)
  }
}

const describe = (a: Piece): Change => ({ id: a.id, label: a.label, kind: a.kind })
const deg = (v: number) => (-v * Math.PI) / 180 || 0
const hosts = new Set(['door', 'window', 'opening'])

function readBatch(input: unknown): Command[] {
  let value = input
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value)
    } catch {
      throw new CommandError(-1, 'El texto no es JSON válido.')
    }
  }
  if (Array.isArray(value)) value = { commands: value }
  const parsed = batchSchema.safeParse(value)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    const [, index] = issue.path
    const where = typeof index === 'number' ? index : -1
    const field = issue.path.slice(2).join('.')
    throw new CommandError(where, field ? `revisa «${field}». ${issue.message}` : issue.message)
  }
  return parsed.data.commands
}

// Aplica un lote completo. Si un comando falla, no se aplica ninguno.
export function plan(source: Project, input: unknown): Plan {
  const commands = readBatch(input)
  const aliases = new Map<string, string>()
  const notes: string[] = []
  let p: Project = source
  const resolve = (i: number, key: string) => {
    const id = aliases.get(key) ?? key
    const found = p.pieces.find((a) => a.id === id)
    if (!found) throw new CommandError(i, `no existe la pieza «${key}».`)
    return found
  }
  const alias = (i: number, name: string | undefined, id: string) => {
    if (!name) return
    if (aliases.has(name)) throw new CommandError(i, `el alias «${name}» ya se usó en este lote.`)
    aliases.set(name, id)
  }
  const editable = (i: number, a: Piece) => {
    if (a.locked) throw new CommandError(i, `«${a.label}» está bloqueado.`)
    if (a.glazing || (a.patioWall && !a.patioWall.adopted))
      throw new CommandError(i, `«${a.label}» es parte de la referencia del patio.`)
  }
  const add = (i: number, next: Piece[]) => {
    for (const w of next.filter((o) => o.kind === 'wall')) {
      const [a, b] = [at(w, 0), at(w, w.width)]
      if (
        p.pieces.some(
          (o) =>
            o.kind === 'wall' &&
            ((dist(at(o, 0), a) < 0.001 && dist(at(o, o.width), b) < 0.001) ||
              (dist(at(o, 0), b) < 0.001 && dist(at(o, o.width), a) < 0.001)),
        )
      )
        throw new CommandError(i, 'ese tramo de muro ya existe.')
    }
    p = { ...p, pieces: [...p.pieces, ...next] }
  }

  commands.forEach((c, i) => {
    try {
      switch (c.op) {
        case 'addWall': {
          if (dist(c.from, c.to) < 0.05) throw new CommandError(i, 'el muro debe medir al menos 5 cm.')
          const w = line(c.from as V, c.to as V, c.height, c.thickness)
          add(i, [w])
          alias(i, c.ref, w.id)
          break
        }
        case 'addRoom': {
          if (Math.abs(c.from[0] - c.to[0]) < 0.3 || Math.abs(c.from[1] - c.to[1]) < 0.3)
            throw new CommandError(i, 'la habitación debe medir al menos 30 cm por lado.')
          const lo: V = [Math.min(c.from[0], c.to[0]), Math.min(c.from[1], c.to[1])]
          const hi: V = [Math.max(c.from[0], c.to[0]), Math.max(c.from[1], c.to[1])]
          const walls = rectangle(lo, hi, c.height, c.thickness)
          add(i, walls)
          if (c.ref) ['s', 'e', 'n', 'o'].forEach((k, n) => alias(i, `${c.ref}-${k}`, walls[n].id))
          if (c.name) {
            p = normalized(p)
            const key =
              'r-' +
              walls
                .map((w) => w.id)
                .sort()
                .join('-')
            const room = rooms(p).find((r) => r.id === key)
            if (room) p = { ...p, names: { ...p.names, [room.id]: c.name } }
            else notes.push(`No se pudo nombrar «${c.name}»: el recinto quedó dividido por otros muros.`)
          }
          break
        }
        case 'addOpening': {
          const w = resolve(i, c.wall)
          if (w.kind !== 'wall') throw new CommandError(i, `«${w.label}» no es un muro.`)
          let o = aperture(w, c.kind, at(w, c.offset ?? w.width / 2))
          o = {
            ...o,
            width: c.width ?? o.width,
            height: c.height ?? o.height,
            sill: c.sill ?? o.sill,
            offset: c.offset ?? o.offset,
          }
          if (c.offset === undefined) o = attached(o, w, true)
          p = { ...p, pieces: [...p.pieces, attached(o, w)] }
          alias(i, c.ref, o.id)
          break
        }
        case 'addModel': {
          if (fromKey(c.model)) {
            const item=insert(p, `model:${c.model}`, c.at as V,c.at as V).pieces.at(-1)!
            const o={...item,rotation:c.rotation===undefined?item.rotation:deg(c.rotation),sill:c.elevation??item.sill}
            p={...p,pieces:[...p.pieces,o]}
            alias(i,c.ref,o.id)
            break
          }
          const m = defaultAsset(p.resources, c.model)
          if (!m) throw new CommandError(i, `no se encontró el modelo «${c.model}».`)
          const o: Piece = {
            ...piece('asset', m.name, c.at[0], c.at[1], m.width, m.depth, m.height),
            model: c.model,
            rotation: deg(c.rotation ?? 0),
            sill: c.elevation ?? 0,
          }
          p = { ...p, pieces: [...p.pieces, o] }
          alias(i, c.ref, o.id)
          break
        }
        case 'addCeiling': {
          if (Math.abs(c.from[0] - c.to[0]) < 0.3 || Math.abs(c.from[1] - c.to[1]) < 0.3)
            throw new CommandError(i, 'el techo debe medir al menos 30 cm por lado.')
          const o = insert(p, 'ceiling', c.from as V, c.to as V).pieces.at(-1)!
          const next: Piece = {
            ...o,
            sill: c.height ?? o.sill,
            ceiling: { ...o.ceiling!, style: c.style ?? 'tablillas', lights: c.lights ?? o.ceiling!.lights },
            finishes: c.finish ? { all: { ...o.finishes!.all, key: c.finish } } : o.finishes,
          }
          p = { ...p, pieces: [...p.pieces, next] }
          alias(i, c.ref, next.id)
          break
        }
        case 'addSlats': {
          if (dist(c.from, c.to) < 0.1) throw new CommandError(i, 'la celosía debe medir al menos 10 cm.')
          const o = insert(p, c.backing ? 'panel' : 'slats', c.from as V, c.to as V).pieces.at(-1)!
          const next = { ...o, height: c.height ?? o.height }
          p = { ...p, pieces: [...p.pieces, next] }
          alias(i, c.ref, next.id)
          break
        }
        case 'movePiece': {
          const a = resolve(i, c.id)
          editable(i, a)
          if (a.host) {
            if (c.to || c.rotation !== undefined)
              throw new CommandError(i, 'un hueco solo se desplaza con «offset» sobre su muro.')
            if (c.offset === undefined) throw new CommandError(i, 'indica «offset».')
            p = change(p, { ...a, offset: c.offset })
            break
          }
          if (c.offset !== undefined) throw new CommandError(i, '«offset» solo se usa en huecos.')
          if (!c.to && c.rotation === undefined) throw new CommandError(i, 'indica «to» o «rotation».')
          p = change(p, {
            ...a,
            x: c.to ? round(c.to[0]) : a.x,
            z: c.to ? round(c.to[1]) : a.z,
            rotation: c.rotation === undefined ? a.rotation : deg(c.rotation),
          })
          break
        }
        case 'resizePiece': {
          const a = resolve(i, c.id)
          editable(i, a)
          if (c.width === undefined && c.depth === undefined && c.height === undefined && c.sill === undefined)
            throw new CommandError(i, 'indica al menos una medida.')
          if (a.host && c.depth !== undefined) throw new CommandError(i, 'el fondo del hueco lo marca el muro.')
          p = change(p, {
            ...a,
            width: c.width ?? a.width,
            depth: c.depth ?? a.depth,
            height: c.height ?? a.height,
            sill: c.sill ?? a.sill,
          })
          break
        }
        case 'rename': {
          if (c.id.startsWith('r-')) {
            p = normalized(p)
            if (!rooms(p).some((r) => r.id === c.id)) throw new CommandError(i, `no existe la habitación «${c.id}».`)
            p = { ...p, names: { ...p.names, [c.id]: c.name } }
            break
          }
          const a = resolve(i, c.id)
          p = { ...p, pieces: p.pieces.map((o) => (o.id === a.id ? { ...o, label: c.name } : o)) }
          break
        }
        case 'removePieces': {
          const ids = new Set(c.ids.map((k) => resolve(i, k).id))
          for (const id of ids) editable(i, p.pieces.find((a) => a.id === id)!)
          p = { ...p, pieces: p.pieces.filter((a) => !ids.has(a.id) && !(a.host && ids.has(a.host))) }
          break
        }
        case 'setLighting': {
          const { night, exposure, azimuth, altitude } = c
          const sky = Object.fromEntries(
            Object.entries({ exposure, azimuth, altitude }).filter(([, v]) => v !== undefined),
          )
          if (night !== undefined) p = { ...p, night }
          if (Object.keys(sky).length) p = { ...p, sky: { ...(p.sky ?? natural()), ...sky } }
          break
        }
      }
      p = normalized(p)
    } catch (e) {
      if (e instanceof CommandError) throw e
      throw new CommandError(i, (e as Error).message)
    }
  })
  return summarize(source, p, notes)
}

function summarize(before: Project, after: Project, notes: string[]): Plan {
  const old = new Map(before.pieces.map((a) => [a.id, a]))
  const now = new Map(after.pieces.map((a) => [a.id, a]))
  const added = after.pieces.filter((a) => !old.has(a.id)).map(describe)
  const removed = before.pieces.filter((a) => !now.has(a.id)).map(describe)
  const changed = after.pieces
    .filter((a) => old.has(a.id) && JSON.stringify(old.get(a.id)) !== JSON.stringify(a))
    .map(describe)
  for (const [key, name] of Object.entries(after.names))
    if (before.names[key] !== name) notes.push(`Habitación renombrada: ${name}.`)
  if (before.night !== after.night) notes.push(after.night ? 'Escena de noche.' : 'Escena de día.')
  if (JSON.stringify(before.sky) !== JSON.stringify(after.sky)) notes.push('Iluminación ajustada.')
  return { project: after, added, changed, removed, notes, destructive: removed.length > 0 }
}

// Valores iguales a views.natural, sin importar React ni Three en el núcleo de comandos.
function natural() {
  return {
    exposure: 1,
    ambient: 1,
    sun: 1,
    azimuth: -14,
    altitude: 44,
    kelvin: 5500,
    lamps: 1,
    hdr: true,
    shadows: true,
    tone: 'Filmic' as const,
    eye: 1.6,
    fov: 68,
  }
}

// Esquema JSON del lote, para un adaptador MCP o un asistente.
export function commandJsonSchema() {
  return z.toJSONSchema(batchSchema)
}

export const example = {
  commands: [
    { op: 'addRoom', from: [0, 0], to: [4, 3.5], name: 'Dormitorio', ref: 'dorm' },
    { op: 'addOpening', kind: 'door', wall: 'dorm-s', offset: 0.8 },
    { op: 'addOpening', kind: 'window', wall: 'dorm-n', width: 1.6 },
    { op: 'addModel', model: 'bedDouble', at: [2, 2.4] },
  ],
}
