import * as T from 'three'
import { Line2 } from 'three/addons/lines/Line2.js'
import { LineGeometry } from 'three/addons/lines/LineGeometry.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { corners, type Piece, type Project, type V } from './model'

// Gizmo de objetos al estilo de los editores de interiores: anillo de giro sobre el piso alrededor
// de la pieza, con marcas cada 15°, sector del ángulo girado y lectura en vivo; flecha vertical para
// la altura sobre el suelo; y cotas hasta los muros más cercanos. Las líneas tienen grosor en píxeles.
const BLUE = 0x2173ff,
  GREEN = 0x16a34a
type Fat = Line2 & { material: LineMaterial }
function fat(points: number[], color: number, width: number, opacity = 1): Fat {
  const g = new LineGeometry()
  g.setPositions(points)
  const m = new LineMaterial({ color, linewidth: width, transparent: true, opacity, depthTest: false })
  const l = new Line2(g, m) as Fat
  l.computeLineDistances()
  l.renderOrder = 31
  return l
}
const circle = (r: number, n = 128, from = 0, span = Math.PI * 2) => {
  const pts: number[] = []
  for (let i = 0; i <= n; i++) {
    const t = from + (span * i) / n
    pts.push(Math.cos(t) * r, 0, -Math.sin(t) * r)
  }
  return pts
}

export type Rig = ReturnType<typeof createRig>
export function createRig(scene: T.Scene) {
  const root = new T.Group()
  root.name = 'gizmo'
  root.visible = false
  scene.add(root)
  const lines: Fat[] = []
  const add = <O extends T.Object3D>(o: O) => {
    root.add(o)
    if (o instanceof Line2) lines.push(o as Fat)
    return o
  }
  const ring = add(fat(circle(1), BLUE, 3))
  // Marcas cada 15° (más largas cada 90°), como tramos sueltos.
  const ticks = add(
    new T.LineSegments(
      new T.BufferGeometry(),
      new T.LineBasicMaterial({ color: BLUE, depthTest: false, transparent: true, opacity: 0.85 }),
    ),
  )
  ticks.renderOrder = 31
  const knob = add(new T.Mesh(new T.CircleGeometry(1, 32), new T.MeshBasicMaterial({ color: BLUE, depthTest: false })))
  knob.rotation.x = -Math.PI / 2
  knob.renderOrder = 32
  const sweep = add(
    new T.Mesh(
      new T.BufferGeometry(),
      new T.MeshBasicMaterial({ color: BLUE, transparent: true, opacity: 0.16, depthTest: false, side: T.DoubleSide }),
    ),
  )
  sweep.renderOrder = 30
  const cross = add(fat([-1, 0, 0, 1, 0, 0], BLUE, 1.5, 0.8)),
    cross2 = add(fat([0, 0, -1, 0, 0, 1], BLUE, 1.5, 0.8))
  // Flecha de altura: asta con grosor en píxeles y punta cónica.
  const lift = add(new T.Group())
  const shaft = fat([0, 0, 0, 0, 1, 0], GREEN, 3)
  lift.add(shaft)
  lines.push(shaft)
  const tip = new T.Mesh(
    new T.ConeGeometry(0.06, 0.16, 20),
    new T.MeshBasicMaterial({ color: GREEN, depthTest: false }),
  )
  tip.renderOrder = 32
  lift.add(tip)
  const liftPick = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 1, 8), new T.MeshBasicMaterial({ visible: false }))
  lift.add(liftPick)
  // Cotas hasta los muros, en coordenadas absolutas (no siguen al anillo durante el arrastre).
  const dims = new T.Group()
  dims.name = 'gizmo'
  scene.add(dims)
  let radius = 0,
    base = 0,
    rise = 0,
    hover: 'ring' | 'lift' | null = null
  const state = { active: false, lifts: false, spins: true }

  function size(w: number, h: number) {
    for (const l of lines) l.material.resolution.set(w, h)
    for (const c of dims.children) (c as Fat).material.resolution.set(w, h)
  }
  // Coloca el anillo alrededor de la huella de la pieza; la flecha sale de su parte superior.
  function attach(obj: T.Object3D, a: Piece, lifts: boolean, spins: boolean) {
    const box = new T.Box3().setFromObject(obj)
    const center = obj.getWorldPosition(new T.Vector3())
    const r = Math.max(0.45, Math.hypot(a.width, a.depth) / 2 + 0.14)
    if (Math.abs(r - radius) > 1e-4) {
      radius = r
      ring.geometry.dispose()
      ring.geometry = new LineGeometry().setPositions(circle(r))
      ring.computeLineDistances()
      const t: number[] = []
      for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2,
          len = i % 6 === 0 ? 0.11 : 0.05
        t.push(Math.cos(ang) * r, 0, -Math.sin(ang) * r, Math.cos(ang) * (r + len), 0, -Math.sin(ang) * (r + len))
      }
      ticks.geometry.dispose()
      ticks.geometry = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(t, 3))
      const c = r * 0.18
      cross.scale.setScalar(c)
      cross2.scale.setScalar(c)
      knob.scale.setScalar(Math.max(0.035, r * 0.06))
    }
    base = box.isEmpty() ? center.y : box.min.y
    root.position.set(center.x, base + 0.012, center.z)
    rise = root.position.y - center.y
    root.rotation.set(0, 0, 0)
    state.lifts = lifts
    state.spins = spins
    lift.visible = lifts
    for (const o of [ring, ticks, knob, cross, cross2]) o.visible = spins
    const top = box.isEmpty() ? 0.3 : box.max.y - base
    const len = Math.max(0.35, Math.min(0.8, r * 0.7))
    lift.position.set(0, top + 0.05, 0)
    shaft.scale.set(1, len, 1)
    tip.position.y = len
    liftPick.scale.set(1, len + 0.16, 1)
    liftPick.position.y = (len + 0.16) / 2
    orient(a.rotation)
    root.visible = true
    state.active = true
  }
  // El botón del anillo marca el frente de la pieza.
  function orient(rotation: number) {
    knob.position.set(Math.cos(-rotation) * radius, 0, -Math.sin(-rotation) * radius)
  }
  function follow(obj: T.Object3D) {
    const p = obj.getWorldPosition(new T.Vector3())
    // También sube con la pieza mientras se arrastra la flecha de altura.
    root.position.set(p.x, p.y + rise, p.z)
  }
  function detach() {
    root.visible = false
    state.active = false
    sweep.visible = false
    clearDims()
  }
  // Sector entre el ángulo inicial y el actual mientras se gira.
  function arc(from: number | null, delta = 0) {
    sweep.visible = from !== null && Math.abs(delta) > 1e-4
    if (!sweep.visible || from === null) return
    sweep.geometry.dispose()
    const start = delta >= 0 ? from : from + delta
    sweep.geometry = new T.RingGeometry(0, radius, 64, 1, start, Math.abs(delta)).rotateX(-Math.PI / 2)
  }
  function highlight(what: 'ring' | 'lift' | null) {
    if (what === hover) return false
    hover = what
    ring.material.linewidth = what === 'ring' ? 5 : 3
    shaft.material.linewidth = what === 'lift' ? 5 : 3
    ;(tip.material as T.MeshBasicMaterial).color.set(what === 'lift' ? 0x22c55e : GREEN)
    return true
  }
  function pick(ray: T.Raycaster): 'ring' | 'lift' | null {
    if (!state.active) return null
    ray.params.Line2 = { threshold: 10 }
    if (state.lifts && ray.intersectObjects([liftPick, shaft, tip], false).length) return 'lift'
    if (state.spins && (ray.intersectObject(ring, false).length || ray.intersectObject(knob, false).length))
      return 'ring'
    return null
  }
  // Escala la punta de la flecha y el botón para que se vean igual a cualquier distancia.
  function scale(camera: T.Camera) {
    if (!state.active) return
    const d = camera.position.distanceTo(root.position)
    tip.scale.setScalar(Math.max(0.6, d * 0.12))
    liftPick.scale.x = liftPick.scale.z = Math.max(1, d * 0.12)
  }
  function clearDims() {
    for (const c of [...dims.children]) {
      c.removeFromParent()
      ;(c as Fat).geometry.dispose()
      ;(c as Fat).material.dispose()
    }
  }
  // Dibuja las cotas (en coordenadas del plano) a la altura del anillo.
  function measures(list: Clearance[], w: number, h: number) {
    clearDims()
    for (const c of list) {
      const l = fat([c.from[0], base + 0.012, -c.from[1], c.to[0], base + 0.012, -c.to[1]], BLUE, 1.5, 0.9)
      l.material.dashed = true
      l.material.dashSize = 0.06
      l.material.gapSize = 0.04
      l.material.resolution.set(w, h)
      dims.add(l)
    }
  }
  function dispose() {
    clearDims()
    dims.removeFromParent()
    root.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Line || o instanceof Line2) {
        o.geometry.dispose()
        ;(o.material as T.Material).dispose()
      }
    })
    root.removeFromParent()
  }
  return {
    root,
    state,
    size,
    attach,
    follow,
    detach,
    arc,
    orient,
    highlight,
    pick,
    scale,
    measures,
    dispose,
    get base() {
      return base
    },
  }
}

