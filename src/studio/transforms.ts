import { type Project, type Piece, uid, corners, sample, rooms, blank, rectangle, aperture, type Tool } from './model'
import type { FixtureSpec } from './fixtures'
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
      if ((a.level ?? '') !== (b.level ?? '')) continue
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
  // Sala y comedor de 6 × 4 m con piezas modernas propias (línea 2026).
  let p: Project = { ...sample(), name: 'Sala moderna' }
  p = place(p, [
    ['model:rugRectangle', 1.65, 2.0, -Math.PI / 2],
    ['fx:fx_tvUnit_wood-walnut_acanalado', 0.285, 2.0, -Math.PI / 2],
    ['fx:fx_tv_65_0', 0.1, 2.0, -Math.PI / 2, { sill: 1.0 }],
    ['fx:fx_sofaCurve_boucle-crema_1', 2.95, 2.0, Math.PI / 2],
    ['fx:fx_coffeeTable_travertine_0', 1.65, 2.0, 0],
    ['fx:fx_armchair_terciopelo-salvia_0', 1.8, 3.3, 0.35],
    ['fx:fx_shelving_1_wood-walnut_negro', 0.75, 3.735, 0],
    ['fx:fx_floorLamp_1_laton', 3.25, 3.55, 0],
    ['fx:fx_diningTable_travertine_0', 4.85, 2.0, -Math.PI / 2],
    ['fx:fx_diningChair_boucle-arena_0_wood-walnut', 5.6, 1.5, Math.PI / 2],
    ['fx:fx_diningChair_boucle-arena_0_wood-walnut', 5.6, 2.5, Math.PI / 2],
    ['fx:fx_diningChair_boucle-arena_0_wood-walnut', 4.1, 1.5, -Math.PI / 2],
    ['fx:fx_diningChair_boucle-arena_0_wood-walnut', 4.1, 2.5, -Math.PI / 2],
    ['fx:fx_diningChair_boucle-arena_0_wood-walnut', 4.85, 3.3, 0],
    ['fx:fx_diningChair_boucle-arena_0_wood-walnut', 4.85, 0.84, Math.PI],
    ['fx:fx_pendant_0_laton', 4.85, 1.6, 0],
    ['fx:fx_pendant_0_laton', 4.85, 2.4, 0],
    ['fx:fx_sideboard_wood-walnut_acanalado', 4.85, 0.305, Math.PI, { width: 1.6 }],
    ['model:potted_plant_02', 5.55, 3.55, 0],
  ])
  for (const item of p.pieces)
    if (item.model === 'rugRectangle') item.finishes = { all: sampleFinish('floor-carpet-beige', '#ece6da', 0.94, 0, 0.76) }
  const r = rooms(p)[0]
  p.names[r.id] = 'Sala y comedor'
  p.floors[r.id] = sampleFinish('floor-light-oak', '#ffffff', 0.6, 0, 2)
  return p
}
// Dormitorio principal de 4 × 3,6 m: cama tapizada, veladores, closet corredizo y TV.
export function bedroomReal() {
  const pieces = rectangle([0, 0], [4, 3.6])
  pieces.push(aperture(pieces[0], 'door', [3.5, 0]), aperture(pieces[1], 'window', [4, 1.9]))
  let p: Project = { ...blank('Dormitorio moderno'), pieces }
  p = place(p, [
    ['fx:fx_bed_boucle-arena_1', 2.0, 2.45, 0],
    ['fx:fx_nightstand_wood-walnut_acanalado', 0.8, 3.325, 0],
    ['fx:fx_nightstand_wood-walnut_acanalado', 3.2, 3.325, 0],
    ['fx:fx_tableLamp_0_laton', 0.8, 3.3, 0],
    ['fx:fx_tableLamp_0_laton', 3.2, 3.3, 0],
    ['fx:fx_closetSliding_wood-walnut_acanalado_gola_0', 0.4, 1.35, -Math.PI / 2],
    ['fx:fx_tvUnit_greige_acanalado', 2.0, 0.285, Math.PI, { width: 1.6 }],
    ['fx:fx_tv_55_0', 2.0, 0.1, Math.PI, { sill: 1.05 }],
    ['fx:fx_armchair_boucle-crema_0', 3.35, 2.0, Math.PI / 2],
    ['model:potted_plant_04', 2.6, 0.3, 0, { sill: 0.59 }],
  ])
  const r = rooms(p)[0]
  p.names[r.id] = 'Dormitorio'
  p.floors[r.id] = sampleFinish('floor-light-oak', '#ffffff', 0.6, 0, 2)
  return p
}

