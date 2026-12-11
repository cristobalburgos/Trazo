import { chromium } from 'playwright'
import assert from 'node:assert/strict'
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
const val = (s) => p.getByLabel(s, { exact: true }).first()
async function fill(s, n) {
  await val(s).fill(String(n))
  await val(s).press('Enter')
}
const snap = async (s) => {
  await p.waitForTimeout(310)
  await p.screenshot({ path: '/tmp/' + s + '.png' })
}
p.setDefaultTimeout(45000)
const ready = () => p.waitForSelector('.saved:has-text("Guardado")')
try {
  await p.goto(url)
  await ready()
  await click('Exteriores')
  await click('Grava')
  const r = await p.locator('.drawing').first().boundingBox()
  const point = async (x, y) => p.mouse.click(r.x + r.width * x, r.y + r.height * y)
  for (const [x, y] of [
    [0.4, 0.48],
    [0.66, 0.48],
    [0.6, 0.56],
    [0.4, 0.56],
  ])
    await point(x, y)
  await click('Cerrar zona')
  await fill('Pendiente', 4)
  await val('Borde').selectOption('stone')
  await fill('Ancho', 2)
  await snap('outside')
  await click('Laurel')
  await point(0.47, 0.52)
  await click('Baliza')
  await point(0.56, 0.52)
  await fill('Temperatura', 2900)
  await click('Costos')
  await fill('Precio de Grava', 15)
  await snap('cash')
  const dl = p.waitForEvent('download')
  await click('CSV')
  assert.ok((await dl).suggestedFilename().endsWith('.csv'))
  await click('Cerrar')
  await click('Deshacer')
  await click('Rehacer')
  await ready()
  await p.reload()
  await ready()
  await click('Costos')
  assert.equal(await val('Precio de Grava').inputValue(), '15')
  await click('Cerrar')
  await click('3D')
  await p.waitForSelector('.three canvas')
  await snap('outside3d')
  assert.deepEqual(errors, [])
  console.log('Polígono, pendiente, borde, flora, iluminación, precios, CSV, recuperación y 3D OK')
} catch (e) {
  await snap('outfail')
  console.log(errors)
  throw e
} finally {
  await b.close()
}
