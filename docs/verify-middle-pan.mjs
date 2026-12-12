// Rueda presionada (botón central) desplaza la vista en 3D y en el plano 2D, sin acercar.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const url = process.env.BASE_URL || 'http://127.0.0.1:4213/'
const p = await b.newPage({ viewport: { width: 1360, height: 820 }, acceptDownloads: true })
p.setDefaultTimeout(25000)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const click = (s) => p.getByRole('button', { name: s, exact: true }).first().click()
const exported = async () => {
  const [d] = await Promise.all([p.waitForEvent('download'), p.locator('.head .primary').click()])
  return JSON.parse(fs.readFileSync(await d.path()))
}
async function camera() {
  await p.getByTitle('Guardar cámara').click()
  return (await exported()).shots.at(-1)
}
async function middle(selector, dx, dy) {
  const box = await p.locator(selector).boundingBox()
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await p.mouse.move(x, y)
  await p.mouse.down({ button: 'middle' })
  await p.mouse.move(x + dx, y + dy, { steps: 8 })
  await p.mouse.up({ button: 'middle' })
  await p.waitForTimeout(300)
}
const far = (s) => Math.hypot(s.x - s.tx, s.y - s.ty, s.z - s.tz)
try {
  await p.goto(url)
  await click('Nuevo proyecto')
  await p.locator('.file').filter({ hasText: 'Sala y comedor' }).click()
  // Plano 2D: el dibujo se desplaza con la rueda presionada.
  await p.waitForTimeout(600)
  const before2 = await p.locator('.plan2 svg').getAttribute('viewBox')
  await middle('.plan2 svg', 120, 60)
  const after2 = await p.locator('.plan2 svg').getAttribute('viewBox')
  assert.notEqual(after2, before2, 'el plano debe desplazarse')
  console.log('2D OK', before2, '→', after2)
  // 3D: desplaza el centro de giro sin cambiar la distancia.
  await click('3D')
  await p.waitForTimeout(900)
  await click('Renderizar')
  await p.waitForTimeout(300)
  const a = await camera()
  await middle('.three canvas', 160, 40)
  const c = await camera()
  const moved = Math.hypot(c.tx - a.tx, c.ty - a.ty, c.tz - a.tz)
  console.log('3D', { moved: moved.toFixed(2), antes: far(a).toFixed(2), después: far(c).toFixed(2) })
  assert.ok(moved > 0.2, 'el centro de giro debe moverse')
  assert.ok(Math.abs(far(c) - far(a)) < 0.05, 'no debe acercar ni alejar')
  assert.deepEqual(errors, [])
  console.log('verify-middle-pan OK')
} finally {
  await b.close()
}