type Spot = [tool: Tool, x: number, z: number, rotation: number, extra?: Omit<Partial<Piece>, 'furniture'> & { furniture?: Partial<FixtureSpec> }]
function place(p: Project, spots: Spot[]) {
  for (const [tool, x, z, rotation, extra] of spots) {
    const n = p.pieces.length
    p = insert(p, tool, [x, z], [x, z])
    if (p.pieces.length === n) throw Error('Pieza desconocida: ' + tool)
    const a = p.pieces.at(-1)!
    Object.assign(a, { rotation }, extra, extra?.furniture ? { furniture: { ...a.furniture, ...extra.furniture } } : {})
  }
  return p
}
// Cocina de 6 × 4 m con muebles paramétricos: nogal abajo, blanco arriba, isla en cascada.
export function kitchenReal() {
  let p: Project = { ...sample(), name: 'Cocina realista' }
  const back = 3.925,
    low = back - 0.3,
    up = back - 0.175
  const lo = (t: string): Tool => `fx:fx_${t}_wood-walnut_liso_gola`
  p = place(p, [
    ['fx:fx_fridgeTower_wood-walnut_liso_gola', 0.425, back - 0.31, 0],
    ['fx:fx_ovenTower_wood-walnut_liso_gola', 1.075, low, 0],
    [lo('drawerBase'), 1.675, low, 0],
    [lo('baseCabinet'), 2.2625, low, 0, { width: 0.575 }],
    [lo('sinkBase'), 3, low, 0],
    [lo('cooktopBase'), 3.75, low, 0],
    [lo('baseCabinet'), 4.45, low, 0],
    [lo('drawerBase'), 5.15, low, 0],
    [lo('baseCabinet'), 5.6875, low, 0, { width: 0.475 }],
    ['fx:fx_wallCabinet_blanco-mate_liso_gola', 1.775, up, 0],
    ['fx:fx_wallCabinet_wood-walnut_vidrio_negro', 4.45, up, 0],
    ['fx:fx_wallCabinet_wood-walnut_vidrio_negro', 5.25, up, 0],
    ['fx:fx_island_wood-walnut_liso_gola', 3.2, 1.6, 0, { furniture: { variant: 1 } }],
    ['fx:fx_barStool_boucle-arena_0_laton', 2.65, 2.33, 0],
    ['fx:fx_barStool_boucle-arena_0_laton', 3.2, 2.33, 0],
    ['fx:fx_barStool_boucle-arena_0_laton', 3.75, 2.33, 0],
    ['model:wooden_cutting_board', 1.65, low, 0.15, { sill: 0.9 }],
    ['model:ceramic_vase_01', 5.2, low - 0.05, 0.4, { sill: 0.9 }],
    ['model:wooden_bowl_02', 3.0, 1.55, 0, { sill: 0.92 }],
    ['model:wine_bottles_01', 4.75, low - 0.08, 0, { sill: 0.9 }],
    ['model:potted_plant_04', 5.7, low, 0, { sill: 0.9 }],
    ['fx:fx_pendant_0_laton', 2.75, 1.6, 0],
    ['fx:fx_pendant_0_laton', 3.65, 1.6, 0],
  ])
  const r = rooms(p)[0]
  p.names[r.id] = 'Cocina'
  p.floors[r.id] = sampleFinish('floor-light-oak', '#ffffff', 0.6, 0, 2)
  return p
}
// Baño principal de 4 × 2,8 m: tina, ducha, vanitorio doble con espejo e inodoro.
export function bathReal() {
  const pieces = rectangle([0, 0], [4, 2.8])
  pieces.push(aperture(pieces[0], 'door', [3, 0]), aperture(pieces[2], 'window', [0.95, 2.8]))
  let p: Project = { ...blank('Baño realista'), pieces }
  p = place(p, [
    ['fx:fx_bathtub_0_cromo', 0.95, 2.325, 0],
    ['fx:fx_shower_0_negro', 3.325, 2.275, 0],
    ['fx:fx_vanity_wood-ash_listones_0', 1.15, 0.325, Math.PI, { width: 1.2 }],
    ['fx:fx_mirror_1_negro', 1.15, 0.095, Math.PI, { width: 1.0 }],
    ['fx:fx_toilet_1_negro', 3.595, 1.3, Math.PI / 2],
    ['model:potted_plant_04', 0.2, 1.6, 0],
    ['model:wicker_basket_01', 2.4, 0.25, 0],
  ])
  const r = rooms(p)[0]
  p.names[r.id] = 'Baño'
  p.floors[r.id] = sampleFinish('floor-marble-white', '#ffffff', 0.3, 0, 1)
  return p
}
