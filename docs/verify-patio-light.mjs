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
  p.setDefaultTimeout(45000)
  await p.goto(url)
  await p.locator('[data-pick="solar-1"]').first().click()
  await fill('Temperatura', 2950)
  await fill('Flujo', 158)
  await p.waitForSelector('.saved:has-text("Guardado")')
  await p.reload()
  await p.locator('[data-pick="solar-1"]').first().click()
  assert.equal(await val('Temperatura').inputValue(), '2950')
  assert.equal(await val('Flujo').inputValue(), '158')
  await p.setViewportSize({ width: 390, height: 844 })
  await click('Renderizar')
  await click('Noche')
  await click('Recorrido virtual')
  await click('Avanzar')
  await snap('movil-paseo')
  await click('Salir')
  assert.deepEqual(errors, [])
  console.log('Aplique original, recuperación y recorrido móvil OK')
} finally {
  await b.close()
}
