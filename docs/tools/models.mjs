// Genera los modelos propios (lavaderos, secadora, ventiladores de techo) y sus miniaturas.
// Uso: CHROME=/ruta/a/chromium node docs/tools/models.mjs
import { chromium } from 'playwright'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
const root = path.resolve(new URL('../..', import.meta.url).pathname)
const types = { '.js': 'text/javascript', '.html': 'text/html' }
const server = http
  .createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname))
    if (!file.startsWith(root) || !fs.existsSync(file)) return res.writeHead(404).end()
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' })
    fs.createReadStream(file).pipe(res)
  })
  .listen(0, '127.0.0.1')
await new Promise((r) => server.once('listening', r))
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage()
  p.on('pageerror', (e) => console.error(e))
  await p.goto(`http://127.0.0.1:${server.address().port}/docs/tools/models.html`)
  await p.waitForFunction(() => typeof window.build === 'function')
  const models = await p.evaluate(() => window.build())
  const collection = path.join(root, 'src/studio/collection.json')
  const data = JSON.parse(fs.readFileSync(collection, 'utf8'))
  for (const [key, m] of Object.entries(models)) {
    fs.writeFileSync(path.join(root, 'public/models', key + '.glb'), Buffer.from(m.glb, 'base64'))
    for (const [kind, url] of [
      ['', m.view],
      ['-plan', m.plan],
    ])
      fs.writeFileSync(path.join(root, 'public/thumbs', key + kind + '.webp'), Buffer.from(url.split(',')[1], 'base64'))
    data[key] = {
      name: m.name,
      width: m.width,
      depth: m.depth,
      height: m.height,
      category: m.category,
      tags: m.tags,
      source: 'Trazo · modelo propio',
      license: 'MIT',
      slots: m.slots,
      // Colgados del techo a 2,70 m.
      ...(m.elevation ? { elevation: +(2.7 - m.height).toFixed(2) } : {}),
    }
    console.log(key, m.width, m.depth, m.height, m.slots.join(','))
  }
  fs.writeFileSync(collection, JSON.stringify(data, null, 2) + '\n')
} finally {
  await b.close()
  server.close()
}
