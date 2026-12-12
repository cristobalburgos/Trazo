import { it, expect } from 'vitest'
import { Box3 } from 'three'
import { architecture } from './Viewport'
import { blank, change, decode, normalized, piece, patioProject } from './model'
import { ground, outdoor, makeZone, baseY } from './land'
import { layers, peak } from './layers'
const turf = outdoor('zona:turf', [0, 0], [2.3, 2.6])
const gravel = outdoor('zona:gravel', [0, 0], [2.3, 2.6])
it('resuelve dos capas de la misma huella y conserva las alturas en el JSON y la geometría', () => {
  const p = normalized({ ...blank(), pieces: [gravel, turf] })
  const stack = layers(p, turf)
  expect(stack.rows[0].state).toBe('Se cruzan')
  expect(stack.lift).toBe(0.04)
  const a = { ...turf, sill: stack.lift }
  const saved = decode(JSON.parse(JSON.stringify(change(p, a))))
  expect(layers(saved, a).rows[1].state).toBe('Debajo')
  expect(layers(saved, gravel).rows[0].state).toBe('Encima')
  expect(ground(saved, [1, 1])).toBeCloseTo(0.063)
  const mesh = architecture(saved).getObjectByName('piece/' + a.id)!
  const box = new Box3().setFromObject(mesh)
  expect(box.max.y).toBeCloseTo(0.063)
  expect(box.min.y).toBeCloseTo(0.04)
  expect(mesh.children).toHaveLength(1)
})
it('separa contornos cóncavos, bordes compartidos y contactos sin área', () => {
  const l = makeZone('soil', [
    [0, 0],
    [3, 0],
    [3, 1],
    [1, 1],
    [1, 3],
    [0, 3],
  ])
  const b = outdoor('zona:turf', [1, 1], [3, 3])
  const p = { ...blank(), pieces: [l, b] }
  expect(layers(p, b).rows).toHaveLength(1)
  expect(layers(p, { ...b, rotation: 0.45 }).lift).toBe(0.06)
})
it('apoya sobre la parte común de la pendiente aun con giro y solape parcial', () => {
  const a = outdoor('zona:gravel', [0, 0], [4, 2])
  a.zone!.grade = 10
  const b = outdoor('zona:turf', [1, -1], [2, 3])
  const p = { ...blank(), pieces: [a, b] }
  expect(layers(p, b).lift).toBeCloseTo(0.24)
  a.rotation = Math.PI / 2
  expect(layers(p, b).lift).toBeCloseTo(0.44)
})
it('mantiene la cota de pisos anteriores y permite elevar el césped original', () => {
  const floor = piece('floor', 'Piso', 0, 0, 2, 3, 0.08)
  expect(peak(floor, blank())).toBeCloseTo(0.009)
  expect(baseY(floor, blank())).toBeCloseTo(-0.071)
  const p = patioProject(),
    a = p.pieces.find((v) => v.kind === 'turf')!
  const q = decode(change(p, { ...a, sill: 0.06 }))
  expect(ground(q, [a.x, a.z])).toBeCloseTo(0.083)
  expect(() => change(p, { ...a, sill: -1 })).toThrow()
})
it('compara el césped con la cota de acabado de pisos rectangulares superpuestos', () => {
  const a = piece('floor', 'Piso', 1, 1, 2, 2, 0.08)
  const b = { ...a, id: 'piso2' }
  const p = normalized({ ...blank(), pieces: [a, b, turf] })
  expect(layers(p, turf).lift).toBeCloseTo(0.012)
  const next = change(p, { ...turf, sill: layers(p, turf).lift })
  expect(ground(next, [1, 1])).toBeCloseTo(0.035)
  const lay = layers(next, b)
  expect(peak({ ...b, sill: lay.lift }, next)).toBeCloseTo(0.115)
})
