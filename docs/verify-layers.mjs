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
p.setDefaultTimeout(45000)
const ready = () => p.waitForSelector('.saved:has-text("Guardado")')
try {
  await p.goto(url)
  await ready()
  await click('Exteriores')
  async function add(name) {
    await click(name)
    for (const [field, n] of [
      ['Origen X', 3.7],
      ['Origen Z', 0.2],
      ['Largo', 2.3],
      ['Fondo', 2.6],
    ])
      await fill(field, n)
    await click('Insertar por medidas')
  }
  await add('Grava')
  await add('Césped sintético')
  await click('3D')
  await p.waitForSelector('.three canvas')
  const stack = p.locator('.floor-stack')
  await stack.getByText('Se cruzan').first().waitFor()
  await click('Colocar encima')
  assert.equal(await val('Elevación').inputValue(), '0.04')
  await stack.getByText('Debajo').first().waitFor()
  await stack.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await snap('trazo-stack')
  await stack.getByText('Grava', { exact: true }).click()
  await stack.getByText('Encima').first().waitFor()
  await stack.getByText('Césped sintético', { exact: true }).click()
  await click('Al suelo')
  assert.equal(await val('Elevación').inputValue(), '0')
  await click('Deshacer')
  assert.equal(await val('Elevación').inputValue(), '0.04')
  await ready()
  await p.reload()
  await ready()
  await p.locator('[data-pick] polygon').last().click()
  assert.equal(await val('Elevación').inputValue(), '0.04')
  console.log('Recuperación OK')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.waitForTimeout(350)
  if (!(await stack.isVisible())) await click('Inspector')
  await stack.getByText('Debajo').first().waitFor()
  await snap('trazo-stack-mobile')
  assert.deepEqual(errors, [])
  console.log('Capas y selección en 3D, deshacer, recuperación, plano y móvil OK')
} catch (e) {
  console.log(errors)
  await snap('trazo-stack-error')
  throw e
} finally {
  await b.close()
}
