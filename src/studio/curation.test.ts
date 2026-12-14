import { describe, expect, it } from 'vitest'
import { featured, retiredModels } from './curation'
import { fixturePreset } from './fixtures'
import { catalog } from './finishes'

describe('selección del catálogo', () => {
  it('cada pieza escogida abre su variante y acabado', () => {
    expect(featured.length).toBeGreaterThan(30)
    for (const f of featured) {
      const preset = fixturePreset(f.key)
      expect(preset, f.key).toBeDefined()
      expect(preset!.spec).toEqual(f.spec)
    }
  })
  it('sin números de serie en los nombres ni claves repetidas', () => {
    for (const f of featured) expect(f.name).not.toMatch(/\d{3,4}/)
    expect(new Set(featured.map((f) => f.key)).size).toBe(featured.length)
    expect(new Set(featured.map((f) => f.name)).size).toBe(featured.length)
  })
  it('los modelos retirados siguen en la colección para proyectos guardados', () => {
    for (const key of retiredModels) expect(catalog[key], key).toBeDefined()
  })
})
