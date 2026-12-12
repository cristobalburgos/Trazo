import { chromium } from 'playwright'
import assert from 'node:assert/strict'
// Fase 5 · panel Comandos: vista previa, aplicación, deshacer y confirmación de borrado.
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const url = process.env.BASE_URL || 'http://127.0.0.1:4213/'
const p = await b.newPage({ viewport: { width: 1360, height: 820 } })
p.setDefaultTimeout(25000)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const click = (s) => p.getByRole('button', { name: s, exact: true }).first().click()
const ready = () => p.waitForSelector('.saved:has-text("Guardado")')
const box = () => p.getByLabel('Comandos JSON', { exact: true })
const shot = (s) => p.screenshot({ path: '/tmp/' + s + '.png' })
const stored = () =>
  p.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open('trazo-local')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const req = open.result.transaction('projects').objectStore('projects').getAll()
          req.onsuccess = () => resolve(req.result.sort((a, c) => c.updated - a.updated)[0])
          req.onerror = () => reject(req.error)
        }
      }),
  )
try {
  await p.goto(url)
  await ready()
  await click('Nuevo proyecto')
  await p.getByText('En blanco', { exact: false }).first().click()
  await click('Comandos')
  await box().waitFor()
  // Error de validación: no cambia nada y señala el comando.
  await box().fill('[{"op":"addWall","from":[0,0],"to":[3,0]},{"op":"addOpening","kind":"door","wall":"x"}]')
  await click('Previsualizar')
  await p.getByRole('alert').filter({ hasText: 'Comando 2' }).waitFor()
  // Ejemplo completo: vista previa sin guardar, luego aplicar.
  await click('Ejemplo')
  await click('Previsualizar')
  await p.getByText('Se añaden · 7').waitFor()
  await p.getByText('Dormitorio', { exact: false }).first().waitFor()
  assert.equal((await stored()).pieces.length, 0)
  await click('Dividida')
  await p.waitForSelector('.three canvas')
  await p.waitForTimeout(600)
  await shot('comandos-vista-previa')
  await click('Aplicar')
  await ready()
  let doc = await stored()
  assert.equal(doc.pieces.length, 7)
  assert.ok(Object.values(doc.names).includes('Dormitorio'))
  console.log('aplicar OK')
  await click('Deshacer')
  await ready()
  assert.equal((await stored()).pieces.length, 0)
  await click('Rehacer')
  await ready()
  doc = await stored()
  assert.equal(doc.pieces.length, 7)
  console.log('deshacer OK')
  // Borrado: exige confirmación explícita.
  const wall = doc.pieces.find((a) => a.kind === 'wall' && doc.pieces.some((o) => o.host === a.id))
  await box().fill(JSON.stringify({ commands: [{ op: 'removePieces', ids: [wall.id] }] }))
  await click('Previsualizar')
  await p.getByText('Se eliminan · 2').waitFor()
  const apply = p.getByRole('button', { name: 'Aplicar', exact: true })
  assert.equal(await apply.isDisabled(), true)
  await p.getByLabel(/Entiendo que se eliminarán 2 piezas/).check()
  await apply.click()
  await ready()
  assert.equal((await stored()).pieces.length, 5)
  console.log('borrado OK')
  // Móvil simulado: el panel se abre y valida.
  await p.setViewportSize({ width: 390, height: 844 })
  await p.waitForTimeout(400)
  await shot('comandos-movil')
  assert.deepEqual(errors, [])
  console.log('comandos OK')
} finally {
  await b.close()
}
