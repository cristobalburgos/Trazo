import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { FixtureSpec } from './fixtures'
import {
  blackGlass,
  box,
  ceramic,
  counterMat,
  cyl,
  fabricMat,
  frontMat,
  lathe,
  led,
  meterUV,
  metalMat,
  panel,
  plain,
  shared,
  tube,
  type Ctx,
} from './fixtureMeshes'

// Piezas modernas propias (línea 2026): sala, comedor, dormitorio, electrónica, electrohogar y luces.
// Mismas reglas que fixtureMeshes: frente hacia +Z, piso en y = 0, centradas en x y z.

const add = (c: Ctx, geo: T.BufferGeometry, mat: T.Material, shadow = true) => {
  const m = new T.Mesh(geo, mat)
  m.castShadow = shadow
  m.receiveShadow = true
  c.g.add(m)
  return m
}
// Cojín o bloque tapizado: caja con cantos muy redondeados.
function soft(c: Ctx, w: number, h: number, d: number, x: number, y: number, z: number, mat: T.Material, r = 0.05, rotX = 0, rotY = 0) {
  const rr = Math.min(r, w / 2.05, h / 2.05, d / 2.05)
  const geo = new RoundedBoxGeometry(w, h, d, 5, rr)
  meterUV(geo, 1.1, false)
  if (rotX) geo.rotateX(rotX)
  if (rotY) geo.rotateY(rotY)
  geo.translate(x, y, z)
  return add(c, geo, mat)
}
// Prisma vertical a partir de un contorno en planta (x, z), con cantos biselados.
function prism(c: Ctx, pts: [number, number][], y0: number, h: number, mat: T.Material, bevel = 0.01, uvTile = 1.1) {
  const b = Math.min(bevel, h / 2.2)
  const shape = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z)))
  const geo = new T.ExtrudeGeometry(shape, {
    depth: Math.max(0.001, h - 2 * b),
    bevelEnabled: b > 0.0005,
    bevelSize: b,
    bevelThickness: b,
    bevelSegments: 4,
    bevelOffset: -b,
    curveSegments: 48,
  })
  geo.rotateX(-Math.PI / 2)
  geo.translate(0, y0 + b, 0)
  geo.computeVertexNormals()
  meterUV(geo, uvTile, false)
  return add(c, geo, mat)
}
const ellipse = (rx: number, rz: number, cx = 0, cz = 0, n = 64): [number, number][] =>
  Array.from({ length: n }, (_, i) => [cx + rx * Math.cos((i / n) * Math.PI * 2), cz + rz * Math.sin((i / n) * Math.PI * 2)])
// Estadio (rectángulo con extremos redondos) o rectángulo de esquinas redondeadas.
function rounded(w: number, d: number, r: number, n = 12): [number, number][] {
  r = Math.min(r, w / 2, d / 2)
  const out: [number, number][] = []
  const corners: [number, number, number][] = [
    [w / 2 - r, d / 2 - r, 0],
    [-w / 2 + r, d / 2 - r, Math.PI / 2],
    [-w / 2 + r, -d / 2 + r, Math.PI],
    [w / 2 - r, -d / 2 + r, (3 * Math.PI) / 2],
  ]
  for (const [cx, cz, a0] of corners) for (let i = 0; i <= n; i++) out.push([cx + r * Math.cos(a0 + (i / n) * (Math.PI / 2)), cz + r * Math.sin(a0 + (i / n) * (Math.PI / 2))])
  return out
}
// Sector de anillo en planta: centro (0, cz), radios r0 < r1, abierto hacia +Z.
function arcRing(r0: number, r1: number, half: number, cz: number, n = 56): [number, number][] {
  const out: [number, number][] = []
  for (let i = 0; i <= n; i++) {
    const a = -half + (2 * half * i) / n
    out.push([r1 * Math.sin(a), cz - r1 * Math.cos(a)])
  }
  for (let i = n; i >= 0; i--) {
    const a = -half + (2 * half * i) / n
    out.push([r0 * Math.sin(a), cz - r0 * Math.cos(a)])
  }
  return out
}
const opal = () => shared('opal', () => new T.MeshPhysicalMaterial({ color: '#fffaf0', emissive: '#fff1d6', emissiveIntensity: 0.85, roughness: 0.4 }))
const dark = () => plain('plinth', '#2a2b2d', 0.7)
// Patas cónicas de madera o metal.
function legs(c: Ctx, w: number, d: number, h: number, mat: T.Material, inset = 0.05, r0 = 0.018, r1 = 0.012, splay = 0) {
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const geo = new T.CylinderGeometry(r0, r1, h, 16)
      geo.translate(0, -h / 2, 0)
      if (splay) {
        geo.rotateZ(-sx * splay)
        geo.rotateX(sz * splay)
      }
      geo.translate(sx * (w / 2 - inset), h, sz * (d / 2 - inset))
      add(c, geo, mat)
    }
}

