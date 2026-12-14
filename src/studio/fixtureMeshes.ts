import {playMesh} from './playMesh'
import {collectionMesh} from './collectionMesh'
import {parseDesign} from './series'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { asset } from '../asset'
import type { Piece } from './model'
import { counters, fabrics, fixtureOf, fronts, metals, woodTint, type Fabric, type FixtureSpec } from './fixtures'
import { modernMesh } from './modernMeshes'

// ---------- Materiales compartidos ----------
// Texturas PBR (color, normal, rugosidad) de public/fixtures, cargadas una sola vez. Cuando una
// textura llega se avisa a quien escuche (la vista 3D vuelve a dibujar).
const listeners = new Set<() => void>()
export function onFixtureTexture(fn: () => void) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
const textures = new Map<string, T.Texture>()
const pending = new Set<Promise<void>>()
const canLoad = () => typeof document !== 'undefined' && typeof Image !== 'undefined'
function tex(key: string, channel: 'color' | 'normal' | 'rough') {
  const id = key + '-' + channel
  let t = textures.get(id)
  if (!t) {
    t = new T.Texture()
    if (canLoad()) {
      const loaded = new Promise<void>((resolve) => {
        new T.TextureLoader().load(
          asset('/fixtures/' + id + '.webp'),
          (img) => {
            t!.image = img.image
            t!.needsUpdate = true
            listeners.forEach((fn) => fn())
            resolve()
          },
          undefined,
          () => resolve(),
        )
      })
      pending.add(loaded)
      void loaded.then(() => pending.delete(loaded))
    }
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.anisotropy = 4
    if (channel === 'color') t.colorSpace = T.SRGBColorSpace
    textures.set(id, t)
  }
  return t
}
// Espera a que estén todas las texturas pedidas (miniaturas).
export async function fixtureTexturesReady() {
  while (pending.size) await Promise.all([...pending])
}
const mats = new Map<string, T.Material>()
export function shared<M extends T.Material>(key: string, make: () => M): M {
  let m = mats.get(key) as M | undefined
  if (!m) {
    m = make()
    m.userData.shared = true
    mats.set(key, m)
  }
  return m
}
function textured(m: T.MeshPhysicalMaterial, key?: string, tint = '#ffffff') {
  if (!key || !canLoad()) return m
  m.map = tex(key, 'color')
  m.normalMap = tex(key, 'normal')
  m.roughnessMap = tex(key, 'rough')
  m.color.set(tint)
  m.normalScale.set(0.6, 0.6)
  return m
}
// Tapicería: el color del tapiz tiñe una textura gris de tejido; la escala del tejido es fina.
export const fabricMat = (f: Fabric = 'boucle-crema') =>
  shared('fabric-' + f, () => {
    const d = fabrics[f]
    const m = new T.MeshPhysicalMaterial({ color: d.color, roughness: 0.92, sheen: 0.35, sheenRoughness: 0.6, sheenColor: new T.Color(d.color).lerp(new T.Color('#ffffff'), 0.4) })
    if (d.kind === 'velvet') Object.assign(m, { roughness: 0.75, sheen: 1, sheenRoughness: 0.35 })
    if (d.kind === 'leather') Object.assign(m, { roughness: 0.5, sheen: 0, clearcoat: 0.25, clearcoatRoughness: 0.4 })
    if (canLoad() && d.kind !== 'leather') {
      const key = d.kind === 'boucle' ? 'fabric-boucle' : 'fabric-linen'
      for (const ch of ['color', 'normal', 'rough'] as const) tex(key, ch).repeat.set(5, 5)
      if (d.kind !== 'velvet') m.map = tex(key, 'color')
      m.normalMap = tex(key, 'normal')
      if (d.kind !== 'velvet') m.roughnessMap = tex(key, 'rough')
      m.normalScale.set(d.kind === 'boucle' ? 1.4 : 0.8, d.kind === 'boucle' ? 1.4 : 0.8)
    }
    return m
  })
export const frontMat = (f: FixtureSpec['front']) =>
  shared('front-' + f, () => {
    const d = fronts[f]
    const m = new T.MeshPhysicalMaterial({
      color: d.color,
      roughness: d.rough,
      clearcoat: d.gloss,
      clearcoatRoughness: 0.08,
    })
    return textured(m, 'texture' in d ? d.texture : undefined, woodTint[f])
  })
export const counterMat = (c: FixtureSpec['top']) =>
  shared('top-' + c, () => {
    const d = counters[c]
    const m = new T.MeshPhysicalMaterial({ color: d.color, roughness: d.rough, clearcoat: d.rough < 0.3 ? 0.5 : 0 })
    return textured(m, 'texture' in d ? d.texture : undefined, woodTint[c])
  })
export const metalMat = (k: FixtureSpec['metal']) =>
  shared('metal-' + k, () => new T.MeshStandardMaterial({ color: metals[k].color, roughness: metals[k].rough, metalness: 1 }))
export const plain = (key: string, color: string, rough: number, extra: T.MeshPhysicalMaterialParameters = {}) =>
  shared(key, () => new T.MeshPhysicalMaterial({ color, roughness: rough, ...extra }))
export const ceramic = () => plain('ceramic', '#fbfbf9', 0.12, { clearcoat: 1, clearcoatRoughness: 0.05 })
export const steel = () => shared('steel', () => new T.MeshStandardMaterial({ color: '#c9ccd0', roughness: 0.28, metalness: 1 }))
export const glass = () =>
  shared(
    'glass',
    () =>
      new T.MeshPhysicalMaterial({
        color: '#dfeef0',
        roughness: 0.04,
        metalness: 0,
        transparent: true,
        opacity: 0.22,
        side: T.DoubleSide,
        depthWrite: false,
      }),
  )
export const blackGlass = () => plain('black-glass', '#0d0e10', 0.08, { clearcoat: 1, clearcoatRoughness: 0.02 })
export const mirrorMat = () => shared('mirror', () => new T.MeshStandardMaterial({ color: '#e6eaec', roughness: 0.03, metalness: 1 }))
export const led = () => shared('led', () => new T.MeshBasicMaterial({ color: '#fff4dc' }))
export const shadowGap = () => plain('gap', '#18191b', 0.9)

