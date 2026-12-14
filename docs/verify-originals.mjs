import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const url = (process.env.BASE_URL || 'http://127.0.0.1:4213/') + '?catalogo=originals'
const errors = [],
  requests = []
const p = await browser.newPage({ viewport: { width: 1460, height: 930 }, acceptDownloads: true })
function monitor(p) {
  p.setDefaultTimeout(65000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  p.on('request', (r) => {
    if (r.url().endsWith('.glb')) requests.push(r.url())
  })
}
monitor(p)
const btn = (name) => p.getByRole('button', { name, exact: true }).first()
const field = (name) => p.getByLabel(name, { exact: true }).first()
const fill = async (name, v) => {
  await field(name).fill(String(v))
  await field(name).press('Enter')
}
const shot = async (name, page = p) => {
  await page.waitForTimeout(350)
  await page.screenshot({ path: '/tmp/ogtest-' + name + '.png' })
}
const save = async () => {
  const [d] = await Promise.all([p.waitForEvent('download'), p.locator('.head .primary').click()])
  return JSON.parse(fs.readFileSync(await d.path()))
}
try {
  await p.goto(url)
  await p.waitForSelector('.og-card')
  assert.equal(await p.locator('.og-card').count(), 16)
  await btn('Página siguiente').click()
  await btn('Página anterior').click()
  await field('Categoría').selectOption('Sala')
  await field('Subcategoría').selectOption('Sofás y sillones')
  await field('Material').selectOption('textil')
  await field('Color').selectOption('Oliva')
  await field('Buscar en Originals').fill('sofa nube')
  assert.equal(await p.locator('.og-card').count(), 1)
  await btn('Añadir a favoritos Sofá Nube').click()
  await btn('Favoritos').click()
  assert.equal(await p.locator('.og-card').count(), 1)
  assert.equal(requests.length, 0)
  await p.locator('.og-card').click()
  await p.waitForSelector('.og-view[data-ready="true"]')
  await field('Perfil de tamaño').selectOption('2')
  await shot('detail')
  assert.equal(await field('Acabado Oliva').getAttribute('aria-pressed'), 'true')
  await fill('Ancho (m)', 2.34)
  await btn('Colocar en el proyecto').click()
  await fill('Origen X', 2.1)
  await fill('Origen Z', 2.5)
  await btn('Insertar por medidas').click()
  await p.waitForSelector('.og-inspector')
  await fill('Giro', 45)
  await p.keyboard.press('Control+d')
  await p.waitForSelector('.og-inspector')
  await fill('Centro X', 5.5)
  await field('Acabado Azul noche').click()
  const v = await save()
  const [a, c] = v.pieces.slice(-2)
  assert.equal(a.model, 'sofa-nube')
  assert.equal(a.originalVariant, 'sofa-nube-p03-f11')
  assert.equal(c.width, 2.34)
  assert.equal(c.originalVariant, 'sofa-nube-p03-f15')
  assert.ok(Math.abs(Math.abs(c.rotation) - Math.PI / 4) < 0.00001)
  await btn('Recientes').click()
  assert.equal(await p.locator('.og-card').count(), 1)
  await shot('plan')
  await btn('3D').click()
  await p.waitForSelector('.three canvas')
  await p.waitForTimeout(1650)
  await shot('editor')
  console.log('Inserción, giro, duplicación, acabado y 3D OK', requests)
  assert.equal(requests.filter((s) => s.endsWith('/sofa-nube.glb')).length, 1)
  await p.reload()
  await p.waitForSelector('.drawing')
  assert.deepEqual((await save()).pieces.slice(-2), [a, c])
  await btn('Favoritos').click()
  assert.equal(await p.locator('.og-card').count(), 1)
  await btn('Recientes').click()
  assert.equal(await p.locator('.og-card').count(), 1)
  await p
    .locator('.head input[type=file]')
    .setInputFiles({ name: 'proyecto.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(v)) })
  await p.waitForTimeout(900)
  const imported = await save()
  assert.notEqual(imported.id, v.id)
  assert.deepEqual(imported.pieces.slice(-2), [a, c])
  console.log('Recarga y JSON OK')
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  monitor(mobile)
  await mobile.goto(url)
  await mobile.waitForSelector('.og-card')
  await shot('mobile', mobile)
  await mobile.getByLabel('Buscar en Originals').fill('mesa-duna-p03-f11')
  await mobile.locator('.og-card').tap()
  await mobile.waitForSelector('.og-view[data-ready="true"]')
  await shot('mobile-detail', mobile)
  assert.equal(await mobile.locator('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth), true)
  await mobile.getByRole('button', { name: 'Colocar en el proyecto' }).tap()
  await mobile.waitForSelector('.drawing')
  assert.deepEqual(errors, [])
  console.log('Móvil OK')
} catch (e) {
  console.log(errors, requests)
  await shot('error', browser.contexts().at(-1).pages()[0])
  throw e
} finally {
  await browser.close()
}
