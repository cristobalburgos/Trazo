// Calcar un plano: importar imagen o PDF de fondo, calibrar la escala, moverlo, girarlo, fijarlo y quitarlo.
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
// Plano de prueba dibujado en el navegador: contorno y tabiques en negro sobre blanco.
const sheet = await b.newPage({ viewport: { width: 900, height: 600 } })
await sheet.setContent(`<body style="margin:0;background:#fff">
  <svg width="900" height="600"><g fill="none" stroke="#111" stroke-width="10">
  <rect x="60" y="60" width="780" height="480"/><path d="M450 60V380M60 300H450"/></g>
  <text x="470" y="330" font-size="34" font-family="sans-serif">Sala 6,00 m</text></svg></body>`)
const png = await sheet.screenshot()
const pdf = await sheet.pdf({ width: '900px', height: '600px', printBackground: true })
await sheet.close()
try {
  await p.goto(url)
  await click('Nuevo proyecto')
  await p.getByText('En blanco', { exact: false }).first().click()
  await p.waitForSelector('.drawing')
  if (!(await p.locator('.underlay-panel').isVisible())) await click('Construir')
  await p.getByRole('button', { name: /Calcar un plano/ }).waitFor()
  await p
    .locator('input[aria-label="Archivo del plano"]')
    .setInputFiles({ name: 'planta.png', mimeType: 'image/png', buffer: png })
  await p.locator('.drawing .underlay image').waitFor()
  assert.match(await p.locator('.foot .hint').innerText(), /medida conocida/)
  assert.equal(await p.getByRole('button', { name: 'Calibrar escala' }).getAttribute('class'), 'labeled on')
  await p.screenshot({ path: '/tmp/underlay-import.png' })
  console.log('importar imagen OK')

  // Calibrar: dos puntos a 300 px y una medida real del doble de lo que mide ahora.
  const box = await p.locator('.drawing').boundingBox()
  const y = box.y + box.height * 0.5,
    x0 = box.x + box.width * 0.3
  await p.mouse.click(x0, y)
  await p.mouse.click(x0 + 300, y)
  const card = p.locator('form.calibrate')
  await card.waitFor()
  const measured = Number((await card.locator('small').innerText()).match(/([\d,]+) m/)[1].replace(',', '.'))
  const before = (await exported()).underlay
  await card.getByLabel('Medida real').fill(String(measured * 2).replace('.', ','))
  await card.getByRole('button', { name: 'Aplicar' }).click()
  await card.waitFor({ state: 'detached' })
  const scaled = (await exported()).underlay
  assert.ok(Math.abs(scaled.width / before.width - 2) < 0.02, 'la calibración debería duplicar el ancho')
  console.log('calibrar OK', before.width.toFixed(2), '→', scaled.width.toFixed(2))

  // Mover el plano arrastrando y girarlo por medidas; opacidad.
  await click('Mover plano')
  await p.mouse.move(box.x + box.width / 2, y)
  await p.mouse.down()
  await p.mouse.move(box.x + box.width / 2 + 120, y + 40, { steps: 6 })
  await p.mouse.up()
  await p.waitForTimeout(200)
  await p.getByLabel('Giro del plano').fill('90')
  await p.getByLabel('Giro del plano').press('Enter')
  await p.getByLabel('Opacidad del plano').fill('40')
  const moved = (await exported()).underlay
  assert.ok(moved.x > scaled.x + 0.1 && moved.z < scaled.z - 0.01, 'el plano debería moverse')
  assert.equal(moved.rotation, 90)
  assert.equal(moved.opacity, 0.4)
  console.log('mover, girar y opacidad OK', { x: moved.x.toFixed(2), z: moved.z.toFixed(2) })

  // Fijo: no se mueve aunque se arrastre; se puede dibujar encima.
  await click('Bloquear plano')
  assert.equal(await p.getByRole('button', { name: 'Plano fijo' }).count(), 1)
  await click('Plano fijo')
  await p.mouse.move(box.x + box.width / 2, y)
  await p.mouse.down()
  await p.mouse.move(box.x + box.width / 2 - 150, y, { steps: 4 })
  await p.mouse.up()
  assert.equal((await exported()).underlay.x, moved.x)
  await p.keyboard.press('Escape')
  await click('Muro recto')
  await p.mouse.click(box.x + box.width * 0.35, box.y + box.height * 0.35)
  await p.mouse.click(box.x + box.width * 0.6, box.y + box.height * 0.35)
  assert.equal((await exported()).pieces.filter((a) => a.kind === 'wall').length, 1)
  console.log('bloquear y dibujar encima OK')

  // Se guarda en el navegador con su imagen.
  await p.reload()
  await p.waitForSelector('.drawing .underlay image')
  if (!(await p.locator('.underlay-panel').isVisible())) await click('Construir')
  await click('Ocultar plano')
  assert.equal(await p.locator('.drawing .underlay').count(), 0)
  await click('Mostrar plano')
  await p.locator('.drawing .underlay image').waitFor()
  console.log('guardado y ocultar OK')

  // Quitar y volver a importar desde un PDF.
  await click('Quitar plano')
  const gone = await exported()
  assert.equal(gone.underlay, undefined)
  assert.equal(Object.keys(gone.resources).length, 0)
  await p
    .locator('input[aria-label="Archivo del plano"]')
    .setInputFiles({ name: 'planta.pdf', mimeType: 'application/pdf', buffer: pdf })
  await p.locator('.drawing .underlay image').waitFor({ timeout: 40000 })
  const fromPdf = (await exported()).underlay
  assert.equal(fromPdf.name, 'planta.pdf')
  assert.ok(Math.abs(fromPdf.aspect - 600 / 900) < 0.02, 'proporción del PDF')
  await p.keyboard.press('Escape')
  await p.screenshot({ path: '/tmp/underlay-pdf.png' })
  console.log('importar PDF OK')
  assert.deepEqual(errors, [])
  console.log('verify-underlay OK')
} finally {
  await b.close()
}