// ---------- Geometría ----------
// UV en metros con la veta de la madera vertical en caras frontales y a lo largo en las demás.
export function meterUV(geo: T.BufferGeometry, tile: number, vertical: boolean) {
  const pos = geo.attributes.position,
    nor = geo.attributes.normal
  const uv = new Float32Array(pos.count * 2)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    const nx = Math.abs(nor.getX(i)),
      ny = Math.abs(nor.getY(i))
    let u: number, v: number
    if (ny > 0.7) [u, v] = [x, z]
    else if (nx > 0.7) [u, v] = [z, y]
    else [u, v] = [x, y]
    if (vertical && ny <= 0.7) [u, v] = [v, u]
    uv[i * 2] = u / tile
    uv[i * 2 + 1] = v / tile
  }
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
}
export type Ctx = { g: T.Group }
export function box(
  c: Ctx,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: T.Material,
  r = 0.002,
  vertical = true,
) {
  if (Math.min(w, h, d) < 0.0008) return
  const rr = Math.min(r, w / 2.2, h / 2.2, d / 2.2)
  const geo = rr > 0.0004 ? new RoundedBoxGeometry(w, h, d, 2, rr) : new T.BoxGeometry(w, h, d)
  geo.translate(x, y, z)
  meterUV(geo, 1.1, vertical)
  const m = new T.Mesh(geo, mat)
  m.castShadow = !(mat as T.MeshPhysicalMaterial).transparent
  m.receiveShadow = true
  c.g.add(m)
  return m
}
export function cyl(c: Ctx, r: number, h: number, x: number, y: number, z: number, mat: T.Material, axis: 'x' | 'y' | 'z' = 'y', seg = 20) {
  const geo = new T.CylinderGeometry(r, r, h, seg)
  if (axis === 'x') geo.rotateZ(Math.PI / 2)
  if (axis === 'z') geo.rotateX(Math.PI / 2)
  geo.translate(x, y, z)
  const m = new T.Mesh(geo, mat)
  m.castShadow = true
  m.receiveShadow = true
  c.g.add(m)
  return m
}
export function lathe(c: Ctx, profile: [number, number][], mat: T.Material, sx = 1, sz = 1, x = 0, y = 0, z = 0, seg = 40) {
  const geo = new T.LatheGeometry(
    profile.map(([r, h]) => new T.Vector2(r, h)),
    seg,
  )
  geo.scale(sx, 1, sz)
  geo.translate(x, y, z)
  const m = new T.Mesh(geo, mat)
  m.castShadow = true
  m.receiveShadow = true
  c.g.add(m)
  return m
}
export function tube(c: Ctx, points: [number, number, number][], r: number, mat: T.Material) {
  const curve = new T.CatmullRomCurve3(
    points.map((p) => new T.Vector3(...p)),
    false,
    'centripetal',
  )
  const m = new T.Mesh(new T.TubeGeometry(curve, 32, r, 12, false), mat)
  m.castShadow = true
  c.g.add(m)
  return m
}

// Tirador de una puerta o cajón. (x, y) es el punto de apertura; vertical para puertas.
export function handle(c: Ctx, s: FixtureSpec, x: number, y: number, z: number, len: number, vertical: boolean) {
  if (s.handle === 'gola') return
  const m = metalMat(s.handle === 'barra-negra' ? 'negro' : s.handle === 'boton-laton' ? 'laton' : 'acero')
  if (s.handle === 'boton-laton') {
    cyl(c, 0.004, 0.022, x, y, z + 0.011, m, 'z', 12)
    const knob = new T.Mesh(new T.SphereGeometry(0.014, 18, 12), m)
    knob.scale.set(1, 1, 0.7)
    knob.position.set(x, y, z + 0.026)
    knob.castShadow = true
    c.g.add(knob)
    return
  }
  const L = Math.max(0.12, len)
  for (const k of [-1, 1]) {
    const dx = vertical ? 0 : (k * L) / 2 - k * 0.02,
      dy = vertical ? (k * L) / 2 - k * 0.02 : 0
    cyl(c, 0.004, 0.028, x + dx, y + dy, z + 0.014, m, 'z', 10)
  }
  if (vertical) box(c, 0.012, L, 0.012, x, y, z + 0.032, m, 0.004)
  else box(c, L, 0.012, 0.012, x, y, z + 0.032, m, 0.004)
}

// Frente (puerta o cajón) con su estilo de panel. z es la cara trasera del frente.
export function panel(
  c: Ctx,
  s: FixtureSpec,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  open: { side: -1 | 0 | 1; drawer?: boolean },
) {
  const f = frontMat(s.front),
    t = 0.019
  if (s.panel === 'shaker' && Math.min(w, h) > 0.16) {
    const rail = Math.min(0.065, w * 0.18, h * 0.18)
    box(c, rail, h, t, x - w / 2 + rail / 2, y, z + t / 2, f)
    box(c, rail, h, t, x + w / 2 - rail / 2, y, z + t / 2, f)
    box(c, w - 2 * rail, rail, t, x, y + h / 2 - rail / 2, z + t / 2, f, 0.002, false)
    box(c, w - 2 * rail, rail, t, x, y - h / 2 + rail / 2, z + t / 2, f, 0.002, false)
    box(c, w - 2 * rail + 0.004, h - 2 * rail + 0.004, 0.009, x, y, z + 0.0045, f, 0.001)
  } else if (s.panel === 'listones' && h > 0.12) {
    box(c, w, h, 0.012, x, y, z + 0.006, f, 0.001)
    const n = Math.max(3, Math.round(w / 0.035))
    const sw = w / n
    for (let i = 0; i < n; i++) box(c, sw * 0.62, h - 0.002, 0.01, x - w / 2 + sw * (i + 0.5), y, z + 0.016, f, 0.0025)
  } else if (s.panel === 'acanalado' && h > 0.12) {
    // Frente acanalado: medias cañas verticales sobre un tablero.
    box(c, w, h, 0.01, x, y, z + 0.005, f, 0.001)
    flutes(c, w, h - 0.002, x, y, z + 0.016, f)
  } else if (s.panel === 'vidrio' && !open.drawer && Math.min(w, h) > 0.2) {
    // Perfil fino de aluminio negro con vidrio estriado esmerilado.
    const rail = 0.02,
      m = metalMat(s.metal === 'laton' ? 'laton' : 'negro')
    box(c, rail, h, t, x - w / 2 + rail / 2, y, z + t / 2, m, 0.002)
    box(c, rail, h, t, x + w / 2 - rail / 2, y, z + t / 2, m, 0.002)
    box(c, w - 2 * rail, rail, t, x, y + h / 2 - rail / 2, z + t / 2, m, 0.002, false)
    box(c, w - 2 * rail, rail, t, x, y - h / 2 + rail / 2, z + t / 2, m, 0.002, false)
    box(c, w - 2 * rail + 0.004, h - 2 * rail + 0.004, 0.005, x, y, z + 0.01, reeded(), 0)
  } else box(c, w, h, t, x, y, z + t / 2, f)
  // Tirador.
  const zf = z + (s.panel === 'listones' ? 0.021 : t)
  if (open.drawer) handle(c, s, x, y + h / 2 - Math.min(0.06, h * 0.3), zf, Math.min(0.4, w * 0.5), false)
  else if (open.side) handle(c, s, x + open.side * (w / 2 - 0.045), y + (open.side ? h / 2 - Math.min(0.18, h * 0.25) : 0), zf, Math.min(0.3, h * 0.35), true)
}

