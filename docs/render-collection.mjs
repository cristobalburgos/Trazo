// Run from the project root with Vite running locally. No external images.
import { chromium } from 'playwright'
import fs from 'node:fs/promises'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage()
  await p.route('**/preview-collection.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="es"><title>Trazo</title></html>' }),
  )
  await p.goto((process.env.BASE_URL || 'http://localhost:4215/') + 'preview-collection.html')
  const keys = await p.evaluate(async () => {
    const { series, indices, design } = await import('/src/studio/series.ts')
    const { playPresets, fixturePresets, fixturePreset } = await import('/src/studio/fixtures.ts')
    const { fixtureThumb } = await import('/src/studio/fixtureMeshes.ts')
    window.draw = async (key) => {
      const m = fixturePreset(key)
      const piece = { ...m, furniture: m.spec }
      return fixtureThumb(key, piece)
    }
    const picks = ['duna', 'siena', 'brisa', 'nube', 'puna', 'ave', 'olmo', 'bahia', 'orbita', 'cala']
    return [
      ...new Set([
        ...picks.map(
          (id, i) =>
            design(
              series.find((f) => f.id === id),
              indices[i * 11],
            ).key,
        ),
        ...series.map((f, i) => design(f, indices[(i % 5) * 11]).key),
        ...fixturePresets.map((f) => f.key),
        ...playPresets.map((f) => f.key),
      ]),
    ]
  })
  await fs.mkdir('public/preview26', { recursive: true })
  const ready = []
  for (const key of keys) {
    const data = await p.evaluate((id) => window.draw(id), key)
    await fs.writeFile('public/preview26/' + key + '.webp', Buffer.from(data.split(',')[1], 'base64'))
    ready.push(key)
    if (ready.length % 10 === 0) console.log(ready.length)
  }
  await fs.writeFile('src/studio/thumbnails.json', JSON.stringify(ready, null, 2) + '\n')
} finally {
  await browser.close()
}
