// Modelos propios de Trazo hechos con primitivas de Three.js (licencia del repositorio, sin activos externos).
// Se ejecuta en el navegador desde docs/tools/models.mjs, que guarda los GLB y las miniaturas.
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const mat = (name, color, rough = 0.6, metal = 0, extra = {}) =>
  new T.MeshStandardMaterial({ name, color, roughness: rough, metalness: metal, ...extra })
function box(g, m, w, h, d, x, y, z, r = 0) {
  const geo = r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)) : new T.BoxGeometry(w, h, d)
  const mesh = new T.Mesh(geo, m)
  mesh.position.set(x, y, z)
  g.add(mesh)
  return mesh
}
function cyl(g, m, rt, rb, h, x, y, z, seg = 32, rx = 0, rz = 0) {
  const mesh = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg), m)
  mesh.position.set(x, y, z)
  mesh.rotation.set(rx, 0, rz)
  g.add(mesh)
  return mesh
}
// Grifo de pared: tubo, caño curvo y manija.
function faucet(g, m, x, y, z, reach = 0.16) {
  cyl(g, m, 0.014, 0.014, 0.1, x, y + 0.05, z, 16)
  const spout = new T.Mesh(new T.TorusGeometry(reach / 2, 0.012, 10, 24, Math.PI), m)
  spout.position.set(x, y + 0.1, z + reach / 2)
  spout.rotation.y = Math.PI / 2
  g.add(spout)
  cyl(g, m, 0.012, 0.01, 0.05, x, y + 0.1 - 0.025, z + reach, 16)
  box(g, m, 0.07, 0.014, 0.02, x, y + 0.08, z - 0.0, 0.005)
}

