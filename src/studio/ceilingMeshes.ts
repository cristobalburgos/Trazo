import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { boards, ceilingOf, ceilingSpots, pergolaCells, screenOf } from './ceilings'
import { warm } from './landMeshes'
import type { Piece } from './model'

// Cada techo o celosía se arma con pocas mallas: las piezas del mismo material se fusionan.
// Las partes de madera reciben el acabado del elemento; estructura, lamas y luces quedan
// marcadas como trim y conservan su color.
type Parts = T.BufferGeometry[]
function block(parts: Parts, x: number, y: number, z: number, w: number, h: number, d: number, tilt = 0, axis = 'x') {
  if (Math.min(w, h, d) < 0.0005) return
  const geo = new T.BoxGeometry(w, h, d)
  if (tilt)
    geo.applyMatrix4(
      new T.Matrix4().makeRotationAxis(
        new T.Vector3(...((axis === 'x' ? [1, 0, 0] : [0, 0, 1]) as [number, number, number])),
        tilt,
      ),
    )
  geo.translate(x, y, z)
  parts.push(geo)
}
function solid(g: T.Group, parts: Parts, material: T.Material, trim: boolean, grain?: T.Vector3, shadow = true) {
  if (!parts.length) return
  const geo = mergeGeometries(parts)
  parts.forEach((p) => p.dispose())
  const mesh = new T.Mesh(geo, material)
  mesh.castShadow = shadow
  mesh.receiveShadow = true
  if (trim) mesh.userData.trim = true
  if (grain) mesh.userData.grain = grain
  g.add(mesh)
  return mesh
}
const plain = (color: string, rough = 0.7, metal = 0) =>
  new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal })

export type LightBudget = { spots: number }

function downlights(g: T.Group, spots: [number, number][], y: number, a: Piece, night: boolean, budget: LightBudget) {
  const spec = ceilingOf(a)
  if (!spots.length) return
  const rims: Parts = [],
    discs: Parts = []
  for (const [x, z] of spots) {
    const rim = new T.CylinderGeometry(0.07, 0.07, 0.006, 24)
    rim.translate(x, y - 0.003, z)
    rims.push(rim)
    const disc = new T.CylinderGeometry(0.052, 0.052, 0.004, 24)
    disc.translate(x, y - 0.0075, z)
    discs.push(disc)
  }
  const color = warm(spec.kelvin)
  solid(g, rims, plain('#f1f0ec', 0.35, 0.2), true, undefined, false)
  const glow = new T.MeshStandardMaterial({
    color: spec.lit ? color : new T.Color('#e4e2dc'),
    emissive: spec.lit ? color : new T.Color('#000000'),
    emissiveIntensity: spec.lit ? (night ? 3.2 : 1.4) : 0,
    roughness: 0.3,
  })
  solid(g, discs, glow, true, undefined, false)
  if (!spec.lit) return
  for (const [x, z] of spots) {
    if (budget.spots <= 0) break
    budget.spots--
    const spot = new T.SpotLight(color, night ? 7 : 2.2, 0, 1.05, 0.75, 2)
    spot.position.set(x, y - 0.01, z)
    spot.target.position.set(x, y - 2, z)
    g.add(spot, spot.target)
  }
}

