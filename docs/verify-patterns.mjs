// Revestimientos con patrón: filtros por familia en Materiales y aplicación al piso de un recinto.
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
try {
  await p.goto(url)
  await click('Nuevo proyecto')
  await p.locator('.file').filter({ hasText: 'Sala y comedor' }).click()
  await click('Elementos')
  await p.locator('.layer').first().click()
  await click('Materiales')
  const kinds = p.getByRole('group', { name: 'Tipo de material' })
  await kinds.getByRole('button', { name: 'Madera', exact: true }).click()
  assert.equal(await p.getByRole('button', { name: 'Porcelanato crema 60 × 60', exact: true }).count(), 0)
  await click('Roble en espiga')
  let doc = await exported()
  assert.ok(Object.values(doc.floors).some((f) => f.key === 'pattern-herringbone-oak'))
  await click('3D')
  await p.waitForTimeout(1500)
  await p.screenshot({ path: '/tmp/patterns-oak.png' })
  await kinds.getByRole('button', { name: 'Mármol', exact: true }).click()
  await click('Mármol calacatta 60 × 120')
  doc = await exported()
  assert.ok(Object.values(doc.floors).some((f) => f.key === 'pattern-calacatta'))
  await p.waitForTimeout(1200)
  await p.screenshot({ path: '/tmp/patterns-marble.png' })
  await kinds.getByRole('button', { name: 'Todos', exact: true }).click()
  assert.ok((await p.locator('.finishes button').count()) >= 37)
  assert.deepEqual(errors, [])
  console.log('verify-patterns OK')
} finally {
  await b.close()
}
