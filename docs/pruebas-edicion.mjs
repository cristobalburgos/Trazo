import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const url = new URL(process.env.PATIO_TEST_URL || 'http://127.0.0.1:3000/')
const executablePath = process.env.PATIO_CHROMIUM
const browser = await chromium.launch({executablePath, args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage']})
try {
  const page = await browser.newPage({viewport: {width: 1280, height: 960}})
  const errors = []
  const remoteRequests = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('request', request => { if (!request.url().startsWith(url.origin + '/') && !request.url().startsWith('blob:')) remoteRequests.push(request.url()) })
  await page.goto(url.href)
  await page.getByRole('button',{name:'Modelo 3D',exact:true}).click()
  await page.getByRole('button',{name:'Después · Estudio del piso',exact:true}).click()
  await page.getByRole('button', {name:'Plano 2D'}).click()
  await page.getByRole('button', {name:/Dos cuadrados/}).click()
  const piece = page.getByRole('button', {name:'Cuadrado de césped 1',exact:true})
  const old = await piece.getAttribute('transform')
  const center = await piece.boundingBox()
  assert.ok(center)
  await page.mouse.move(center.x + center.width*.18, center.y + center.height*.18)
  await page.mouse.down()
  await page.mouse.move(center.x + center.width*.18 + 35, center.y + center.height*.18 + 25, {steps: 6})
  await page.mouse.up()
  assert.notEqual(await piece.getAttribute('transform'), old)
  assert.ok(await page.getByText(/avisos de colocación/).isVisible())
  await piece.focus()
  const dragged = await piece.getAttribute('transform')
  await piece.press('ArrowUp')
  const moved = await piece.getAttribute('transform')
  assert.notEqual(moved, dragged)
  await page.getByRole('button', {name:'Medidas',exact:true}).click()
  const door = page.getByLabel('Centro de la corredera en X', {exact:true})
  await door.fill('5.75')
  await door.press('Enter')
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', {name:'Exportar proyecto'}).click()
  const file = await (await downloading).path()
  assert.ok(file)
  const exported = JSON.parse(await readFile(file,'utf8'))
  assert.equal(exported.geometry.doorX, 5.75)
  assert.ok(exported.moves['B/turf-main'])
  await page.getByRole('button',{name:'Restaurar cotas'}).click()
  assert.equal(await door.inputValue(), '5.5')
  await page.locator('input[type=file]').setInputFiles({name:'patio-proyecto.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(exported))})
  await page.getByText('Proyecto importado.').waitFor()
  assert.equal(await door.inputValue(), '5.75')
  await page.reload()
  await page.getByRole('button',{name:'Modelo 3D',exact:true}).click()
  await page.getByRole('button',{name:'Después · Estudio del piso',exact:true}).click()
  await page.getByRole('button',{name:'Plano 2D'}).click()
  assert.equal(await piece.getAttribute('transform'),moved)
  const privatePaths = ['/referencias/01_patio_real/03_fachada_y_pasillo.jpg','/archivo_no_usar_como_modelo/Patio_3D_Cristobal.html']
  for (const asset of privatePaths) {
    const response = await page.request.get(new URL(asset, url).href)
    if (response.ok()) assert.match(await response.text(), /<title>Patio en estudio<\/title>/)
  }
  assert.deepEqual(errors, [])
  assert.deepEqual(remoteRequests, [])
  console.log('OK: arrastre y teclado, aviso de límites, edición de cotas, exportación e importación JSON, persistencia, referencias privadas y recursos locales.')
} finally {
  await browser.close()
}