// Medias cañas fusionadas en una sola geometría (z es el centro de las cañas).
export function flutes(c: Ctx, w: number, h: number, x: number, y: number, z: number, mat: T.Material, pitch = 0.024) {
  const n = Math.max(3, Math.round(w / pitch)),
    p = w / n
  const parts: T.BufferGeometry[] = []
  for (let i = 0; i < n; i++) {
    const g = new RoundedBoxGeometry(p * 0.94, h, 0.012, 2, Math.min(p * 0.45, 0.0058))
    g.translate(x - w / 2 + p * (i + 0.5), y, z)
    parts.push(g)
  }
  const geo = mergeGeometries(parts)
  parts.forEach((g) => g.dispose())
  meterUV(geo, 1.1, true)
  const m = new T.Mesh(geo, mat)
  m.castShadow = m.receiveShadow = true
  c.g.add(m)
  return m
}
export const reeded = () =>
  plain('reeded-glass', '#e4ebe9', 0.32, { transparent: true, opacity: 0.62, clearcoat: 0.6, clearcoatRoughness: 0.2, depthWrite: false })

// Hilera de puertas que reparte el ancho.
function doors(c: Ctx, s: FixtureSpec, w: number, h: number, x: number, y: number, z: number, n: number, low = true) {
  const gap = 0.003,
    dw = (w - gap * (n + 1)) / n
  for (let i = 0; i < n; i++) {
    const cx = x - w / 2 + gap + dw / 2 + i * (dw + gap)
    // Puertas de un par abren hacia el centro; las sueltas abren por la derecha.
    const side: -1 | 1 = n === 1 ? 1 : i % 2 === 0 ? 1 : -1
    panel(c, s, dw, h, cx, y, z, { side })
    if (!low) {
      // Tiradores de muebles altos: abajo.
    }
  }
}
function drawers(c: Ctx, s: FixtureSpec, w: number, heights: number[], x: number, y0: number, z: number) {
  const gap = 0.003
  let y = y0
  for (const h of heights) {
    panel(c, s, w - 2 * gap, h - gap, x, y + h / 2, z, { side: 0, drawer: true })
    y += h
  }
}
// Canal de gola sobre el frente.
function gola(c: Ctx, s: FixtureSpec, w: number, y: number, z: number) {
  if (s.handle !== 'gola') return 0
  box(c, w, 0.035, 0.03, 0, y - 0.0175, z - 0.015, metalMat('acero'), 0.001)
  return 0.035
}
function faucet(c: Ctx, s: FixtureSpec, x: number, y: number, z: number, reach = 0.2, tall = 0.32) {
  const m = metalMat(s.metal)
  cyl(c, 0.026, 0.02, x, y + 0.01, z, m, 'y', 24)
  tube(
    c,
    [
      [x, y + 0.01, z],
      [x, y + tall * 0.7, z],
      [x, y + tall, z + reach * 0.35],
      [x, y + tall * 0.92, z + reach * 0.85],
      [x, y + tall * 0.78, z + reach],
    ],
    0.012,
    m,
  )
  box(c, 0.012, 0.012, 0.07, x + 0.03, y + tall * 0.55, z - 0.01, m, 0.004)
}
// Encimera con hueco rectangular opcional (fregadero o lavabo bajo encimera).
function counter(c: Ctx, s: FixtureSpec, w: number, d: number, y: number, zc: number, t = 0.03, hole?: [number, number, number]) {
  const m = counterMat(s.top)
  if (!hole) {
    box(c, w, t, d, 0, y + t / 2, zc, m, 0.003, false)
    return
  }
  const [hw, hd, hx] = hole
  const z0 = zc - d / 2,
    zh0 = zc - hd / 2
  const left = hx - hw / 2 + w / 2,
    right = w / 2 - (hx + hw / 2)
  box(c, left, t, d, -w / 2 + left / 2, y + t / 2, zc, m, 0.003, false)
  box(c, right, t, d, w / 2 - right / 2, y + t / 2, zc, m, 0.003, false)
  box(c, hw, t, zh0 - z0, hx, y + t / 2, z0 + (zh0 - z0) / 2, m, 0.003, false)
  box(c, hw, t, d - hd - (zh0 - z0), hx, y + t / 2, zh0 + hd + (d - hd - (zh0 - z0)) / 2, m, 0.003, false)
}
function sinkBowl(c: Ctx, w: number, d: number, depth: number, x: number, y: number, z: number, dark = false) {
  // Acero satinado o granito compuesto negro (con grifería negra o de latón).
  const m = dark
      ? plain('sink-granite', '#1f2022', 0.55)
      : plain('sink-satin', '#aeb2b6', 0.32, { metalness: 0.45, clearcoat: 0.3 }),
    t = 0.008
  box(c, w, t, d, x, y - depth, z, m, 0.002)
  box(c, t, depth, d, x - w / 2, y - depth / 2, z, m, 0.002)
  box(c, t, depth, d, x + w / 2, y - depth / 2, z, m, 0.002)
  box(c, w, depth, t, x, y - depth / 2, z - d / 2, m, 0.002)
  box(c, w, depth, t, x, y - depth / 2, z + d / 2, m, 0.002)
  cyl(c, 0.035, 0.004, x, y - depth + 0.006, z, shadowGap(), 'y', 24)
}

// ---------- Tipos ----------
const PLINTH = 0.1

