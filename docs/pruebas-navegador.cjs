const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const { mkdirSync } = require('node:fs')
const { join } = require('node:path')
const { chromium, devices } = require('playwright')

const url = process.env.PATIO_TEST_URL || 'http://127.0.0.1:3000/'
const captures = join(__dirname, 'capturas')
const launchOptions = {
  args: [
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
  ],
}
if (process.env.PATIO_CHROMIUM) launchOptions.executablePath = process.env.PATIO_CHROMIUM

const btn = (page, name) => page.getByRole('button', { name, exact: true })
const canvas = page => page.locator('.patio-viewer-canvas canvas')
const plan = page => page.getByRole('group', { name: /Plano acotado del patio/ })
const retry = page => btn(page, 'Reintentar 3D')

async function screenshot(page, name) {
  await page.screenshot({ path: join(captures, name + '.jpg'), type: 'jpeg', quality: 88 })
}
async function visible(locator) {
  await locator.waitFor({ state: 'visible' })
}
async function frameSignature(page) {
  // Let a scheduled render and its orbit damping settle before reading the visible canvas.
  await page.evaluate(() => new Promise(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(resolve))
  }))
  return createHash('sha256').update(await canvas(page).screenshot()).digest('hex')
}
async function noOverflow(page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  assert(overflow <= 1, 'Desbordamiento horizontal de ' + overflow + ' px')
}
async function touchPoint(session, x, y, id = 1) {
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id }] })
}
async function moveTouch(session, x, y, id = 1) {
  await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y, id }] })
}
async function endTouch(session) {
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}

