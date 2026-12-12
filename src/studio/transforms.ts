import { type Project, type Piece, uid, corners, sample, rooms } from './model'
import { insert } from './actions'
import { sampleFinish } from './finishes'
export function selection(p: Project, ids: string[]) {
  const groups = new Set(p.pieces.filter((a) => ids.includes(a.id) && a.group).map((a) => a.group))
  return p.pieces.filter((a) => ids.includes(a.id) || (a.group && groups.has(a.group)))
}
export function groupChange(p: Project, ids: string[], fn: (o: Piece) => Piece) {
  return { ...p, pieces: p.pieces.map((a) => (ids.includes(a.id) ? fn(a) : a)) }
}
export function transform(p: Project, ids: string[], angle = 0, scale = 1, x = 0, z = 0) {
  const items = p.pieces.filter((a) => ids.includes(a.id))
  const avg = (axis: 'x' | 'z') => items.reduce((v, a) => v + a[axis], 0) / items.length
  const cx = avg('x'),
    cz = avg('z')
  return groupChange(p, ids, (a) => ({
    ...a,
    x: cx + x + scale * ((a.x - cx) * Math.cos(angle) + (a.z - cz) * Math.sin(angle)),
    z: cz + z + scale * ((a.z - cz) * Math.cos(angle) - (a.x - cx) * Math.sin(angle)),
    rotation: a.rotation + angle,
    width: a.width * scale,
    depth: a.depth * scale,
    height: a.height * scale,
  }))
}
export function lineUp(p: Project, ids: string[], axis: 'x' | 'z', distribute = false) {
  const sorted = p.pieces.filter((a) => ids.includes(a.id)).sort((a, b) => a[axis] - b[axis])
  const first = sorted[0][axis],
    span = sorted.at(-1)![axis] - first
  return groupChange(p, ids, (a) => ({
    ...a,
    [axis]: first + span * (distribute ? sorted.indexOf(a) / (sorted.length - 1) : 0.5),
  }))
}
export function duplicateSet(p: Project, items: Piece[]) {
  const groups = new Map<string, string>()
  const copies = items.map((a) => {
    if (a.group && !groups.has(a.group)) groups.set(a.group, uid())
    return {
      ...a,
      id: uid(),
      x: a.x + 0.35,
      z: a.z + 0.35,
      group: a.group ? groups.get(a.group) : undefined,
      label: a.label.slice(0, 85) + ' · copia',
    }
  })
  return { next: { ...p, pieces: [...p.pieces, ...copies] }, copies }
}
export function collision(p: Project, ids: string[]) {
  const outside = p.pieces.filter(
    (a) => !ids.includes(a.id) && !a.hidden && ['asset', 'column', 'wall'].includes(a.kind),
  )
  for (const a of p.pieces.filter((a) => ids.includes(a.id) && a.kind === 'asset' && !a.hidden)) {
    for (const b of outside) {
      if ((a.sill ?? 0) + a.height <= (b.sill ?? 0) + 0.015 || (b.sill ?? 0) + b.height <= (a.sill ?? 0) + 0.015)
        continue
      const points = [corners(a), corners(b)]
      const separate = [a.rotation, b.rotation].some((angle) =>
        [angle, angle + Math.PI / 2].some((r) => {
          const [v, w] = points.map((poly) => poly.map(([x, z]) => x * Math.cos(r) - z * Math.sin(r)))
          return Math.max(...v) <= Math.min(...w) + 0.005 || Math.max(...w) <= Math.min(...v) + 0.005
        }),
      )
      if (!separate) return b.label
    }
  }
  return ''
}
export function furnished() {
  let p: Project = { ...sample(), name: 'Sala y comedor' }
  const layout: [string, number, number, number, number?][] = [
    ['rugRectangle', 1.85, 2.18, 0],
    ['loungeDesignSofa', 1.8, 3.37, 0],
    ['tableCoffee', 1.85, 2.15, 0, 0.014],
    ['loungeChairRelax', 0.66, 1.83, 1.1],
    ['lampRoundFloor', 0.34, 3.4, 0],
    ['tableRound', 4.6, 2, 0],
    ['chairModernCushion', 4.6, 2.88, 0],
    ['chairModernCushion', 4.6, 1.12, Math.PI],
    ['chairModernCushion', 3.72, 2, Math.PI / 2],
    ['chairModernCushion', 5.48, 2, -Math.PI / 2],
    ['pottedPlant', 5.45, 3.48, 0],
    ['bookcaseOpen', 2.35, 0.35, Math.PI],
  ]
  for (const [model, x, z, rotation, sill = 0] of layout) {
    p = insert(p, `model:${model}`, [x, z], [x, z])
    Object.assign(p.pieces.at(-1)!, { rotation, sill })
  }
  for (const item of p.pieces) {
    const wood = sampleFinish('floor-walnut', '#ffffff', 0.53, 0, 1.25)
    if (item.model === 'loungeDesignSofa')
      item.finishes = { part0: sampleFinish('floor-carpet-beige', '#c1c8be', 0.9, 0, 0.74) }
    if (item.model === 'loungeChairRelax')
      item.finishes = { part1: sampleFinish('floor-carpet-beige', '#d38a68', 0.86, 0, 0.64) }
    if (item.model === 'rugRectangle')
      item.finishes = { all: sampleFinish('floor-carpet-beige', '#e2dfd5', 0.94, 0, 0.76) }
    if (item.model === 'chairModernCushion')
      item.finishes = { part1: sampleFinish('sage', '#60736c'), part0: wood }
    if (['tableRound', 'tableCoffee', 'bookcaseOpen'].includes(item.model || '')) item.finishes = { all: wood }
  }
  const r = rooms(p)[0]
  p.names[r.id] = 'Sala y comedor'
  p.floors[r.id] = sampleFinish('floor-light-oak', '#ffffff', 0.67, 0, 2)
  p.pieces[2].finishes = { all: sampleFinish('sage', '#98afa2') }
  return p
}