// ---------- Sala ----------
function sofaCurve(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const f = fabricMat(s.fabric)
  const half = s.variant === 0 ? (72 * Math.PI) / 180 : (48 * Math.PI) / 180
  const R = w / 2 / Math.sin(half)
  const sd = Math.min(0.92, d * 0.8)
  const used = R * (1 - Math.cos(half)) + sd * Math.cos(half)
  const k = Math.min(1, d / used)
  const g = new T.Group()
  g.scale.z = k
  const cc: Ctx = { g }
  const cz = -d / 2 / k + R
  const seatH = 0.43,
    baseH = 0.13,
    backT = 0.24
  // Base retranqueada, asiento continuo en tres cojines, respaldo envolvente con canto suave.
  prism(cc, arcRing(R - sd + 0.06, R - 0.04, half * 0.98, cz), 0, baseH, dark(), 0.005)
  const n = 3
  for (let i = 0; i < n; i++) {
    const a0 = -half + (2 * half * i) / n,
      a1 = a0 + (2 * half) / n
    const ring = arcRing(R - sd, R - backT + 0.02, (a1 - a0) / 2 - 0.004, 0).map(([x, z]): [number, number] => {
      const a = (a0 + a1) / 2,
        cs = Math.cos(a),
        sn = Math.sin(a)
      return [x * cs - z * sn, x * sn + z * cs + cz]
    })
    prism(cc, ring, baseH, seatH - baseH, f, 0.055)
  }
  prism(cc, arcRing(R - backT, R, half, cz), baseH, h - baseH, f, 0.09)
  // Cojines de respaldo inclinados hacia el centro.
  for (const a of [-half * 0.55, 0, half * 0.55]) {
    const r = R - backT - 0.07
    soft(cc, 0.5, 0.44, 0.16, r * Math.sin(a), seatH + 0.2, cz - r * Math.cos(a), f, 0.07, -0.18, -a)
  }
  c.g.add(g)
}
function sofaModular(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const f = fabricMat(s.fabric)
  const armW = 0.22,
    baseH = 0.24,
    seatH = 0.42,
    chaise = s.variant === 1
  const mainD = chaise ? Math.min(1.05, d * 0.64) : d
  const zMain = -d / 2 + mainD / 2
  // Zócalo oculto y bases bajas.
  box(c, w - 0.1, 0.05, mainD - 0.1, 0, 0.025, zMain, metalMat(s.metal === 'laton' ? 'laton' : 'negro'), 0.004)
  soft(c, w, baseH - 0.05, mainD, 0, 0.05 + (baseH - 0.05) / 2, zMain, f, 0.035)
  if (chaise) {
    const cw = Math.min(0.95, (w - 2 * armW) / 2)
    soft(c, cw, baseH - 0.05, d - mainD + 0.02, w / 2 - armW - cw / 2, 0.05 + (baseH - 0.05) / 2, -d / 2 + mainD + (d - mainD) / 2 - 0.01, f, 0.035)
    soft(c, cw - 0.02, seatH - baseH, d - mainD - 0.01, w / 2 - armW - cw / 2, baseH + (seatH - baseH) / 2, -d / 2 + mainD + (d - mainD) / 2 - 0.005, f, 0.07)
    box(c, cw - 0.12, 0.04, d - mainD - 0.12, w / 2 - armW - cw / 2, 0.025, -d / 2 + mainD + (d - mainD) / 2, dark(), 0.004)
  }
  // Brazos anchos y bajos.
  for (const sx of [-1, 1]) soft(c, armW, h * 0.78, mainD, sx * (w / 2 - armW / 2), (h * 0.78) / 2, zMain, f, 0.08)
  // Cojines de asiento y de respaldo.
  const inner = w - 2 * armW,
    n = Math.max(2, Math.round(inner / 0.95)),
    cw = inner / n
  const seatD = mainD - 0.26
  for (let i = 0; i < n; i++) {
    const x = -inner / 2 + cw * (i + 0.5)
    soft(c, cw - 0.012, seatH - baseH, seatD, x, baseH + (seatH - baseH) / 2, -d / 2 + 0.25 + seatD / 2, f, 0.07)
    soft(c, cw - 0.03, h - seatH + 0.08, 0.22, x, seatH + (h - seatH) / 2 - 0.02, -d / 2 + 0.14, f, 0.09, -0.12)
  }
  soft(c, inner, h - baseH, 0.14, 0, baseH + (h - baseH) / 2 - 0.04, -d / 2 + 0.07, f, 0.05)
}
function armchair(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const f = fabricMat(s.fabric)
  if (s.variant === 0) {
    // Sillón envolvente redondo: carcasa curva continua y cojín de asiento.
    const R = Math.min(w, d) / 2,
      half = (125 * Math.PI) / 180
    prism(c, ellipse(R * 0.82, R * 0.82), 0, 0.1, dark(), 0.004)
    prism(c, ellipse(R - 0.03, R - 0.03), 0.06, 0.34, f, 0.06)
    prism(c, arcRing(R - 0.17, R, half, 0), 0.06, h - 0.06, f, 0.085)
    prism(c, ellipse(R - 0.12, R - 0.12, 0, 0.03), 0.38, 0.1, f, 0.05)
    return
  }
  // Sillón bajo con brazos de madera maciza.
  const wood = frontMat(s.front)
  for (const sx of [-1, 1]) {
    box(c, 0.05, h * 0.72, d, sx * (w / 2 - 0.025), (h * 0.72) / 2, 0, wood, 0.02)
  }
  box(c, w - 0.1, 0.035, d - 0.08, 0, 0.2, 0, wood, 0.01)
  soft(c, w - 0.12, 0.16, d - 0.14, 0, 0.3, 0.03, f, 0.06)
  soft(c, w - 0.14, h - 0.32, 0.16, 0, 0.28 + (h - 0.3) / 2, -d / 2 + 0.12, f, 0.07, -0.2)
}
function coffeeTable(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const top = counterMat(s.top),
    base = frontMat(s.front)
  const t = 0.045
  switch (s.variant) {
    case 0: {
      // Monolito redondo: sobre y pedestal del mismo material.
      prism(c, ellipse(w / 2, d / 2), h - t, t, top, 0.012)
      prism(c, ellipse(w * 0.3, d * 0.3), 0, h - t, top, 0.01)
      break
    }
    case 1: {
      prism(c, ellipse(w / 2, d / 2), h - t, t, top, 0.012)
      prism(c, ellipse(w * 0.28, d * 0.3, -w * 0.18), 0, h - t, top, 0.008)
      prism(c, ellipse(w * 0.16, d * 0.22, w * 0.26), 0, h - t, top, 0.008)
      break
    }
    case 2: {
      // Rectangular baja de bloques.
      prism(c, rounded(w, d, 0.05), h - 0.06, 0.06, top, 0.008)
      for (const sx of [-1, 1]) prism(c, rounded(0.18, d - 0.08, 0.02).map(([x, z]): [number, number] => [x + sx * (w / 2 - 0.16), z]), 0, h - 0.06, top, 0.006)
      break
    }
    default: {
      // Nido: dos mesas redondas a distinta altura.
      const r1 = Math.min(w, d) * 0.36,
        r2 = Math.min(w, d) * 0.26
      prism(c, ellipse(r1, r1, -w / 2 + r1, -d / 2 + r1 + 0.02), h - 0.03, 0.03, top, 0.008)
      cyl(c, 0.025, h - 0.03, -w / 2 + r1, (h - 0.03) / 2, -d / 2 + r1 + 0.02, base, 'y', 20)
      prism(c, ellipse(r1 * 0.5, r1 * 0.5, -w / 2 + r1, -d / 2 + r1 + 0.02), 0, 0.02, base, 0.006)
      prism(c, ellipse(r2, r2, w / 2 - r2, d / 2 - r2), h * 0.72 - 0.03, 0.03, top, 0.008)
      cyl(c, 0.022, h * 0.72 - 0.03, w / 2 - r2, (h * 0.72 - 0.03) / 2, d / 2 - r2, base, 'y', 20)
      prism(c, ellipse(r2 * 0.5, r2 * 0.5, w / 2 - r2, d / 2 - r2), 0, 0.02, base, 0.006)
    }
  }
  decor(c, s, Math.min(w, d) * 0.15, h, 0)
}
// Pequeño bodegón: libros y un jarrón de cerámica.
function decor(c: Ctx, s: FixtureSpec, x: number, y: number, z: number) {
  const book = plain('book-a', '#cdbfa8', 0.8),
    book2 = plain('book-b', '#3e4a44', 0.8)
  box(c, 0.24, 0.025, 0.18, x - 0.12, y + 0.0125, z, book, 0.002)
  box(c, 0.22, 0.02, 0.16, x - 0.12, y + 0.035, z, book2, 0.002)
  lathe(c, [[0, 0], [0.04, 0], [0.055, 0.05], [0.04, 0.12], [0.022, 0.15], [0.026, 0.16], [0, 0.16]], s.top === 'marble-black' ? ceramic() : plain('stoneware', '#5b4a3c', 0.85), 1, 1, x + 0.1, y, z, 28)
}
function sideTable(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const top = counterMat(s.top)
  if (s.variant === 0) {
    prism(c, ellipse(w / 2, d / 2), 0, h, top, 0.015)
    lathe(c, [[0, 0], [0.035, 0], [0.045, 0.04], [0.03, 0.1], [0.016, 0.13], [0.02, 0.14], [0, 0.14]], ceramic(), 1, 1, w * 0.12, h, 0, 28)
    return
  }
  const base = frontMat(s.front)
  prism(c, ellipse(w / 2, d / 2), h - 0.03, 0.03, top, 0.008)
  cyl(c, 0.03, h - 0.05, 0, (h - 0.05) / 2 + 0.02, 0, base, 'y', 24)
  prism(c, ellipse(w * 0.32, d * 0.32), 0, 0.025, base, 0.008)
}
// Cuerpo con frentes (acanalado, liso o listones) sin tiradores.
function casework(c: Ctx, s: FixtureSpec, w: number, d: number, h: number, y0: number, n: number, drawers = false) {
  const f = frontMat(s.front)
  box(c, w, h, d - 0.02, 0, y0 + h / 2, -0.01, f, 0.004)
  const gap = 0.004,
    zf = d / 2 - 0.02,
    open = { side: 0 as const, drawer: drawers }
  const ss = { ...s, handle: 'gola' as const }
  if (drawers) {
    const dh = (h - gap * (n + 1)) / n
    for (let i = 0; i < n; i++) panel(c, ss, w - 2 * gap, dh, 0, y0 + gap + dh / 2 + i * (dh + gap), zf, open)
  } else {
    const dw = (w - gap * (n + 1)) / n
    for (let i = 0; i < n; i++) panel(c, ss, dw, h - 2 * gap, -w / 2 + gap + dw / 2 + i * (dw + gap), y0 + h / 2, zf, open)
  }
}
function tvUnit(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  casework(c, s, w, d, h, 0, Math.max(2, Math.round(w / 0.5)))
  // Luz LED bajo el mueble flotante.
  box(c, w - 0.1, 0.006, 0.02, 0, -0.003, d / 2 - 0.08, led(), 0)
}
function sideboard(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const legH = 0.14,
    t = 0.03
  casework(c, s, w, d, h - legH - t, legH, Math.max(2, Math.round(w / 0.45)))
  prism(c, rounded(w + 0.02, d + 0.01, 0.01), h - t, t, counterMat(s.top), 0.004)
  legs(c, w, d, legH, metalMat('negro'), 0.08, 0.012, 0.012)
  decor(c, s, w * 0.25, h, 0)
}
function nightstand(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const t = 0.025
  box(c, w - 0.08, 0.06, d - 0.08, 0, 0.03, -0.02, dark(), 0.004)
  casework(c, s, w, d, h - 0.06 - t, 0.06, 2, true)
  prism(c, rounded(w, d, 0.04), h - t, t, counterMat(s.top), 0.006)
}
function shelving(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const wood = frontMat(s.front),
    m = metalMat(s.metal)
  const levels = Math.max(3, Math.round(h / 0.38))
  if (s.variant === 0) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(c, 0.02, h, 0.02, sx * (w / 2 - 0.01), h / 2, sz * (d / 2 - 0.01), m, 0.003)
    for (let i = 0; i < levels; i++) box(c, w - 0.01, 0.025, d - 0.01, 0, 0.08 + (i * (h - 0.11)) / (levels - 1), 0, wood, 0.004, false)
  } else {
    const t = 0.025
    for (const sx of [-1, 1]) box(c, t, h, d, sx * (w / 2 - t / 2), h / 2, 0, wood, 0.003)
    for (let i = 0; i < levels; i++) box(c, w - 2 * t, t, d, 0, t / 2 + (i * (h - t)) / (levels - 1), 0, wood, 0.003, false)
    // Divisiones verticales alternadas y una puerta corrediza metálica.
    for (let i = 0; i < levels - 1; i++) {
      const y = t + (i * (h - t)) / (levels - 1),
        hh = (h - t) / (levels - 1) - t
      box(c, t, hh, d - 0.02, (i % 2 ? 0.18 : -0.22) * w, y + hh / 2, -0.01, wood, 0.003)
      if (i === 1) box(c, w * 0.42, hh - 0.01, 0.012, w * 0.25, y + hh / 2, d / 2 - 0.01, m, 0.003)
    }
  }
  // Libros y objetos.
  const step = (h - 0.11) / (levels - 1)
  for (let i = 1; i < levels - 1; i++) {
    const y = (s.variant === 0 ? 0.08 + i * step + 0.0125 : 0.025 + i * ((h - 0.025) / (levels - 1)) + 0.0125) + 0.0005
    const x0 = (i % 2 ? -0.35 : 0.05) * w
    const colors = ['#d9cfbf', '#8a6f55', '#3f4a45', '#e8e3d9', '#b4573c']
    for (let k = 0; k < 6; k++) {
      const bh = 0.2 + ((k * 37) % 7) * 0.012
      box(c, 0.03, bh, d * 0.7, x0 + k * 0.034, y + bh / 2, -0.02, plain('book-' + (k % 5), colors[(k + i) % 5], 0.85), 0.002)
    }
    if (i % 2) lathe(c, [[0, 0], [0.05, 0], [0.06, 0.07], [0.03, 0.17], [0, 0.17]], ceramic(), 1, 1, w * 0.25, y, 0, 28)
  }
}