async function run() {
  mkdirSync(captures, { recursive: true })
  const browser = await chromium.launch(launchOptions)
  console.log('Chromium', browser.version())
  const errors = []
  const requests = new Set()
  function observe(page) {
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => {
      if (message.type() === 'error' || message.type() === 'warning') {
        console.log('Consola (' + message.type() + ')', message.text())
        if (message.type() === 'error') errors.push(message.text())
      }
    })
    page.on('requestfailed', request => {
      if (request.failure()?.errorText !== 'net::ERR_ABORTED') errors.push(request.url() + ' ' + request.failure()?.errorText)
    })
    page.on('request', request => requests.add(request.url()))
  }
  try {
    const desktop = await browser.newPage({ viewport: { width: 1440, height: 1050 } })
    observe(desktop)
    await desktop.goto(url)
    await btn(desktop, 'Modelo 3D').click()
    await btn(desktop, 'Después · Estudio del piso').click()
    await btn(desktop, 'Aérea').click()
    await desktop.waitForLoadState('networkidle')
    await visible(canvas(desktop))
    assert.equal(await retry(desktop).count(), 0)
    await noOverflow(desktop)
    const defaultFrame = await frameSignature(desktop)
    await screenshot(desktop, '01-desktop-aerea-A')

    await btn(desktop, 'Antes').click()
    assert.notEqual(await frameSignature(desktop), defaultFrame, 'El estado actual no cambia la escena')
    await screenshot(desktop, '02-desktop-estado-actual')
    await btn(desktop, 'Después').click()
    assert.equal(await frameSignature(desktop), defaultFrame, 'Volver al diseño A debe conservar el encuadre')

    let previous = defaultFrame
    for (const [name, file] of [
      [/Dos cuadrados/, '03-desktop-aerea-B'],
      [/Verde asimétrico/, '04-desktop-aerea-C'],
      [/Césped entero/, null],
    ]) {
      await desktop.getByRole('button', { name }).click()
      const next = await frameSignature(desktop)
      assert.notEqual(next, previous, 'Cada distribución debe cambiar la escena')
      previous = next
      if (file) await screenshot(desktop, file)
    }
    console.log('OK escritorio, Antes/Después y alternativas A/B/C')

    for (const [label, file] of [
      ['Desde puerta', '05-desktop-desde-puerta'],
      ['Desde fondo', '06-desktop-desde-fondo'],
      ['Pasillo izq.', null],
      ['Pasillo der.', null],
      ['Lavandería', '07-desktop-lavanderia'],
    ]) {
      await btn(desktop, label).click()
      const next = await frameSignature(desktop)
      assert.notEqual(next, previous, 'La cámara no cambió al elegir ' + label)
      previous = next
      if (file) await screenshot(desktop, file)
    }
    await btn(desktop, 'Restablecer cámara').click()
    assert.equal(await frameSignature(desktop), defaultFrame)
    await btn(desktop, 'Activar modo noche').click()
    assert.notEqual(await frameSignature(desktop), defaultFrame)
    await screenshot(desktop, '08-desktop-noche')
    await btn(desktop, 'Activar modo día').click()
    assert.equal(await frameSignature(desktop), defaultFrame)

    const box = await canvas(desktop).boundingBox()
    assert(box)
    await desktop.mouse.move(box.x + box.width * .5, box.y + box.height * .45)
    await desktop.mouse.down()
    await desktop.mouse.move(box.x + box.width * .68, box.y + box.height * .40, { steps: 5 })
    await desktop.mouse.up()
    assert.notEqual(await frameSignature(desktop), defaultFrame, 'La órbita no respondió al ratón')
    await btn(desktop, 'Restablecer cámara').click()
    assert.equal(await frameSignature(desktop), defaultFrame)
    await btn(desktop, 'Desde puerta').click()
    await btn(desktop, 'Recorrer').click()
    const fromDoor = await frameSignature(desktop)
    await desktop.keyboard.down('w')
    await desktop.waitForTimeout(750)
    await desktop.keyboard.up('w')
    assert.notEqual(await frameSignature(desktop), fromDoor, 'W no desplazó la vista')
    await btn(desktop, 'Restablecer cámara').click()
    assert.equal(await frameSignature(desktop), defaultFrame)
    console.log('OK seis cámaras, reinicio, día/noche, órbita y recorrido con teclado')

    await btn(desktop, 'Plano 2D').click()
    await visible(plan(desktop))
    const turf = plan(desktop).getByRole('button', { name: 'Tira de césped entera', exact: true })
    const position = await turf.getAttribute('transform')
    const turfBox = await turf.boundingBox()
    assert(turfBox)
    const x = turfBox.x + turfBox.width / 2
    const y = turfBox.y + turfBox.height / 2
    await desktop.mouse.move(x, y)
    await desktop.mouse.down()
    await desktop.mouse.move(x + turfBox.width * .35, y + turfBox.height * .11, { steps: 4 })
    await desktop.mouse.up()
    const moved = await turf.getAttribute('transform')
    assert.notEqual(moved, position, 'El elemento no cambió de posición')
    await desktop.reload()
    await btn(desktop, 'Modelo 3D').click()
    await btn(desktop, 'Después · Estudio del piso').click()
    await btn(desktop, 'Aérea').click()
    await desktop.waitForLoadState('networkidle')
    await btn(desktop, 'Plano 2D').click()
    assert.equal(await turf.getAttribute('transform'), moved, 'El arrastre no persistió')
    console.log('OK edición del plano y guardado después de recargar')

    const mobile = await browser.newPage({ ...devices['iPhone 13'] })
    observe(mobile)
    await mobile.goto(url)
    await btn(mobile, 'Modelo 3D').click()
    await btn(mobile, 'Después · Estudio del piso').click()
    await btn(mobile, 'Aérea').click()
    await mobile.waitForLoadState('networkidle')
    await visible(canvas(mobile))
    await noOverflow(mobile)
    assert.equal(await mobile.evaluate(() => innerWidth), 390)
    await screenshot(mobile, '09-movil-390x844')
    const unrotated = await frameSignature(mobile)
    const session = await mobile.context().newCDPSession(mobile)
    const mobileBox = await canvas(mobile).boundingBox()
    assert(mobileBox)
    const centerX = mobileBox.x + mobileBox.width / 2
    const centerY = mobileBox.y + mobileBox.height / 2
    await touchPoint(session, centerX, centerY)
    await moveTouch(session, centerX + 75, centerY - 25)
    await endTouch(session)
    assert.notEqual(await frameSignature(mobile), unrotated, 'El arrastre táctil no movió la órbita')

    await btn(mobile, 'Restablecer cámara').tap()
    await canvas(mobile).evaluate(element => element.scrollIntoView({block:'center'}))
    const pinchBox = await canvas(mobile).boundingBox()
    assert(pinchBox)
    const pinchX = pinchBox.x + pinchBox.width / 2
    const pinchY = pinchBox.y + pinchBox.height / 2
    const prePinch = await frameSignature(mobile)
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: pinchX - 22, y: pinchY, id: 1 }, { x: pinchX + 22, y: pinchY, id: 2 }],
    })
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: pinchX - 57, y: pinchY, id: 1 }, { x: pinchX + 57, y: pinchY, id: 2 }],
    })
    await endTouch(session)
    assert.notEqual(await frameSignature(mobile), prePinch, 'La pinza no cambió el acercamiento')

    await btn(mobile, 'Desde puerta').tap()
    await btn(mobile, 'Recorrer').tap()
    const touchBefore = await frameSignature(mobile)
    await btn(mobile, 'Avanzar').tap()
    assert.notEqual(await frameSignature(mobile), touchBefore, 'El botón táctil no avanzó')
    await screenshot(mobile, '10-movil-recorrido')
    await mobile.setViewportSize({ width: 844, height: 390 })
    await noOverflow(mobile)
    await visible(canvas(mobile))
    await frameSignature(mobile)
    console.log('OK móvil 390 × 844, arrastre, pinza, recorrido táctil y giro a horizontal')

    const fallback = await browser.newPage({ viewport: { width: 1280, height: 900 } })
    observe(fallback)
    await fallback.addInitScript(() => {
      window.__patioBlockWebGL = true
      const getContext = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (name, ...settings) {
        if (name === 'webgl2' && window.__patioBlockWebGL) return null
        return getContext.call(this, name, ...settings)
      }
    })
    await fallback.goto(url)
    await btn(fallback, 'Modelo 3D').click()
    await visible(retry(fallback))
    await visible(plan(fallback))
    await screenshot(fallback, '11-respaldo-plano-2d')
    await fallback.evaluate(() => { window.__patioBlockWebGL = false })
    await retry(fallback).click()
    await visible(canvas(fallback))
    await retry(fallback).waitFor({ state: 'hidden' })
    const lost = await canvas(fallback).evaluate(element => {
      const lose = element.getContext('webgl2')?.getExtension('WEBGL_lose_context')
      if (!lose) return false
      lose.loseContext()
      return true
    })
    assert(lost, 'El navegador de prueba no expuso WEBGL_lose_context')
    await visible(retry(fallback))
    await visible(plan(fallback))
    await visible(fallback.getByText(/perdió el contexto WebGL/))
    await retry(fallback).click()
    await visible(canvas(fallback))
    await retry(fallback).waitFor({ state: 'hidden' })
    console.log('OK WebGL 2 bloqueado, pérdida de contexto y reintentos desde plano 2D')

    assert.equal([...requests].some(item => /\/referencias\/|archivo_no_usar_como_modelo/i.test(item)), false)
    assert.deepEqual(errors, [], 'Errores inesperados en consola o red')
    console.log('OK sin errores de JavaScript/red y sin peticiones a referencias privadas')
  } finally {
    await browser.close()
  }
}
run().catch(error => {
  console.error(error)
  process.exitCode = 1
})
