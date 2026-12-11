import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({
  executablePath: process.env.PATIO_CHROMIUM,
  args: ['--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  for (const width of [1280, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 844 }, hasTouch: width === 390 })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('response', response => { if (response.status() >= 400) errors.push(response.url()) })
    const button = name => page.getByRole('button', { name, exact:true })
    await page.goto(process.env.PATIO_TEST_URL || 'http://127.0.0.1:3000/')
    await page.getByRole('heading', { name:'Paredes y maceteros' }).waitFor()
    const photo = page.locator('.tour-photo img')
    for (let i=0;i<6;i++) {
      await photo.evaluate(im => im.decode())
      if (i<2) {
        assert.ok((await photo.getAttribute('src')).includes('-pintado'))
        await button('Actual').click()
        await photo.evaluate(im => im.decode())
        assert.ok(!(await photo.getAttribute('src')).includes('-pintado'))
        await button('Pintado').click()
      }
      await button('Vista siguiente').click()
    }
    assert.ok(await page.getByRole('heading',{name:'Muro del fondo'}).isVisible())
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await button('Ver presupuesto').click()
    await page.getByText('$141,83',{exact:true}).waitFor()
    assert.equal(await page.getByRole('rowheader',{name:/Hormipisos/}).count(),0)
    await button('Proyecto completo').click()
    await page.getByRole('rowheader',{name:/Hormipisos/}).waitFor()
    await button('Modelo 3D').click()
    await page.locator('.patio-viewer-canvas canvas').waitFor()
    await page.waitForLoadState('networkidle')
    await button('Plano 2D').click()
    await page.getByRole('group',{name:/Plano acotado/}).waitFor()
    assert.equal(await page.locator('.plan-item.editable').count(),0)
    await button('Después · Estudio del piso').click()
    assert.ok(await page.locator('.plan-item.editable').count() >= 12)
    await button('Primero · Paredes y maceteros').click()
    await button('Vista 3D').click()
    await page.locator('.patio-viewer-canvas canvas').waitFor()
    await page.waitForLoadState('networkidle')
    if (process.env.PATIO_CAPTURE) await page.screenshot({path:process.env.PATIO_CAPTURE + width + '.jpg'})
    assert.deepEqual(errors,[])
    console.log(width+' px: recorrido, dos simulaciones, presupuesto por etapas, escena 3D y plano comprobados.')
    await page.close()
  }
} finally { await browser.close() }
