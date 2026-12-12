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
const exported = async () => {
  const [d] = await Promise.all([p.waitForEvent('download'), p.locator('.head .primary').click()])
  return JSON.parse(fs.readFileSync(await d.path()))
}
const place = async () => {
  await click('Insertar por medidas')
  await p.waitForSelector('.manip')
}
p.on('requestfailed', (r) => {
  if (!r.failure().errorText.includes('ABORTED')) console.log('Falló', r.url())
})
try {
  await p.goto(url)
  await click('Nuevo proyecto')
  await p.locator('.file').filter({ hasText: 'Sala y comedor' }).click()
  await click('Objetos')
  await p.waitForTimeout(1600)
  await snap('sala')
  await click('3D')
  await p.waitForTimeout(600)
  await snap('sala3d')
  console.log('sala', errors)
  await val('Buscar objetos').fill('Suculenta')
  await p.locator('.products button').first().click()
  const view3 = await p.locator('.three canvas').boundingBox()
  const x = view3.x + view3.width * 0.48,
    y = view3.y + view3.height * 0.6
  await p.mouse.click(x, y)
  await p.waitForSelector('.manip')
  const placed = (await exported()).pieces.at(-1)
  assert.equal(placed.model, 'potted_plant_04')
  await p.waitForTimeout(350)
  await p.mouse.move(x, y - 8)
  await p.mouse.down()
  await p.mouse.move(x + 40, y - 9, { steps: 5 })
  await p.mouse.up()
  const moved = (await exported()).pieces.at(-1)
  assert.notEqual(moved.x, placed.x)
  await click('Deshacer')
  await click('Deshacer')
  console.log('3D placement and movement OK')
  await click('2D')
  await val('Buscar objetos').fill('sofá')
  assert.ok((await p.locator('.products button').count()) >= 8)
  await val('Buscar objetos').fill('')
  await p.locator('[data-pick]').filter({ hasText: 'Sofá de diseño' }).click()
  const handle = await p.locator('[data-handle=resize]').boundingBox()
  const dragx = handle.x + handle.width / 2,
    dragy = handle.y + handle.height / 2
  await p.mouse.move(dragx, dragy)
  await p.mouse.down()
  await p.mouse.move(dragx + 25, dragy + 10, { steps: 4 })
  await p.mouse.up()
  assert.ok(Number(await val('Ancho').inputValue()) > 2.12)
  await p.getByText('Tamaño original').click()
  await click('Ocultar')
  assert.equal(await p.locator('[data-pick]').filter({ hasText: 'Sofá de diseño' }).count(), 0)
  await click('Mostrar')
  await click('Materiales')
  await val('Superficie').selectOption('part0')
  await click('Terracota')
  await fill('Rugosidad', 0.45)
  await snap('materials')
  const one = await exported()
  assert.equal(one.pieces.find((o) => o.model === 'loungeDesignSofa').finishes.part0.rough, 0.45)
  await p
    .locator('[data-pick]')
    .filter({ hasText: 'Sillón relax' })
    .click({ modifiers: ['Shift'] })
  await click('Agrupar')
  await click('Girar 45°')
  await click('Duplicar')
  assert.equal((await exported()).pieces.filter((o) => o.group).length, 4)
  await click('Deshacer')
  await p.locator('[data-pick]').filter({ hasText: 'Sofá de diseño' }).click()
  await click('Bloquear')
  await click('Desbloquear')
  await click('Desagrupar')
  console.log('groups OK')
  await click('Objetos')
  await val('Modelo GLB o GLTF').setInputFiles('public/models/bedDouble.glb')
  await place()
  await fill('Elevación', 0.34)
  await click('Materiales')
  await val('Imagen de textura').setInputFiles('public/surfaces/floor-walnut.webp')
  await p.getByText('floor-walnut.webp').first().waitFor()
  await fill('Giro (°)', 35)
  const v = await exported()
  assert.equal(v.schemaVersion, 3)
  assert.equal(Object.keys(v.content).length, 2)
  assert.equal(v.pieces.at(-1).finishes.all.rotation, 35)
  assert.equal(v.pieces.at(-1).sill, 0.34)
  console.log('glb textura OK')
  await p.reload()
  await p.waitForSelector('.drawing')
  assert.equal(Object.keys((await exported()).content).length, 2)
  await p
    .locator('.head input[type=file]')
    .setInputFiles({ name: 'v3.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(v)) })
  await p.waitForTimeout(450)
  assert.notEqual((await exported()).id, v.id)
  await click('Objetos')
  const data = fs.readFileSync('public/models/table.glb')
  const bytes = data.readUInt32LE(12)
  const doc = JSON.parse(data.subarray(20, 20 + bytes).toString())
  doc.buffers[0].uri = 'table.bin'
  await val('Modelo GLB o GLTF').setInputFiles([
    { name: 'custom.gltf', mimeType: 'model/gltf+json', buffer: Buffer.from(JSON.stringify(doc)) },
    { name: 'table.bin', mimeType: 'application/octet-stream', buffer: data.subarray(28 + bytes) },
  ])
  await place()
  await p.waitForTimeout(300)
  console.log('gltf OK', errors)
  assert.equal(Object.keys((await exported()).content).length, 3)
  await p.setViewportSize({ width: 390, height: 844 })
  await p.waitForTimeout(300)
  await click('Objetos')
  await snap('mobileobjects')
  await p.getByTitle('Ocultar biblioteca').click()
  await snap('mobile2')
  assert.deepEqual(errors, [])
} catch (e) {
  console.log(errors)
  await snap('err-s2')
  throw e
} finally {
  await b.close()
}