// ---------- Comedor ----------
function diningTable(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const top = counterMat(s.top),
    base = frontMat(s.front),
    t = 0.04
  if (s.variant === 0) {
    prism(c, rounded(w, d, d / 2), h - t, t, top, 0.012)
    for (const sx of [-1, 1]) prism(c, ellipse(d * 0.2, d * 0.2, sx * w * 0.26), 0, h - t, top === base ? base : top, 0.01)
  } else if (s.variant === 1) {
    prism(c, rounded(w, d, 0.03), h - t, t, top, 0.008)
    legs(c, w, d, h - t, base, 0.12, 0.03, 0.022)
  } else {
    prism(c, ellipse(w / 2, d / 2), h - t, t, top, 0.012)
    lathe(c, [[0, 0], [w * 0.26, 0], [w * 0.26, 0.02], [w * 0.1, 0.14], [w * 0.09, h - t - 0.1], [w * 0.16, h - t], [0, h - t]], top, 1, 1, 0, 0, 0, 48)
  }
  decor(c, s, 0, h, 0)
}
function diningChair(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const f = fabricMat(s.fabric),
    wood = frontMat(s.front)
  const seat = 0.46
  legs(c, w, d, seat - 0.06, wood, 0.05, 0.017, 0.012, 0.04)
  soft(c, w, 0.08, d - 0.04, 0, seat - 0.04, 0.02, f, 0.035)
  if (s.variant === 0) {
    // Respaldo curvo envolvente.
    const R = w * 0.62
    prism(c, arcRing(R - 0.05, R, 0.95, -d / 2 + R + 0.01), seat + 0.02, h - seat - 0.02, f, 0.022)
  } else {
    soft(c, w - 0.04, h - seat, 0.06, 0, seat + (h - seat) / 2, -d / 2 + 0.05, f, 0.025, -0.1)
  }
}
function barStool(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const f = fabricMat(s.fabric),
    m = metalMat(s.metal)
  const seat = s.variant === 0 ? 0.72 : h - 0.08
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) tube(c, [[sx * (w / 2 - 0.03), 0, sz * (d / 2 - 0.03)], [sx * (w / 2 - 0.07), seat - 0.04, sz * (d / 2 - 0.07)]], 0.011, m)
  // Reposapiés.
  const fr = new T.Mesh(new T.TorusGeometry(Math.min(w, d) / 2 - 0.045, 0.009, 10, 48), m)
  fr.rotation.x = Math.PI / 2
  fr.position.y = 0.3
  fr.castShadow = true
  c.g.add(fr)
  prism(c, ellipse(w / 2 - 0.02, d / 2 - 0.02), seat - 0.04, 0.08, f, 0.03)
  if (s.variant === 0) prism(c, arcRing(w / 2 - 0.06, w / 2 - 0.02, 1.0, 0), seat + 0.03, h - seat - 0.03, f, 0.018)
}

