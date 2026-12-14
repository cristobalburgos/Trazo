import { playPresets } from './fixtures'
import { series, indices, design } from './series'
import { it, expect } from 'vitest'
import { Box3, Vector3 } from 'three'
import { insert } from './actions'
import { blank, decode } from './model'
import { architecture } from './Viewport'
import { fixturePreset, fixturePresets, fixtureTypes, type FixtureType } from './fixtures'

it('agrupa por tipo y forma, sin multiplicar las fichas por tamaño ni por color', () => {
  expect(fixturePresets.length).toBe(71)
  expect(new Set(fixturePresets.map((m) => m.spec.type + '-' + m.spec.variant)).size).toBe(fixturePresets.length)
  const armchairs = fixturePresets.filter((m) => m.spec.type === 'armchair' && m.spec.variant === 0)
  expect(armchairs).toHaveLength(1)
  expect(fixturePreset(armchairs[0].key + '~Verde')?.spec.fabric).toBe('terciopelo-salvia')
  expect(fixturePreset('fx_armchair_cuero-cognac_0')?.spec.fabric).toBe('cuero-cognac')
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

it('las familias generan 5.120 estructuras por categoría y conservan sus claves', () => {
  expect(new Set(indices).size).toBe(1024)
  expect(new Set(series.map((f) => f.id)).size).toBe(series.length)
  const categories = new Set(series.map((f) => f.category))
  expect(categories.size).toBe(15)
  for (const category of categories)
    expect(series.filter((f) => f.category === category).length * indices.length).toBe(5120)
  for (const f of series)
    for (const n of [0, 685, 1023]) {
      const model = design(f, n)
      expect(fixturePreset(model.key)).toEqual(model)
      const p = insert(blank(), ('fx:' + model.key) as `fx:${string}`, [1, 1], [1, 1])
      const a = p.pieces[0]
      expect(decode(JSON.parse(JSON.stringify(p))).pieces[0].furniture).toEqual(model.spec)
      const g = architecture(p).getObjectByName('piece/' + a.id)!
      const size = new Box3().setFromObject(g).getSize(new Vector3())
      expect(size.x, f.id).toBeCloseTo(f.w, 4)
      expect(size.y, f.id).toBeCloseTo(f.h, 4)
      expect(size.z, f.id).toBeCloseTo(f.d, 4)
    }
}, 45000)
it('la biblioteca conserva la misma estructura al cambiar el color', () => {
  const preset = fixturePreset('fx26_cala_98')!
  const tint = fixturePreset('fx26_cala_98~Negro')!
  expect(tint.spec.fabric).toBe('cuero-negro')
  expect(preset.spec.design).toBe(tint.spec.design)
  expect(fixturePreset('fx26_cala_1024')).toBeUndefined()
  expect(fixturePreset('fx26_invalid_0')).toBeUndefined()
})

it('permite colocar y recuperar cada juego con su acabado y sus dimensiones', () => {
  expect(playPresets).toHaveLength(12)
  for (const f of playPresets) {
    const p = insert(blank(), `fx:${f.key}~@verde`, [1, 1], [1, 1])
    const a = decode(JSON.parse(JSON.stringify(p))).pieces[0]
    expect(a.furniture?.play).toBe(f.spec.play)
    expect(a.furniture?.accent).toBe('verde')
    const obj = architecture(p).getObjectByName('piece/' + a.id)!
    const bounds = new Box3().setFromObject(obj)
    const size = bounds.getSize(new Vector3())
    expect(bounds.min.y, f.name).toBeCloseTo(0, 3)
    expect(size.x, f.name).toBeCloseTo(f.width, 4)
    expect(size.z, f.name).toBeCloseTo(f.depth, 4)
    expect(size.y, f.name).toBeCloseTo(f.height, 4)
  }
}, 25000)
