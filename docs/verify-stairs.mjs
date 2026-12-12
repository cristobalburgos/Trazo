// Escaleras: herramienta de Construir, inserción por medidas, tipos recta, en L y en U, plano y 3D.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const url = process.env.BASE_URL || 'http://127.0.0.1:4213/'
const out = process.env.OUT || '/tmp'
const p = await b.newPage({ viewport: { width: 1360, height: 820 } })
p.setDefaultTimeout(25000)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const click = (s) => p.getByRole('button', { name: s, exact: true }).first().click()
const ready = () => p.waitForSelector('.saved:has-text("Guardado")')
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
const stair = async () => (await stored()).pieces.filter((a) => a.kind === 'stair').at(-1)
try {
  await p.goto(url)
  await ready()
  await click('Nuevo proyecto')
  await p.getByText('En blanco', { exact: false }).first().click()
  // El panel Construir puede estar ya abierto en un proyecto nuevo.
  if (!(await p.getByTitle('Escalera', { exact: true }).isVisible())) await click('Construir')
  await p.getByTitle('Escalera', { exact: true }).click()
  await p.getByLabel('Origen X', { exact: true }).fill('0')
  await p.getByLabel('Origen Z', { exact: true }).fill('0')
  await p.getByLabel('Largo', { exact: true }).fill('3.6')
  await p.getByLabel('Altura total', { exact: true }).fill('2.8')
  await p.getByLabel('Altura total', { exact: true }).press('Tab')
  await click('Insertar por medidas')
  await ready()
  let s = await stair()
  assert.equal(s.width, 3.6)
  assert.equal(s.height, 2.8)
  assert.equal(s.stair.type, 'recta')
  assert.match(await p.locator('.props .note').last().innerText(), /16 peldaños/)
  console.log('recta OK')
  await click('Dividida')
  await p.waitForTimeout(1500)
  await p.screenshot({ path: out + '/stairs-recta.png' })

  await p.getByLabel('Tipo de escalera').selectOption('L')
  await ready()
  s = await stair()
  assert.equal(s.stair.type, 'L')
  assert.ok(s.depth >= 2.1)
  await p.waitForTimeout(1200)
  await p.screenshot({ path: out + '/stairs-L.png' })
  console.log('en L OK')

  await p.getByLabel('Tipo de escalera').selectOption('U')
  await p.getByLabel('Estilo de escalera').selectOption('abierta')
  await ready()
  s = await stair()
  assert.equal(s.stair.type, 'U')
  assert.equal(s.stair.style, 'abierta')
  await p.waitForTimeout(1200)
  await p.screenshot({ path: out + '/stairs-U.png' })
  console.log('en U OK')
  assert.deepEqual(errors, [])
  console.log('verify-stairs OK')
} finally {
  await b.close()
}