// ---------- Dormitorio ----------
function bed(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const f = fabricMat(s.fabric)
  const sheet = plain('sheet', '#f4f2ed', 0.95, { sheen: 0.3, sheenColor: new T.Color('#ffffff') })
  const duvet = fabricMat('lino-avena')
  const hb = 0.1,
    baseH = 0.32,
    bodyD = d - hb
  const zb = d / 2 - bodyD / 2
  if (s.variant === 2) {
    // Plataforma flotante con luz bajo la base y cabecera baja de madera.
    box(c, w - 0.3, 0.12, bodyD - 0.3, 0, 0.06, zb, dark(), 0.004)
    box(c, w - 0.32, 0.006, 0.02, 0, 0.004, zb + bodyD / 2 - 0.17, led(), 0)
    box(c, w + 0.1, baseH - 0.12, bodyD + 0.05, 0, 0.12 + (baseH - 0.12) / 2, zb, frontMat(s.front), 0.01)
    box(c, w + 0.6, h * 0.62, hb, 0, (h * 0.62) / 2 + 0.12, -d / 2 + hb / 2, frontMat(s.front), 0.01)
    soft(c, w + 0.5, h * 0.42, 0.08, 0, 0.12 + baseH + h * 0.12, -d / 2 + hb + 0.03, f, 0.03)
  } else {
    soft(c, w, baseH - 0.04, bodyD, 0, 0.04 + (baseH - 0.04) / 2, zb, f, 0.04)
    box(c, w - 0.2, 0.04, bodyD - 0.2, 0, 0.02, zb, dark(), 0.004)
    if (s.variant === 0) {
      // Cabecera de canto curvo.
      soft(c, w + 0.16, h, hb, 0, h / 2, -d / 2 + hb / 2, f, 0.05)
      soft(c, w + 0.04, h - 0.1, 0.04, 0, h / 2 + 0.03, -d / 2 + hb + 0.01, f, 0.02)
    } else {
      // Cabecera acanalada de canales verticales.
      box(c, w + 0.12, h, 0.05, 0, h / 2, -d / 2 + 0.025, f, 0.01)
      const n = Math.round((w + 0.1) / 0.16)
      for (let i = 0; i < n; i++) soft(c, (w + 0.1) / n - 0.006, h - 0.04, 0.07, -(w + 0.1) / 2 + ((w + 0.1) / n) * (i + 0.5), h / 2, -d / 2 + 0.06, f, 0.033)
    }
  }
  // Colchón, edredón doblado y almohadas.
  const top = baseH + 0.22
  soft(c, w - 0.04, 0.22, bodyD - 0.04, 0, baseH + 0.11, zb, sheet, 0.05)
  soft(c, w + 0.02, 0.06, bodyD * 0.66, 0, top + 0.02, zb + bodyD * 0.17, duvet, 0.03)
  soft(c, w + 0.03, 0.07, 0.3, 0, top + 0.05, zb + bodyD * 0.17 - bodyD * 0.33 + 0.15, duvet, 0.035)
  const np = w > 1.3 ? 2 : 1
  for (let i = 0; i < np; i++) {
    const x = np === 1 ? 0 : (i - 0.5) * (w / 2)
    soft(c, w / np - 0.12, 0.14, 0.42, x, top + 0.07, -d / 2 + hb + 0.25, sheet, 0.06, -0.35)
    soft(c, w / np - 0.3, 0.12, 0.3, x, top + 0.1, -d / 2 + hb + 0.42, fabricMat(s.fabric === 'boucle-crema' ? 'terciopelo-salvia' : 'boucle-crema'), 0.05, -0.25)
  }
}

