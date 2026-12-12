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
import fs from 'node:fs'
p.setDefaultTimeout(65000)
const ready = () => p.waitForSelector('.saved:has-text("Guardado")')
async function output(path, w, h) {
  await click('Generar imagen')
  const a = p.getByRole('link', { name: 'Descargar imagen' })
  await a.waitFor()
  const dims = await p.locator('.render-preview img').evaluate(async (el) => {
    await el.decode()
    return [el.naturalWidth, el.naturalHeight]
  })
  assert.deepEqual(dims, [w, h])
  const dl = p.waitForEvent('download')
  await a.click()
  await (await dl).saveAs(path)
  assert.ok(fs.statSync(path).size > 20000)
  await click('Cerrar imagen')
  console.log('Imagen', w, h, errors)
}
try {
  await p.goto(url)
  await ready()
  await click('Renderizar')
  await p.waitForSelector('.three canvas')
  await click('Recorrido virtual')
  await click('Avanzar')
  await p.keyboard.down('w')
  await p.waitForTimeout(240)
  await p.keyboard.up('w')
  await val('Nombre de cámara').fill('Desde el patio')
  await click('Guardar cámara')
  await click('Desde el patio')
  await click('Noche')
  await snap('recorrido4')
  await output('/tmp/Noche4.png', 1280, 720)
  await p.reload()
  await ready()
  await click('Renderizar')
  await click('Desde el patio')
  await p.getByText('Editar cámara', { exact: true }).click()
  assert.ok(+(await val('Cámara Z').inputValue()) > 0.65)
  await fill('Altura', 1.5)
  await click('Día')
  await val('Resolución').selectOption('1920')
  await val('Formato').selectOption('JPG')
  await output('/tmp/Dia4.jpg', 1920, 1080)
  await snap('camaras4')
  assert.deepEqual(errors, [])
  console.log('Recorrido, luz, restauración, posición y exportación HD y Full HD OK')
} catch (e) {
  await snap('failvis')
  console.log(errors)
  throw e
} finally {
  await b.close()
}
