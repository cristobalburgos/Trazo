import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Piece } from './model'
import { stairLayout, stairOf } from './stairs'

// Escalera en una o dos mallas: peldaños (con el acabado de la pieza) y pasamanos metálico (trim).
// Coordenadas locales: u → X de Three, v del plano → -Z de Three.
export function stairMesh(g: T.Group, a: Piece) {
  const s = stairOf(a),
    { treads, rails } = stairLayout(a)
  const steps: T.BufferGeometry[] = [],
    metal: T.BufferGeometry[] = []
  const add = (list: T.BufferGeometry[], x: number, y: number, z: number, w: number, h: number, d: number) => {
    if (Math.min(w, h, d) < 0.0005) return
    list.push(new T.BoxGeometry(w, h, d).translate(x, y, z))
  }
  for (const t of treads) {
    const w = t.u1 - t.u0,
      d = t.v1 - t.v0,
      x = (t.u0 + t.u1) / 2,
      z = -(t.v0 + t.v1) / 2
    // Maciza: cada peldaño llega al suelo. Abierta: huellas de 5 cm y mesetas de 12 cm.
    const h = s.style === 'maciza' ? t.top : t.landing ? 0.12 : 0.05
    add(steps, x, t.top - h / 2, z, w, h, d)
    if (s.style === 'abierta' && t.landing) {
      // Apoyos de la meseta.
      for (const [px, pz] of [
        [t.u0 + 0.05, t.v0 + 0.05],
        [t.u1 - 0.05, t.v0 + 0.05],
        [t.u0 + 0.05, t.v1 - 0.05],
        [t.u1 - 0.05, t.v1 - 0.05],
      ])
        add(metal, px, (t.top - 0.12) / 2, -pz, 0.06, t.top - 0.12, 0.06)
    }
  }
  if (s.style === 'abierta') {
    // Zancas metálicas bajo cada tramo, a lo largo de su eje.
    for (const [p, q] of rails) {
      const from = new T.Vector3(p[0], p[1] - 0.9 - 0.06, -p[2]),
        to = new T.Vector3(q[0], q[1] - 0.9 - 0.06, -q[2])
      metal.push(bar(from, to, 0.05, 0.16))
    }
  }
  if (s.rail)
    for (const [p, q] of rails) {
      const from = new T.Vector3(p[0], p[1], -p[2]),
        to = new T.Vector3(q[0], q[1], -q[2])
      metal.push(bar(from, to, 0.045, 0.045))
      for (const [end, k] of [
        [from, 0],
        [to, 1],
      ] as const)
        add(metal, end.x, end.y - 0.45, end.z, 0.035, 0.9, 0.035)
      // Barrotes intermedios cada ~1 m.
      const n = Math.floor(from.distanceTo(to) / 1)
      for (let i = 1; i <= n; i++) {
        const m = from.clone().lerp(to, i / (n + 1))
        add(metal, m.x, m.y - 0.45, m.z, 0.025, 0.9, 0.025)
      }
    }
  if (steps.length) {
    const mesh = new T.Mesh(mergeGeometries(steps), new T.MeshStandardMaterial({ color: a.color, roughness: 0.75 }))
    steps.forEach((p) => p.dispose())
    mesh.castShadow = mesh.receiveShadow = true
    g.add(mesh)
  }
  if (metal.length) {
    const mesh = new T.Mesh(
      mergeGeometries(metal),
      new T.MeshStandardMaterial({ color: '#2c2f33', roughness: 0.45, metalness: 0.6 }),
    )
    metal.forEach((p) => p.dispose())
    mesh.castShadow = true
    mesh.userData.trim = true
    g.add(mesh)
  }
}
// Barra prismática entre dos puntos.
function bar(from: T.Vector3, to: T.Vector3, w: number, h: number) {
  const len = from.distanceTo(to)
  const geo = new T.BoxGeometry(len, h, w)
  const dir = to.clone().sub(from).normalize()
  // Base con el canto siempre vertical: X a lo largo de la barra, Z horizontal.
  const side = new T.Vector3().crossVectors(dir, new T.Vector3(0, 1, 0)).normalize(),
    up = new T.Vector3().crossVectors(side, dir)
  geo.applyMatrix4(new T.Matrix4().makeBasis(dir, up, side))
  const mid = from.clone().add(to).multiplyScalar(0.5)
  geo.translate(mid.x, mid.y, mid.z)
  return geo
}
