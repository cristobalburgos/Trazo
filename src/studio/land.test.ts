import { it, expect } from 'vitest'
import { blank, sample, patioProject, decode, change, normalized } from './model'
import { outdoor, makeZone, metrics, reshape, ring, ground, defaultPrices, quantities } from './land'
import { architecture } from './Viewport'
it('polígono cóncavo en metros, vértices y pendiente con giro', () => {
  const a = makeZone('path', [
    [0, 0],
    [4, 0],
    [4, 1],
    [1, 1],
    [1, 3],
    [0, 3],
  ])
  expect(metrics(a)).toMatchObject({ area: 6, edge: 14 })
  const b = { ...a, rotation: 0.78, zone: { ...a.zone!, grade: 10 } }
  expect(metrics(b).surface).toBeCloseTo(6 * Math.sqrt(1.01))
  const c = reshape(b, ring(b))
  expect(c.x).toBeCloseTo(a.x)
  expect(c.depth).toBeCloseTo(a.depth)
  expect(() =>
    makeZone('grass', [
      [0, 0],
      [5, 2],
      [0, 4],
      [4, 0],
    ]),
  ).toThrow()
})
it('terreno, elevación, plantas, luces y presupuesto en una misma escena', () => {
  const a = makeZone('gravel', [
    [0, 0],
    [3, 0],
    [3, 2],
    [0, 2],
  ])
  const b = outdoor('flora:tree', [1, 1], [1, 1])
  const c = outdoor('luz:spot', [0, 1], [0, 1])
  const p = normalized({
    ...blank(),
    pieces: [a, b, c],
    prices: { ...defaultPrices, catalog: { Ferrisariato: { 'Grava · m³': 10 } } },
  })
  expect(ground(p, [1, 1])).toBeCloseTo(0.04)
  expect(architecture(p).getObjectByName('piece/' + b.id)?.position.y).toBeCloseTo(0.04)
  expect(quantities(p).total).toBeCloseTo(2.4)
  expect(decode(JSON.parse(JSON.stringify(p)))).toEqual(p)
  expect(quantities(change(p, { ...a, width: 6 })).total).toBeCloseTo(4.8)
})
it('conserva inventario, descuenta aberturas y no inventa precios', () => {
  expect(quantities(patioProject()).grass).toBeCloseTo(10.339)
  expect(quantities(sample()).walls).toBeCloseTo(20 * 2.7 - 0.9 * 2.1 - 1.1 * 1.2)
  expect(quantities(sample()).items.every((r) => r.price === undefined)).toBe(true)
})