function kitchenBase(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const ct = 0.03,
    body = h - PLINTH - ct,
    cd = d - 0.03,
    zb = -d / 2 + cd / 2,
    zf = -d / 2 + cd
  box(c, w, PLINTH, cd - 0.06, 0, PLINTH / 2, zb - 0.03, plain('plinth', '#2a2b2d', 0.7), 0.001)
  box(c, w - 0.002, body, cd - 0.02, 0, PLINTH + body / 2, zb - 0.01, frontMat(s.front), 0.001)
  const g = gola(c, s, w, PLINTH + body, zf)
  const fh = body - g - 0.004
  if (s.type === 'drawerBase') drawers(c, s, w, [fh * 0.22, fh * 0.34, fh * 0.44].reverse(), 0, PLINTH + 0.002, zf)
  else if (s.type === 'cooktopBase') {
    // Horno empotrado y cajón bajo.
    const oh = Math.min(0.6, fh * 0.78)
    drawers(c, s, w, [fh - oh], 0, PLINTH + 0.002, zf)
    const oy = PLINTH + fh - oh + 0.004
    box(c, w - 0.012, oh - 0.008, 0.02, 0, oy + oh / 2, zf + 0.01, blackGlass(), 0.002)
    box(c, w - 0.04, 0.08, 0.004, 0, oy + oh - 0.06, zf + 0.021, plain('oven-panel', '#2b2c2e', 0.35), 0.001)
    box(c, (w - 0.012) * 0.62, 0.012, 0.012, 0, oy + oh - 0.12, zf + 0.045, steel(), 0.004)
    for (const k of [-1, 1]) cyl(c, 0.004, 0.025, k * (w * 0.28), oy + oh - 0.12, zf + 0.032, steel(), 'z', 10)
    box(c, (w - 0.04) * 0.85, (oh - 0.2) * 0.8, 0.004, 0, oy + (oh - 0.15) / 2, zf + 0.021, plain('oven-window', '#050506', 0.05), 0.001)
  } else {
    const n = w > 0.62 ? 2 : 1
    doors(c, s, w, fh, 0, PLINTH + 0.002 + fh / 2, zf, n)
  }
  // Encimera.
  const top = PLINTH + body
  if (s.type === 'sinkBase') {
    const hw = Math.min(0.72, w - 0.18),
      hd = 0.42
    counter(c, s, w, d, top, 0, ct, [hw, hd, 0])
    sinkBowl(c, hw, hd, 0.19, 0, top + ct, 0, s.metal === 'negro' || s.metal === 'laton')
    faucet(c, s, 0, top + ct, -d / 2 + 0.07, 0.22, 0.36)
  } else counter(c, s, w, d, top, 0, ct)
  if (s.type === 'cooktopBase') {
    const pw = Math.min(0.58, w - 0.04)
    box(c, pw, 0.006, 0.51, 0, top + ct + 0.003, 0.01, blackGlass(), 0.002)
    const rings: [number, number, number][] = [
      [-pw * 0.25, -0.12, 0.09],
      [pw * 0.25, -0.12, 0.075],
      [-pw * 0.25, 0.12, 0.075],
      [pw * 0.25, 0.12, 0.1],
    ]
    for (const [rx, rz, r] of rings) {
      const ring = new T.Mesh(new T.RingGeometry(r - 0.004, r, 48), plain('hob-ring', '#5d6064', 0.4))
      ring.rotation.x = -Math.PI / 2
      ring.position.set(rx, top + ct + 0.0065, 0.01 + rz)
      c.g.add(ring)
    }
  }
}
function wallCabinet(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const zf = d / 2 - 0.022
  box(c, w - 0.002, h, d - 0.022, 0, h / 2, -0.011, frontMat(s.front), 0.001)
  if (s.panel === 'vidrio') {
    // Repisas y vajilla dentro de la vitrina.
    for (const k of [1 / 3, 2 / 3]) box(c, w - 0.04, 0.016, d - 0.06, 0, h * k, -0.02, plain('shelf-white', '#f0efea', 0.5), 0.001)
    box(c, w - 0.06, 0.006, 0.015, 0, h - 0.025, d / 2 - 0.06, led(), 0)
    for (let i = 0; i < Math.floor(w / 0.12); i++) {
      lathe(c, [[0, 0], [0.035, 0.002], [0.042, 0.09], [0.038, 0.095], [0, 0.003]], ceramic(), 1, 1, -w / 2 + 0.08 + i * 0.12, h / 3 + 0.008, -0.03, 20)
      cyl(c, 0.09, 0.018, -w / 2 + 0.09 + i * 0.12, (2 * h) / 3 + 0.017, -0.04, ceramic(), 'y', 24)
    }
  }
  const n = w > 0.62 ? 2 : 1,
    gap = 0.003,
    dw = (w - gap * (n + 1)) / n
  for (let i = 0; i < n; i++) {
    const cx = -w / 2 + gap + dw / 2 + i * (dw + gap)
    const side = n === 1 ? 1 : i % 2 === 0 ? 1 : -1
    panel(c, { ...s, handle: 'gola' }, dw, h - 0.006, cx, h / 2, zf, { side: 0 })
    // Tirador abajo en el borde de apertura.
    if (s.handle !== 'gola') handle(c, s, cx + side * (dw / 2 - 0.045), 0.12, zf + (s.panel === 'listones' ? 0.021 : 0.019), Math.min(0.2, h * 0.3), true)
  }
  // Tira LED bajo el mueble.
  box(c, w - 0.06, 0.006, 0.02, 0, -0.003, d / 2 - 0.06, led(), 0)
}
function tower(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const zf = d / 2 - 0.022,
    f = frontMat(s.front)
  box(c, w, PLINTH, d - 0.08, 0, PLINTH / 2, -0.04, plain('plinth', '#2a2b2d', 0.7), 0.001)
  box(c, w - 0.002, h - PLINTH, d - 0.022, 0, PLINTH + (h - PLINTH) / 2, -0.011, f, 0.001)
  const body = h - PLINTH - 0.004
  if (s.type === 'fridgeTower') {
    const low = body * 0.36
    panel(c, s, w - 0.006, low - 0.003, 0, PLINTH + low / 2, zf, { side: 1 })
    panel(c, s, w - 0.006, body - low - 0.003, 0, PLINTH + low + (body - low) / 2, zf, { side: 1 })
    return
  }
  // Columna de hornos: puerta baja, horno, microondas, puerta alta.
  const ov = 0.6,
    mw = 0.45,
    lowH = 0.72,
    upH = body - lowH - ov - mw
  doors(c, s, w, lowH - 0.004, 0, PLINTH + lowH / 2, zf, 1)
  const appliance = (y: number, hh: number, window: number) => {
    box(c, w - 0.012, hh - 0.008, 0.02, 0, y + hh / 2, zf + 0.01, blackGlass(), 0.002)
    box(c, (w - 0.04) * 0.86, hh * window, 0.003, 0, y + hh * 0.42, zf + 0.021, plain('oven-window', '#050506', 0.05), 0.001)
    box(c, (w - 0.012) * 0.62, 0.012, 0.012, 0, y + hh - 0.075, zf + 0.045, steel(), 0.004)
    box(c, w - 0.05, 0.04, 0.003, 0, y + hh - 0.03, zf + 0.021, plain('oven-panel', '#2b2c2e', 0.35), 0.001)
  }
  appliance(PLINTH + lowH, ov, 0.5)
  appliance(PLINTH + lowH + ov, mw, 0.42)
  if (upH > 0.15) doors(c, s, w, upH - 0.004, 0, PLINTH + lowH + ov + mw + upH / 2, zf, 1)
}
function island(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const ct = 0.04,
    over = s.variant === 1 ? 0.04 : 0.3,
    bd = d - over,
    zb = d / 2 - bd / 2,
    zf = zb + bd / 2 - 0.022
  const body = h - PLINTH - ct
  box(c, w - 0.08, PLINTH, bd - 0.1, 0, PLINTH / 2, zb, plain('plinth', '#2a2b2d', 0.7), 0.001)
  box(c, w - 0.002, body, bd - 0.024, 0, PLINTH + body / 2, zb - 0.01, frontMat(s.front), 0.001)
  const g = gola(c, s, w, PLINTH + body, zf + 0.022)
  const fh = body - g - 0.004
  // Cajoneras a los lados y puertas al centro.
  const dw = Math.min(0.6, w / 3)
  for (const k of [-1, 1]) drawers(c, s, dw, [fh * 0.44, fh * 0.34, fh * 0.22], k * (w / 2 - dw / 2), PLINTH + 0.002, zf)
  if (w - 2 * dw > 0.3) doors(c, s, w - 2 * dw, fh, 0, PLINTH + 0.002 + fh / 2, zf, w - 2 * dw > 0.65 ? 2 : 1)
  const m = counterMat(s.top)
  // La isla se ve desde todos lados: la encimera vuela hacia atrás (asientos) o baja en cascada.
  if (s.variant === 1) {
    box(c, w + 0.04, ct, d, 0, h - ct / 2, 0, m, 0.003, false)
    for (const k of [-1, 1]) box(c, ct, h - ct, d, k * (w / 2 + 0.02 - ct / 2), (h - ct) / 2, 0, m, 0.003)
  } else {
    box(c, w + 0.04, ct, d, 0, h - ct / 2, 0, m, 0.003, false)
  }
}
function closet(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const f = frontMat(s.front)
  const plinth = 0.08,
    cornice = 0.04
  box(c, w - 0.04, plinth, d - 0.08, 0, plinth / 2, -0.03, plain('plinth', '#2a2b2d', 0.7), 0.001)
  if (s.type === 'closetOpen') {
    const t = 0.022
    box(c, t, h, d, -w / 2 + t / 2, h / 2, 0, f, 0.002)
    box(c, t, h, d, w / 2 - t / 2, h / 2, 0, f, 0.002)
    box(c, w, t, d, 0, h - t / 2, 0, f, 0.002, false)
    box(c, w, t, d, 0, plinth + t / 2, 0, f, 0.002, false)
    box(c, w - 2 * t, h - plinth - t, 0.012, 0, plinth + (h - plinth) / 2, -d / 2 + 0.006, plain('closet-back', '#e9e6df', 0.7), 0)
    const bays = Math.max(2, Math.round(w / 0.6)),
      bw = (w - 2 * t) / bays
    const fabric = ['#d9d3c7', '#2f3a4a', '#8e9c8f', '#f2efe8', '#5a4636', '#b9a28a', '#3b3d40']
    for (let i = 1; i < bays; i++) box(c, t, h - plinth - t, d - 0.01, -w / 2 + t + i * bw, plinth + (h - plinth) / 2, 0, f, 0.002)
    for (let i = 0; i < bays; i++) {
      const cx = -w / 2 + t + bw * (i + 0.5)
      if (i % 2 === 0) {
        // Barra con ropa colgada y repisa encima.
        box(c, bw - 0.004, t, d - 0.02, cx, h - 0.42, 0, f, 0.002, false)
        cyl(c, 0.012, bw - 0.01, cx, h - 0.5, 0, metalMat(s.metal), 'x', 16)
        const n = Math.floor(bw / 0.06)
        for (let k = 0; k < n; k++) {
          const len = 0.75 + ((k * 37) % 5) * 0.12
          const hx = cx - bw / 2 + 0.05 + k * ((bw - 0.1) / Math.max(1, n - 1))
          const coat = box(c, 0.025, len, 0.44, hx, h - 0.52 - len / 2, 0.01, plain('fabric-' + (k % fabric.length), fabric[(k + i) % fabric.length], 0.95), 0.01)
          if (coat) coat.rotation.y = 0.05 * ((k % 3) - 1)
        }
        // Cajones bajos.
        drawers(c, { ...s, panel: 'liso', handle: 'gola' }, bw - 0.006, [0.22, 0.22], cx, plinth + t, d / 2 - 0.02)
      } else {
        for (let k = 1; k <= 5; k++) {
          const y = plinth + (k * (h - plinth - t)) / 6
          box(c, bw - 0.004, t, d - 0.02, cx, y, 0, f, 0.002, false)
          if (k < 5) {
            // Ropa doblada.
            const stacks = Math.floor(bw / 0.3)
            for (let j = 0; j < stacks; j++)
              box(c, 0.26, 0.04 + (k % 3) * 0.035, 0.3, cx - bw / 2 + 0.16 + j * 0.3, y + t / 2 + (0.04 + (k % 3) * 0.035) / 2, 0, plain('fabric-' + ((k + j) % fabric.length), fabric[(k + j + i) % fabric.length], 0.95), 0.012)
          }
        }
      }
    }
    return
  }
  box(c, w - 0.002, h - plinth - cornice, d - 0.04, 0, plinth + (h - plinth - cornice) / 2, -0.02, f, 0.001)
  box(c, w, cornice, d, 0, h - cornice / 2, 0, f, 0.002, false)
  const body = h - plinth - cornice - 0.004
  if (s.type === 'closetHinged') {
    const n = Math.max(2, Math.round(w / 0.5))
    const gap = 0.003,
      dw = (w - gap * (n + 1)) / n
    for (let i = 0; i < n; i++) {
      const cx = -w / 2 + gap + dw / 2 + i * (dw + gap)
      const side = i % 2 === 0 ? 1 : -1
      panel(c, { ...s, handle: 'gola' }, dw, body, cx, plinth + 0.002 + body / 2, d / 2 - 0.02, { side: 0 })
      if (s.handle === 'gola') box(c, 0.02, body, 0.004, cx + side * (dw / 2 - 0.01), plinth + body / 2, d / 2 + 0.001, shadowGap(), 0)
      else handle(c, s, cx + side * (dw / 2 - 0.04), plinth + body * 0.52, d / 2 - 0.02 + (s.panel === 'listones' ? 0.021 : 0.019), 0.6, true)
    }
    return
  }
  // Corredizo: paneles alternados en dos rieles y perfiles verticales.
  const n = w > 2.1 ? 3 : 2,
    pw = w / n + 0.02
  box(c, w, 0.03, 0.09, 0, h - cornice - 0.015, d / 2 - 0.045, metalMat('acero'), 0.002)
  for (let i = 0; i < n; i++) {
    const cx = -w / 2 + (w / n) * (i + 0.5)
    const z = d / 2 - (i % 2 === 0 ? 0.075 : 0.04)
    if (s.variant === 1) {
      box(c, pw, body - 0.03, 0.006, cx, plinth + body / 2 - 0.01, z + 0.012, mirrorMat(), 0.001)
      box(c, pw, body - 0.03, 0.012, cx, plinth + body / 2 - 0.01, z + 0.003, frontMat(s.front), 0.001)
    } else panel(c, { ...s, handle: 'gola' }, pw, body - 0.03, cx, plinth + body / 2 - 0.01, z, { side: 0 })
    for (const k of [-1, 1]) box(c, 0.018, body - 0.03, 0.03, cx + (k * pw) / 2, plinth + body / 2 - 0.01, z + 0.02, metalMat(s.metal), 0.002)
  }
}
function vanity(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const ct = 0.02,
    floating = s.variant === 0
  const y0 = floating ? 0.36 : 0.18,
    body = h - y0 - ct,
    zf = d / 2 - 0.022
  box(c, w - 0.002, body, d - 0.024, 0, y0 + body / 2, -0.012, frontMat(s.front), 0.001)
  if (!floating)
    for (const kx of [-1, 1]) for (const kz of [-1, 1]) box(c, 0.025, y0, 0.025, kx * (w / 2 - 0.04), y0 / 2, kz * (d / 2 - 0.05), metalMat(s.metal), 0.003)
  const g = gola(c, s, w, y0 + body, zf + 0.022)
  const fh = body - g - 0.004
  if (w >= 1.0) drawers(c, s, w, [fh * 0.5, fh * 0.5], 0, y0 + 0.002, zf)
  else drawers(c, s, w, [fh], 0, y0 + 0.002, zf)
  counter(c, s, w, d, h - ct, 0, ct)
  // Lavabos sobre encimera y grifería de pared.
  const sinks = w >= 1.1 ? [-w / 4, w / 4] : [0]
  for (const sx of sinks) {
    lathe(
      c,
      [
        [0, 0.012],
        [0.17, 0],
        [0.2, 0.02],
        [0.205, 0.13],
        [0.198, 0.13],
        [0.19, 0.03],
        [0.16, 0.017],
        [0, 0.03],
      ],
      ceramic(),
      1,
      0.8,
      sx,
      h,
      0.02,
      48,
    )
    faucet(c, s, sx, h, -d / 2 + 0.06, 0.16, 0.34)
  }
}
function toilet(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const hung = s.variant === 1,
    m = ceramic()
  const seatY = 0.42,
    sz = w / 0.38
  // Taza: perfil de revolución estirado en profundidad.
  const bowl: [number, number][] = hung
    ? [
        [0, 0.02],
        [0.1, 0.0],
        [0.17, 0.08],
        [0.19, 0.2],
        [0.18, 0.21],
      ]
    : [
        [0, 0],
        [0.1, 0],
        [0.12, 0.08],
        [0.17, 0.2],
        [0.19, 0.36],
        [0.18, 0.37],
      ]
  const by = hung ? 0.19 : 0
  lathe(c, bowl, m, sz, 1.45 * sz * (d / 0.66), 0, by, 0.06, 48)
  // Asiento y tapa.
  lathe(c, [[0.13, 0], [0.19, 0], [0.2, 0.012], [0.19, 0.025], [0.13, 0.025], [0.12, 0.012]], plain('seat', '#f7f7f5', 0.25), sz, 1.45 * sz * (d / 0.66), 0, seatY - 0.04, 0.06, 48)
  const lid = lathe(c, [[0, 0.02], [0.17, 0.018], [0.195, 0.008], [0.19, 0]], plain('seat', '#f7f7f5', 0.25), sz, 1.45 * sz * (d / 0.66), 0, seatY - 0.01, 0.06, 48)
  lid.rotation.x = 0
  if (hung) {
    // Placa de descarga en la pared.
    box(c, 0.24, 0.16, 0.012, 0, 1.0, -d / 2 + 0.006, metalMat(s.metal), 0.004)
    box(c, 0.1, 0.12, 0.004, -0.055, 1.0, -d / 2 + 0.014, plain('flush', '#f2f2f0', 0.3), 0.002)
    box(c, 0.1, 0.12, 0.004, 0.055, 1.0, -d / 2 + 0.014, plain('flush', '#f2f2f0', 0.3), 0.002)
    box(c, w * 0.7, 0.18, 0.14, 0, 0.3, -d / 2 + 0.07, m, 0.03)
  } else {
    box(c, w * 0.98, h - 0.42, 0.18, 0, 0.42 + (h - 0.42) / 2, -d / 2 + 0.09, m, 0.03)
    box(c, w, 0.03, 0.2, 0, h - 0.015, -d / 2 + 0.1, m, 0.012)
    cyl(c, 0.025, 0.012, 0, h + 0.004, -d / 2 + 0.1, metalMat(s.metal), 'y', 24)
  }
}
function shower(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const m = metalMat(s.metal),
    tray = 0.035
  box(c, w, tray, d, 0, tray / 2, 0, plain('tray', '#f1f0ec', 0.45), 0.01)
  box(c, 0.6 * w, 0.004, 0.06, 0, tray + 0.001, -d / 2 + 0.1, m, 0.001)
  const gh = h - tray - 0.02
  const pane = (pw: number, x: number, z: number, along: 'x' | 'z') => {
    if (along === 'x') {
      box(c, pw, gh, 0.008, x, tray + gh / 2, z, glass(), 0)
      box(c, pw, 0.02, 0.02, x, tray + 0.01, z, m, 0.002)
    } else {
      box(c, 0.008, gh, pw, x, tray + gh / 2, z, glass(), 0)
      box(c, 0.02, 0.02, pw, x, tray + 0.01, z, m, 0.002)
    }
  }
  const zf = d / 2 - 0.01
  if (s.variant === 0) {
    // Fija + puerta corredera en el frente, perfiles y barra superior.
    pane(w / 2 + 0.03, -w / 4, zf, 'x')
    pane(w / 2 + 0.03, w / 4, zf - 0.03, 'x')
    box(c, w, 0.02, 0.05, 0, h - 0.01, zf - 0.015, m, 0.002)
    box(c, 0.012, 0.35, 0.012, w * 0.05, 1.05, zf + 0.012, m, 0.004)
  } else if (s.variant === 1) {
    pane(w - 0.01, 0, zf, 'x')
    pane(d - 0.01, w / 2 - 0.01, 0, 'z')
    box(c, 0.025, gh, 0.025, w / 2 - 0.01, tray + gh / 2, zf, m, 0.003)
  } else {
    pane(w * 0.7, -w * 0.15, zf, 'x')
    tube(c, [[w * 0.2, h - 0.05, zf], [w * 0.2, h - 0.05, -d / 2 + 0.02]], 0.008, m)
  }
  // Columna: mezclador, barra y rociador de techo.
  const zw = -d / 2 + 0.03
  box(c, 0.07, 0.07, 0.04, 0, 1.05, zw, m, 0.01)
  cyl(c, 0.012, 1.0, 0, 1.55, zw + 0.02, m, 'y', 16)
  tube(c, [[0, 2.03, zw + 0.02], [0, 2.07, zw + 0.12], [0, 2.07, zw + 0.3]], 0.011, m)
  cyl(c, 0.13, 0.012, 0, 2.06, zw + 0.3, m, 'y', 40)
  const spray = new T.Mesh(new T.CircleGeometry(0.12, 40), plain('spray', '#2a2b2d', 0.6))
  spray.rotation.x = Math.PI / 2
  spray.position.set(0, 2.053, zw + 0.3)
  c.g.add(spray)
}
function bathtub(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const m = ceramic()
  if (s.variant === 0) {
    const rx = w / 2,
      rz = d / 2
    // Casco exterior e interior en un solo perfil, estirado a elipse.
    lathe(
      c,
      [
        [0, 0],
        [0.4, 0],
        [0.47, 0.06],
        [0.5, h - 0.02],
        [0.495, h],
        [0.47, h],
        [0.44, 0.15],
        [0.36, 0.08],
        [0, 0.075],
      ],
      m,
      rx / 0.5,
      rz / 0.5,
      0,
      0,
      0,
      64,
    )
    // Grifería de pie.
    const fm = metalMat(s.metal)
    cyl(c, 0.025, 0.9, w / 2 + 0.12, 0.45, 0, fm, 'y', 20)
    tube(c, [[w / 2 + 0.12, 0.9, 0], [w / 2 + 0.12, 1.0, 0], [w / 2 + 0.02, 1.0, 0], [w / 2 - 0.08, 0.92, 0]], 0.014, fm)
    // Base de la grifería, ducha de mano y desagüe.
    cyl(c, 0.06, 0.012, w / 2 + 0.12, 0.006, 0, fm, 'y', 28)
    cyl(c, 0.022, 0.16, w / 2 + 0.16, 0.82, 0, fm, 'y', 16)
    cyl(c, 0.03, 0.006, 0, 0.08, 0, fm, 'y', 24)
    return
  }
  // Empotrada: faldón frontal con el acabado elegido y cubeta interior.
  const t = 0.08
  box(c, w, h, t, 0, h / 2, d / 2 - t / 2, m, 0.01)
  box(c, w, h, t, 0, h / 2, -d / 2 + t / 2, m, 0.01)
  box(c, t, h, d - 2 * t, -w / 2 + t / 2, h / 2, 0, m, 0.01)
  box(c, t, h, d - 2 * t, w / 2 - t / 2, h / 2, 0, m, 0.01)
  box(c, w - 2 * t, 0.06, d - 2 * t, 0, 0.12, 0, m, 0.02)
  box(c, w - 0.02, h - 0.04, 0.01, 0, (h - 0.04) / 2, d / 2 + 0.005, frontMat(s.front === 'blanco-brillo' ? 'wood-walnut' : s.front), 0.002)
  const fm = metalMat(s.metal)
  tube(c, [[-w / 2 + 0.04, h, -d / 2 + 0.04], [-w / 2 + 0.04, h + 0.12, -d / 2 + 0.04], [-w / 2 + 0.16, h + 0.12, -d / 2 + 0.04], [-w / 2 + 0.2, h + 0.06, -d / 2 + 0.04]], 0.012, fm)
}
function mirror(c: Ctx, s: FixtureSpec, w: number, d: number, h: number) {
  const fm = metalMat(s.metal),
    t = Math.max(0.02, d)
  const shape = new T.Shape()
  if (s.variant === 0) shape.absellipse(0, h / 2, w / 2, h / 2, 0, Math.PI * 2, false, 0)
  else if (s.variant === 1) {
    const r = Math.min(w, h) * 0.12
    shape.moveTo(-w / 2 + r, 0)
    shape.lineTo(w / 2 - r, 0)
    shape.quadraticCurveTo(w / 2, 0, w / 2, r)
    shape.lineTo(w / 2, h - r)
    shape.quadraticCurveTo(w / 2, h, w / 2 - r, h)
    shape.lineTo(-w / 2 + r, h)
    shape.quadraticCurveTo(-w / 2, h, -w / 2, h - r)
    shape.lineTo(-w / 2, r)
    shape.quadraticCurveTo(-w / 2, 0, -w / 2 + r, 0)
  } else {
    shape.moveTo(-w / 2, 0)
    shape.lineTo(w / 2, 0)
    shape.lineTo(w / 2, h - w / 2)
    shape.absarc(0, h - w / 2, w / 2, 0, Math.PI, false)
    shape.lineTo(-w / 2, 0)
  }
  const frame = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: t * 0.6, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.004, bevelSegments: 3, curveSegments: 48 }), fm)
  frame.position.z = -d / 2
  frame.castShadow = true
  c.g.add(frame)
  const glassShape = new T.Mesh(new T.ShapeGeometry(shape, 48), mirrorMat())
  glassShape.scale.set(0.95, 0.95, 1)
  glassShape.position.set(0, h * 0.025, -d / 2 + t * 0.6 + 0.0045)
  c.g.add(glassShape)
  // Halo de luz detrás del espejo.
  const halo = new T.Mesh(new T.ShapeGeometry(shape, 48), led())
  halo.scale.set(1.05, 1.03, 1)
  halo.position.set(0, -h * 0.015, -d / 2 + 0.002)
  c.g.add(halo)
}

