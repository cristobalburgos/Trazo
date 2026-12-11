import { it, expect } from 'vitest'
import { Raycaster, Vector3 } from 'three'
import { blank, sample, patioProject, change, decode, rooms, normalized } from './model'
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
  expect(decode(JSON.parse(JSON.stringify(patioProject()))).pieces.length).toBe(13)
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