const builders = {
  // Lavadero tradicional: base de concreto, losa de granito con fregadero y restregadero acanalado.
  laundryTubGranite() {
    const g = new T.Group()
    const granite = mat('granito', '#8f8a83', 0.35, 0.05),
      concrete = mat('concreto', '#bdb8ae', 0.9),
      metal = mat('metal', '#c9ccd0', 0.25, 0.9)
    const W = 0.8,
      D = 0.6,
      H = 0.9,
      top = 0.22
    box(g, concrete, W - 0.06, H - top, D - 0.08, 0, (H - top) / 2, -0.02)
    const base = H - top
    // Fregadero (izquierda): fondo y cuatro paredes.
    const tw = 0.38,
      tx = -W / 2 + tw / 2
    box(g, granite, tw, 0.04, D, tx, base + 0.02, 0)
    box(g, granite, 0.04, top, D, -W / 2 + 0.02, base + top / 2, 0)
    box(g, granite, 0.04, top, D, -W / 2 + tw, base + top / 2, 0)
    box(g, granite, tw, top, 0.04, tx, base + top / 2, D / 2 - 0.02)
    box(g, granite, tw, top + 0.12, 0.05, tx, base + (top + 0.12) / 2, -D / 2 + 0.025)
    // Restregadero (derecha): placa inclinada con estrías hacia el fregadero.
    const rw = W - tw,
      rx = W / 2 - rw / 2
    box(g, granite, rw, top - 0.04, D, rx, base + (top - 0.04) / 2, 0)
    box(g, granite, rw, 0.12, 0.05, rx, base + top + 0.06, -D / 2 + 0.025)
    for (let i = 0; i < 9; i++) {
      const rib = cyl(
        g,
        granite,
        0.009,
        0.009,
        D - 0.12,
        rx - rw / 2 + 0.05 + i * ((rw - 0.1) / 8),
        base + top - 0.03,
        0.01,
        10,
      )
      rib.rotation.x = Math.PI / 2
    }
    box(g, granite, rw, 0.03, 0.04, rx, base + top - 0.025, D / 2 - 0.02)
    faucet(g, metal, tx, base + top + 0.05, -D / 2 + 0.06)
    return {
      g,
      name: 'Lavadero de granito',
      category: 'Lavandería',
      tags: 'lavandería lavadero fregadero ropa patio concreto',
    }
  },
  // Lavadero con mueble bajo de dos puertas y poceta profunda.
  laundrySinkCabinet() {
    const g = new T.Group()
    const white = mat('mueble', '#f1f0ec', 0.5),
      basin = mat('poceta', '#fbfbfa', 0.25),
      metal = mat('metal', '#c9ccd0', 0.25, 0.9),
      dark = mat('tirador', '#3a3d42', 0.4, 0.6)
    const W = 0.6,
      D = 0.55,
      H = 0.9
    box(g, white, W, H - 0.08, D - 0.02, 0, (H - 0.08) / 2, -0.01, 0.01)
    for (const s of [-1, 1]) {
      box(g, white, W / 2 - 0.012, H - 0.2, 0.018, (s * W) / 4, (H - 0.08) / 2 + 0.01, D / 2 - 0.01, 0.006)
      box(g, dark, 0.012, 0.12, 0.02, s * 0.03, H - 0.25, D / 2 + 0.01, 0.004)
    }
    // Poceta: aro superior y cubeta interior.
    box(g, basin, W, 0.03, D, 0, H - 0.015, 0, 0.012)
    box(g, basin, W - 0.08, 0.05, D - 0.1, 0, H - 0.055, 0.01)
    const inner = box(g, mat('fondo', '#e3e6e8', 0.3), W - 0.12, 0.004, D - 0.16, 0, H - 0.028, 0.01)
    inner.receiveShadow = true
    box(g, basin, W, 0.14, 0.03, 0, H + 0.07, -D / 2 + 0.015, 0.01)
    faucet(g, metal, 0, H + 0.04, -D / 2 + 0.05, 0.18)
    return { g, name: 'Lavadero con mueble', category: 'Lavandería', tags: 'lavandería lavadero mueble poceta' }
  },
  // Secadora frontal con puerta redonda y panel de mandos.
  dryer() {
    const g = new T.Group()
    const white = mat('carcasa', '#f4f5f6', 0.35),
      panel = mat('panel', '#d9dde2', 0.4),
      glass = mat('vidrio', '#2d3742', 0.1, 0.2, { transparent: true, opacity: 0.85 }),
      metal = mat('metal', '#b9bec4', 0.3, 0.8)
    const W = 0.6,
      D = 0.62,
      H = 0.85
    box(g, white, W, H, D, 0, H / 2, 0, 0.02)
    box(g, panel, W - 0.02, 0.1, 0.02, 0, H - 0.07, D / 2, 0.01)
    cyl(g, metal, 0.022, 0.022, 0.02, 0.18, H - 0.07, D / 2 + 0.015, 24, Math.PI / 2)
    const ring = new T.Mesh(new T.TorusGeometry(0.17, 0.025, 16, 48), metal)
    ring.position.set(0, 0.44, D / 2 + 0.01)
    g.add(ring)
    cyl(g, glass, 0.15, 0.15, 0.02, 0, 0.44, D / 2 + 0.005, 48, Math.PI / 2)
    box(g, panel, W - 0.06, 0.06, 0.012, 0, 0.07, D / 2, 0.005)
    return { g, name: 'Secadora', category: 'Lavandería', tags: 'lavandería secadora ropa' }
  },
  // Ventilador de techo con cinco aspas de madera y plafón de luz.
  ceilingFanWood() {
    const g = new T.Group()
    const body = mat('motor', '#2f2a26', 0.45, 0.4),
      wood = mat('aspas', '#7a5534', 0.6),
      light = mat('luz', '#fff6e0', 0.3, 0, { emissive: '#ffe9bf', emissiveIntensity: 0.6 })
    const H = 0.42,
      R = 0.66
    cyl(g, body, 0.075, 0.09, 0.06, 0, H - 0.03, 0)
    cyl(g, body, 0.012, 0.012, 0.16, 0, H - 0.14, 0, 12)
    cyl(g, body, 0.11, 0.12, 0.09, 0, H - 0.26, 0)
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      const arm = new T.Group()
      arm.rotation.y = a
      g.add(arm)
      box(arm, body, 0.16, 0.012, 0.03, 0.17, H - 0.27, 0)
      const blade = box(arm, wood, R - 0.22, 0.012, 0.13, 0.22 + (R - 0.22) / 2, H - 0.27, 0, 0.005)
      blade.rotation.x = 0.17
    }
    cyl(g, body, 0.09, 0.07, 0.04, 0, H - 0.33, 0)
    const bowl = new T.Mesh(new T.SphereGeometry(0.085, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), light)
    bowl.position.y = H - 0.35
    g.add(bowl)
    return {
      g,
      name: 'Ventilador de techo con luz',
      category: 'Ventilación',
      tags: 'ventilador techo aspas madera luz',
      elevation: 2.7 - H,
    }
  },
  // Ventilador industrial de tres aspas metálicas.
  ceilingFanIndustrial() {
    const g = new T.Group()
    const black = mat('estructura', '#1f2124', 0.4, 0.6),
      blade = mat('aspas', '#2b2e33', 0.35, 0.7)
    const H = 0.55,
      R = 0.6
    cyl(g, black, 0.07, 0.08, 0.05, 0, H - 0.025, 0)
    cyl(g, black, 0.014, 0.014, 0.32, 0, H - 0.21, 0, 12)
    cyl(g, black, 0.1, 0.13, 0.11, 0, H - 0.42, 0)
    cyl(g, black, 0.06, 0.04, 0.03, 0, H - 0.49, 0)
    for (let i = 0; i < 3; i++) {
      const arm = new T.Group()
      arm.rotation.y = (i / 3) * Math.PI * 2
      g.add(arm)
      const b = box(arm, blade, R - 0.1, 0.006, 0.16, 0.1 + (R - 0.1) / 2, H - 0.43, 0, 0.003)
      b.rotation.x = 0.22
    }
    return {
      g,
      name: 'Ventilador de techo industrial',
      category: 'Ventilación',
      tags: 'ventilador techo industrial metal negro',
      elevation: 2.7 - H,
    }
  },
}

