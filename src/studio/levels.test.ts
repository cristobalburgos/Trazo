import { describe, expect, it } from 'vitest'
import { Box3 } from 'three'
import { decode, normalized, rooms, sample, uid, type Project } from './model'
import { insert } from './actions'
import { architecture } from './Viewport'
import { addLevel, changeLevel, copyWallsFromBelow, levelsOf, mergeLevel, onLevel, removeLevel, wallHeight } from './levels'

describe('varias plantas', () => {
  it('crea una planta superior sobre los muros de la planta baja', () => {
    const p = sample()
    const { next, id } = addLevel(p)
    const [g, up] = levelsOf(next)
    expect(g.height).toBeCloseTo(2.82) // muros de 2,70 + forjado de 0,12
    expect(up.id).toBe(id)
    expect(up.elevation).toBeCloseTo(2.82)
    expect(wallHeight(next, g.id)).toBeCloseTo(2.7)
    expect(normalized(next).levels).toHaveLength(2)
  })
  it('cada planta tiene sus habitaciones y muros que no chocan entre plantas', () => {
    const p0 = sample()
    const { next, id } = addLevel(p0)
    const p = normalized(copyWallsFromBelow(next, id, uid))
    expect(p.pieces.filter((a) => a.level === id && a.kind === 'wall').length).toBe(
      p0.pieces.filter((a) => a.kind === 'wall').length,
    )
    const r = rooms(p)
    expect(r.filter((x) => x.level === id)).toHaveLength(1)
    expect(r.filter((x) => x.level !== id)).toHaveLength(1)
    expect(onLevel(p, id).pieces.every((a) => a.level === id)).toBe(true)
    expect(() => normalized({ ...p, pieces: p.pieces.map((a) => ({ ...a, level: 'l-99' })) })).toThrow(/Planta/)
  })
  it('lo dibujado en una planta queda en ella', () => {
    const { next, id } = addLevel(sample())
    const view = onLevel(next, id)
    const merged = normalized(mergeLevel(next, id, view, insert(view, 'wall', [0, 0], [3, 0], 2.7)))
    expect(merged.pieces.at(-1)!.level).toBe(id)
    expect(merged.pieces.length).toBe(next.pieces.length + 1)
  })
  it('apila las plantas en 3D y deja el hueco de la escalera en la losa', () => {
    const { next, id } = addLevel(sample())
    let p: Project = normalized(copyWallsFromBelow(next, id, uid))
    p = normalized(insert(p, 'stair', [1, 1], [4, 1], 2.82))
    const root = architecture(p)
    const upper = root.getObjectByName('level/' + id)!
    expect(upper.position.y).toBeCloseTo(2.82)
    const box = new Box3().setFromObject(root)
    expect(box.max.y).toBeGreaterThan(2.82 + 2.6)
  })
  it('se guarda, cambia de altura y se elimina con sus piezas', () => {
    const { next, id } = addLevel(sample())
    const p = normalized(copyWallsFromBelow(next, id, uid))
    expect(decode(JSON.parse(JSON.stringify(p))).levels).toEqual(p.levels)
    expect(levelsOf(changeLevel(p, levelsOf(p)[0].id, { height: 3 }))[1].elevation).toBe(3)
    const back = normalized(removeLevel(p, id))
    expect(back.levels).toBeUndefined()
    expect(back.pieces.length).toBe(sample().pieces.length)
    expect(() => removeLevel(p, levelsOf(p)[0].id)).toThrow()
  })
})
