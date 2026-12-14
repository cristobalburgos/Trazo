import { chromium } from 'playwright'
import fs from 'node:fs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage()
  await p.goto('http://127.0.0.1:4241/public/')
  await p.addScriptTag({
    type: 'importmap',
    content: JSON.stringify({ imports: { three: '/node_modules/three/build/three.module.js' } }),
  })
  await p.evaluate(async () => {
    const T = await import('three'),
      { GLTFLoader } = await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js')
    const r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
    r.setSize(256, 196)
    const sun = new T.DirectionalLight(0xfff9ed, 2.22)
    sun.position.set(3, 7, 5)
    window.thumb = async (k) => {
      const obj = (await new GLTFLoader().loadAsync('/public/models/' + k + '.glb')).scene
      const box = new T.Box3().setFromObject(obj, true),
        size = box.getSize(new T.Vector3()),
        cen = box.getCenter(new T.Vector3())
      const scene = new T.Scene()
      scene.add(obj, sun, new T.HemisphereLight(0xffffff, 0xd8dbef, 2))
      const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.001, 100)
      const out = []
      for (const top of [false, true]) {
        camera.position.copy(cen).add(top ? new T.Vector3(0, 15, 0) : new T.Vector3(7, 5.7, 11))
        camera.up.set(0, top ? 0 : 1, top ? -1 : 0)
        camera.lookAt(cen)
        camera.updateMatrixWorld()
        const b = box.clone().applyMatrix4(camera.matrixWorldInverse),
          w = b.max.x - b.min.x,
          h = b.max.y - b.min.y,
          f = Math.max(w / 2.45, h / 1.86)
        camera.left = top ? -w / 2 : (-f * 256) / 196
        camera.right = -camera.left
        camera.top = top ? h / 2 : f
        camera.bottom = -camera.top
        camera.updateProjectionMatrix()
        r.render(scene, camera)
        out.push(r.domElement.toDataURL('image/webp', 0.91).split(',')[1])
      }
      return { out, size: size.toArray().map((v) => v.toFixed(2)) }
    }
  })
  const originals = process.argv.includes('--originals')
  const keys = originals
    ? JSON.parse(fs.readFileSync('src/studio/originals/manifest.json')).records.map(r => r.id)
    : Object.keys(JSON.parse(fs.readFileSync('src/studio/collection.json')))
  for (const k of keys) {
    const { out, size } = await p.evaluate((k) => window.thumb(k), k)
    console.log(k, ...size)
    for (const [i, suffix] of ['', '-plan'].entries())
      if (!originals || suffix) fs.writeFileSync('public/thumbs/' + k + suffix + '.webp', Buffer.from(out[i], 'base64'))
  }
} finally {
  await browser.close()
}
