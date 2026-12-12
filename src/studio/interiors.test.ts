import { it, expect } from 'vitest'
import { insert } from './actions'
import { sample, blank, decode, normalized, rooms } from './model'
import { catalog, sampleFinish, slotLabel, surfaces } from './finishes'
import { furnished, groupChange, transform, selection, lineUp, duplicateSet, collision } from './transforms'
import { checkModel } from './files'
import { architecture } from './Viewport'
import { paint, library, disposeMesh } from './meshes'
import { Mesh } from 'three'

it('migra v2 sin modificar el original y admite ida y vuelta v3', () => {
  const { resources, floors, palette, ...old } = sample()
  const v2 = { ...old, schemaVersion: 2 }
  const p = decode(v2)
  expect(p.schemaVersion).toBe(3)
  expect(v2.schemaVersion).toBe(2)
  expect(p.pieces).toEqual(v2.pieces)
  expect(decode(JSON.parse(JSON.stringify(p)))).toEqual(p)
})
// Solo las rutas: los archivos no se cargan.
const publicFiles = new Set(
  Object.keys(import.meta.glob(['/public/models/*.glb', '/public/thumbs/*.webp'])).map((f) => f.replace('/public/', '')),
)
const existsSync = (f: string) => publicFiles.has(f.replace('public/', ''))
it('el catálogo coloca 123 modelos a escala en metros con origen y licencia', () => {
  expect(Object.keys(catalog)).toHaveLength(123)
  for (const [k, m] of Object.entries(catalog)) {
    // 43 de Kenney (CC0), 5 propios de Trazo (MIT, docs/tools/models.js) y 75 realistas.
    if (m.source.startsWith('Trazo')) expect(m.license).toBe('MIT')
    else {
      expect(m.source).toMatch(m.realistic ? /Poly Haven|Khronos/ : /Kenney/)
      expect(['CC0', 'CC-BY 4.0']).toContain(m.license)
    }
    expect(existsSync(`public/models/${k}.glb`)).toBe(true)
    expect(existsSync(`public/thumbs/${k}.webp`)).toBe(true)
    expect(existsSync(`public/thumbs/${k}-plan.webp`)).toBe(true)
    const a = insert(blank(), ('model:' + k) as `model:${string}`, [1, 2], [0, 0]).pieces[0]
    expect([a.width, a.depth, a.height]).toEqual([m.width, m.depth, m.height])
    expect(a.model).toEqual(k)
  }
  expect(surfaces.length).toBe(28)
  // Los ventiladores salen colgados del techo de 2,70 m.
  const fan = insert(blank(), 'model:ceilingFanWood', [0, 0], [0, 0]).pieces[0]
  expect((fan.sill ?? 0) + fan.height).toBeCloseTo(2.7)
})
it('los modelos realistas traen estilo, color y altura de montaje', () => {
  const real = Object.entries(catalog).filter(([, m]) => m.realistic)
  expect(real).toHaveLength(75)
  for (const [k, m] of real) {
    expect(m.styles.length, k).toBeGreaterThan(0)
    expect(m.colors.length, k).toBeGreaterThan(0)
    expect(m.sub, k).toBeTruthy()
    const a = insert(blank(), ('model:' + k) as `model:${string}`, [1, 2], [0, 0]).pieces[0]
    if (m.mount === 'ceiling') expect((a.sill ?? 0) + a.height).toBeCloseTo(2.7, 1)
    else if (m.mount === 'wall') expect(a.sill).toBeGreaterThan(0.5)
    else expect(a.sill).toBe(0)
  }
  expect(slotLabel('sofa_03', 'sofa_03_fringe')).toBe('Flecos')
  expect(slotLabel('potted_plant_01', 'potted_plant_01_leaves')).toBe('Hojas')
  expect(slotLabel('sofa_01', 'Sofa_01')).toBe('Cuerpo')
})
it('el modelo no se tapa con una caja auxiliar y las superficies se guardan', () => {
  const p = furnished()
  const a = p.pieces.find((o) => o.model)!
  const root = architecture(p)
  expect(root.getObjectByName('piece/' + a.id)?.children).toHaveLength(0)
  const copy = decode(JSON.parse(JSON.stringify(p)))
  expect(copy.floors[rooms(copy)[0].id].key).toEqual('floor-light-oak')
  expect(copy.pieces.find((o) => o.model === a.model)?.finishes).toEqual(a.finishes)
})
it('separa las dos caras de un muro sin alterar el otro lado', () => {
  const p = sample(),
    a = p.pieces[0],
    obj = architecture(p).getObjectByName('piece/' + a.id)!
  const cache = library()
  paint(
    obj,
    { front: sampleFinish('paint', '#123456'), back: sampleFinish('sage', '#321654') },
    { cache, active: () => true, notify: () => {}, warn: () => {} },
  )
  const m = obj.children[0] as Mesh
  if (!Array.isArray(m.material)) throw Error()
  expect((m.material[4] as import('three').MeshStandardMaterial).color.getHexString()).toBe('123456')
  expect((m.material[5] as import('three').MeshStandardMaterial).color.getHexString()).toBe('321654')
  disposeMesh(m)
  cache.dispose()
})
it('selecciona grupos, aplica transformación y distribuye sin editar otras piezas', () => {
  const p = furnished(),
    items = p.pieces.filter((a) => a.model).slice(0, 3),
    ids = items.map((a) => a.id)
  const grouped = groupChange(p, ids, (a) => ({ ...a, group: 'g1' }))
  expect(selection(grouped, [ids[0]])).toHaveLength(3)
  const changed = transform(grouped, ids, Math.PI / 2, 1.2, 0.2, 0.3)
  expect(changed.pieces[0]).toEqual(p.pieces[0])
  expect(changed.pieces.find((a) => a.id === ids[0])!.width).toBeCloseTo(items[0].width * 1.2)
  const aligned = lineUp(grouped, ids, 'z')
  expect(new Set(selection(aligned, ids).map((a) => a.z)).size).toBe(1)
  const xx = selection(lineUp(grouped, ids, 'x', true), ids)
    .map((a) => a.x)
    .sort((a, b) => a - b)
  expect(xx[2] - xx[1]).toBeCloseTo(xx[1] - xx[0])
  const { next, copies } = duplicateSet(grouped, selection(grouped, ids))
  expect(copies[0].group).not.toBe('g1')
  expect(selection(next, [copies[0].id])).toHaveLength(3)
})
it('detecta solape y respeta la elevación', () => {
  let p = insert(blank(), 'model:bedSingle', [2, 2], [0, 0])
  p = insert(p, 'model:chairDesk', [2, 2], [0, 0])
  const id = p.pieces[1].id
  expect(collision(p, [id])).toBeTruthy()
  expect(
    collision(
      groupChange(p, [id], (a) => ({ ...a, sill: 1 })),
      [id],
    ),
  ).toBe('')
})
it('rechaza referencias remotas, recursos ausentes y modelos que sobrepasan 12 m', () => {
  const data = new TextEncoder().encode(
    JSON.stringify({ asset: { version: '2.0' }, meshes: [{}], images: [{ uri: 'https://example.org/test.png' }] }),
  )
  expect(() => checkModel(data.buffer)).toThrow()
  const p = insert(blank(), 'model:table', [1, 2], [1, 2])
  expect(() => decode({ ...p, pieces: [{ ...p.pieces[0], model: 'missing' }] })).toThrow()
  expect(() => normalized(transform(p, [p.pieces[0].id], 0, 30))).toThrow()
  expect(() => decode({ ...p, floors: { 'r-test': sampleFinish('missing') } })).toThrow()
})
