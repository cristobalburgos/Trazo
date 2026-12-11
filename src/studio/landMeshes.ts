import * as T from 'three'
import { localRing, altitude, metrics } from './land'
import type { Piece } from './model'
import { pointInPolygon } from './vendor/geometry'

function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
const mat = (color: string) => new T.MeshStandardMaterial({ color, roughness: 0.83 })
function mesh(g: T.Group, geo: T.BufferGeometry, color: string, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat(color))
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  g.add(m)
  return m
}
export function zoneMesh(a: Piece, g: T.Group) {
  const pts = localRing(a),
    zone = a.zone!
  const geo = new T.ExtrudeGeometry(new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y))), {
    depth: a.height,
    bevelEnabled: false,
  })
  geo.rotateX(-Math.PI / 2)
  const v = geo.attributes.position
  for (let i = 0; i < v.count; i++) v.setY(i, v.getY(i) + altitude(a, v.getX(i)) - a.height)
  geo.computeVertexNormals()
  mesh(g, geo, a.color)
  if (zone.rim !== 'none')
    pts.forEach(([x, z], i) => {
      const [u, w] = pts[(i + 1) % pts.length],
        top = altitude(a, x),
        end = altitude(a, u)
      const from = new T.Vector3(x, top, -z),
        to = new T.Vector3(u, end, -w)
      const edge = mesh(
        g,
        new T.BoxGeometry(to.distanceTo(from) + 0.02, zone.rise + a.height, zone.rim === 'steel' ? 0.015 : 0.055),
        { none: '#777777', wood: '#966745', stone: '#cecbc3', steel: '#485051' }[zone.rim],
      )
      edge.position.lerpVectors(from, to, 0.5)
      edge.position.y += (zone.rise - a.height) / 2
      edge.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), to.sub(from).normalize())
      edge.userData.trim = true
    })
  const key = a.finishes?.all?.key || zone.type
  if (key === 'grass' || key === 'turf') {
    const rand = random(27),
      count = Math.min(14000, Math.ceil(metrics(a).area * 1800)),
      d = new T.Object3D()
    const blades = new T.InstancedMesh(new T.ConeGeometry(0.004, 0.037, 3), mat('#ffffff'), count)
    let k = 0
    for (let i = 0; i < Math.min(count * 3, 30000) && k < count; i++) {
      const x = (rand() - 0.5) * a.width,
        z = (rand() - 0.5) * a.depth
      if (!pointInPolygon([x, z], pts)) continue
      d.position.set(x, altitude(a, x) + 0.006, -z)
      d.rotation.set(rand() - 0.5, rand() * 6, rand() - 0.5)
      d.scale.set(1, (0.6 + rand()) * (key === 'grass' ? 1.45 : 0.65), 1)
      d.updateMatrix()
      blades.setMatrixAt(k, d.matrix)
      blades.setColorAt(k++, new T.Color(a.finishes?.all?.color || a.color).multiplyScalar(0.48 + rand()))
    }
    blades.count = k
    blades.receiveShadow = true
    blades.userData.trim = true
    g.add(blades)
  }
}
export function planting(a: Piece, g: T.Group) {
  const { type, potted } = a.flora!,
    rand = random(84)
  const pot = type === 'pot' ? 1 : potted ? Math.min(0.46, (0.44 * a.width) / a.height) : 0
  g.scale.set(a.width, a.height, a.depth)
  if (pot) {
    const radius = type === 'pot' ? 0.5 : Math.min(0.45, ((pot * a.height) / a.width) * 0.65)
    const profile = [
      [0, 0],
      [0.73, 0],
      [0.79, 0.06],
      [0.96, 0.89],
      [1, 0.91],
      [1, 1],
      [0.89, 1],
      [0.88, 0.89],
      [0, 0.89],
    ]
    mesh(
      g,
      new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r * radius, y * pot)),
        40,
      ),
      a.color,
    )
    mesh(g, new T.CylinderGeometry(0.89 * radius, 0.8 * radius, 0.028, 32), '#3d2a1d', 0, pot * 0.92)
  }
  if (type === 'pot') return
  const agave = type === 'agave',
    palm = type === 'palm',
    shrub = type === 'shrub'
  const edge = palm ? 0.79 : shrub ? 0.18 : type === 'tree' ? 0.55 : 0.46
  const bottom = pot + (1 - pot) * edge
  if (!agave) mesh(g, new T.CylinderGeometry(0.013, 0.033, bottom - pot, 10), '#67503b', 0, (bottom + pot) / 2)
  const vectors: number[] = [],
    indices: number[] = []
  for (let j = 0; j <= 8; j++) {
    const t = j / 8,
      b = Math.pow(Math.sin(Math.PI * t), 0.72) * 0.5
    vectors.push(-b, t, -t * t * 0.39, 0, t, -t * t * 0.39 + b * 0.09, b, t, -t * t * 0.39)
    if (j) for (const k of [j * 3 - 3, j * 3 - 2]) indices.push(k, k + 3, k + 1, k + 1, k + 3, k + 4)
  }
  const leaf = new T.BufferGeometry()
  leaf.setAttribute('position', new T.Float32BufferAttribute(vectors, 3))
  leaf.setIndex(indices)
  leaf.computeVertexNormals()
  const count = agave ? 56 : palm ? 32 : shrub ? 540 : 1000,
    foliage = mat('#ffffff')
  foliage.side = T.DoubleSide
  const leaves = new T.InstancedMesh(leaf, foliage, count),
    d = new T.Object3D()
  for (let i = 0; i < count; i++) {
    const phi = i * 2.39996,
      r = rand(),
      s = rand()
    if (agave || palm) {
      d.position.set(0, palm ? bottom : pot, 0)
      d.rotation.set(-r * 1.32, phi, 0, 'YXZ')
      d.scale.set(palm ? 0.105 : 0.092, (palm ? 0.22 : 0.8 * (1 - pot)) * (1 - 0.37 * r), 0.78)
    } else {
      const y = s * (1 - bottom + 0.13) + bottom - 0.13,
        rad = 0.43 * Math.sin(Math.PI * (s * 0.89 + 0.06)) ** 0.6 * Math.sqrt(r)
      d.position.set(Math.cos(phi) * rad, y, Math.sin(phi) * rad)
      d.rotation.set(-0.6 - r, phi + rand(), rand() - 0.5, 'YXZ')
      d.scale.set(0.045 + rand() * 0.05, 0.052 + rand() * 0.046, 0.08)
      if (i < 21) {
        const v = new T.Vector3(0, bottom * 0.93, 0),
          delta = d.position.clone().sub(v)
        const branch = mesh(g, new T.CylinderGeometry(0.0035, 0.012, delta.length(), 6), '#776043')
        branch.position.lerpVectors(v, d.position, 0.5)
        branch.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize())
      }
    }
    d.updateMatrix()
    leaves.setMatrixAt(i, d.matrix)
    leaves.setColorAt(
      i,
      new T.Color().setHSL((agave ? 0.245 : 0.195) + rand() * 0.1, 0.28 + rand() * 0.36, 0.14 + rand() * 0.22),
    )
  }
  leaves.castShadow = leaves.receiveShadow = true
  g.add(leaves)
}
export function warm(k: number) {
  const t = k / 100,
    c = (n: number) => Math.max(0, Math.min(255, n)) / 255
  return new T.Color().setRGB(
    1,
    c(99.47 * Math.log(t) - 161.12),
    t <= 19 ? 0 : c(138.52 * Math.log(t - 10) - 305.04),
    T.SRGBColorSpace,
  )
}
export function lighting(a: Piece, g: T.Group, active: boolean) {
  const l = a.light!,
    { width: w, height: h, depth: d } = a
  const color = warm(l.kelvin),
    lm = l.on ? l.power : 0
  const glow = (m: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>) => {
    m.material.emissive.copy(color)
    m.material.emissiveIntensity = Math.min(4, lm / 60)
  }
  if (l.type === 'bulb') {
    const bulb = mesh(g, new T.SphereGeometry(0.5, 24, 16), '#fff6e2', 0, h / 2)
    bulb.scale.set(w, h, d)
    glow(bulb)
  } else {
    mesh(g, new T.BoxGeometry(w, h, d), a.color, 0, h / 2)
    if (l.type === 'wall')
      for (const dy of [0, h]) glow(mesh(g, new T.BoxGeometry(0.8 * w, 0.01, 0.89 * d), '#ffffff', 0, dy))
    else glow(mesh(g, new T.BoxGeometry(1.015 * w, 0.27 * h, 1.015 * d), '#ffffff', 0, 0.79 * h))
  }
  if (!lm || !active) return
  const angle = (l.tilt * Math.PI) / 180
  if (l.type === 'wall' || l.type === 'spot') {
    for (const sign of l.type === 'wall' ? [1, -1] : [1]) {
      const beam = new T.SpotLight(color, lm / (l.type === 'wall' ? 7 : 3), 7, 0.59, 0.58, 2)
      beam.position.set(0, sign < 0 ? -0.015 : h + 0.015, 0)
      beam.target.position.set(
        0,
        beam.position.y + (l.type === 'wall' ? sign : Math.sin(angle)),
        l.type === 'wall' ? -0.2 : -Math.cos(angle),
      )
      g.add(beam, beam.target)
    }
  } else {
    const n = l.type === 'led' ? 3 : 1
    for (let i = 0; i < n; i++) {
      const light = new T.PointLight(color, lm / (4 * Math.PI * n), 6, 2)
      light.position.set(((i - (n - 1) / 2) * w) / n, h + 0.06, 0)
      g.add(light)
    }
  }
}
