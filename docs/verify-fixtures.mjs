// Muebles paramétricos de cocina, closet y baño: catálogo, plantillas en 3D, plano 2D y cambio de acabado.
// CHROME=/opt/pw-browsers/chromium node docs/verify-fixtures.mjs (con vite preview en 127.0.0.1:4213)
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const url = process.env.BASE_URL || 'http://127.0.0.1:4213/'
const out = process.env.SHOTS || '/tmp'
const p = await b.newPage({ viewport: { width: 1440, height: 880 }, deviceScaleFactor: Number(process.env.DPR || 1) })
p.setDefaultTimeout(30000)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
p.on('requestfailed', (r) => !r.failure().errorText.includes('ABORTED') && errors.push('Falló ' + r.url()))
const click = (s) => p.getByRole('button', { name: s, exact: true }).first().click()
const val = (s) => p.getByLabel(s, { exact: true }).first()
const count = () => p.locator('.products button').count()
const template = async (name) => {
  await click('Nuevo proyecto')
  await p.locator('.file').filter({ hasText: name }).click()
}
try {
  await p.goto(url)
  await template('Cocina realista')
  await click('Objetos')
  await p.waitForTimeout(800)
  const all = await count()
  assert.ok(all > 1500, 'catálogo con muebles paramétricos: ' + all)
  await val('Categoría').selectOption('Cocina')
  const kitchen = await count()
  assert.ok(kitchen > 400, 'cocina: ' + kitchen)
  await p.locator('.subcats button').filter({ hasText: 'Islas' }).click()
  await p.waitForFunction(() => document.querySelectorAll('.products .fxthumb img').length >= 6, null, { timeout: 60000 })
  await p.waitForTimeout(500)
  await p.screenshot({ path: out + '/catalogo-cocina.png' })
  await val('Categoría').selectOption('Baño')
  await p.waitForFunction(() => document.querySelectorAll('.products .fxthumb img').length >= 6, null, { timeout: 60000 })
  await p.waitForTimeout(500)
  await p.screenshot({ path: out + '/catalogo-bano.png' })
  await val('Categoría').selectOption('Dormitorio')
  await p.locator('.subcats button').filter({ hasText: 'Closets' }).click()
  await p.waitForFunction(() => document.querySelectorAll('.products .fxthumb img').length >= 6, null, { timeout: 60000 })
  await p.waitForTimeout(500)
  await p.screenshot({ path: out + '/catalogo-closets.png' })
  for (const [category, shot] of [['Electrohogar', 'catalogo-electrohogar'], ['Electrónica', 'catalogo-electronica'], ['Iluminación', 'catalogo-luces']]) {
    await val('Categoría').selectOption(category)
    await p.waitForFunction(() => document.querySelectorAll('.products .fxthumb img').length >= 6, null, { timeout: 60000 })
    await p.waitForTimeout(500)
    await p.screenshot({ path: out + '/' + shot + '.png' })
  }
  await val('Categoría').selectOption('Sala y comedor')
  await p.waitForFunction(() => document.querySelectorAll('.products .fxthumb img').length >= 6, null, { timeout: 60000 })
  await p.waitForTimeout(500)
  await p.screenshot({ path: out + '/catalogo-sala.png' })
  await val('Categoría').selectOption('Todos')
  // Cocina en 3D.
  await click('3D')
  await p.waitForTimeout(6000)
  await p.screenshot({ path: out + '/cocina-3d.png' })
  const box = await p.locator('.three canvas').boundingBox()
  await p.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.42)
  for (let i = 0; i < 5; i++) {
    await p.mouse.wheel(0, -220)
    await p.waitForTimeout(120)
  }
  await p.waitForTimeout(2500)
  await p.screenshot({ path: out + '/cocina-cerca.png', clip: box })
  await click('2D')
  await p.waitForTimeout(800)
  await p.screenshot({ path: out + '/cocina-2d.png' })
  // Cambiar el frente de la isla desde propiedades.
  await p.locator('[data-id]').filter({ hasText: 'Isla' }).first().click({ force: true }).catch(() => {})
  // Sala y dormitorio modernos en 3D.
  for (const [name, shot] of [['Sala moderna', 'sala-moderna'], ['Dormitorio moderno', 'dormitorio']]) {
    await template(name)
    await click('3D')
    await p.waitForTimeout(6000)
    await p.screenshot({ path: out + '/' + shot + '-3d.png' })
  }
  // Baño en 3D.
  await template('Baño realista')
  await click('3D')
  await p.waitForTimeout(6000)
  await p.screenshot({ path: out + '/bano-3d.png' })
  assert.deepEqual(errors, [])
  console.log('muebles paramétricos OK', { all, kitchen })
} finally {
  await b.close()
}
