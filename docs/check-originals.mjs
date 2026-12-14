// Con Vite en local, comprueba las imágenes originales frente a las seis
// exportaciones del paquete. No incorpora referencias al sitio publicado.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
const dir = path.resolve(process.argv[2], 'samples')
const samples = JSON.parse(fs.readFileSync(path.join(dir, 'exported_manifest.json')))
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  await page.route('**/audit.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<div style="width:300px;height:240px"></div>' }),
  )
  await page.route('**/samples/*.glb', (route) =>
    route.fulfill({ path: path.join(dir, path.basename(route.request().url())) }),
  )
  await page.goto((process.env.DEV_URL || 'http://localhost:4258/') + 'audit.html')
  page.on('console', (m) => console.log(m.text().slice(0, 165)))
  const image = await page.evaluate(
    async (samples) => {
      const meshes = '/src/studio/meshes.ts'
      const js = await (await fetch(meshes)).text()
      const dep = async (name) => import(js.match(new RegExp(name + ' from "([^"]+)"'))[1])
      const T = await dep('as T'),
        { GLTFLoader } = await dep('GLTFLoader }')
      const { library, attach, disposeMesh } = await import(meshes)
      const { choice, designs, dimensions } = await import('/src/studio/originals/catalog.ts')
      const { showroom } = await import('/src/studio/originals/showroom.ts')
      const cache = library()
      let done
      const view = showroom(document.querySelector('div'), (msg) => done(msg))
      const sheet = document.createElement('canvas')
      sheet.width = 1500
      sheet.height = 1480
      const ctx = sheet.getContext('2d')
      ctx.fillStyle = '#f1f3f6'
      ctx.fillRect(0, 0, sheet.width, sheet.height)
      ctx.fillStyle = '#1a202a'
      ctx.font = '14px sans-serif'
      const maps = (obj) => {
        const slots = new Map()
        obj.traverse((o) => {
          if (o.isMesh) slots.set(o.material.name, o.material.map)
        })
        return slots
      }
      function pixels(map) {
        const el = document.createElement('canvas'),
          c = el.getContext('2d')
        el.width = map.image.width
        el.height = map.image.height
        c.drawImage(map.image, 0, 0)
        return c.getImageData(0, 0, el.width, el.height).data
      }
      const check = (ok, key) => {
        if (!ok) throw Error(key)
      }
      const bounds = (obj) => new T.Box3().setFromObject(obj, true)
      for (const [i, b] of designs.entries()) {
        const sample = samples.includes(b.id + '-p03-f11')
        const v = choice(b, 2, 10)
        const g = new T.Group()
        const source = await cache.load(b.id)
        const old = maps(source.scene)
        await attach(
          g,
          { model: b.id, originalVariant: v.id, ...dimensions(v) },
          {
            cache,
            active: () => true,
            notify() {},
            warn(msg) {
              throw Error(msg)
            },
          },
        )
        const box = bounds(g),
          size = box.getSize(new T.Vector3())
        check(
          Math.abs(box.min.y) < 0.00001 && size.distanceTo(new T.Vector3(v.width, v.height, v.depth)) < 0.00021,
          b.id + ' medidas',
        )
        const actual = maps(g)
        for (const k of b.slots)
          check(actual.has(k) && (actual.get(k) !== old.get(k)) === b.targets.includes(k), b.id + ' ' + k)
        if (sample) {
          const ref = (await new GLTFLoader().loadAsync('/samples/' + v.id + '.glb')).scene
          const expected = maps(ref)
          check(
            bounds(ref).min.distanceTo(box.min) < 0.00001 && bounds(ref).max.distanceTo(box.max) < 0.00001,
            'escala ' + v.id,
          )
          for (const k of b.targets) {
            const a = pixels(actual.get(k)),
              e = pixels(expected.get(k))
            let max = 0
            for (let j = 0; j < a.length; j++) max = Math.max(max, Math.abs(a[j] - e[j]))
            console.log(v.id, k, 'máx. diferencia por canal', max)
            check(a.length === e.length && max <= 1, k)
          }
        }
        g.traverse((o) => {
          if (o.isMesh) disposeMesh(o)
        })
        const status = await new Promise((resolve) => {
          done = (msg) => {
            const x = (i % 6) * 250,
              y = Math.floor(i / 6) * 164
            ctx.drawImage(document.querySelector('canvas'), x + 35, y, 180, 144)
            ctx.fillText(b.name + (sample ? ' · F11' : ''), x + 35, y + 155)
            resolve(msg)
          }
          view.show(sample ? v : choice(b))
        })
        check(!status, status)
      }
      view.dispose()
      cache.dispose()
      return sheet.toDataURL('image/jpeg', 0.93).split(',')[1]
    },
    samples.map((s) => s.id),
  )
  fs.writeFileSync('/tmp/originals-review.jpg', Buffer.from(image, 'base64'))
  assert.equal(samples.length, 6)
  console.log('GLB, anclajes locales, texturas y muestras OK')
} finally {
  await browser.close()
}
