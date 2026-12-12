import { it, expect } from 'vitest'
import { blank, sample, patioProject, rooms, decode } from './model'
import { plan, example, commandJsonSchema, CommandError } from './commands'

it('el ejemplo crea una habitación con nombre, puerta, ventana y cama sin tocar el original', () => {
  const p = blank()
  const r = plan(p, example)
  expect(p.pieces).toHaveLength(0)
  expect(r.added.map((a) => a.kind).sort()).toEqual(['asset', 'door', 'wall', 'wall', 'wall', 'wall', 'window'])
  expect(r.destructive).toBe(false)
  const room = rooms(r.project)[0]
  expect(room.area).toBeCloseTo(14)
  expect(room.label).toBe('Dormitorio')
  const door = r.project.pieces.find((a) => a.kind === 'door')!
  expect(door.offset).toBeCloseTo(0.8)
  expect(door.z).toBeCloseTo(0)
  expect(r.project.pieces.find((a) => a.kind === 'window')!.width).toBe(1.6)
  expect(decode(JSON.parse(JSON.stringify(r.project))).pieces).toEqual(r.project.pieces)
})

it('acepta texto JSON y listas sueltas, y ordena las esquinas de la habitación', () => {
  const r = plan(
    blank(),
    JSON.stringify([
      { op: 'addRoom', from: [5, 4], to: [1, 1], ref: 'a' },
      { op: 'addOpening', kind: 'window', wall: 'a-n' },
    ]),
  )
  const win = r.project.pieces.find((a) => a.kind === 'window')!
  expect(win.z).toBeCloseTo(4)
  expect(win.x).toBeCloseTo(3)
})

it('si un comando falla no se aplica ninguno y se indica cuál', () => {
  const p = sample()
  const run = () =>
    plan(p, [
      { op: 'addWall', from: [10, 0], to: [12, 0] },
      { op: 'addOpening', kind: 'door', wall: 'no-existe' },
    ])
  expect(run).toThrow(CommandError)
  expect(run).toThrow(/Comando 2/)
  expect(p.pieces).toHaveLength(sample().pieces.length)
  expect(() => plan(p, [{ op: 'addOpening', kind: 'door', wall: p.pieces[0].id, offset: 5.9 }])).toThrow(
    /Comando 1: El hueco debe caber/,
  )
  expect(() => plan(p, [{ op: 'addWall', from: [0, 0], to: [6, 0] }])).toThrow(/ya existe/)
  expect(() => plan(p, { commands: [{ op: 'volar' }] })).toThrow(/Comando 1/)
  expect(() => plan(p, '{')).toThrow(/JSON/)
})

it('eliminar un muro es destructivo y arrastra sus huecos', () => {
  const p = sample()
  const wall = p.pieces[0]
  const r = plan(p, [{ op: 'removePieces', ids: [wall.id] }])
  expect(r.destructive).toBe(true)
  expect(r.removed.map((a) => a.kind).sort()).toEqual(['door', 'wall'])
})

it('mueve, redimensiona y renombra con los mismos controles del editor', () => {
  const p = sample()
  const [front, right] = p.pieces
  const door = p.pieces.find((a) => a.kind === 'door')!
  const r = plan(p, [
    { op: 'movePiece', id: right.id, to: [7, 2] },
    { op: 'movePiece', id: door.id, offset: 3 },
    { op: 'resizePiece', id: door.id, width: 1.2 },
    { op: 'rename', id: rooms(p)[0].id, name: 'Taller' },
    { op: 'setLighting', night: true, exposure: 1.4 },
  ])
  expect(r.project.pieces.find((a) => a.id === front.id)!.width).toBeCloseTo(7)
  expect(rooms(r.project)[0].area).toBeCloseTo(28)
  expect(r.project.pieces.find((a) => a.id === door.id)!.offset).toBe(3)
  expect(r.project.night).toBe(true)
  expect(r.project.sky?.exposure).toBe(1.4)
  expect(r.notes.join(' ')).toMatch(/Taller/)
  expect(() => plan(p, [{ op: 'movePiece', id: door.id, to: [1, 1] }])).toThrow(/offset/)
})

it('respeta bloqueos y la referencia fija del patio', () => {
  const p = sample()
  p.pieces.push({ ...p.pieces[0], id: 'silla', kind: 'asset', model: 'chairDesk', locked: true, label: 'Silla' })
  expect(() => plan(p, [{ op: 'movePiece', id: 'silla', to: [1, 1] }])).toThrow(/bloqueado/)
  const patio = patioProject()
  const glass = patio.pieces.find((a) => a.glazing)
  if (glass) expect(() => plan(patio, [{ op: 'removePieces', ids: [glass.id] }])).toThrow(/referencia/)
})

it('publica un esquema JSON para adaptadores', () => {
  const s = JSON.stringify(commandJsonSchema())
  for (const op of [
    'addWall',
    'addRoom',
    'addOpening',
    'addModel',
    'movePiece',
    'resizePiece',
    'rename',
    'removePieces',
    'setLighting',
    'addCeiling',
    'addSlats',
  ])
    expect(s).toContain(op)
})

it('añade techos y celosías con comandos', () => {
  const r = plan(blank(), [
    { op: 'addRoom', from: [0, 0], to: [5, 4] },
    { op: 'addCeiling', from: [0, 0], to: [5, 4], height: 2.5, style: 'reticula', finish: 'pvc-roble', lights: 6, ref: 'cielo' },
    { op: 'addSlats', from: [1, 0.3], to: [3, 0.3], backing: true },
    { op: 'resizePiece', id: 'cielo', sill: 2.4 },
  ])
  const c = r.project.pieces.find((a) => a.kind === 'ceiling')!
  expect(c.sill).toBe(2.4)
  expect(c.ceiling).toMatchObject({ style: 'reticula', lights: 6 })
  expect(c.finishes?.all.key).toBe('pvc-roble')
  expect(r.project.pieces.find((a) => a.kind === 'slats')?.screen?.backing).toBe(true)
  expect(() => plan(blank(), [{ op: 'addCeiling', from: [0, 0], to: [0.1, 3] }])).toThrow(/30 cm/)
})
