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
p.setDefaultTimeout(55000)
const saved = () => p.waitForSelector('.saved:has-text("Guardado")')
const picker = val('Muros del patio')
try {
  await p.goto(url)
  await saved()
  // Simulate a phase 2 IndexedDB document with a hand-drawn workaround.
  await p.evaluate(async () => {
    const db = await new Promise((resolve) => {
      const req = indexedDB.open('trazo-local')
      req.onsuccess = () => resolve(req.result)
    })
    await new Promise((resolve, reject) => {
      const tx = db.transaction('projects', 'readwrite'),
        store = tx.objectStore('projects'),
        req = store.getAll()
      req.onsuccess = () => {
        const doc = req.result[0]
        delete doc.patio.wallVersion
        doc.pieces = doc.pieces.filter((o) => !o.patioWall && !o.glazing)
        doc.pieces.push({
          id: 'manual',
          label: 'Mi pared',
          kind: 'wall',
          x: 0,
          z: 2.855,
          width: 5.71,
          height: 2.61,
          depth: 0.15,
          rotation: Math.PI / 2,
          color: '#d1c6b9',
        })
        doc.night = true
        store.put(doc, doc.id)
      }
      tx.oncomplete = () => resolve()
      tx.onerror = reject
    })
    db.close()
  })
  await p.reload()
  await saved()
  const dimensions = p.locator('.drawing text').filter({ hasText: /\d,\d+ m\s*$/ })
  assert.equal(await dimensions.count(), 0)
  await picker.selectOption('manual')
  assert.equal(await dimensions.count(), 1)
  await click('Cotas')
  assert.equal(await dimensions.count(), 0)
  await click('Cotas')
  await click('Materiales')
  const swatch = p.locator('.finish-form input[type=color]')
  const original = await swatch.elementHandle()
  await swatch.fill('#123456')
  await swatch.fill('#214365')
  assert.ok(await original.evaluate((input) => input.isConnected))
  await val('Rojo').fill('2')
  await p.keyboard.type('27')
  await p.keyboard.press('Tab')
  assert.ok(await val('Verde').evaluate((el) => el === document.activeElement))
  await p.keyboard.type('226')
  await p.keyboard.press('Tab')
  await p.keyboard.type('221')
  await p.keyboard.press('Enter')
  assert.equal(await swatch.inputValue(), '#e3e2dd')
  await fill('Verde', 256)
  assert.equal(await val('Verde').inputValue(), '226')
  await fill('Código HEX', '0000FF')
  assert.equal(await val('Azul').inputValue(), '255')
  await click('Deshacer')
  assert.equal(await val('Código HEX').inputValue(), '#E3E2DD')
  await saved()
  await snap('color-cotas')
  await p.reload()
  await saved()
  await picker.selectOption('manual')
  await click('Materiales')
  assert.equal(await swatch.inputValue(), '#e3e2dd')
  await click('Objetos')
  console.log('RGB, HEX, identidad del selector, deshacer, guardado y cotas OK')
  assert.equal(await val('Altura').inputValue(), '2.61')
  assert.equal(await val('Longitud').inputValue(), '5.71')
  assert.equal(await p.locator('[data-pick=patio-escalon]').count(), 0)
  await snap('muro-antiguo')
  await click('3D')
  await val('Cámara').selectOption('door')
  const canvas = p.locator('.three canvas')
  await canvas.waitFor()
  await p.waitForTimeout(1200)
  const r = await canvas.boundingBox()
  await p.mouse.click(r.x + r.width * 0.5, r.y + r.height * 0.49)
  assert.equal(await picker.inputValue(), 'patio-fondo')
  await fill('Altura', 2.23)
  await saved()
  await snap('muro-noche')
  await p.reload()
  await saved()
  const wall = p.locator('[data-pick=patio-fondo]').first()
  await wall.click()
  assert.equal(await val('Altura').inputValue(), '2.23')
  await click('Eliminar selección')
  await saved()
  await p.reload()
  await saved()
  assert.equal(await wall.count(), 0)
  await picker.selectOption('manual')
  assert.equal(await val('Altura').inputValue(), '2.61')
  assert.deepEqual(errors, [])
  console.log('Conversión, pared manual, edición nocturna en 3D, plano y eliminación persistente OK')
} catch (e) {
  await snap('muros-fallo')
  throw e
} finally {
  await b.close()
}
