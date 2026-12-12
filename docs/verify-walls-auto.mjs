// Ocultar muros: al girar en 3D, los muros entre la cámara y el proyecto bajan a un zócalo.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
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
const toggle = p.locator('.toolrow button.walls')
const pressed = async () => (await toggle.getAttribute('aria-pressed')) === 'true'
const shot = async (name) => {
  await p.waitForTimeout(500)
  const png = await p.locator('.three canvas').screenshot()
  await p.screenshot({ path: '/tmp/' + name + '.png' })
  return png
}
try {
  await p.goto(url)
  await click('Nuevo proyecto')
  await p.locator('.file').filter({ hasText: 'Patio residencial' }).click()
  await click('3D')
  await p.waitForTimeout(1500)
  await p.locator('.toolrow button.browse').click()
  assert.equal(await pressed(), true, 'activo por defecto')
  // Bajar la cámara casi al nivel del muro para que tape el patio.
  const box = await p.locator('.three canvas').boundingBox()
  const cx = box.x + box.width / 2,
    cy = box.y + box.height / 2
  await p.mouse.move(cx, cy - 150)
  await p.mouse.down()
  await p.mouse.move(cx + 120, cy - 300, { steps: 10 })
  await p.mouse.up()
  const on = await shot('muros-auto')
  await toggle.click()
  assert.equal(await pressed(), false)
  const off = await shot('muros-fijos')
  assert.ok(!on.equals(off), 'los muros deben cambiar al alternar')
  // La preferencia se recuerda.
  await p.reload()
  await click('3D')
  await p.waitForTimeout(400)
  assert.equal(await pressed(), false)
  await toggle.click()
  assert.equal(await pressed(), true)
  assert.deepEqual(errors, [])
  console.log('verify-walls-auto OK')
} finally {
  await b.close()
}