// ---------- Electrónica ----------
function tv(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const m = metalMat('negro')
  const stand = s.variant === 1,
    y0 = stand ? 0.08 : 0,
    sh = h - y0,
    z = stand ? 0 : -d / 2 + 0.02
  box(c, w, sh, 0.024, 0, y0 + sh / 2, z, m, 0.004)
  box(c, w - 0.01, sh - 0.01, 0.003, 0, y0 + sh / 2, z + 0.0125, screen(), 0)
  if (stand) {
    box(c, w * 0.3, 0.012, Math.min(d, 0.24), 0, 0.006, 0, m, 0.004)
    box(c, 0.06, y0 + 0.1, 0.03, 0, (y0 + 0.1) / 2, -0.02, m, 0.004)
  } else box(c, w * 0.5, sh * 0.5, 0.02, 0, y0 + sh / 2, z - 0.02, m, 0.003)
}
// Pantalla apagada con un reflejo suave de la sala.
const screen = () =>
  shared('screen', () => {
    const m = new T.MeshPhysicalMaterial({ color: '#07080a', roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02 })
    if (typeof document === 'undefined') return m
    const cv = document.createElement('canvas')
    cv.width = 256
    cv.height = 144
    const ctx = cv.getContext('2d')
    if (!ctx) return m
    // Fondo de pantalla de bienvenida: degradado cálido y abstracto, sin marcas.
    const gr = ctx.createLinearGradient(0, 0, 256, 144)
    gr.addColorStop(0, '#1d2a3c')
    gr.addColorStop(0.55, '#5b4a6a')
    gr.addColorStop(1, '#d7905e')
    ctx.fillStyle = gr
    ctx.fillRect(0, 0, 256, 144)
    ctx.globalAlpha = 0.35
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.ellipse(170, 150, 150, 70, 0, 0, Math.PI * 2)
    ctx.fill()
    const t = new T.CanvasTexture(cv)
    t.colorSpace = T.SRGBColorSpace
    m.emissiveMap = t
    m.emissive.set('#ffffff')
    m.emissiveIntensity = 0.55
    return m
  })
