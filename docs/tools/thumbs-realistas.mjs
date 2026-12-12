// Miniaturas realistas del catálogo (vista 3D + vista en planta).
// Uso: python3 -m http.server 4241 --bind 127.0.0.1 (desde la raíz del repo)
//      CHROME=/opt/pw-browsers/chromium node docs/tools/thumbs-realistas.mjs [clave...]
// Sin claves, renderiza todo lo que no viene del kit de Kenney.
import { chromium } from 'playwright'
import fs from 'node:fs'
const col = JSON.parse(fs.readFileSync('src/studio/collection.json'))
const keys = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(col).filter((k) => !col[k].source.startsWith('Kenney'))
const out = process.env.OUT || 'public/thumbs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const p = await browser.newPage()
  p.on('console', (m) => m.type() === 'error' && console.error(m.text()))
  await p.goto('http://127.0.0.1:4241/public/')
  await p.addScriptTag({
    type: 'importmap',
    content: JSON.stringify({ imports: { three: '/node_modules/three/build/three.module.js', 'three/addons/': '/node_modules/three/examples/jsm/' } }),
  })
  await p.evaluate(async () => {
    const T = await import('three')
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
    const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js')
    const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js')
    const W = 360, H = 300
    const r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
    r.setPixelRatio(2)
    r.setSize(W, H)
    r.outputColorSpace = T.SRGBColorSpace
    r.toneMapping = T.NeutralToneMapping
    r.toneMappingExposure = 1.05
    r.shadowMap.enabled = true
    r.shadowMap.type = T.VSMShadowMap
    const env = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    window.thumb = async (k, mount) => {
      const obj = (await loader.loadAsync('/public/models/' + k + '.glb')).scene
      const box = new T.Box3().setFromObject(obj, true)
      const size = box.getSize(new T.Vector3()), cen = box.getCenter(new T.Vector3())
      obj.position.set(-cen.x, -box.min.y, -cen.z)
      obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
      const scene = new T.Scene()
      scene.environment = env
      scene.environmentIntensity = 0.95
      const sun = new T.DirectionalLight(0xfff6ea, 1.6)
      const R = Math.max(size.length() / 2, 0.05)
      sun.position.set(-1.2 * R, 3 * R, 2.2 * R)
      sun.castShadow = mount !== 'wall'
      sun.shadow.mapSize.set(2048, 2048)
      sun.shadow.radius = 9
      sun.shadow.blurSamples = 16
      sun.shadow.bias = -0.0004
      Object.assign(sun.shadow.camera, { left: -2 * R, right: 2 * R, top: 2 * R, bottom: -2 * R, near: 0.01, far: 10 * R })
      const ground = new T.Mesh(new T.PlaneGeometry(20 * R, 20 * R), new T.ShadowMaterial({ opacity: 0.2 }))
      ground.rotation.x = -Math.PI / 2
      ground.receiveShadow = true
      scene.add(obj, sun)
      if (mount !== 'wall' && mount !== 'ceiling') scene.add(ground)
      const center = new T.Vector3(0, size.y / 2, 0)
      const [az, el] = mount === 'wall' ? [18, 6] : mount === 'ceiling' ? [30, 4] : [32, 21]
      const dir = new T.Vector3(Math.sin((az * Math.PI) / 180) * Math.cos((el * Math.PI) / 180), Math.sin((el * Math.PI) / 180), Math.cos((az * Math.PI) / 180) * Math.cos((el * Math.PI) / 180))
      const cam = new T.PerspectiveCamera(26, W / H, 0.005, 100 * R)
      // Encuadre exacto: proyecta las 8 esquinas y ajusta la distancia.
      const corners = []
      for (const x of [-size.x / 2, size.x / 2]) for (const y of [0, size.y]) for (const z of [-size.z / 2, size.z / 2]) corners.push(new T.Vector3(x, y, z))
      let dist = 4 * R
      for (let i = 0; i < 4; i++) {
        cam.position.copy(center).addScaledVector(dir, dist)
        cam.lookAt(center)
        cam.updateMatrixWorld()
        let mx = 0, my = 0
        for (const c of corners) { const v = c.clone().project(cam); mx = Math.max(mx, Math.abs(v.x)); my = Math.max(my, Math.abs(v.y)) }
        dist *= Math.max(mx / 0.86, my / 0.84)
      }
      cam.position.copy(center).addScaledVector(dir, dist)
      cam.lookAt(center)
      r.setSize(W, H)
      r.render(scene, cam)
      const view = r.domElement.toDataURL('image/png').split(',')[1]
      // Planta: ortográfica cenital, iluminación plana y suave.
      const top = new T.OrthographicCamera(-size.x / 2, size.x / 2, size.z / 2, -size.z / 2, 0.01, size.y + 10)
      top.position.set(0, size.y + 5, 0)
      top.up.set(0, 0, -1)
      top.lookAt(0, 0, 0)
      ground.visible = false
      sun.castShadow = false
      const pw = 256, ph = Math.max(8, Math.round((256 * size.z) / size.x))
      r.setSize(pw / 2, Math.min(ph, 1024) / 2)
      r.render(scene, top)
      const plan = r.domElement.toDataURL('image/png').split(',')[1]
      return { view, plan, size: size.toArray().map((v) => +v.toFixed(3)) }
    }
  })
  for (const k of keys) {
    const { view, plan, size } = await p.evaluate(([k, m]) => window.thumb(k, m), [k, col[k]?.mount])
    fs.writeFileSync(`${out}/${k}.png`, Buffer.from(view, 'base64'))
    fs.writeFileSync(`${out}/${k}-plan.png`, Buffer.from(plan, 'base64'))
    console.log(k, ...size)
  }
} finally {
  await browser.close()
}