export function ceilingMesh(g: T.Group, a: Piece, night: boolean, budget: LightBudget) {
  const spec = ceilingOf(a),
    { width: w, depth: d, height: h } = a,
    y0 = a.sill ?? 0
  const wood: Parts = [],
    dark: Parts = [],
    blades: Parts = []
  const skin = Math.min(0.012, h / 3)
  const along = new T.Vector3(...((spec.cross ? [0, 0, 1] : [1, 0, 0]) as [number, number, number]))
  const spots = ceilingSpots(a)
  if (spec.style === 'reticula') {
    const beam = Math.min(0.07, w / 8, d / 8)
    const { nx, nz, cw, cd, cells } = pergolaCells(w, d, spec.module)
    for (let i = 0; i <= nx; i++) block(dark, -w / 2 + i * cw, y0 + h / 2, 0, beam, h, d)
    for (let j = 0; j <= nz; j++) block(dark, 0, y0 + h / 2 - 0.0005, -d / 2 + j * cd, w, h - 0.001, beam)
    for (const { x: cx, z: cz, wood: panel } of cells) {
      if (panel) {
        // Panel de madera casi a ras de la cara inferior de las vigas.
        block(wood, cx, y0 + 0.02, cz, cw - beam, 0.02, cd - beam)
        continue
      }
      // Lamas de aluminio inclinadas y separadas, paralelas a las tablillas: dejan pasar luz.
      const span = spec.cross ? cw - beam : cd - beam,
        len = spec.cross ? cd - beam : cw - beam
      const n = Math.max(2, Math.round(span / 0.16))
      for (let k = 0; k < n; k++) {
        const off = -span / 2 + ((k + 0.5) * span) / n
        if (spec.cross) block(blades, cx + off, y0 + h * 0.6, cz, 0.1, 0.012, len, 0.35, 'z')
        else block(blades, cx, y0 + h * 0.6, cz + off, len, 0.012, 0.1, 0.35, 'x')
      }
    }
    solid(g, blades, plain('#ebeae5', 0.42, 0.35), true)
    solid(g, wood, new T.MeshStandardMaterial({ color: '#a85d36', roughness: 0.5 }), false, along)
    solid(g, dark, plain(a.color, 0.55, 0.3), true)
    downlights(g, spots, y0 + 0.01, a, night, budget)
  } else {
    if (spec.style === 'liso') block(wood, 0, y0 + skin / 2, 0, w, skin, d)
    else {
      const span = spec.cross ? w : d
      const { n, step, width } = boards(span, spec.board, spec.gap)
      for (let i = 0; i < n; i++) {
        const off = -span / 2 + (i + 0.5) * step
        if (spec.cross) block(wood, off, y0 + skin / 2, 0, width, skin, d)
        else block(wood, 0, y0 + skin / 2, off, w, skin, width)
      }
    }
    // Losa o estructura sobre el cielo; se ve entre juntas y desde arriba.
    block(dark, 0, y0 + skin + (h - skin) / 2, 0, w, Math.max(0.002, h - skin), d)
    solid(g, wood, new T.MeshStandardMaterial({ color: '#a85d36', roughness: 0.5 }), false, along)
    solid(g, dark, plain(a.color, 0.8), true)
    downlights(g, spots, y0, a, night, budget)
  }
  if (spec.frame) {
    const f: Parts = [],
      t = 0.04,
      drop = 0.05
    const fy = y0 - drop + (h + drop) / 2,
      fh = h + drop
    block(f, 0, fy, -d / 2 - t / 2, w + 2 * t, fh, t)
    block(f, 0, fy, d / 2 + t / 2, w + 2 * t, fh, t)
    block(f, -w / 2 - t / 2, fy, 0, t, fh, d)
    block(f, w / 2 + t / 2, fy, 0, t, fh, d)
    solid(g, f, plain(a.color, 0.5, 0.35), true)
  }
}

export function screenMesh(g: T.Group, a: Piece) {
  const spec = screenOf(a),
    { width: w, depth: d, height: h } = a,
    y0 = a.sill ?? 0
  const slats: Parts = [],
    back: Parts = []
  const { n, step, width } = boards(w, spec.slat, spec.gap)
  const front = spec.backing ? d * 0.6 : d
  for (let i = 0; i < n; i++) block(slats, -w / 2 + (i + 0.5) * step, y0 + h / 2, (d - front) / 2, width, h, front)
  if (spec.backing) block(back, 0, y0 + h / 2, -d / 2 + (d - front) / 2, w, h, d - front)
  solid(g, slats, plain(a.color, 0.55), false, new T.Vector3(0, 1, 0))
  const base = new T.Color(a.color).multiplyScalar(0.45)
  solid(g, back, plain('#' + base.getHexString(), 0.8), true)
}