function laptop(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const m = metalMat(s.metal)
  const t = 0.008
  if (s.variant === 1) {
    box(c, w, t, d, 0, t / 2, 0, m, 0.003)
    box(c, w, t, d, 0, t * 1.5 + 0.0005, 0, m, 0.003)
    return
  }
  box(c, w, t, d, 0, t / 2, 0, m, 0.003)
  box(c, w * 0.86, 0.001, d * 0.4, 0, t + 0.0005, -d * 0.08, plain('keys', '#1a1b1d', 0.6), 0)
  box(c, w * 0.36, 0.001, d * 0.22, 0, t + 0.0005, d * 0.3, plain('trackpad', '#9a9ca0', 0.3, { metalness: 0.6 }), 0.002)
  // Tapa abierta a 105°.
  const lid = new T.Group()
  lid.position.set(0, t, -d / 2)
  lid.rotation.x = (-15 * Math.PI) / 180
  const lc: Ctx = { g: lid }
  const lh = Math.min(h, d * 0.95)
  box(lc, w, lh, 0.005, 0, lh / 2, -0.0025, m, 0.002)
  box(lc, w - 0.012, lh - 0.016, 0.001, 0, lh / 2 + 0.002, 0.0006, screen(), 0)
  c.g.add(lid)
}
function phone(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const m = metalMat(s.metal)
  const geo = new RoundedBoxGeometry(w, h, d, 4, Math.min(0.009, h / 2.05))
  geo.translate(0, h / 2, 0)
  add(c, geo, m)
  box(c, w - 0.004, 0.001, d - 0.004, 0, h, 0, blackGlass(), 0.0004)
}

// ---------- Electrohogar ----------
const applianceBody = (k: FixtureSpec['metal']) =>
  k === 'negro'
    ? shared('app-black', () => new T.MeshPhysicalMaterial({ color: '#25272a', roughness: 0.35, metalness: 0.6, clearcoat: 0.4 }))
    : k === 'cromo'
      ? plain('app-white', '#f3f3f1', 0.25, { clearcoat: 0.8, clearcoatRoughness: 0.1 })
      : shared('app-inox', () => new T.MeshStandardMaterial({ color: '#c6c8ca', roughness: 0.38, metalness: 0.95 }))
