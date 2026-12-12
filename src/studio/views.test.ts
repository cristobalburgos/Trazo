import { expect, it } from 'vitest'
import { decode, move, normalized, sample, patioProject } from './model'
import { outdoor } from './land'
import { natural, walkable } from './views'

it('pasa por la puerta pero no atraviesa muro ni ventana', () => {
  const p = sample()
  expect(walkable(p, [1, 0], 1.6)).toBe(true)
  expect(walkable(p, [2, 0], 1.6)).toBe(false)
  expect(walkable(p, [3, 4], 1.6)).toBe(false)
})
it('conserva la exposición y cámara, rechaza vistas degeneradas', () => {
  const view = { id: 'cam1', name: 'Mi vista', x: 1, y: 1.6, z: 1, tx: 2, ty: 1.5, tz: 3, fov: 60, zoom: 1 }
  const p = { ...sample(), sky: natural, shots: [view] }
  expect(decode(JSON.parse(JSON.stringify(p)))).toEqual(p)
  expect(() => normalized({ ...p, shots: [{ ...view, tx: 1, ty: 1.6, tz: 1 }] })).toThrow()
  expect(() => decode({ ...p, sky: { ...natural, exposure: -1 } })).toThrow()
})
it('orienta apliques según la cara del muro y permite configurar los solares originales', () => {
  const p = sample(),
    a = outdoor('luz:wall', [3, 1], [3, 1])
  const inside = move(p, a, [3, 0.35]),
    outside = move(p, a, [3, -0.35])
  expect(inside.z).toBeCloseTo(-outside.z)
  expect(inside.z).toBeLessThan(0.35)
  expect(Math.cos(inside.rotation)).toBeCloseTo(-Math.cos(outside.rotation))
  const patio = patioProject(),
    lamp = patio.pieces.find((v) => v.kind === 'lamp')!
  lamp.light = { ...a.light!, on: false }
  expect(decode(patio).pieces.find((v) => v.id === lamp.id)?.light?.on).toBe(false)
})
it('acepta el cielo elegido y los proyectos guardados sin selector de cielo', () => {
  const { hdri: _h, backdrop: _b, ...old } = natural
  expect(decode({ ...sample(), sky: old }).sky).toEqual(old)
  expect(decode({ ...sample(), sky: { ...natural, hdri: 'fisico', backdrop: false } }).sky?.hdri).toBe('fisico')
  expect(() => decode({ ...sample(), sky: { ...natural, hdri: 'luna' } })).toThrow()
})
