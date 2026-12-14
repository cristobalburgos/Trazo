import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  blackGlass,
  ceramic,
  counterMat,
  fabricMat,
  frontMat,
  led,
  metalMat,
  mirrorMat,
  plain,
  steel,
  meterUV,
} from './fixtureMeshes'
import { structure, type Part, type Finish } from './structures'
import { type Series } from './series'
import type { FixtureSpec } from './fixtures'

const profiles = [
  [1, 1, 1, 1, 1, 1],
  [0.63, 0.72, 0.81, 0.91, 0.99, 1],
  [1, 0.62, 0.37, 0.37, 0.58, 0.96],
  [0.48, 0.85, 1, 1, 0.83, 0.46],
  [0.63, 1, 0.97, 0.72, 0.45, 0.53],
  [0.89, 0.75, 0.58, 0.51, 0.43, 0.38],
  [0.34, 0.71, 0.87, 0.96, 1, 1],
  [0.48, 0.88, 0.62, 0.95, 0.59, 0.72],
]
function spin(w: number, h: number, d: number, p: number, m: number, open: boolean) {
  const profile = profiles[p]
  const points = [new T.Vector2(0, 0), ...profile.map((r, i) => new T.Vector2(r, i / 5))]
  if (open) for (let i = 5; i >= 1; i--) points.push(new T.Vector2(profile[i] * 0.89, i / 5))
  points.push(new T.Vector2(0, open ? 0.15 : 1))
  const g = new T.LatheGeometry(points, Math.max(48, m * 4))
  const v = g.getAttribute('position')
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      z = v.getZ(i),
      s = m ? 1 + (0.064 + 0.05 * (m <= 8 ? 1 : 0)) * Math.cos(m * Math.atan2(x, z)) : 1
    v.setXYZ(i, (x * s * w) / 2, h * v.getY(i), (z * s * d) / 2)
  }
  g.computeVertexNormals()
  return g
}
export function outline(p: number) {
  return Array.from({ length: 48 }, (_, i) => {
    const u = (i * Math.PI) / 24,
      x = Math.cos(u),
      z = Math.sin(u)
    const e = [1, 0.42, 0.67, 1, 1, 1, 0.22, 1][p]
    const q = [
      1,
      1,
      1,
      1 + 0.12 * Math.sin(3 * u),
      1 + 0.115 * Math.cos(4 * u),
      1 + 0.09 * Math.cos(6 * u),
      1,
      1 + 0.17 * Math.cos(u) + 0.12 * Math.sin(2 * u),
    ][p]
    return new T.Vector2(Math.sign(x) * Math.abs(x) ** e * q, Math.sign(z) * Math.abs(z) ** e * q)
  })
}
const up = new T.Vector3(0, 1, 0)
export function solid([shape, mat, x, y, z, w, h, d, a, b = 0, c = 0]: Part) {
  let g: T.BufferGeometry
  if (shape === 'box') {
    const r = Math.min(w * 0.47, h * 0.47, d * 0.47, a)
    g = new RoundedBoxGeometry(w, h, d, r > 0.03 ? 4 : 1, r)
    g.rotateX(c).rotateY(b)
    meterUV(g, mat === 'fabric' ? 0.9 : 1.15, true)
  } else if (shape === 'rod') {
    const v = new T.Vector3(w - x, h - y, d - z)
    g = new T.CylinderGeometry(b, a, v.length(), 24)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, v.normalize()))
    return g.translate((x + w) / 2, (y + h) / 2, (z + d) / 2)
  } else if (shape === 'ring') {
    g = new T.TorusGeometry(w, h, 10, 48)
    if (!d) g.rotateX(-Math.PI / 2)
  } else if (shape === 'revolve') g = spin(w, h, d, a, b, mat === 'white' || mat === 'wood' || mat === 'linen')
  else if (shape === 'slab') {
    const r = Math.min(0.009, h * 0.27)
    g = new T.ExtrudeGeometry(new T.Shape(outline(a).map((v) => v.multiply(new T.Vector2(w / 2, d / 2)))), {
      depth: h - 2 * r,
      bevelThickness: r,
      bevelSize: r,
      bevelSegments: 3,
    })
    g.rotateX(-Math.PI / 2).translate(0, r, 0)
    meterUV(g, 1, false)
  } else if (shape === 'leaf') {
    const coords: number[] = [],
      faces: number[] = []
    for (let i = 0; i <= 14; i++) {
      const t = i / 14,
        k =
          d * Math.sin(Math.PI * t) ** [0.68, 1.4, 0.42, 0.88][b] * (b === 3 ? 1 + 0.24 * Math.sin(8 * Math.PI * t) : 1)
      for (let j = 0; j <= 2; j++) {
        coords.push(h * t * t, a * (t - c * t * t * t) + (j === 1 ? k * 0.22 : 0), k * (j - 1))
        const ix = i * 3 + j
        if (i && j) faces.push(ix - 4, ix - 1, ix, ix - 4, ix, ix - 3)
      }
    }
    g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
    g.setIndex(faces)
    g.computeVertexNormals()
    g.rotateY(-w)
  } else {
    const edge = (t: number, sign: number) =>
      new T.Vector2(
        w * t,
        w *
          ([0, 0.12, -0.14, 0, 0.19, -0.16, 0.056, 0][d] * t * t +
            sign *
              0.095 *
              [
                1,
                0.42 + t,
                0.5 + 0.96 * Math.sin(t * Math.PI),
                1.55 - t,
                0.6 + t * 0.55,
                1.6 - t,
                0.74 + 0.39 * Math.sin(t * Math.PI * 3),
                0.5 + 1.1 * t * t,
              ][d]),
      )
    const line = Array.from({ length: 14 }, (_, i) => 0.08 + (0.9 * i) / 13)
    g = new T.ExtrudeGeometry(
      new T.Shape([...line.map((t) => edge(t, 1)), ...line.reverse().map((t) => edge(t, -1))]),
      { depth: 0.009, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2 },
    )
    g.rotateX(0.12).rotateZ(h)
    if (a) g.rotateX(-Math.PI / 2)
  }
  return g.translate(x, y, z)
}
function finish(s: FixtureSpec, m: Finish): T.Material {
  switch (m) {
    case 'wood':
      return frontMat(s.front)
    case 'fabric':
      return fabricMat(s.fabric)
    case 'top':
      return counterMat(s.top)
    case 'linen':
      return fabricMat('boucle-crema')
    case 'brass':
      return metalMat('laton')
    case 'metal':
      return metalMat(s.metal)
    case 'white':
      return ceramic()
    case 'screen':
      return blackGlass()
    case 'mirror':
      return mirrorMat()
    case 'light':
      return led()
    case 'grey':
      return steel()
    case 'green':
    case 'lime':
      return plain('leaf26' + m, m === 'green' ? '#31512d' : '#718449', 0.65, { side: T.DoubleSide })
    default:
      return plain('anthracite26', '#25272a', 0.61)
  }
}
export function collectionMesh(g: T.Group, s: FixtureSpec, f: Series, n: number, w: number, d: number, h: number) {
  const bounds = new T.Box3()
  for (const part of structure(f, n)) {
    const geometry = solid(part)
    geometry.computeBoundingBox()
    bounds.union(geometry.boundingBox!)
    const mesh = new T.Mesh(geometry, finish(s, part[1]))
    mesh.castShadow = mesh.receiveShadow = true
    g.add(mesh)
  }
  const center = bounds.getCenter(new T.Vector3()),
    size = bounds.getSize(new T.Vector3())
  for (const child of g.children)
    if (child instanceof T.Mesh)
      child.geometry.translate(-center.x, -bounds.min.y, -center.z).scale(w / size.x, h / size.y, d / size.z)
  return g
}
