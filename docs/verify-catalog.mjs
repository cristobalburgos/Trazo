// Catálogo realista: filtros por categoría, estilo y color, plantilla «Sala realista» en 3D.
// CHROME=/opt/pw-browsers/chromium node docs/verify-catalog.mjs (con vite preview en 127.0.0.1:4213)
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const url = process.env.BASE_URL || 'http://127.0.0.1:4213/'
const out = process.env.SHOTS || '/tmp'
const p = await b.newPage({ acceptDownloads: true, viewport: { width: 1440, height: 880 }, deviceScaleFactor: Number(process.env.DPR || 1) })
p.setDefaultTimeout(30000)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
p.on('requestfailed', (r) => !r.failure().errorText.includes('ABORTED') && errors.push('Falló ' + r.url()))
const click = (s) => p.getByRole('button', { name: s, exact: true }).first().click()
const val = (s) => p.getByLabel(s, { exact: true }).first()
const count = async () => {
  assert.ok(await p.locator('.products button').count()<=36, 'la rejilla carga por tandas de 36')
  return Number((await p.locator('.catalog-info strong').innerText()).replace(/\D/g,''))
}
try {
  await p.goto(url)
  await click('Nuevo proyecto')
  await p.locator('.file').filter({ hasText: 'Sala moderna' }).click()
  await click('Objetos')
  await p.waitForTimeout(1500)
  const all = await count()
  // Selección curada: piezas reales, no miles de combinaciones con número de serie.
  assert.ok(all >= 120 && all < 400, 'catálogo completo: ' + all)
  assert.equal(await p.locator('.products button span').filter({ hasText: /\d{4}/ }).count(), 0)
  // Los realistas van primero.
  assert.equal(await p.locator('.products button').first().getAttribute('class'), 'real')
  await val('Categoría').selectOption('Sala y comedor')
  await p.locator('.subcats button').filter({ hasText: 'Sofás' }).click()
  const sofas = await count()
  assert.ok(sofas >= 6 && sofas < all, 'sofás: ' + sofas)
  await p.screenshot({ path: out + '/catalogo-sofas.png' })
  await p.locator('.subcats button').filter({ hasText: 'Todo' }).click()
  await val('Estilo').selectOption('Industrial')
  const industrial = await count()
  assert.ok(industrial > 2 && industrial < all, 'industrial: ' + industrial)
  await val('Estilo').selectOption('Todos')
  await val('Categoría').selectOption('Todos')
  await p.getByRole('button', { name: 'Color Madera clara', exact: true }).click()
  const wood = await count()
  assert.ok(wood > 5 && wood < all, 'madera clara: ' + wood)
  await p.screenshot({ path: out + '/catalogo-color.png' })
  await p.getByRole('button', { name: 'Color Madera clara', exact: true }).click()
  assert.equal(await count(), all)
  // Lo clásico y vintage vive en su propia categoría, fuera de «Todos».
  await val('Categoría').selectOption('Clásico y vintage')
  const vintage = await count()
  assert.ok(vintage > 30, 'vintage: ' + vintage)
  await p.screenshot({ path: out + '/catalogo-vintage.png' })
  await val('Categoría').selectOption('Todos')
  assert.equal(await count(), all)
  // La sala realista en 3D.
  await click('3D')
  await p.waitForTimeout(6000)
  await p.screenshot({ path: out + '/sala-moderna-3d.png' })
  // Acercamiento para ver texturas.
  const box = await p.locator('.three canvas').boundingBox()
  await p.mouse.move(box.x + box.width * 0.47, box.y + box.height * 0.5)
  for (let i = 0; i < 6; i++) {
    await p.mouse.wheel(0, -220)
    await p.waitForTimeout(120)
  }
  await p.waitForTimeout(2500)
  await p.screenshot({ path: out + '/sala-moderna-cerca.png', clip: box })
  await click('2D')
  await p.waitForTimeout(800)
  await p.screenshot({ path: out + '/sala-moderna-2d.png' })
  // Render con la cámara por defecto.
  await click('Renderizar')
  await p.waitForSelector('.three canvas')
  await click('Generar imagen')
  const link = p.getByRole('link', { name: 'Descargar imagen' })
  await link.waitFor({ timeout: 90000 })
  const dl = p.waitForEvent('download')
  await link.click()
  await (await dl).saveAs(out + '/sala-moderna-render.png')
  await click('Cerrar imagen')
  assert.deepEqual(errors, [])
  console.log('catálogo OK', { all, sofas, industrial, wood, vintage })
} finally {
  await b.close()
}