export function fixtureMesh(g: T.Group, a: Piece) {
  const s = fixtureOf(a),
    { width: w, depth: d, height: h } = a
  if(s.play)return playMesh(g,s.play,s,w,d,h)
  const custom = s.design && parseDesign(s.design)
  if(custom)return collectionMesh(g,s,custom.f,custom.n,w,d,h)
  const c: Ctx = { g }
  switch (s.type) {
    case 'baseCabinet':
    case 'drawerBase':
    case 'sinkBase':
    case 'cooktopBase':
      kitchenBase(c, s, w, d, h)
      break
    case 'wallCabinet':
      wallCabinet(c, s, w, d, h)
      break
    case 'ovenTower':
    case 'fridgeTower':
      tower(c, s, w, d, h)
      break
    case 'island':
      island(c, s, w, d, h)
      break
    case 'closetHinged':
    case 'closetSliding':
    case 'closetOpen':
      closet(c, s, w, d, h)
      break
    case 'vanity':
      vanity(c, s, w, d, h)
      break
    case 'toilet':
      toilet(c, s, w, d, h)
      break
    case 'shower':
      shower(c, s, w, d, h)
      break
    case 'bathtub':
      bathtub(c, s, w, d, h)
      break
    case 'mirror':
      mirror(c, s, w, d, h)
      break
    default:
      modernMesh(c, s, w, d, h)
  }
  return g
}

