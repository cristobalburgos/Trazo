import { expect, it } from 'vitest'
import { insert } from '../actions'
import { blank, decode, normalized } from '../model'
import {
  choice,
  configuredKey,
  designs,
  fromKey,
  palette,
  recipe,
  selectionFor,
  toolFor,
  updateOriginal,
} from './catalog'
const assets = import.meta.glob(['/public/models/*.glb', '/public/originals/*.png', '/public/thumbs/*-plan.webp'])
it('resuelve las recetas con un único GLB, miniatura y planta por diseño', () => {
  const ids = new Set<string>()
  expect(designs.length).toBeGreaterThanOrEqual(50)
  for (const b of designs) {
    for (const path of ['models/' + b.id + '.glb', 'originals/' + b.id + '.png', 'thumbs/' + b.id + '-plan.webp'])
      expect(assets['/public/' + path]).toBeDefined()
    expect(b.profiles).toHaveLength(5)
    expect(palette(b)).toHaveLength(20)
    for (let p = 0; p < 5; p++)
      for (let f = 0; f < 20; f++) {
        const v = choice(b, p, f)
        ids.add(v.id)
        const resolved = recipe(v.id)
        if (!resolved || resolved.base !== b || resolved.finish !== f || resolved.profile !== p) throw Error(v.id)
      }
    const v = choice(b, 4, 19)
    const a = decode(JSON.parse(JSON.stringify(insert(blank(), toolFor(v), [0, 0], [0, 0])))).pieces[0]
    expect(selectionFor(a)).toEqual(v)
  }
  expect(ids.size).toBe(designs.length * 100)
})
it('mantiene dimensiones personalizadas e impide aplicar un acabado de otro GLB', () => {
  const v = recipe('sofa-nube-p03-f11')!
  expect(palette(v.base)[v.finish].name).toBe('Oliva')
  const wide = { ...v, width: 2.255 }
  expect(fromKey(configuredKey(wide))).toEqual(wide)
  const p = insert(blank(), toolFor(wide), [1, 1], [1, 1])
  expect(p.pieces[0].width).toBe(wide.width)
  const a = updateOriginal(p.pieces[0], choice(v.base, v.profile, 3, wide))
  expect(a.width).toBe(wide.width)
  expect(a.originalVariant).toBe('sofa-nube-p03-f04')
  expect(p.pieces[0].originalVariant).toBe(v.id)
  expect(() => normalized({ ...p, pieces: [{ ...a, model: 'mesa-duna' }] })).toThrow(/configuración/)
  for (const key of ['sofa-nube-p00-f11', 'sofa-nube-p01-f21', 'sofa-nube~1,2,0', '../mesa-duna'])
    expect(fromKey(key)).toBeUndefined()
})
it('resuelve techo, pared y superficie en el documento de trabajo', () => {
  const room = insert(blank(), 'ceiling', [0, 0], [5, 5], 3.2)
  const pendant = insert(room, 'model:colgante-nido-p01-f20', [2, 2], [2, 2]).pieces.at(-1)!
  expect(pendant.sill! + pendant.height).toBeCloseTo(3.1)
  const large = updateOriginal(pendant, recipe('colgante-nido-p04-f01')!)
  expect(large.sill! + large.height).toBeCloseTo(3.1)
  const wall = insert(blank(), 'wall', [0, 0], [4, 0])
  const lamp = insert(wall, 'model:aplique-duo', [1, -0.2], [0, 0]).pieces.at(-1)!
  expect(lamp.z).toBeCloseTo(-(0.15 / 2 + lamp.depth / 2 + 0.01))
  const table = insert(blank(), 'model:mesa-duna', [1, 2], [0, 0])
  expect(insert(table, 'model:libro-oceano', [1, 2], [0, 0]).pieces.at(-1)?.sill).toBe(table.pieces[0].height)
})
