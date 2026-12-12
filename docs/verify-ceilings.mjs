import { chromium } from 'playwright'
import assert from 'node:assert/strict'
// Techos y cielos: comandos, herramienta de la biblioteca, inspector, persistencia y vistas 3D.
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const url = process.env.BASE_URL || 'http://127.0.0.1:4213/'
const p = await b.newPage({ viewport: { width: 1360, height: 820 }, deviceScaleFactor: Number(process.env.DPR || 1) })
p.setDefaultTimeout(30000)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const out = process.env.OUT || '/tmp'
const click = (s) => p.getByRole('button', { name: s, exact: true }).first().click()
const ready = () => p.waitForSelector('.saved:has-text("Guardado")')
const shot = (s) => p.screenshot({ path: out + '/' + s + '.png' })
const stored = () =>
  p.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open('trazo-local')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const req = open.result.transaction('projects').objectStore('projects').getAll()
          req.onsuccess = () => resolve(req.result.sort((a, c) => c.updated - a.updated)[0])
          req.onerror = () => reject(req.error)
        }
      }),
  )
const terrace = [
  { op: 'addWall', from: [-0.5, 4.3], to: [11.5, 4.3], height: 3 },
  { op: 'addCeiling', from: [0, 0], to: [6, 4.2], height: 2.7, finish: 'pvc-caoba', lights: 6, ref: 'deck' },
  { op: 'addSlats', from: [4.3, 0.25], to: [5.7, 0.25], height: 2.7 },
  { op: 'addSlats', from: [0.8, 4.2], to: [3.2, 4.2], height: 2.7, backing: true },
  { op: 'addCeiling', from: [7, 0], to: [11, 4.2], height: 2.7, style: 'reticula', finish: 'pvc-roble', lights: 4 },
]
try {
  await p.goto(url)
  await ready()
  await click('Nuevo proyecto')
  await p.getByText('En blanco', { exact: false }).first().click()
  await click('Comandos')
  await p.getByLabel('Comandos JSON', { exact: true }).fill(JSON.stringify(terrace))
  await click('Previsualizar')
  await p.getByText('Se añaden · 5').waitFor()
  await click('Aplicar')
  await ready()
  let doc = await stored()
  assert.equal(doc.pieces.filter((a) => a.kind === 'ceiling').length, 2)
  assert.equal(doc.pieces.filter((a) => a.kind === 'slats').length, 2)
  console.log('comandos OK')

  // Herramienta de la biblioteca e inserción por medidas.
  await click('Construir')
  await p.getByTitle('Techo o cielo', { exact: true }).click()
  await p.getByLabel('Origen X', { exact: true }).fill('0')
  await p.getByLabel('Origen Z', { exact: true }).fill('6')
  await p.getByLabel('Largo', { exact: true }).fill('3')
  await p.getByLabel('Fondo', { exact: true }).press('Tab')
  await click('Insertar por medidas')
  await ready()
  doc = await stored()
  const added = doc.pieces.filter((a) => a.kind === 'ceiling').at(-1)
  assert.equal(added.width, 3)
  assert.equal(added.ceiling.style, 'tablillas')
  console.log('herramienta OK')

  // Inspector: cambiar el tipo de cielo de la pieza seleccionada.
  await p.getByLabel('Tipo de cielo').selectOption('liso')
  await ready()
  await p.getByLabel('Luces empotradas').fill('2')
  await p.getByLabel('Luces empotradas').press('Enter')
  await ready()
  doc = await stored()
  const edited = doc.pieces.find((a) => a.id === added.id)
  assert.equal(edited.ceiling.style, 'liso')
  assert.equal(edited.ceiling.lights, 2)
  console.log('inspector OK')
  // Piso de la terraza para las vistas.
  await p.getByTitle('Piso', { exact: true }).click()
  await p.getByLabel('Origen X', { exact: true }).fill('-1')
  await p.getByLabel('Origen Z', { exact: true }).fill('-2')
  await p.getByLabel('Largo', { exact: true }).fill('13')
  await p.getByLabel('Fondo', { exact: true }).fill('6.3')
  await p.getByLabel('Fondo', { exact: true }).press('Tab')
  await click('Insertar por medidas')
  await ready()
  await p.keyboard.press('Escape')
  await click('2D')
  await p.waitForTimeout(3500)
  await p.waitForTimeout(500)
  await shot('techos-plano')

  // Cámaras bajo el cielo, guardadas en el documento y recargadas.
  await p.evaluate(
    (shots) =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open('trazo-local')
        open.onsuccess = () => {
          const store = open.result.transaction('projects', 'readwrite').objectStore('projects')
          const req = store.getAll()
          req.onsuccess = () => {
            const d = req.result.sort((a, c) => c.updated - a.updated)[0]
            d.shots = shots
            d.updated = Date.now()
            const put = store.put(d, d.id)
            put.onsuccess = resolve
            put.onerror = () => reject(put.error)
          }
        }
      }),
    [
      { id: 'deck', name: 'Bajo el deck', x: 3.4, y: 1.25, z: -2.6, tx: 2.6, ty: 2.55, tz: 2.6, fov: 62, zoom: 1 },
      { id: 'pergola', name: 'Bajo la pérgola', x: 9.3, y: 1.3, z: -2.4, tx: 8.8, ty: 2.6, tz: 2.4, fov: 62, zoom: 1 },
      { id: 'conjunto', name: 'Conjunto', x: 5.5, y: 4.8, z: -8.5, tx: 5.5, ty: 1.4, tz: 2, fov: 50, zoom: 1 },
    ],
  )
  await p.evaluate(() => localStorage.removeItem('trazo-pending'))
  await p.reload()
  await ready()
  await click('3D')
  for (const [cam, name] of [
    ['conjunto', 'techos-conjunto'],
    ['deck', 'techos-deck-dia'],
    ['pergola', 'techos-pergola-dia'],
  ]) {
    await p.getByLabel('Cámara').selectOption(cam)
    await p.waitForSelector('.three canvas')
    await p.waitForTimeout(1800)
    await shot(name)
  }
  await click('Ver de noche')
  await ready()
  for (const [cam, name] of [
    ['deck', 'techos-deck-noche'],
    ['pergola', 'techos-pergola-noche'],
  ]) {
    await p.getByLabel('Cámara').selectOption(cam)
    await p.waitForTimeout(1800)
    await shot(name)
  }
  assert.deepEqual(errors, [])
  console.log('vistas OK, sin errores de consola')
} catch (e) {
  await shot('techos-fallo')
  console.error(errors)
  throw e
} finally {
  await b.close()
}