// ---------- Miniaturas del catálogo ----------
// Un único renderizador fuera de pantalla, con luz de estudio, como las miniaturas de los modelos.
let thumbRenderer: T.WebGLRenderer | undefined, thumbEnv: T.Texture | undefined
const thumbCache = new Map<string, Promise<string>>()
let queue: Promise<unknown> = Promise.resolve()
export function fixtureThumb(key: string, piece: Piece, active:()=>boolean=()=>true): Promise<string> {
  let p = thumbCache.get(key)
  if (!p) {
    p = queue.then(async () => {
      if(!active()){thumbCache.delete(key);return ''}
      return renderThumb(piece)
    })
    queue = p.catch(() => {})
    if(thumbCache.size>=96)thumbCache.delete(thumbCache.keys().next().value!)
    thumbCache.set(key, p)
  }
  return p
}
async function renderThumb(piece: Piece) {
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js')
  const W = 360,
    H = 300
  if (!thumbRenderer) {
    thumbRenderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
    thumbRenderer.setPixelRatio(1)
    thumbRenderer.setSize(W, H)
    thumbRenderer.outputColorSpace = T.SRGBColorSpace
    thumbRenderer.toneMapping = T.NeutralToneMapping
    thumbRenderer.shadowMap.enabled = true
    thumbRenderer.shadowMap.type = T.VSMShadowMap
    thumbEnv = new T.PMREMGenerator(thumbRenderer).fromScene(new RoomEnvironment(), 0.03).texture
  }
  const g = fixtureMesh(new T.Group(), piece)
  await fixtureTexturesReady()
  const scene = new T.Scene()
  scene.environment = thumbEnv!
  scene.environmentIntensity = 0.95
  const box = new T.Box3().setFromObject(g)
  const size = box.getSize(new T.Vector3()),
    center = box.getCenter(new T.Vector3())
  const R = Math.max(size.length() / 2, 0.05)
  const sun = new T.DirectionalLight(0xfff6ea, 1.5)
  sun.position.set(center.x - 1.2 * R, center.y + 3 * R, center.z + 2.2 * R)
  sun.target.position.copy(center)
  sun.castShadow = true
  sun.shadow.mapSize.set(512, 512)
  sun.shadow.radius = 8
  sun.shadow.bias = -0.0005
  Object.assign(sun.shadow.camera, { left: -2 * R, right: 2 * R, top: 2 * R, bottom: -2 * R, near: 0.01, far: 10 * R })
  const wall = piece.furniture?.type === 'mirror'
  const ground = new T.Mesh(new T.PlaneGeometry(20 * R, 20 * R), new T.ShadowMaterial({ opacity: 0.13 }))
  ground.rotation.x = -Math.PI / 2
  ground.position.y = box.min.y
  ground.receiveShadow = true
  scene.add(g, sun, sun.target)
  if (!wall) scene.add(ground)
  const [az, el] = piece.furniture?.play==='mini'?[-21,17]:piece.furniture?.play==='spiral'?[6,18]:wall ? [16, 4] : [32, 22]
  const dir = new T.Vector3(
    Math.sin((az * Math.PI) / 180) * Math.cos((el * Math.PI) / 180),
    Math.sin((el * Math.PI) / 180),
    Math.cos((az * Math.PI) / 180) * Math.cos((el * Math.PI) / 180),
  )
  const cam = new T.PerspectiveCamera(26, W / H, 0.005, 100 * R)
  const corners: T.Vector3[] = []
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(new T.Vector3(x, y, z))
  let dist = 4 * R
  for (let i = 0; i < 4; i++) {
    cam.position.copy(center).addScaledVector(dir, dist)
    cam.lookAt(center)
    cam.updateMatrixWorld()
    let mx = 0,
      my = 0
    for (const k of corners) {
      const v = k.clone().project(cam)
      mx = Math.max(mx, Math.abs(v.x))
      my = Math.max(my, Math.abs(v.y))
    }
    dist *= Math.max(mx / 0.92, my / 0.91)
  }
  cam.position.copy(center).addScaledVector(dir, dist)
  cam.lookAt(center)
  thumbRenderer.render(scene, cam)
  const url = thumbRenderer.domElement.toDataURL('image/webp', 0.86)
  sun.shadow.dispose()
  disposeFixture(g)
  ground.geometry.dispose()
  ;(ground.material as T.Material).dispose()
  return url
}
// Libera geometrías (los materiales compartidos se conservan).
export function disposeFixture(g: T.Object3D) {
  g.traverse((o) => {
    if (o instanceof T.Mesh) o.geometry.dispose()
  })
}
