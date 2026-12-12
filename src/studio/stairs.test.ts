import { describe, expect, it } from 'vitest'
import { insert } from './actions'
import { blank, decode, normalized } from './model'
import { risersFor, stairLayout } from './stairs'
import { architecture } from './Viewport'
import { Box3 } from 'three'

describe('escaleras', () => {
  it('dibuja una escalera recta en el sentido de subida y la guarda', () => {
    const p = insert(blank(), 'stair', [0, 0], [4, 0])
    const s = p.pieces[0]
    expect(s.kind).toBe('stair')
    expect([s.x, s.z, s.width]).toEqual([2, 0, 4])
    expect(s.depth).toBeCloseTo(0.9)
    expect(s.height).toBeCloseTo(2.7)
    expect(decode(JSON.parse(JSON.stringify(p))).pieces[0].stair).toEqual(s.stair)
    // Un clic deja una escalera de 3 m.
    expect(insert(blank(), 'stair', [1, 1], [1, 1]).pieces[0].width).toBeCloseTo(3)
  })
  it('reparte las contrahuellas y termina a la altura total', () => {
    expect(risersFor(2.7)).toBe(15)
    for (const type of ['recta', 'L', 'U'] as const)
      for (const turn of ['izquierda', 'derecha'] as const) {
        const a = {
          width: 3.4,
          depth: 2.4,
          height: 2.8,
          stair: { type, turn, flight: 1, style: 'maciza', rail: true } as const,
        }
        const { treads, risers, rise } = stairLayout(a)
        expect(risers * rise).toBeCloseTo(2.8)
        expect(Math.max(...treads.map((t) => t.top))).toBeCloseTo(2.8)
        expect(treads.length).toBe(risers)
        for (const t of treads) {
          expect(t.u0).toBeGreaterThanOrEqual(-1.7 - 1e-9)
          expect(t.u1).toBeLessThanOrEqual(1.7 + 1e-9)
          expect(t.v0).toBeGreaterThanOrEqual(-1.2 - 1e-9)
          expect(t.v1).toBeLessThanOrEqual(1.2 + 1e-9)
        }
        expect(treads.filter((t) => t.landing).length).toBe(type === 'recta' ? 0 : 1)
      }
  })
  it('construye la malla 3D con la altura de la escalera', () => {
    const p = insert(blank(), 'stair', [0, 0], [4, 0])
    const box = new Box3().setFromObject(architecture(p))
    expect(box.max.y).toBeGreaterThan(2.7)
    expect(box.max.y).toBeLessThan(3.7)
  })
  it('rechaza datos de escalera en otras piezas', () => {
    const p = insert(blank(), 'stair', [0, 0], [4, 0])
    const wall = insert(blank(), 'wall', [0, 0], [4, 0]).pieces[0]
    expect(() => normalized({ ...p, pieces: [...p.pieces, { ...wall, stair: p.pieces[0].stair }] })).toThrow()
  })
})
