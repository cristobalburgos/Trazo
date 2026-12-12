// Gizmo y barra flotante en 3D: anillo de giro con ángulo en vivo, flecha de altura, cotas a los muros y acciones rápidas.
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
const bar = (s) => p.locator('.objbar').getByRole('button', { name: s, exact: true }).click()
const exported = async () => {
  const [d] = await Promise.all([p.waitForEvent('download'), p.locator('.head .primary').click()])
  return JSON.parse(fs.readFileSync(await d.path()))
}
const last = async () => (await exported()).pieces.at(-1)
// Busca un asa del gizmo en una línea de pantalla: al pasar el ratón por encima se resalta y la imagen cambia.
async function scan(x, y0, y1) {
  const dir = y1 > y0 ? 3 : -3
  for (let y = y0; dir > 0 ? y < y1 : y > y1; y += dir) {
    const clip = { x: x - 5, y: y - 5, width: 10, height: 10 }
    await p.mouse.move(x - 320, y)
    await p.waitForTimeout(40)
    const a = await p.screenshot({ clip })
    await p.mouse.move(x, y)
    await p.waitForTimeout(70)
    if (!a.equals(await p.screenshot({ clip }))) return { x, y }
  }
  throw Error('No se encontró el asa del gizmo')
}
// Arrastra y devuelve lo que muestra la lectura junto al cursor antes de soltar.
async function drag(x, y, dx, dy, shot) {
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x + dx, y + dy, { steps: 10 })
  await p.waitForTimeout(150)
  const readout = p.locator('.gizmo-readout')
  const text = (await readout.isVisible()) ? await readout.innerText() : ''
  if (shot) await p.screenshot({ path: shot })
  await p.mouse.up()
  await p.waitForTimeout(300)
  return text
}
try {
  await p.goto(url)
  await click('Nuevo proyecto')
  await p.locator('.file').filter({ hasText: 'Sala y comedor' }).click()
  await click('Objetos')
  await p.waitForTimeout(1200)
  await click('3D')
  await p.waitForTimeout(600)
  await p.getByLabel('Buscar objetos', { exact: true }).fill('Suculenta')
  await p.locator('.products button').first().click()
  const view3 = await p.locator('.three canvas').boundingBox()
  const cx = view3.x + view3.width * 0.48,
    cy = view3.y + view3.height * 0.6
  await p.mouse.click(cx, cy)
  await p.waitForSelector('.objbar')
  await p.waitForTimeout(500)
  const placed = await last()
  assert.equal(placed.model, 'potted_plant_04')
  assert.match(await p.locator('.objbar .dims').innerText(), /m del suelo/)
  await p.screenshot({ path: '/tmp/gizmo-move.png' })
  assert.equal(await p.locator('.objbar button[aria-label^="Mover"]').count(), 0)

  // Cotas: distancias de la pieza a los muros más cercanos.
  const marks = p.locator('.gizmo-marks span:not([hidden])')
  assert.ok((await marks.count()) >= 2, 'debería mostrar cotas a los muros')
  assert.match(await marks.first().innerText(), /^\d+[.,]\d+ m$/)
  console.log('cotas OK', await marks.allInnerTexts())

  // Mover: arrastrar la pieza la desplaza y las cotas cambian.
  const before = await marks.allInnerTexts()
  await drag(cx, cy, 70, 0)
  const moved = await last()
  assert.ok(moved.x !== placed.x || moved.z !== placed.z, 'arrastrar debería mover la pieza')
  assert.notDeepEqual(await marks.allInnerTexts(), before, 'las cotas deberían cambiar al mover')
  console.log('mover OK', { x: moved.x, z: moved.z })

  // Anillo de giro sobre el piso: se cruza bajo la pieza; el arrastre muestra el ángulo en vivo.
  const body = { x: cx + 70, y: cy }
  const ring = await scan(body.x, body.y + 8, body.y + 220)
  const angleText = await drag(ring.x, ring.y, 90, 0, '/tmp/gizmo-rotate.png')
  assert.match(angleText, /[+-]?\d+°/, 'la lectura debería mostrar el ángulo')
  const turned = await last()
  assert.notEqual(turned.rotation, moved.rotation, 'el anillo debería girar la pieza')
  const deg = (turned.rotation * 180) / Math.PI
  assert.ok(Math.abs(deg - Math.round(deg)) < 1e-6, 'giro en grados enteros')
  console.log('girar con anillo OK', angleText.replace(/\s+/g, ' '), Math.round(deg))

  // Flecha de altura: encima de la pieza; subirla cambia la distancia al suelo.
  const lift = await scan(body.x, body.y - 20, body.y - 260)
  const liftText = await drag(lift.x, lift.y, 0, -60, '/tmp/gizmo-lift.png')
  assert.match(liftText, /m\s*del suelo/)
  const raised = await last()
  assert.ok((raised.sill ?? 0) > (turned.sill ?? 0), 'la flecha debería subir la pieza')
  assert.ok(Math.abs(raised.sill * 100 - Math.round(raised.sill * 100)) < 1e-6, 'altura en pasos de 1 cm')
  assert.match(await p.locator('.objbar .dims').innerText(), /m del suelo/)
  console.log('subir con flecha OK', raised.sill)
  assert.equal(await p.locator('.gizmo-readout').isVisible(), false)

  // Barra flotante.
  await bar('Girar 90°')
  await p.waitForTimeout(200)
  const quarter = await last()
  const diff = Math.atan2(Math.sin(raised.rotation - quarter.rotation), Math.cos(raised.rotation - quarter.rotation))
  assert.ok(Math.abs(diff - Math.PI / 2) < 1e-6)
  await bar('Espejo')
  assert.equal((await last()).mirror, true)
  await bar('Quitar espejo')
  assert.equal((await last()).mirror, undefined)
  await bar('Reemplazar modelo')
  await p.getByLabel('Buscar objetos', { exact: true }).fill('Planta')
  const other = p.locator('.products button').filter({ hasNotText: 'Suculenta' }).first()
  await other.click()
  await p.waitForTimeout(400)
  const swapped = await last()
  assert.notEqual(swapped.model, 'potted_plant_04')
  assert.equal(swapped.id, quarter.id)
  assert.equal(swapped.x, quarter.x)
  assert.equal(swapped.z, quarter.z)
  console.log('reemplazar modelo OK', swapped.model)
  await bar('Bloquear')
  assert.equal((await last()).locked, true)
  await bar('Desbloquear')
  assert.equal((await last()).locked, undefined)
  await bar('Ocultar')
  assert.equal((await last()).hidden, true)
  await p.waitForSelector('.objbar', { state: 'detached' })
  console.log('barra flotante OK')

  // En solo navegar no hay barra ni gizmo.
  await p.getByRole('button', { name: 'Deshacer' }).first().click()
  await p.waitForTimeout(300)
  await p.locator('.toolrow button.browse').click()
  assert.equal(await p.locator('.objbar').count(), 0)
  assert.equal(await p.locator('.gizmo-marks span:not([hidden])').count(), 0)
  assert.deepEqual(errors, [])
  console.log('verify-gizmo OK')
} finally {
  await b.close()
}