function fridge(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const body = applianceBody(s.metal),
    gap = 0.006,
    zf = d / 2 - 0.04
  const bar = metalMat(s.metal === 'negro' ? 'negro' : 'acero')
  box(c, w, h - 0.02, d - 0.06, 0, 0.01 + (h - 0.02) / 2, -0.03, body, 0.01)
  box(c, w - 0.04, 0.04, 0.02, 0, 0.02, zf, dark(), 0.003)
  const door = (dw: number, dh: number, x: number, y: number, hx: number, hy: number, hl: number, vertical = true) => {
    box(c, dw, dh, 0.045, x, y, zf + 0.0225, body, 0.008)
    if (vertical) box(c, 0.018, hl, 0.025, hx, hy, zf + 0.06, bar, 0.006)
    else box(c, hl, 0.018, 0.025, hx, hy, zf + 0.06, bar, 0.006)
  }
  const y0 = 0.045,
    H = h - y0
  if (s.variant === 0) {
    const lw = w * 0.42 - gap,
      rw = w * 0.58 - gap
    door(lw, H - gap, -w / 2 + lw / 2 + gap / 2, y0 + H / 2, -w / 2 + lw - 0.04, y0 + H / 2, H * 0.55)
    door(rw, H - gap, w / 2 - rw / 2 - gap / 2, y0 + H / 2, w / 2 - rw + 0.04, y0 + H / 2, H * 0.55)
    // Dispensador de agua.
    box(c, lw * 0.5, 0.26, 0.01, -w / 2 + lw / 2, y0 + H * 0.62, zf + 0.05, plain('dispenser', '#121315', 0.4), 0.01)
  } else if (s.variant === 1) {
    const top = H * 0.64,
      dw = w / 2 - gap
    for (const k of [-1, 1]) door(dw, top - gap, k * (w / 4), y0 + H - top / 2, -k * 0.04 + k * 0.0, y0 + H - top * 0.45, top * 0.6)
    door(w - gap, H - top - gap, 0, y0 + (H - top) / 2, 0, y0 + H - top - 0.07, w * 0.7, false)
  } else {
    const top = H * 0.62
    door(w - gap, top - gap, 0, y0 + H - top / 2, w / 2 - 0.06, y0 + H - top * 0.35, top * 0.5)
    door(w - gap, H - top - gap, 0, y0 + (H - top) / 2, w / 2 - 0.06, y0 + H - top - 0.15, (H - top) * 0.5)
  }
}
function drum(c: Ctx, s: FixtureSpec, w: number, d: number, y0: number, h: number, dryer: boolean) {
  const body = frontMat(s.front),
    m = metalMat(s.metal)
  const zf = d / 2
  box(c, w, h - 0.004, d, 0, y0 + h / 2, 0, body, 0.012)
  // Panel de control, perilla y pantalla.
  box(c, w - 0.02, 0.1, 0.004, 0, y0 + h - 0.06, zf + 0.002, plain('panel-glass', '#1a1b1d', 0.2, { clearcoat: 1 }), 0.002)
  cyl(c, 0.028, 0.02, w * 0.18, y0 + h - 0.06, zf + 0.01, m, 'z', 32)
  box(c, 0.1, 0.03, 0.002, -w * 0.15, y0 + h - 0.06, zf + 0.005, plain('display', '#7fd0ff', 0.3, { emissive: '#3aa0e0', emissiveIntensity: 0.6 }), 0)
  box(c, 0.13, 0.04, 0.004, -w / 2 + 0.1, y0 + h - 0.06, zf + 0.004, body, 0.004)
  // Puerta redonda con aro metálico y vidrio ahumado.
  const r = Math.min(w * 0.36, (h - 0.15) * 0.42),
    cy = y0 + (h - 0.12) / 2
  const ring = new T.Mesh(new T.TorusGeometry(r, 0.022, 16, 64), m)
  ring.position.set(0, cy, zf + 0.015)
  ring.castShadow = true
  c.g.add(ring)
  const g = new T.Mesh(new T.CircleGeometry(r - 0.01, 64), dryer ? plain('dryer-glass', '#2b2e33', 0.1, { clearcoat: 1 }) : plain('washer-glass', '#3a4652', 0.06, { clearcoat: 1, transparent: true, opacity: 0.85 }))
  g.position.set(0, cy, zf + 0.012)
  c.g.add(g)
  const inner = new T.Mesh(new T.CircleGeometry(r * 0.75, 48), steelDrum())
  inner.position.set(0, cy, zf + 0.004)
  c.g.add(inner)
}
const steelDrum = () => shared('drum', () => new T.MeshStandardMaterial({ color: '#9da2a8', roughness: 0.3, metalness: 1 }))
function washer(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  if (s.variant === 2) {
    drum(c, s, w, d, 0, h / 2, false)
    drum(c, s, w, d, h / 2, h / 2, true)
    return
  }
  drum(c, s, w, d, 0, h, s.variant === 1)
}
function microwave(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const body = applianceBody(s.metal)
  box(c, w, h, d, 0, h / 2, 0, body, 0.01)
  box(c, w * 0.72, h - 0.03, 0.006, -w * 0.13, h / 2, d / 2 + 0.003, blackGlass(), 0.003)
  box(c, w * 0.2, h - 0.03, 0.006, w * 0.37, h / 2, d / 2 + 0.003, plain('mw-panel', '#18191b', 0.3, { clearcoat: 0.8 }), 0.003)
  box(c, 0.06, 0.018, 0.002, w * 0.37, h * 0.78, d / 2 + 0.007, plain('display', '#7fd0ff', 0.3, { emissive: '#3aa0e0', emissiveIntensity: 0.6 }), 0)
  for (const sx of [-1, 1]) cyl(c, 0.008, 0.012, w * 0.23 + sx * 0.0, h * (sx > 0 ? 0.5 : 0.3), d / 2 + 0.008, metalMat('acero'), 'z', 16)
}