// Distancias libres desde la huella de una pieza hasta el muro más cercano en las cuatro direcciones
// del plano (como las cotas que muestran los editores al mover un mueble).
export type Clearance = { from: V; to: V; d: number }
export function clearances(p: Project, a: Piece, max = 15): Clearance[] {
  if (a.kind === 'wall' || a.host) return []
  const pts = corners(a)
  const xs = pts.map((q) => q[0]),
    zs = pts.map((q) => q[1])
  const box = { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }
  const cx = (box.x0 + box.x1) / 2,
    cz = (box.z0 + box.z1) / 2
  const walls = p.pieces.filter((w) => w.kind === 'wall' && !w.hidden && w.id !== a.id).map((w) => corners(w))
  const rays: [V, V][] = [
    [
      [box.x1, cz],
      [1, 0],
    ],
    [
      [box.x0, cz],
      [-1, 0],
    ],
    [
      [cx, box.z1],
      [0, 1],
    ],
    [
      [cx, box.z0],
      [0, -1],
    ],
  ]
  const out: Clearance[] = []
  for (const [o, dir] of rays) {
    let best = Infinity
    for (const rect of walls)
      for (let i = 0; i < 4; i++) {
        const t = hit(o, dir, rect[i], rect[(i + 1) % 4])
        if (t !== null && t < best) best = t
      }
    if (best < max && best > 0.005) out.push({ from: o, to: [o[0] + dir[0] * best, o[1] + dir[1] * best], d: best })
  }
  return out
}
// Distancia a lo largo del rayo hasta el segmento, o null si no lo corta.
function hit(o: V, d: V, a: V, b: V) {
  const ex = b[0] - a[0],
    ez = b[1] - a[1]
  const den = d[0] * ez - d[1] * ex
  if (Math.abs(den) < 1e-9) return null
  const t = ((a[0] - o[0]) * ez - (a[1] - o[1]) * ex) / den,
    u = ((a[0] - o[0]) * d[1] - (a[1] - o[1]) * d[0]) / den
  return t > -1e-6 && u >= -1e-6 && u <= 1 + 1e-6 ? t : null
}
