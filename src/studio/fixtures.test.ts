import { it, expect } from 'vitest'
import { Box3, Vector3 } from 'three'
import { insert } from './actions'
import { blank, decode } from './model'
import { architecture } from './Viewport'
import { fixturePresets, fixtureTypes, type FixtureType } from './fixtures'

it('genera cientos de muebles paramétricos con nombre, estilo y color', () => {
  expect(fixturePresets.length).toBeGreaterThan(750)
  expect(new Set(fixturePresets.map((f) => f.key)).size).toBe(fixturePresets.length)
  for (const f of fixturePresets) {
    expect(f.styles.length, f.key).toBeGreaterThan(0)
    expect(f.colors.length, f.key).toBeGreaterThan(0)
    expect(f.key).toMatch(/^fx_[a-zA-Z0-9_-]+$/)
  }
  const types = new Set(fixturePresets.map((f) => f.spec.type))
  expect([...types].sort()).toEqual(Object.keys(fixtureTypes).sort())
})
it('cada tipo se coloca a su altura, se guarda y ocupa sus medidas en 3D', () => {
  const seen = new Set<FixtureType>()
  for (const f of fixturePresets) {
    if (seen.has(f.spec.type)) continue
    seen.add(f.spec.type)
    const p = insert(blank(), `fx:${f.key}`, [1, 1], [1, 1])
    const a = p.pieces.at(-1)!
    expect(a.furniture?.type).toBe(f.spec.type)
    expect(a.sill ?? 0).toBe(f.elevation)
    expect(decode(JSON.parse(JSON.stringify(p))).pieces.at(-1)?.furniture).toEqual(a.furniture)
    const obj = architecture(p).getObjectByName('piece/' + a.id)!
    let meshes = 0
    obj.traverse((o) => void (o.type === 'Mesh' && meshes++))
    expect(meshes, f.key).toBeGreaterThan(1)
    const size = new Box3().setFromObject(obj).getSize(new Vector3())
    // Ningún mueble se sale mucho de su caja (grifería y tiradores pueden sobresalir un poco).
    expect(size.x, f.key).toBeLessThan(a.width + 0.35)
    expect(size.z, f.key).toBeLessThan(a.depth + 0.12)
    expect(size.y, f.key).toBeLessThan(a.height + 0.45)
  }
  expect(seen.size).toBe(Object.keys(fixtureTypes).length)
})
it('rechaza un mueble paramétrico mezclado con un modelo', () => {
  const p = insert(blank(), `fx:${fixturePresets[0].key}`, [1, 1], [1, 1])
  expect(() => decode({ ...p, pieces: [{ ...p.pieces[0], model: 'table' }] })).toThrow()
})
it('las plantillas modernas se validan y llevan muebles paramétricos', async () => {
  const { kitchenReal, bathReal, bedroomReal, furnishedReal } = await import('./transforms')
  for (const make of [kitchenReal, bathReal, bedroomReal, furnishedReal]) {
    const p = make()
    const made = p.pieces.filter((a) => a.furniture)
    expect(made.length).toBeGreaterThan(4)
    expect(decode(JSON.parse(JSON.stringify(p))).pieces.length).toBe(p.pieces.length)
    expect(architecture(p).getObjectByName('piece/' + made[0].id)!.children.length).toBeGreaterThan(1)
  }
})
