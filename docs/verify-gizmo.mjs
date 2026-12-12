// Gizmo y barra flotante en 3D: flechas para mover, anillo para girar y acciones rápidas del objeto.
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
// Busca un asa del gizmo: al pasar el ratón por encima se resalta y la imagen cambia.
async function handle(cx, cy, radii) {
  for (const r of radii)
    for (let k = 0; k < 48; k++) {
      const t = (k / 48) * Math.PI * 2,
        x = cx + Math.cos(t) * r,
        y = cy + Math.sin(t) * r
      const clip = { x: x - 6, y: y - 6, width: 12, height: 12 }
      await p.mouse.move(cx, cy - 200)
      await p.waitForTimeout(60)
      const a = await p.screenshot({ clip })
      await p.mouse.move(x, y)
      await p.waitForTimeout(90)
      const c = await p.screenshot({ clip })
      if (!a.equals(c)) return { x, y, t }
    }
  throw Error('No se encontró el asa del gizmo')
}
async function column(x, y0, span) {
  for (let y = y0; y < y0 + span; y += 4) {
    const clip = { x: x - 5, y: y - 5, width: 10, height: 10 }
    await p.mouse.move(x - 300, y)
    await p.waitForTimeout(50)
    const a = await p.screenshot({ clip })
    await p.mouse.move(x, y)
    await p.waitForTimeout(80)
    if (!a.equals(await p.screenshot({ clip }))) return { x, y }
  }
  throw Error('No se encontró el anillo')
}
async function drag(x, y, dx, dy) {
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x + dx, y + dy, { steps: 8 })
  await p.mouse.up()
  await p.waitForTimeout(300)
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

  // Flechas: arrastrar un asa mueve la pieza.
  const h = await handle(cx, cy, [45, 60, 75])
  await drag(h.x, h.y, Math.cos(h.t) * 50, Math.sin(h.t) * 50)
  const moved = await last()
  assert.ok(
    moved.x !== placed.x || moved.z !== placed.z || (moved.sill ?? 0) !== (placed.sill ?? 0),
    'el gizmo debería mover la pieza',
  )
  console.log('mover con flechas OK', { x: moved.x, z: moved.z, sill: moved.sill })

  // Anillo: la tecla E cambia a girar y el giro se ajusta a pasos de 15°.
  await p.keyboard.press('e')
  await p.waitForTimeout(300)
  assert.equal(await p.locator('.objbar button[aria-label="Girar con anillo · E"]').getAttribute('aria-pressed'), 'true')
  await p.screenshot({ path: '/tmp/gizmo-rotate.png' })
  // El anillo cruza la vertical bajo la barra: se busca ahí y se arrastra en horizontal.
  const box = await p.locator('.objbar').boundingBox()
  const ox = box.x + box.width / 2
  const ring = await column(ox, box.y + box.height + 4, 260)
  await drag(ring.x, ring.y, 80, 0)
  const turned = await last()
  assert.notEqual(turned.rotation, moved.rotation, 'el anillo debería girar la pieza')
  const steps = (turned.rotation * 12) / Math.PI
  assert.ok(Math.abs(steps - Math.round(steps)) < 1e-6, 'giro en pasos de 15°')
  console.log('girar con anillo OK', (turned.rotation * 180) / Math.PI)
  await p.keyboard.press('w')

  // Barra flotante.
  await bar('Girar 90°')
  await p.waitForTimeout(200)
  const quarter = await last()
  const diff = Math.atan2(Math.sin(turned.rotation - quarter.rotation), Math.cos(turned.rotation - quarter.rotation))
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
  assert.deepEqual(errors, [])
  console.log('verify-gizmo OK')
} finally {
  await b.close()
}
