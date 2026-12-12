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
try {
  await p.goto(url)
  await p.waitForSelector('.three canvas')
  await p.waitForSelector('.saved:has-text("Guardado")')
  console.log('arranque', await p.evaluate(() => Math.round(performance.now())), 'ms')
  await click('3D')
  await snap('patio3d')
  await click('2D')
  const table = await p.locator('[data-pick=table]').boundingBox()
  const x = table.x + table.width / 2,
    y = table.y + table.height / 2
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x + 46, y + 12, { steps: 3 })
  await p.mouse.up()
  assert.ok(Number(await val('Centro X').inputValue()) > 3)
  await click('Deshacer')
  await click('Rehacer')
  console.log('patio OK')
  await click('Nuevo proyecto')
  await p.getByText('En blanco', { exact: false }).first().click()
  await click('Habitación')
  await fill('Largo', 5)
  await fill('Fondo', 4)
  await click('Insertar por medidas')
  await p.getByText('20,00 m²', { exact: true }).first().waitFor()
  await click('Puerta')
  await fill('Origen X', 1)
  await click('Insertar por medidas')
  await fill('Ancho', 0.94)
  await click('Ventana')
  await fill('Origen X', 2)
  await fill('Origen Z', 4)
  await click('Insertar por medidas')
  await click('Dividida')
  await snap('split')
  assert.equal(await p.locator('[data-pick]').count(), 7)
  await click('Deshacer')
  assert.equal(await p.locator('[data-pick]').count(), 6)
  await click('Rehacer')
  assert.equal(await p.locator('[data-pick]').count(), 7)
  await p.reload()
  await p.waitForSelector('.drawing')
  assert.equal(await p.locator('[data-pick]').count(), 7)
  console.log('persistencia OK')
  await click('3D')
  const rect = await p.locator('.three canvas').boundingBox()
  await p.mouse.click(rect.x + rect.width * 0.5, rect.y + rect.height * 0.32)
  await snap('generic3d')
  assert.equal(await val('Nombre').inputValue(), 'Muro')
  await fill('Altura', 3)
  console.log('selección y altura 3D OK')
  const d = p.waitForEvent('download', { timeout: 35000 })
  await p.locator('.head .primary').click()
  const file = await (await d).path()
  await p
    .locator('input[type=file]')
    .first()
    .setInputFiles({
      name: 'test.json',
      mimeType: 'application/json',
      buffer: (await import('node:fs')).readFileSync(file),
    })
  await p.waitForSelector('.drawing')
  await p.waitForTimeout(300)
  await click('Abrir proyecto')
  // Solo los recientes de este navegador; la lista de publicados en el sitio carga aparte.
  assert.equal(await p.locator('.modal .file:not([title^="Ver "])').count(), 3)
  await p.locator('.file').filter({ hasText: 'Patio residencial' }).click()
  await p.setViewportSize({ width: 390, height: 844 })
  await p.waitForTimeout(300)
  await p.locator('[data-pick=table]').click()
  await click('Inspector')
  assert.equal(await val('Nombre').inputValue(), 'Mesa existente')
  await click('Cerrar inspector')
  await click('Construir')
  await click('Columna')
  await p.locator('.drawing').click({ position: { x: 210, y: 290 } })
  await click('Inspector')
  assert.equal(await val('Nombre').inputValue(), 'Columna')
  await click('Cerrar inspector')
  await click('3D')
  await snap('mobile3d')
  console.log('móvil OK', errors)
  assert.equal(errors.length, 0)
} catch (e) {
  console.log(errors)
  await snap('error')
  throw e
} finally {
  await b.close()
}
