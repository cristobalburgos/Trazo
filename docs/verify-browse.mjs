// Solo navegar en 3D: el ratón gira la cámara sin seleccionar ni mover piezas.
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
const toggle = p.locator('.toolrow button.browse')
const pressed = async () => (await toggle.getAttribute('aria-pressed')) === 'true'
const exported = async () => {
  const [d] = await Promise.all([p.waitForEvent('download'), p.locator('.head .primary').click()])
  return JSON.parse(fs.readFileSync(await d.path()))
}
async function drag(x, y, dx = 40) {
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x + dx, y - 1, { steps: 5 })
  await p.mouse.up()
  await p.waitForTimeout(250)
}
try {
  await p.goto(url)
  await click('Nuevo proyecto')
  await p.locator('.file').filter({ hasText: 'Sala y comedor' }).click()
  await click('Objetos')
  await p.waitForTimeout(1200)
  await click('3D')
  await p.waitForTimeout(600)
  assert.equal(await pressed(), false)
  await toggle.click()
  assert.equal(await pressed(), true)
  assert.match(await p.locator('.foot .hint').innerText(), /Solo navegar/)
  // Elegir algo de la biblioteca vuelve a modo edición.
  await p.getByLabel('Buscar objetos', { exact: true }).fill('Suculenta')
  await p.locator('.products button').first().click()
  assert.equal(await pressed(), false)
  const view3 = await p.locator('.three canvas').boundingBox()
  const x = view3.x + view3.width * 0.48,
    y = view3.y + view3.height * 0.6
  await p.mouse.click(x, y)
  await p.waitForSelector('.manip')
  const placed = (await exported()).pieces.at(-1)
  assert.equal(placed.model, 'potted_plant_04')
  await p.keyboard.press('Escape')
  await p.waitForSelector('.manip', { state: 'detached' })
  await p.waitForTimeout(350)

  // Solo navegar: arrastrar sobre la planta gira la vista y no la mueve ni la selecciona.
  await toggle.click()
  assert.equal(await pressed(), true)
  const before = await p.locator('.three canvas').screenshot()
  await drag(x, y - 8, 60)
  const after = await p.locator('.three canvas').screenshot()
  assert.ok(!before.equals(after), 'la cámara debería girar')
  assert.equal(await p.locator('.manip').count(), 0, 'no debe seleccionar en solo navegar')
  const still = (await exported()).pieces.at(-1)
  assert.equal(still.x, placed.x)
  assert.equal(still.z, placed.z)
  await p.screenshot({ path: '/tmp/browse-on.png' })
  console.log('solo navegar no mueve piezas OK')

  // La tecla N vuelve a editar y se pueden arrastrar piezas otra vez.
  await click('Centrar proyecto')
  await p.waitForTimeout(400)
  await p.keyboard.press('n')
  assert.equal(await pressed(), false)
  await drag(x, y - 8, 40)
  const moved = (await exported()).pieces.at(-1)
  assert.notEqual(moved.x, placed.x)
  console.log('tecla N y edición OK')

  // La preferencia se recuerda al recargar.
  await p.keyboard.press('n')
  assert.equal(await pressed(), true)
  await p.reload()
  await click('3D')
  await p.waitForTimeout(400)
  assert.equal(await pressed(), true)
  await p.keyboard.press('v')
  assert.equal(await pressed(), false)
  console.log('preferencia guardada OK')
  assert.deepEqual(errors, [])
  console.log('verify-browse OK')
} finally {
  await b.close()
}
