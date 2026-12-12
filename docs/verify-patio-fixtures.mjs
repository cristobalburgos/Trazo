// La lavandería y los equipos del patio son piezas: se seleccionan, mueven y borran.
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
const labels = [
  'Losa de lavandería',
  'Muro de lavandería',
  'Techo de lavandería',
  'Poste de lavandería',
  'Mueble de lavandería',
  'Lavadero de cemento',
  'Registro sanitario',
  'Aire acondicionado',
  'Aplique de fachada',
]
try {
  await p.goto(url)
  await click('Nuevo proyecto')
  await p.locator('.file').filter({ hasText: 'Patio residencial' }).click()
  await p.waitForTimeout(800)
  const start = await exported()
  assert.equal(start.patio.fixtureVersion, 1)
  for (const l of labels) assert.ok(start.pieces.some((o) => o.label === l), 'falta ' + l)
  // Vista 3D de la lavandería con las piezas nuevas.
  await click('3D')
  await p.waitForTimeout(1500)
  await p.screenshot({ path: '/tmp/patio-fixtures-3d.png' })
  // Seleccionar el lavadero en el plano, moverlo con las flechas y borrarlo.
  await click('2D')
  await p.waitForTimeout(400)
  const sink = start.pieces.find((o) => o.label === 'Lavadero de cemento')
  await p.locator(`[data-pick="${sink.id}"]`).first().click({ force: true })
  await p.waitForTimeout(200)
  await p.keyboard.press('Shift+ArrowUp')
  const moved = (await exported()).pieces.find((o) => o.id === sink.id)
  assert.ok(Math.abs(moved.z - (sink.z + 0.1)) < 1e-6, 'el lavadero se mueve')
  await p.keyboard.press('Delete')
  const after = await exported()
  assert.ok(!after.pieces.some((o) => o.id === sink.id), 'el lavadero se borra')
  assert.ok(after.pieces.some((o) => o.label === 'Mueble de lavandería'))
  // Al recargar no reaparece.
  await p.reload()
  await p.waitForTimeout(800)
  const reloaded = await exported()
  assert.ok(!reloaded.pieces.some((o) => o.label === 'Lavadero de cemento'), 'no reaparece al recargar')
  await click('3D')
  await p.waitForTimeout(1200)
  await p.screenshot({ path: '/tmp/patio-fixtures-sin-lavadero.png' })
  assert.deepEqual(errors, [])
  console.log('verify-patio-fixtures OK')
} finally {
  await b.close()
}