// ---------- Iluminación ----------
function pendant(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const m = metalMat(s.metal)
  const cord = plain('cord', '#151515', 0.6)
  if (s.variant === 1) {
    // Barra LED lineal colgada de dos cables.
    for (const sx of [-1, 1]) {
      cyl(c, 0.002, h - 0.04, sx * (w / 2 - 0.1), h / 2, 0, cord, 'y', 6)
      cyl(c, 0.03, 0.012, sx * (w / 2 - 0.1), h - 0.006, 0, m, 'y', 24)
    }
    box(c, w, 0.04, d, 0, 0.02, 0, m, 0.006)
    box(c, w - 0.02, 0.004, d - 0.02, 0, -0.001, 0, led(), 0)
    return
  }
  cyl(c, 0.05, 0.015, 0, h - 0.0075, 0, m, 'y', 32)
  const r = Math.min(w, d) / 2
  if (s.variant === 0) {
    cyl(c, 0.002, h - 2 * r, 0, h - (h - 2 * r) / 2, 0, cord, 'y', 6)
    cyl(c, 0.02, 0.04, 0, 2 * r + 0.01, 0, m, 'y', 20)
    const g = new T.Mesh(new T.SphereGeometry(r, 48, 32), opal())
    g.position.y = r
    c.g.add(g)
  } else {
    cyl(c, 0.002, h - r * 0.7, 0, h - (h - r * 0.7) / 2, 0, cord, 'y', 6)
    lathe(c, [[0, r * 0.7], [0.02, r * 0.7], [r * 0.55, r * 0.55], [r * 0.92, r * 0.18], [r, 0], [r * 0.98, 0]], m, 1, 1, 0, 0, 0, 56).material = m
    const disc = new T.Mesh(new T.CircleGeometry(r * 0.9, 48), led())
    disc.rotation.x = Math.PI / 2
    disc.position.y = 0.02
    c.g.add(disc)
  }
}
function floorLamp(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const m = metalMat(s.metal)
  if (s.variant === 0) {
    // Arco: base de mármol, tubo curvo y pantalla de cúpula al otro lado.
    const bx = -w / 2 + 0.17
    prism(c, rounded(0.3, 0.3, 0.03).map(([x, z]): [number, number] => [x + bx, z]), 0, 0.1, counterMat('marble-white'), 0.01)
    tube(c, [[bx, 0.1, 0], [bx + 0.05, h * 0.7, 0], [bx + w * 0.35, h, 0], [w / 2 - 0.2, h * 0.93, 0], [w / 2 - 0.2, h * 0.8, 0]], 0.012, m)
    lathe(c, [[0, 0.2], [0.03, 0.2], [0.13, 0.15], [0.19, 0.05], [0.2, 0], [0.19, 0]], m, 1, 1, w / 2 - 0.2, h * 0.8 - 0.2, 0, 48)
    const disc = new T.Mesh(new T.CircleGeometry(0.17, 40), led())
    disc.rotation.x = Math.PI / 2
    disc.position.set(w / 2 - 0.2, h * 0.8 - 0.19, 0)
    c.g.add(disc)
    return
  }
  prism(c, ellipse(Math.min(w, d) * 0.4, Math.min(w, d) * 0.4), 0, 0.025, m, 0.008)
  if (s.variant === 1) {
    const r = Math.min(w, d) * 0.45
    cyl(c, 0.01, h - 2 * r, 0, (h - 2 * r) / 2 + 0.02, 0, m, 'y', 12)
    const g = new T.Mesh(new T.SphereGeometry(r, 48, 32), opal())
    g.position.y = h - r
    c.g.add(g)
  } else {
    box(c, 0.05, h - 0.03, 0.05, 0, (h - 0.03) / 2 + 0.025, 0, m, 0.01)
    box(c, 0.02, h - 0.1, 0.006, 0, h / 2 + 0.02, 0.026, led(), 0)
  }
}
function tableLamp(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const m = metalMat(s.metal)
  const r = Math.min(w, d) / 2
  if (s.variant === 0) {
    // Hongo: pie cónico y sombrero opalino.
    lathe(c, [[0, 0], [r * 0.5, 0], [r * 0.52, 0.01], [r * 0.14, 0.05], [r * 0.12, h * 0.62], [0, h * 0.62]], m, 1, 1, 0, 0, 0, 40)
    lathe(c, [[0, h], [r * 0.4, h * 0.97], [r * 0.85, h * 0.85], [r, h * 0.64], [r * 0.96, h * 0.6], [0, h * 0.66]], opal(), 1, 1, 0, 0, 0, 48)
  } else {
    lathe(c, [[0, 0], [r * 0.45, 0], [r * 0.5, 0.06], [r * 0.3, h * 0.35], [0, h * 0.35]], m, 1, 1, 0, 0, 0, 40)
    const g = new T.Mesh(new T.SphereGeometry(Math.min(r, (h * 0.65) / 2), 40, 28), opal())
    g.position.y = h - Math.min(r, (h * 0.65) / 2)
    c.g.add(g)
  }
}

export function modernMesh(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const builders: Partial<Record<FixtureSpec['type'], typeof sofaCurve>> = {
    sofaCurve,
    sofaModular,
    armchair,
    coffeeTable,
    sideTable,
    tvUnit,
    sideboard,
    shelving,
    diningTable,
    diningChair,
    barStool,
    bed,
    nightstand,
    tv,
    laptop,
    phone,
    fridge,
    washer,
    microwave,
    pendant,
    floorLamp,
    tableLamp,
  }
  builders[s.type]?.(c, s, w, d, h)
}
