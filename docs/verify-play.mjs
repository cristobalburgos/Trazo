import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
p.setDefaultTimeout(95000)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('response', (r) => {
  if (r.status() >= 400 && r.url().includes('play_')) errors.push(r.url())
})
const click = (name) => p.getByRole('button', { name, exact: true }).first().click()
const field = (name) => p.getByLabel(name, { exact: true }).first()
try {
  await p.goto((process.env.BASE_URL || 'http://127.0.0.1:4213/') + '?catalogo=juegos')
  await p.waitForSelector('.catalog-info')
  assert.equal(await p.locator('.products button').count(), 12)
  await p.waitForFunction(
    () => Array.from(document.querySelectorAll('.products img')).filter((i) => i.naturalWidth > 0).length >= 6,
  )
  await p.screenshot({ path: '/tmp/trazo-juegos.png' })
  await p.setViewportSize({ width: 1440, height: 920 })
  await p.locator('.products button').filter({ hasText: 'Columpio y resbaladera' }).click()
  for (const [k, x] of [
    ['Origen X', 3.9],
    ['Origen Z', 2.9],
  ]) {
    await field(k).fill(String(x))
    await field(k).press('Enter')
  }
  await click('Insertar por medidas')
  await p.locator('.drawing [data-pick] svg').first().waitFor()
  await p.getByText('Color de acento').waitFor()
  await click('Acento Turquesa')
  assert.equal(await p.getByRole('button', { name: 'Acento Turquesa' }).getAttribute('aria-pressed'), 'true')
  await click('Acento Azul')
  await click('3D')
  await field('Cámara').selectOption('door')
  await p.waitForSelector('.three canvas')
  await p.waitForTimeout(1200)
  await p.screenshot({ path: '/tmp/trazo-juego-3d.png' })
  assert.deepEqual(errors, [])
  console.log('Enlace móvil, 12 juegos, inserción, 3D y color OK')
} catch (e) {
  await p.screenshot({ path: '/tmp/trazo-error-play.png' })
  console.log(errors)
  throw e
} finally {
  await b.close()
}
