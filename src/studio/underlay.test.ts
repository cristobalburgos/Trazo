import { describe, expect, it } from 'vitest'
import { blank, decode } from './model'
import { bounds } from './actions'
import { calibrate, underlayCorners, withoutUnderlay, type Underlay } from './underlay'

const key = 'a'.repeat(64)
const u: Underlay = { key, name: 'plano.pdf', x: 4, z: 3, width: 10, aspect: 0.5, rotation: 0, opacity: 0.6 }
const image = { type: 'image' as const, name: 'plano.pdf', bytes: 100, width: 1, height: 1, depth: 1, slots: [] }

describe('plano de referencia', () => {
  it('calibra la escala sin mover el primer punto', () => {
    // En el plano la línea mide 2 m pero en la realidad mide 5 m: todo crece 2,5 veces desde a.
    const next = calibrate(u, [4, 3], [6, 3], 5)
    expect(next.width).toBeCloseTo(25)
    expect(next.x).toBeCloseTo(4)
    const off = calibrate(u, [0, 0], [1, 0], 2)
    expect(off.x).toBeCloseTo(8)
    expect(off.z).toBeCloseTo(6)
    expect(() => calibrate(u, [1, 1], [1, 1], 3)).toThrow(/dos puntos/)
    expect(() => calibrate(u, [0, 0], [1, 0], 0)).toThrow()
  })
  it('calcula las esquinas con giro', () => {
    const c = underlayCorners({ ...u, rotation: 90 })
    expect(c[0][0]).toBeCloseTo(4 + 2.5)
    expect(c[0][1]).toBeCloseTo(3 - 5)
  })
  it('se guarda en el proyecto y exige su imagen', () => {
    const p = { ...blank(), resources: { [key]: image }, underlay: u }
    expect(decode(JSON.parse(JSON.stringify(p))).underlay).toEqual(u)
    expect(() => decode({ ...p, resources: {} })).toThrow()
    expect(bounds(p).w).toBeGreaterThanOrEqual(10)
  })
  it('no se publica: se quita el plano y su imagen si nada más la usa', () => {
    const p = { ...blank(), resources: { [key]: image }, underlay: u }
    const out = withoutUnderlay(p)
    expect(out.underlay).toBeUndefined()
    expect(out.resources[key]).toBeUndefined()
    const shared = { ...p, palette: { muro: { key, color: '#ffffff', rough: 1, metal: 0, scale: 1, rotation: 0, repeat: 1 } } }
    expect(withoutUnderlay(shared).resources[key]).toBeDefined()
  })
})