async function exportGlb(g) {
  return new Promise((resolve, reject) =>
    new GLTFExporter().parse(g, (r) => resolve(new Uint8Array(r)), reject, { binary: true }),
  )
}
const b64 = (bytes) => {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}
function thumbs(g) {
  const box3 = new T.Box3().setFromObject(g),
    size = box3.getSize(new T.Vector3())
  const r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  r.setSize(256, 196)
  r.outputColorSpace = T.SRGBColorSpace
  const scene = new T.Scene(),
    sun = new T.DirectionalLight(0xfff9ef, 2)
  sun.position.set(4, 7, 5)
  scene.add(g, sun, new T.HemisphereLight(0xffffff, 0xdddfe9, 2))
  const camera = new T.PerspectiveCamera(36, 256 / 196, 0.001, 100)
  const c = new T.Vector3(0, size.y * 0.5, 0)
  camera.position.set(0.82, 0.77, 1.46).multiplyScalar(size.length()).add(c)
  camera.lookAt(c)
  r.render(scene, camera)
  const view = r.domElement.toDataURL('image/webp', 0.86)
  // Planta: vista cenital ajustada a la huella, con fondo transparente.
  const top = new T.OrthographicCamera(-size.x / 2, size.x / 2, size.z / 2, -size.z / 2, 0.01, 50)
  top.position.set(0, size.y + 5, 0)
  top.up.set(0, 0, -1)
  top.lookAt(0, 0, 0)
  r.setClearColor(0xffffff, 0)
  r.render(scene, top)
  const plan = r.domElement.toDataURL('image/webp', 0.86)
  r.dispose()
  return { view, plan }
}
window.build = async () => {
  const out = {}
  for (const [key, make] of Object.entries(builders)) {
    const { g, ...meta } = make()
    g.traverse((o) => o.isMesh && (o.name = o.material.name))
    const box3 = new T.Box3().setFromObject(g),
      size = box3.getSize(new T.Vector3())
    const glb = await exportGlb(g)
    const slots = [...new Set(g.children.flatMap((o) => (o.isGroup ? o.children : [o])).map((o) => o.material.name))]
    out[key] = {
      ...meta,
      width: +size.x.toFixed(2),
      depth: +size.z.toFixed(2),
      height: +size.y.toFixed(2),
      slots,
      glb: b64(glb),
      ...thumbs(g),
    }
  }
  return out
}
