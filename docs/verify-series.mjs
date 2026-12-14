import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const p = await b.newPage({
  viewport: { width: 1420, height: 948 },
  acceptDownloads: true,
  deviceScaleFactor: Number(process.env.DPR || 1),
})
p.setDefaultTimeout(100000)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (e) => {
  if (e.type() === 'error') errors.push(e.text().slice(0, 120))
})
const click = (name) => p.getByRole('button', { name, exact: true }).first().click()
const val = (name) => p.getByLabel(name, { exact: true }).first()
const count = async () => Number(await p.locator('[data-count]').getAttribute('data-count'))
const snap = async (name) => p.screenshot({ path: '/tmp/series-' + name + '.png' })
const save = async () => {
  const [d] = await Promise.all([p.waitForEvent('download'), p.locator('.head .primary').click()])
  return JSON.parse(fs.readFileSync(await d.path())).pieces.at(-1)
}
try {
  await p.goto(process.env.BASE_URL || 'http://127.0.0.1:4213/')
  await p.locator('.catalog-info').waitFor()
  await p.waitForFunction(
    () =>
      Array.from(document.querySelectorAll('.products img'))
        .slice(0, 6)
        .filter((img) => img.naturalWidth).length === 6,
  )
  await snap('home')
  const all = await count()
  assert.ok(all > 120 && all < 400, 'selección curada: ' + all)
  assert.equal(await p.locator('.products button').count(), 36)
  // Al bajar por la rejilla se cargan más fichas, sin paginar.
  await p.locator('.catalog-scroll').evaluate((e) => e.scrollTo(0, e.scrollHeight))
  await p.waitForFunction(() => document.querySelectorAll('.products button').length > 36)
  const query = val('Buscar objetos')
  await query.fill('sillón lounge redondo')
  assert.equal(await count(), 1)
  const swatch = p.locator('.article-tint select').first()
  await swatch.selectOption('terciopelo-terracota')
  assert.equal(await count(), 1)
  await click('Color Verde')
  assert.equal(await count(), 1)
  await p.locator('.products button').first().click()
  await click('Insertar por medidas')
  assert.equal(await val('Tapiz').inputValue(), 'terciopelo-salvia')
  await click('Tapiz Cuero coñac')
  assert.equal(await val('Tapiz').inputValue(), 'cuero-cognac')
  console.log('Forma original única. Acabados y carga por tandas OK')
  await click('Color Verde')
  await query.fill('Sillón Cala 0450')
  assert.equal(await count(), 1)
  await p.locator('.products button').first().click()
  await val('Origen X').fill('3.95')
  await val('Origen X').press('Enter')
  await val('Origen Z').fill('2')
  await val('Origen Z').press('Enter')
  await click('Insertar por medidas')
  await val('Respaldo').selectOption('6')
  await click('Tapiz Terciopelo terracota')
  const chosen = await save()
  assert.equal(chosen.furniture.fabric, 'terciopelo-terracota')
  assert.equal(chosen.furniture.design, 'fx26_cala_454')
  await click('3D')
  await p.waitForSelector('.three canvas')
  await p.waitForTimeout(1300)
  await snap('object')
  await click('2D')
  await p.waitForSelector('.saved:has-text("Guardado")')
  await p.reload()
  await p.waitForSelector('.saved:has-text("Guardado")')
  assert.deepEqual((await save()).furniture, chosen.furniture)
  console.log('Inserción, personalización, 3D y reapertura OK')
  await p.setViewportSize({ width: 390, height: 844 })
  if (!(await p.locator('.catalog-info').isVisible())) await click('Objetos')
  await p.waitForFunction(
    () =>
      Array.from(document.querySelectorAll('.products img'))
        .slice(0, 6)
        .filter((img) => img.naturalWidth).length === 6,
  )
  await snap('mobile')
  await val('Categoría').selectOption('Decoración')
  assert.ok((await count()) >= 6)
  await p.waitForFunction(() => document.querySelectorAll('.products .fxthumb img').length >= 2)
  await snap('decor')
  for (const category of [
    'Ventilación',
    'Electrohogar',
    'Exteriores',
    'Dormitorio',
    'Iluminación',
    'Plantas',
    'Cocina',
    'Lavandería',
    'Oficina',
    'Electrónica',
    'Sala y comedor',
    'Baño',
    'Clásico y vintage',
  ]) {
    await val('Categoría').selectOption(category)
    const n = Math.min(4, await count())
    assert.ok(n >= 2, category)
    await p.waitForFunction(
      (n) =>
        Array.from(document.querySelectorAll('.products img'))
          .slice(0, n)
          .filter((img) => img.naturalWidth).length === n,
      n,
    )
  }
  console.log('Categorías y previsualizaciones OK')
  assert.deepEqual(errors, [])
  console.log('Móvil y categoría de decoración OK')
} catch (e) {
  console.log(errors)
  await snap('failure')
  throw e
} finally {
  await b.close()
}