// Sala con modelos realistas (Poly Haven / Khronos). Misma planta que furnished().
export function furnishedReal() {
  let p: Project = { ...sample(), name: 'Sala realista' }
  const layout: [string, number, number, number, number?][] = [
    ['rugRectangle', 1.85, 2.2, 0],
    ['wf_glam_velvet_sofa', 1.85, 3.4, 0],
    ['coffee_table_round_01', 1.85, 2.2, 0, 0.014],
    ['ceramic_vase_02', 1.75, 2.15, 0, 0.5],
    ['modern_arm_chair_01', 0.62, 1.75, 1.1],
    ['side_table_01', 3.3, 3.55, 0],
    ['standing_picture_frame_02', 3.25, 3.6, -0.3, 0.55],
    ['potted_plant_01', 0.38, 3.45, 0],
    ['round_wooden_table_01', 4.6, 2, 0],
    ['dining_chair_02', 4.6, 2.92, 0],
    ['dining_chair_02', 4.6, 1.08, Math.PI],
    ['dining_chair_02', 3.68, 2, Math.PI / 2],
    ['dining_chair_02', 5.52, 2, -Math.PI / 2],
    ['tea_set_01', 4.6, 2, 0.4, 1.005],
    ['modern_ceiling_lamp_01', 4.6, 2, 0],
    ['potted_plant_02', 5.5, 3.5, 0],
    ['modern_wooden_cabinet', 1.85, 0.34, Math.PI],
    ['ceramic_vase_01', 1.05, 0.34, 0, 0.68],
    ['wicker_basket_01', 2.6, 0.34, 0.2, 0.68],
    ['hanging_picture_frame_02', 1.85, 3.96, Math.PI],
  ]
  for (const [model, x, z, rotation, sill] of layout) {
    p = insert(p, `model:${model}`, [x, z], [x, z])
    Object.assign(p.pieces.at(-1)!, sill === undefined ? { rotation } : { rotation, sill })
  }
  for (const item of p.pieces)
    if (item.model === 'rugRectangle')
      item.finishes = { all: sampleFinish('floor-carpet-beige', '#e8e4da', 0.94, 0, 0.76) }
  const r = rooms(p)[0]
  p.names[r.id] = 'Sala y comedor'
  p.floors[r.id] = sampleFinish('floor-light-oak', '#ffffff', 0.67, 0, 2)
  p.pieces[2].finishes = { all: sampleFinish('paint', '#efece6') }
  return p
}
