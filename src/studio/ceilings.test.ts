import { describe, expect, it } from 'vitest'
import { insert } from './actions'
import { boards, lightSpots, suggestedLights } from './ceilings'
import { blank, decode, normalized } from './model'
import { quantities } from './land'
import { architecture } from './Viewport'
import { Box3, Mesh } from 'three'

describe('techos y celosías', () => {
  it('dibuja un techo con cielo deck de caoba, luces y altura bajo el muro', () => {
    const p = insert(blank(), 'ceiling', [0, 0], [6, 4])
    const c = p.pieces[0]
    expect(c.kind).toBe('ceiling')
    expect([c.x, c.z, c.width, c.depth]).toEqual([3, 2, 6, 4])
    expect(c.sill).toBeCloseTo(2.6)
    expect(c.ceiling?.style).toBe('tablillas')
    expect(c.ceiling?.lights).toBe(suggestedLights(6, 4))
    expect(c.finishes?.all.key).toBe('pvc-caoba')
    const again = decode(JSON.parse(JSON.stringify(p)))
    expect(again.pieces[0].ceiling).toEqual(c.ceiling)
  })
  it('celosía y panel acanalado se dibujan como tramo de dos puntos', () => {
    let p = insert(blank(), 'slats', [0, 0], [2, 0])
    p = insert(p, 'panel', [0, 1], [0, 3.5])
    const [s, panel] = p.pieces
    expect(s.kind).toBe('slats')
    expect(s.screen?.backing).toBe(false)
    expect(s.width).toBeCloseTo(2)
    expect(panel.screen?.backing).toBe(true)
    expect(panel.width).toBeCloseTo(2.5)
    expect(panel.finishes?.all.key).toBe('pvc-roble')
  })
  it('rechaza datos de cielo en otras piezas y elevaciones fuera de rango', () => {
    const p = insert(blank(), 'ceiling', [0, 0], [3, 3])
    const c = p.pieces[0]
    expect(() => normalized({ ...p, pieces: [{ ...c, kind: 'floor' }] })).toThrow()
    expect(() => normalized({ ...p, pieces: [{ ...c, sill: 250 }] })).toThrow()
    expect(() => decode({ ...p, pieces: [{ ...c, ceiling: { ...c.ceiling, board: 2 } }] })).toThrow()
  })
  it('reparte tablillas sin huecos y luces dentro de la huella', () => {
    const b = boards(4, 0.15, 0.006)
    expect(b.n * b.step).toBeCloseTo(4)
    expect(b.width).toBeCloseTo(b.step - 0.006)
    expect(boards(200, 0.04, 0).n).toBe(320)
    const spots = lightSpots(6, 4, 8)
    expect(spots).toHaveLength(8)
    for (const [x, z] of spots) expect(Math.abs(x) < 3 && Math.abs(z) < 2).toBe(true)
  })
  it('en 3D el cielo queda bajo la losa, con marco, retícula y celosía a su altura', () => {
    let p = insert(blank(), 'ceiling', [0, 0], [4, 3])
    p = insert(p, 'ceiling', [6, 0], [10, 3])
    p = {
      ...p,
      pieces: p.pieces.map((o, i) => (i ? { ...o, ceiling: { ...o.ceiling!, style: 'reticula' as const } } : o)),
    }
    p = insert(p, 'slats', [0, 5], [2, 5])
    const root = architecture(p)
    root.updateMatrixWorld(true)
    const [deck, grid, screen] = p.pieces.map((o) => root.getObjectByName('piece/' + o.id)!)
    const box = new Box3().setFromObject(deck)
    expect(box.min.y).toBeCloseTo(2.55, 3)
    expect(box.max.y).toBeCloseTo(2.75, 3)
    expect(box.max.x - box.min.x).toBeCloseTo(4.08, 3)
    const wood = deck.children.find((m) => m instanceof Mesh && !m.userData.trim)
    expect(wood?.userData.grain).toBeTruthy()
    expect(deck.children.filter((m) => m.type === 'SpotLight')).toHaveLength(p.pieces[0].ceiling!.lights)
    expect(grid.children.filter((m) => m instanceof Mesh).length).toBeGreaterThanOrEqual(4)
    expect(new Box3().setFromObject(screen).max.y).toBeCloseTo(2.4)
  })
  it('suma el cielo en m² y las luces empotradas en la estimación', () => {
    const p = insert(blank(), 'ceiling', [0, 0], [5, 3])
    const rows = quantities(p).items
    expect(rows.find((r) => r.name === 'Cielo PVC caoba')?.qty).toBeCloseTo(15)
    expect(rows.find((r) => r.name === 'Luz empotrada')?.qty).toBe(suggestedLights(5, 3))
  })
})
