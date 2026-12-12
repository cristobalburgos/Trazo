import { describe, expect, it } from 'vitest'
import { slugify, validSlug } from './publish'

describe('enlaces de proyectos publicados', () => {
  it('convierte nombres en enlaces simples', () => {
    expect(slugify('Patio residencial · v2')).toBe('patio-residencial-v2')
    expect(slugify('Ampliación Ñuñoa')).toBe('ampliacion-nunoa')
    expect(slugify('***')).toBe('proyecto')
    expect(slugify('a'.repeat(80)).length).toBe(60)
  })
  it('rechaza rutas peligrosas', () => {
    expect(validSlug('casa-1')).toBe(true)
    for (const bad of ['', '../index', 'a/b', 'Casa', '-a', 'a-', 'a--b', 'index.json', 'index']) expect(validSlug(bad)).toBe(false)
  })
})
