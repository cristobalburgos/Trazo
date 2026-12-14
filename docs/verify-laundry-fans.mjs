// Lavaderos, secadora y ventiladores de techo del catálogo: búsqueda, colocación en 3D y altura.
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
try {
  await p.goto(url)
  await click('Nuevo proyecto')
  await p.locator('.file').filter({ hasText: 'Sala y comedor' }).click()
  await click('Objetos')
  await p.waitForTimeout(1000)
  await click('3D')
  await p.waitForTimeout(600)
  const view3 = await p.locator('.three canvas').boundingBox()
  const place = async (query, name, fx, fy) => {
    await p.getByLabel('Buscar objetos', { exact: true }).fill(query)
    await p.locator('.products button').filter({ hasText: name }).first().click()
    await p.mouse.click(view3.x + view3.width * fx, view3.y + view3.height * fy)
    await p.waitForSelector('.objbar')
    await p.keyboard.press('Escape')
    await p.waitForTimeout(300)
  }
  await p.getByLabel('Categoría').selectOption('Lavandería')
  assert.ok(Number((await p.locator('.catalog-info strong').innerText()).replace(/\D/g,''))>=5003)
  await p.getByLabel('Categoría').selectOption('Todos')
  await place('lavadero', 'Lavadero de granito', 0.3, 0.72)
  await place('ventilador', 'Ventilador de techo con luz', 0.5, 0.55)
  const doc = await exported()
  const tub = doc.pieces.find((a) => a.model === 'laundryTubGranite')
  const fan = doc.pieces.find((a) => a.model === 'ceilingFanWood')
  assert.ok(tub && fan)
  assert.equal(tub.sill, 0)
  assert.ok(Math.abs(fan.sill + fan.height - 2.7) < 0.01, 'ventilador colgado del techo')
  await p.waitForTimeout(800)
  await p.screenshot({ path: '/tmp/laundry-fans.png' })
  assert.deepEqual(errors, [])
  console.log('verify-laundry-fans OK')
} finally {
  await b.close()
}
