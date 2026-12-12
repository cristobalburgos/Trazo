import { it, expect } from 'vitest'
import { Raycaster, Vector3 } from 'three'
import { blank, sample, patioProject, change, decode, rooms, normalized, floorTop } from './model'
import { insert } from './actions'
import { architecture } from './Viewport'
import { createHistoryManager } from './vendor/historyManager'
it('migración 1 a 2 conserva cotas, desplazamientos, inventario y pasillos', () => {
  const p = decode({
    schemaVersion: 1,
    geometry: { doorX: 5.21 },
    mainProposal: 'B',
    moves: { 'principal-B/table': { x: 4, z: 2 } },
  })
  expect(p.patio?.geometry.doorX).toBe(5.21)
  expect(p.pieces.find((a) => a.kind === 'table')?.x).toBe(4)
  expect(p.pieces.filter((a) => a.kind === 'turf').reduce((sum, a) => sum + a.width * a.depth, 0)).toBeCloseTo(
    10.339,
    5,
  )
  expect(p.pieces.some((a) => a.kind === 'paver')).toBe(false)
  expect(decode(JSON.parse(JSON.stringify(p))).pieces).toEqual(p.pieces)
  expect(
    decode(JSON.parse(JSON.stringify(patioProject()))).pieces.filter(
      (a) => !a.patioWall && !a.host && !a.id.startsWith('patio-'),
    ).length,
  ).toBe(13)
})
it('detecta dos recintos a ejes y el suelo sigue la pared', () => {
  const p = insert(sample(), 'wall', [2, 0], [2, 4])
  expect(
    rooms(p)
      .map((r) => r.area)
      .sort((a, b) => a - b),
  ).toEqual([8, 16])
  const s = sample(),
    q = change(s, { ...s.pieces[1], x: 7 })
  expect(rooms(q)[0].area).toBeCloseTo(28)
  expect(q.pieces[0].width).toBe(7)
  expect(architecture(q).getObjectByName('piece/' + rooms(q)[0].id)).toBeTruthy()
})
it('rechaza huecos fuera del muro, solapados o duplicados', () => {
  const p = sample()
  expect(() => insert(p, 'door', [1.5, 0], [0, 0])).toThrow()
  expect(() => change(p, { ...p.pieces[0], height: 1 })).toThrow()
  expect(() => insert(p, 'wall', [1, 0], [3, 0])).toThrow()
  expect(() => decode({ ...p, schemaVersion: 200 })).toThrow()
})
it('corta la malla y conserva el dintel', () => {
  const p = insert(sample(), 'opening', [4, 0], [0, 0])
  const model = architecture(p)
  model.updateMatrixWorld(true)
  const wall = model.getObjectByName('piece/' + p.pieces[0].id)!
  const hits = (x: number, h: number) =>
    new Raycaster(new Vector3(x, h, 2), new Vector3(0, 0, -1)).intersectObject(wall, true)
  expect(hits(4, 1)).toHaveLength(0)
  expect(hits(4, 2.4).length).toBeGreaterThan(0)
  expect(hits(1, 1)).toHaveLength(0)
  expect(hits(2, 1).length).toBeGreaterThan(0)
})
it('la ventana gira con la pared y conserva la medida desde su origen', () => {
  const s = sample(),
    p = change(s, { ...s.pieces[2], rotation: Math.PI / 2 })
  expect(p.pieces[5].rotation).toBe(Math.PI / 2)
  expect(p.pieces[5].offset).toBeCloseTo(3)
})
it('el historial restaura el documento completo e invalida ramas abandonadas', () => {
  const h = createHistoryManager(),
    p = blank(),
    q = insert(p, 'floor', [0, 0], [3, 4])
  h.record(h.snapshot(p), q)
  expect(h.undo(q)).toEqual(p)
  expect(h.redo(p)).toEqual(q)
  h.undo(q)
  h.record(h.snapshot(p), sample())
  expect(h.canRedo).toBe(false)
})
it('convierte vanos de las dos plantas, los vincula y recorta su muro en 3D', () => {
  const p = patioProject()
  const wall = p.pieces.find((o) => o.id === 'patio-fachada')!
  // 8 muros del patio más el muro de la lavandería, que ahora es una pieza editable.
  expect(p.pieces.filter((o) => o.kind === 'wall')).toHaveLength(9)
  expect(p.pieces.filter((o) => o.host === wall.id)).toHaveLength(4)
  const scene = architecture(p)
  scene.updateMatrixWorld(true)
  const solid = scene.getObjectByName('piece/' + wall.id)!
  const hits = (y: number) =>
    new Raycaster(new Vector3(5.5, y, -1), new Vector3(0, 0, 1)).intersectObject(solid, true)
  expect(hits(1)).toHaveLength(0)
  expect(hits(2.85).length).toBeGreaterThan(0)
  expect(hits(4)).toHaveLength(0)
  const moved = change(p, { ...wall, x: wall.x + 0.55, depth: 0.22 })
  const door = moved.pieces.find((o) => o.glazing === 'slider')!
  expect(door.x).toBeCloseTo(6.05)
  expect(door.depth).toBe(0.22)
  expect(() => change(moved, { ...moved.pieces.find((o) => o.glazing === 'bars')!, sill: 1 })).toThrow(
    /otro hueco/,
  )
})
it('respeta el muro invertido del usuario y completa solamente el tramo faltante en v2 y v3', () => {
  const p = patioProject()
  const legacy = {
    ...p,
    patio: { ...p.patio!, wallVersion: undefined },
    pieces: p.pieces.filter((o) => !o.patioWall && !o.glazing),
  }
  const added = insert(legacy, 'wall', [0, 5.71], [0, 0], 2.61, 0.15)
  const doc = insert(added, 'window', [0, 2.25], [0, 2.25])
  const wall = added.pieces.at(-1)!
  for (const version of [2, 3]) {
    const restored = decode({ ...doc, schemaVersion: version })
    expect(restored.pieces.find((o) => o.id === wall.id)).toMatchObject({ ...wall, patioWall: { adopted: true } })
    expect(restored.pieces.find((o) => o.host === wall.id)).toEqual(doc.pieces.at(-1))
    expect(restored.pieces.find((o) => o.id === 'patio-izquierdo')?.width).toBe(5.25)
    expect(restored.pieces.find((o) => o.id === 'patio-escalon')).toBeUndefined()
    const edited = change(restored, { ...restored.pieces.find((o) => o.id === wall.id)!, height: 2.9 })
    const deleted = { ...edited, pieces: edited.pieces.filter((o) => o.id !== 'patio-fondo') }
    expect(decode(JSON.parse(JSON.stringify(deleted)))).toEqual(deleted)
  }
})
it('inserta una ventana en el muro bajo y conserva los cambios al importar', () => {
  const p = insert(patioProject(), 'window', [4, 5.79], [4, 5.79])
  expect(p.pieces.at(-1)?.host).toBe('patio-fondo')
  expect(decode(JSON.parse(JSON.stringify(p)))).toEqual(p)
})
it('los pisos superpuestos respetan la elevación y el último queda encima sin coincidir', () => {
  let p = insert(blank(), 'floor', [0, 0], [3, 3])
  p = insert(p, 'floor', [1, 1], [4, 4])
  p = insert(p, 'floor', [10, 10], [12, 12])
  const [a, b, far] = p.pieces
  expect(floorTop(p, b)).toBeGreaterThan(floorTop(p, a))
  expect(floorTop(p, far)).toBeCloseTo(floorTop(p, a))
  const q = change(p, { ...a, sill: 0.45 })
  expect(floorTop(q, q.pieces[0])).toBeCloseTo(0.459)
  expect(floorTop(q, q.pieces[1])).toBeCloseTo(0.009)
  expect(() => change(p, { ...a, sill: -1 })).toThrow(/elevación/)
})
it('convierte la lavandería y los equipos fijos del patio en piezas editables', () => {
  const p = patioProject()
  expect(p.patio?.fixtureVersion).toBe(1)
  const labels = p.pieces.filter((o) => o.id.startsWith('patio-') && o.kind === 'asset').map((o) => o.label)
  expect(labels).toEqual(
    expect.arrayContaining([
      'Losa de lavandería',
      'Techo de lavandería',
      'Poste de lavandería',
      'Mueble de lavandería',
      'Lavadero de cemento',
      'Registro sanitario',
      'Aire acondicionado',
      'Aplique de fachada',
    ]),
  )
  const sink = p.pieces.find((o) => o.label === 'Lavadero de cemento')!
  expect(sink.locked).toBeFalsy()
  // Se pueden mover y borrar como cualquier otra pieza.
  const moved = change(p, { ...sink, x: sink.x + 0.3 })
  expect(moved.pieces.find((o) => o.id === sink.id)!.x).toBeCloseTo(sink.x + 0.3)
  const gone = normalized({ ...p, pieces: p.pieces.filter((o) => o.id !== sink.id) })
  expect(gone.pieces.some((o) => o.id === sink.id)).toBe(false)
  // Al volver a abrir el archivo no se duplican ni reaparecen las piezas borradas.
  const again = decode(JSON.parse(JSON.stringify(gone)))
  expect(again.pieces.filter((o) => o.label === 'Lavadero de cemento')).toHaveLength(0)
  expect(again.pieces.filter((o) => o.label === 'Mueble de lavandería')).toHaveLength(1)
})
