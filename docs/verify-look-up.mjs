// Mirar hacia arriba en la órbita 3D: la cámara baja del centro de giro e incluso del suelo, que se oculta desde abajo.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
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
const exported = async () => {
  const [d] = await Promise.all([p.waitForEvent('download'), p.locator('.head .primary').click()])
  return JSON.parse(fs.readFileSync(await d.path()))
}
async function camera() {
  await p.getByTitle('Guardar cámara').click()
  return (await exported()).shots.at(-1)
}
try {
  await p.goto(url)
  await click('Nuevo proyecto')
  await p.locator('.file').filter({ hasText: 'Patio residencial' }).click()
  await click('3D')
  await p.waitForTimeout(1500)
  await p.locator('.toolrow button.browse').click()
  await click('Renderizar')
  await p.waitForTimeout(400)
  const box = await p.locator('.three canvas').boundingBox()
  const cx = box.x + box.width / 2,
    cy = box.y + box.height / 2
  // Acercar con la rueda hacia la parte alta de la vista sube el centro de giro.
  await p.mouse.move(cx, box.y + box.height * 0.2)
  for (let i = 0; i < 12; i++) {
    await p.mouse.wheel(0, -240)
    await p.waitForTimeout(40)
  }
  // Arrastrar hacia arriba baja la cámara: debe quedar mirando hacia arriba.
  for (let i = 0; i < 4; i++) {
    await p.mouse.move(cx, cy + 200)
    await p.mouse.down()
    await p.mouse.move(cx, cy - 250, { steps: 12 })
    await p.mouse.up()
  }
  await p.waitForTimeout(400)
  const s = await camera()
  console.log('cámara', { y: s.y.toFixed(2), ty: s.ty.toFixed(2) })
  assert.ok(s.ty > s.y + 0.3, 'la cámara mira hacia arriba')
  // La cámara puede bajar del suelo; desde abajo el piso se oculta y se ve el patio.
  assert.ok(s.y < 0, 'la cámara baja del suelo')
  await p.screenshot({ path: '/tmp/look-up.png' })
  assert.deepEqual(errors, [])
  console.log('verify-look-up OK')
} finally {
  await b.close()
}
