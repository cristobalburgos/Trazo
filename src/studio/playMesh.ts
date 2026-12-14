import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { fabricMat, frontMat, led, plain, shared, steel } from './fixtureMeshes'
import type { FixtureSpec } from './fixtures'
import { playColors, type PlayId } from './play'

type P = [number, number, number]
type M = T.Material
const pi = Math.PI,
  tau = pi * 2,
  sides = [-1, 1],
  unit = new T.Vector3(0, 1, 0)
const v = (p: P) => new T.Vector3(...p)
function enamel(color: string) {
  return plain('enamel' + color, color, 0.37, { clearcoat: 0.25, side: T.DoubleSide })
}
export function playMesh(g: T.Group, id: PlayId, s: FixtureSpec, w: number, d: number, h: number) {
  const frame = new T.Group()
  const ink = enamel('#293541'),
    red = enamel('#ea3440'),
    blue = enamel('#1659ae'),
    orange = enamel('#ff8022'),
    gold = enamel('#ffc52d'),
    green = enamel('#89bd26')
  const primary = enamel(playColors[s.accent ?? 'azul'].color)
  const metal = steel(),
    wood = frontMat(s.front),
    linen = fabricMat(s.fabric)
  function add(geometry: T.BufferGeometry, mat: M, x = 0, y = 0, z = 0) {
    const obj = new T.Mesh(geometry, mat)
    obj.position.set(x, y, z)
    obj.receiveShadow = true
    obj.castShadow = !mat.transparent
    frame.add(obj)
    return obj
  }
  function box(x: number, y: number, z: number, a: number, b: number, c: number, m: M, r = 0.016) {
    return add(new RoundedBoxGeometry(a, b, c, r > 0.06 ? 4 : 1, Math.min(r, a * 0.47, b * 0.47, c * 0.47)), m, x, y, z)
  }
  function rod(p: P, q: P, r: number, m: M) {
    const vec = v(q).sub(v(p)),
      mid = v(q).add(v(p)).multiplyScalar(0.5)
    const t = add(new T.CylinderGeometry(r, r, vec.length(), 16), m, mid.x, mid.y, mid.z)
    t.quaternion.setFromUnitVectors(unit, vec.normalize())
    return t
  }
  const ring = (x: number, y: number, z: number, r: number, t: number, m: M, vertical = false) => {
    const k = add(new T.TorusGeometry(r, t, 10, 64), m, x, y, z)
    if (!vertical) k.rotation.x = -pi / 2
    return k
  }
  const ball = (p: P, r: number, m: M) => add(new T.SphereGeometry(r, 16, 12), m, ...p)
  const tube = (points: P[], r: number, m: M, seg = 32) =>
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v)), seg, r, 10, false), m)
  // Generate a curved U section along a 3D centreline. Keep the open side upright even around the spiral.
  function slide(points: P[], r: number, m: M, closed = false) {
    const path = new T.CatmullRomCurve3(points.map(v)),
      verts: number[] = [],
      faces: number[] = [],
      edge: P[][] = [[], []]
    const N = 80,
      B = closed ? 36 : 24
    for (let i = 0; i <= N; i++) {
      const t = i / N,
        p = path.getPointAt(t),
        tan = path.getTangentAt(t)
      const across = new T.Vector3().crossVectors(unit, tan).normalize()
      const down = new T.Vector3().crossVectors(across, tan).normalize()
      const angle = closed ? pi - Math.max(0, (t - 0.77) / 0.23) * pi * 0.54 : pi * 0.47
      for (let j = 0; j <= B; j++) {
        const a = angle * ((2 * j) / B - 1)
        const pt = p
          .clone()
          .addScaledVector(across, r * Math.sin(a))
          .addScaledVector(down, r * Math.cos(a) * (closed ? 1 : 0.64))
        verts.push(...pt.toArray())
        if (j === 0 || j === B) edge[j ? 1 : 0].push(pt.toArray() as P)
        const k = i * (B + 1) + j
        if (i && j) faces.push(k - B - 2, k - B - 1, k, k - B - 2, k, k - 1)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    add(geo, m)
    for (const e of edge) tube(closed ? e.slice(61) : e, r * 0.084, m, 64)
    if (closed)
      for (let i = 0; i < 7; i++) {
        const t = 0.04 + i * 0.116,
          p = path.getPointAt(t)
        const join = ring(p.x, p.y, p.z, r + 0.003, 0.024, m, true)
        join.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), path.getTangentAt(t))
      }
    // Put the foot under the trough and roll the exit edge.
    const foot = path.getPointAt(0.936)
    const low = foot.y - r * (closed ? 1 : 0.64)
    if (low > 0.004) rod([foot.x, 0, foot.z], [foot.x, low, foot.z], r * 0.33, m)
    const lip: P[] = []
    for (let k = 0; k <= B; k++) {
      const j = 3 * (N * (B + 1) + k)
      lip.push([verts[j], verts[j + 1], verts[j + 2]])
    }
    tube(lip, r * 0.068, m)
  }
  function hoop(x: number, y: number, z: number, r: number) {
    box(x, y + r * 0.66, z - r - 0.03, 2.86 * r, 1.96 * r, 0.062, primary, 0.045)
    box(x, y + 0.47 * r, z - r + 0.006, 1.24 * r, 0.95 * r, 0.016, linen)
    ring(x, y, z, r, 0.016, orange)
    for (let j = 0; j < 12; j++)
      for (const i of sides) {
        const p = (tau * j) / 12,
          t = p + (i * pi) / 4
        rod(
          [x + r * Math.cos(p), y, z + r * Math.sin(p)],
          [x + 0.63 * r * Math.cos(t), y - r * 1.27, z + 0.63 * r * Math.sin(t)],
          0.004,
          linen,
        )
      }
  }
  function ladder(x: number, z: number, y: number, size: number, m: M) {
    for (const i of sides) rod([x + (i * size) / 2, 0.015, z - 0.48], [x + (i * size) / 2, y, z], 0.024, m)
    for (let j = 1; j <= 5; j++) box(x, (y * j) / 6, z - 0.48 * (1 - j / 6), size, 0.052, 0.13, m)
  }
  if (id === 'mini') {
    for (const x of [-0.82, 0.025, 0.63]) {
      for (const j of sides) rod([x, 0.041, j * 0.44], [x, 1.26, 0], 0.055, red)
      box(x, 0.065, 0, 0.11, 0.13, 0.93, red, 0.045)
      for (const k of [0.36, 0.65, 0.91]) box(x, k, 0, 0.06, 0.055, 0.88 * (1 - k / 1.29), red, 0.023)
      ball([x, 1.25, 0], 0.073, red)
    }
    box(-0.4, 1.25, 0, 0.91, 0.11, 0.12, gold, 0.051)
    box(-0.4, 0.064, 0, 0.79, 0.053, 0.39, red)
    box(0.31, 0.068, 0, 0.51, 0.061, 0.47, red)
    for (const i of sides) {
      const x = -0.4 + i * 0.18
      rod([x, 0.4, 0], [x, 1.26, 0], 0.017, red)
      rod([x - 0.025, 1.24, 0], [x + 0.025, 1.24, 0], 0.068, metal)
      box(x, 0.48, 0, 0.036, 0.146, 0.29, red)
    }
    box(-0.4, 0.4, 0, 0.37, 0.063, 0.33, gold, 0.029)
    box(-0.4, 0.514, -0.137, 0.36, 0.26, 0.068, gold, 0.031)
    box(-0.4, 0.55, 0.13, 0.37, 0.047, 0.056, green)
    box(-0.4, 0.49, 0.13, 0.056, 0.139, 0.049, green)
    box(0.331, 0.832, 0, 0.59, 0.09, 0.34, blue)
    ladder(0.331, -0.13, 0.848, 0.51, gold)
    slide(
      [
        [0.33, 1.03, 0.06],
        [0.33, 1.01, 0.24],
        [0.33, 0.71, 0.65],
        [0.33, 0.29, 1.21],
        [0.33, 0.223, 1.47],
      ],
      0.285,
      primary,
    )
    rod([0.62, 1.19, 0], [0.84, 1.19, 0], 0.033, gold)
    hoop(0.84, 1.16, 0.12, 0.14)
  } else if (id === 'hoop' || id === 'junior') {
    const tall = id === 'hoop',
      r = tall ? 1.5 : 1.2,
      base = tall ? 0.67 : 0.52,
      top = base + 1.72
    const p = (a: number, y: number, u = r): P => [u * Math.sin(a), y, u * Math.cos(a)]
    rod([0, base - 0.036, 0], [0, base + 0.002, 0], r * 0.996, ink)
    ring(0, base, 0, r - 0.074, 0.098, primary)
    ring(0, base + 0.014, 0, r * 0.69, 0.009, metal)
    const net = shared('trampoline-net', () => {
      const pixels = new Uint8Array(16 * 16 * 4)
      for (let i = 0; i < 256; i++) pixels.set([19, 26, 37, i % 16 < 2 || i < 32 ? 138 : 14], i * 4)
      const map = new T.DataTexture(pixels, 16, 16)
      map.wrapS = map.wrapT = T.RepeatWrapping
      map.repeat.set(268, 54)
      map.generateMipmaps = true
      map.minFilter = T.LinearMipmapLinearFilter
      map.needsUpdate = true
      return new T.MeshBasicMaterial({ map, side: T.DoubleSide, transparent: true, depthWrite: false })
    })
    add(new T.CylinderGeometry(r, r, top - base, 80, 1, true, 0.2, tau - 0.4), net, 0, (top + base) / 2, 0)
    for (const j of sides) rod(p(j * 0.2, base), p(j * 0.2, top), 0.011, ink)
    ring(0, top, 0, r, 0.019, ink)
    for (let k = 0; k < 8; k++) {
      const a = (tau * (k + 0.5)) / 8
      rod(p(a, base), p(a, top), 0.025, primary)
      ball(p(a, top), 0.037, ink)
      if (k % 2 === 0) {
        const b = a + tau / 8
        const u = p(a, 0.035, r * 0.91),
          v = p(b, 0.035, r * 0.91)
        rod(u, p(a, base), 0.023, metal)
        rod(v, p(b, base), 0.023, metal)
        rod(u, v, 0.025, metal)
      }
    }
    if (tall) {
      hoop(0, top - 0.055, -r + 0.215, 0.19)
      for (const i of sides) rod([i * 0.21, 0, r + 0.36], [i * 0.21, base, r], 0.018, metal)
      for (let j = 1; j <= 3; j++)
        rod([-0.21, (j * base) / 4, r + 0.36 - j * 0.09], [0.21, (j * base) / 4, r + 0.36 - j * 0.09], 0.018, metal)
    }
  } else if (['pair', 'triple', 'nest'].includes(id)) {
    const k = id === 'pair' ? 2 : id === 'triple' ? 3 : 1,
      L = k === 3 ? 1.73 : k === 2 ? 1.35 : 1.04
    const beam = k === 2 ? blue : wood
    rod([-L, 2.11, 0], [L, 2.11, 0], 0.066, k === 2 ? red : wood)
    for (const i of sides) {
      for (const j of sides) rod([i * L, 0, j * 0.91], [i * (L - 0.09), 2.1, 0], 0.058, beam)
      rod([i * L, 0.7, -0.603], [i * L, 0.7, 0.603], 0.029, beam)
      ball([i * (L - 0.082), 2.11, 0], 0.082, k === 2 ? red : metal)
    }
    for (let i = 0; i < k; i++) {
      const x = (i - (k - 1) / 2) * 0.908
      for (const j of sides) {
        const x0 = x + j * (k === 1 ? 0.36 : 0.202)
        rod([x0, 2.12, 0], [x0, 0.91, 0], 0.012, metal)
        ring(x0, 2.046, 0, 0.038, 0.011, metal, true)
        for (const z of sides) rod([x0, 0.94, 0], [x0, 0.483, z * (k === 1 ? 0.35 : 0.103)], 0.012, ink)
      }
      if (k === 1) {
        ring(0, 0.48, 0, 0.505, 0.049, primary)
        for (let j = 0; j < 20; j++) {
          const a = (j * pi) / 10
          rod([0, 0.43, 0], [0.5 * Math.cos(a), 0.48, 0.5 * Math.sin(a)], 0.011, ink)
        }
        for (let j = 1; j < 6; j++) ring(0, 0.43 + 0.009 * j, 0, 0.081 * j, 0.008, ink)
      } else box(x, 0.46, 0, 0.47, 0.066, 0.239, i === 0 ? primary : i === 1 ? green : gold, 0.03)
    }
  } else if (['shade', 'pergola', 'garden'].includes(id)) {
    const canopy = id === 'shade',
      roof = id === 'pergola',
      beam = canopy ? ink : wood
    const y = canopy ? 1.79 : 2.08
    for (const i of sides) {
      for (const j of sides) {
        const a: P = [i * 1.04, 0, j * 0.655],
          b: P = [i * 1.04, y, j * (roof ? 0.55 : 0.055)]
        if (canopy) rod(a, b, 0.034, beam)
        else
          box(a[0], y / 2, 0.5 * (a[2] + b[2]), 0.121, Math.hypot(y, a[2] - b[2]), 0.114, wood).rotation.x = Math.atan2(
            b[2] - a[2],
            y,
          )
      }
      rod([i * 1.04, 0.33, -0.54], [i * 1.04, 0.33, 0.54], 0.026, beam)
      for (const j of sides) rod([i * 0.82, y, 0], [i * 0.82, 0.52, j * 0.3], 0.012, metal)
      box(i * 0.82, 0.713, 0, 0.086, 0.057, 0.716, beam)
      for (const j of sides) box(i * 0.82, 0.602, j * 0.296, 0.061, 0.24, 0.061, beam)
    }
    box(0, y, 0, 2.24, 0.103, 0.115, beam)
    if (canopy) {
      box(0, y + 0.075, 0, 2.21, 0.089, 1.36, primary, 0.041).rotation.x = -0.09
      box(0, y + 0.052, 0.654, 2.2, 0.151, 0.039, primary, 0.012)
    }
    if (roof) {
      for (const j of sides) box(0, y, 0.56 * j, 2.52, 0.124, 0.136, wood)
      for (let i = 0; i < 10; i++) box(-1.12 + i * 0.248, y + 0.089, 0, 0.097, 0.105, 1.58, wood)
      for (let i = 0; i < 12; i++) {
        const x = (i - 5.5) * 0.18
        rod([x, y, 0.57], [x, y - 0.12, 0.57], 0.012, ink)
        ball([x, y - 0.145, 0.57], 0.039, led())
      }
    }
    for (let i = 0; i < 9; i++) box(0, 0.462, (i - 4) * 0.077, 1.71, 0.064, 0.069, beam)
    for (let i = 0; i < 12; i++) box((i - 5.5) * 0.135, 0.787, -0.318, 0.118, 0.626, 0.049, beam).rotation.x = -0.14
    box(0, 1.083, -0.37, 1.68, 0.079, 0.079, beam)
    for (const i of sides) {
      box(i * 0.393, 0.548, 0, 0.78, 0.133, 0.65, linen, 0.059)
      box(i * 0.393, 0.835, -0.198, 0.78, 0.5, 0.156, linen, 0.075).rotation.x = -0.15
      box(i * 0.606, 0.79, 0.015, 0.312, 0.361, 0.152, primary, 0.072).rotation.set(-0.29, 0.41 * i, 0.125 * i)
    }
  } else {
    const bridge = id === 'tube',
      spiral = id === 'spiral',
      y = bridge ? 1.94 : spiral ? 1.45 : 1.21
    function tower(x: number) {
      for (const i of sides)
        for (const j of sides) {
          rod([x + i * 0.584, 0.01, j * 0.58], [x + i * 0.584, y + 1.28, j * 0.58], 0.051, bridge ? ink : red)
          ball([x + i * 0.584, y + 1.28, j * 0.58], 0.073, gold)
        }
      box(x, y - 0.083, 0, 1.29, 0.164, 1.31, ink)
      const roof = add(new T.ConeGeometry(1.16, 0.623, 4), bridge ? ink : blue, x, y + 1.572, 0)
      roof.rotation.y = pi / 4
      for (const j of sides) box(x, y + 1.26, j * 0.746, 1.52, 0.094, 0.071, blue)
      for (const j of sides) box(x + j * 0.745, y + 1.26, 0, 0.071, 0.094, 1.53, blue)
      tube(
        [
          [x - 0.47, y, 0.595],
          [x - 0.455, y + 0.868, 0.595],
          [x, y + 1.108, 0.595],
          [x + 0.455, y + 0.868, 0.595],
          [x + 0.47, y, 0.595],
        ],
        0.059,
        primary,
      )
      ladder(x, -0.56, y, 0.708, gold)
    }
    if (bridge) {
      for (const i of sides) tower(i * 1.85)
      box(0, y - 0.052, 0, 2.52, 0.111, 1.06, ink)
      for (const j of sides) {
        rod([-1.31, y + 0.81, j * 0.51], [1.31, y + 0.81, j * 0.51], 0.033, gold)
        for (let k = 0; k <= 23; k++)
          rod(
            [-1.25 + k * 0.108, y, j * 0.51],
            [-1.25 + k * 0.108, y + 0.81, j * 0.51],
            0.024,
            [orange, green, red, blue][Math.floor(k / 6)],
          )
      }
      for (const i of sides) {
        const x = 1.85 * i
        slide(
          [
            [x, y + 0.394, 0.42],
            [x, y + 0.368, 0.98],
            [x + i * 0.34, y + 0.086, 1.58],
            [x + i * 0.94, 1.01, 2.52],
            [x + i * 1.25, 0.5, 3.096],
            [x + i * 1.28, 0.45, 3.49],
          ],
          0.416,
          primary,
          true,
        )
      }
    } else {
      tower(0)
      if (spiral) {
        const pts: P[] = [
          [0, y + 0.224, 0.38],
          [0, y + 0.218, 1.05],
        ]
        for (let i = 0; i <= 36; i++) {
          const t = i / 36,
            angle = t * 1.51 * pi
          pts.push([-0.703 + 0.703 * Math.cos(angle), y + 0.22 - (y - 0.058) * t, 1.48 + 0.703 * Math.sin(angle)])
        }
        pts.push([-0.04, 0.267, 0.777])
        slide(pts, 0.355, primary)
        rod([-0.7, 0, 1.48], [-0.7, y + 0.28, 1.48], 0.07, red)
        slide(
          [
            [0.45, y + 0.204, 0],
            [0.83, y + 0.15, 0],
            [1.485, 0.64, 0],
            [1.864, 0.291, 0],
            [2.29, 0.207, 0],
          ],
          0.289,
          red,
        )
        for (let i = 0; i < 11; i++) ring(0.691, 0.09 + i * 0.116, 0.67, 0.15, 0.018, gold)
      } else {
        for (const j of sides) {
          const x = j * 0.325
          slide(
            [
              [x, y + 0.188, 0.41],
              [x, y + 0.17, 0.88],
              [x, 0.88, 1.52],
              [x, 0.39, 2.07],
              [x, 0.21, 2.7],
            ],
            0.304,
            primary,
          )
        }
        for (const i of sides)
          for (let j = 0; j < 7; j++)
            rod([0.57 * i, y, j * 0.16 - 0.47], [0.57 * i, y + 0.81, j * 0.16 - 0.47], 0.033, gold)
      }
    }
  }
  // Scale all parts together. The exterior box is the editor footprint, not a safety zone.
  const bounds = new T.Box3().setFromObject(frame),
    mid = bounds.getCenter(new T.Vector3()),
    size = bounds.getSize(new T.Vector3())
  frame.scale.set(w / size.x, h / size.y, d / size.z)
  frame.position.set(-mid.x, -bounds.min.y, -mid.z).multiply(frame.scale)
  g.add(frame)
  return g
}
