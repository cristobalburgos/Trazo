// Varias plantas: crear una planta superior, copiar muros, ver la de abajo como guía, apilar en 3D,
// cambiar alturas, escalera hasta la planta de arriba y eliminar la planta.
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
const menu = async () => {
  if (!(await p.locator('.level-menu').isVisible())) await p.locator('.level-button').click()
  return p.locator('.level-menu')
}
const picks = () => p.locator('.drawing [data-pick]').count()
try {
  await p.goto(url)
  await click('Nuevo proyecto')
  await p.locator('.file').filter({ hasText: 'Estudio' }).click()
  await p.waitForSelector('.drawing [data-pick]')
  const groundPicks = await picks()
  const start = await exported()
  const walls = start.pieces.filter((a) => a.kind === 'wall').length
  assert.equal(await p.locator('.level-button').innerText(), 'Planta baja')

  // Nueva planta superior: el plano queda vacío y la planta baja se ve como guía.
  await (await menu()).getByRole('button', { name: /Nueva planta superior/ }).click()
  assert.match(await p.locator('.level-button').innerText(), /Planta 2/)
  assert.equal(await picks(), 0)
  assert.ok((await p.locator('.drawing .below path').count()) >= walls)
  let saved = await exported()
  assert.equal(saved.levels.length, 2)
  assert.ok(Math.abs(saved.levels[0].height - 2.82) < 0.001, 'planta baja ajustada a sus muros')
  console.log('nueva planta OK', saved.levels.map((l) => l.name + ' ' + l.height))

  // Copiar muros de abajo.
  await (await menu()).getByRole('button', { name: /Copiar muros/ }).click()
  const upperPicks = await picks()
  assert.ok(upperPicks >= walls, 'muros copiados en el plano')
  saved = await exported()
  const upper = saved.levels[1].id
  assert.equal(saved.pieces.filter((a) => a.level === upper && a.kind === 'wall').length, walls)
  assert.ok(saved.pieces.filter((a) => a.level === upper).every((a) => Math.abs(a.height - 2.7) < 0.001))
  console.log('copiar muros OK')

  // 3D: con la planta 2 activa se ven las dos; con la planta baja, la de arriba se oculta.
  await click('3D')
  await p.waitForTimeout(1200)
  await p.screenshot({ path: '/tmp/levels-3d-top.png' })
  const canvas = p.locator('.three canvas')
  const top = await canvas.screenshot()
  await (await menu()).getByRole('menuitemradio', { name: /Planta baja/ }).click()
  await p.locator('.level-button').click()
  await p.waitForTimeout(800)
  const groundShot = await canvas.screenshot()
  assert.ok(!top.equals(groundShot), 'la planta de arriba debería ocultarse')
  await p.screenshot({ path: '/tmp/levels-3d-ground.png' })
  console.log('3D apilado OK')
  await click('2D')
  assert.equal(await picks(), groundPicks)

  // Alturas: la planta baja de 3 m sube la planta 2.
  const m = await menu()
  await m.getByLabel('Altura de planta').fill('3')
  await m.getByLabel('Altura de planta').press('Enter')
  await p.locator('.level-button').click()
  saved = await exported()
  assert.equal(saved.levels[0].height, 3)

  // Escalera en la planta baja: llega a la planta de arriba.
  if (!(await p.getByRole('button', { name: 'Escalera', exact: true }).isVisible())) await click('Construir')
  await click('Escalera')
  const box = await p.locator('.drawing').boundingBox()
  await p.mouse.click(box.x + box.width * 0.45, box.y + box.height * 0.5)
  await p.mouse.click(box.x + box.width * 0.45, box.y + box.height * 0.5)
  saved = await exported()
  const stair = saved.pieces.find((a) => a.kind === 'stair')
  assert.equal(stair.level, undefined)
  assert.equal(stair.height, 3)
  console.log('escalera hasta la planta 2 OK')

  // Se guarda en el navegador.
  await p.reload()
  await p.waitForSelector('.drawing')
  await (await menu()).getByRole('menuitemradio', { name: /Planta 2/ }).click()
  assert.equal(await picks(), upperPicks)

  // Eliminar la planta 2 (con Ctrl+Z para deshacer).
  await (await menu()).getByRole('button', { name: /Eliminar esta planta/ }).click()
  assert.equal(await p.locator('.level-button').innerText(), 'Planta baja')
  saved = await exported()
  assert.equal(saved.levels, undefined)
  assert.equal(saved.pieces.filter((a) => a.kind === 'wall').length, walls)
  console.log('eliminar planta OK')
  assert.deepEqual(errors, [])
  console.log('verify-levels OK')
} finally {
  await b.close()
}
