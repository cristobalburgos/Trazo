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
// Usa solo una copia aislada de la publicación. Nunca envía ediciones a GitHub.
p.setDefaultTimeout(65000)
try {
  const slug = 'patio-la-rioja'
  const raw = await (await p.request.get(url + 'proyectos/' + slug + '.json')).json()
  const zone = raw.pieces.find((a) => a.zone?.type === 'turf')
  assert.ok(zone)
  await p.goto(url + '?p=' + slug)
  await p.locator('.float.readonly').waitFor()
  await p.waitForSelector('.three canvas')
  if (raw.pieces.some((a) => a.kind === 'ceiling' && !a.hidden)) assert.equal(await val('Cámara').inputValue(), 'door')
  await snap('rioja-publicado')
  await click('Editar una copia')
  await p.waitForSelector('.saved:has-text("Guardado")')
  assert.ok(!p.url().includes('?p='))
  await p
    .locator('.drawing [data-pick="' + zone.id + '"] polygon')
    .first()
    .click()
  assert.ok(Math.abs(Number(await val('Centro X').inputValue()) - zone.x) < 0.0001)
  await fill('Centro X', 3.95)
  await p.locator('.floor-stack').getByText('Piso', { exact: true }).first().waitFor()
  await click('3D')
  await p.waitForSelector('.three canvas')
  await p.locator('.floor-stack').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await snap('rioja-capas')
  assert.deepEqual(errors, [])
  console.log('Patio La Rioja · solo lectura, copia editable y movimiento sobre el piso OK')
} catch (e) {
  await snap('rioja-error')
  console.log(errors)
  throw e
} finally {
  await b.close()
}
