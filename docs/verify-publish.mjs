import { chromium } from 'playwright'
import assert from 'node:assert/strict'
// Publicar en git: conectar token, publicar (API de GitHub simulada), abrir en solo lectura, editar una copia y retirar.
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const url = process.env.BASE_URL || 'http://127.0.0.1:4213/'
const ctx = await b.newContext({ viewport: { width: 1360, height: 820 } })
const p = await ctx.newPage()
p.setDefaultTimeout(25000)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error' && !/40[14]/.test(m.text())) errors.push(m.text())
})
// Repositorio simulado en memoria.
const files = new Map([['public/proyectos/index.json', '{"version":1,"projects":[]}']])
const blobs = new Map()
const commits = []
let head = 'c0'
const json = (route, body, status = 200) =>
  route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) })
await ctx.route('https://api.github.com/**', async (route) => {
  const req = route.request()
  if (req.method() === 'OPTIONS')
    return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } })
  const path = new URL(req.url()).pathname
  if (process.env.DEBUG) console.log(req.method(), path)
  const auth = req.headers().authorization
  if (auth !== 'Bearer github_pat_prueba') return json(route, { message: 'Bad credentials' }, 401)
  const body = req.postData() ? JSON.parse(req.postData()) : null
  if (path === '/user') return json(route, { login: 'probador' })
  if (path === '/repos/cristobalburgos/Trazo') return json(route, { permissions: { push: true } })
  if (path.endsWith('/git/ref/heads/main')) return json(route, { object: { sha: head } })
  if (path.includes('/git/commits/')) return json(route, { tree: { sha: 't-' + head } })
  if (path.includes('/contents/public/proyectos/index.json')) {
    const text = files.get('public/proyectos/index.json')
    return text ? json(route, { content: Buffer.from(text).toString('base64') }) : json(route, {}, 404)
  }
  if (path.endsWith('/git/blobs')) {
    const sha = 'b' + blobs.size
    blobs.set(sha, body.content)
    return json(route, { sha })
  }
  if (path.endsWith('/git/trees')) return json(route, { sha: 'tree-' + commits.length, tree: body.tree })
  if (path.endsWith('/git/commits')) {
    commits.push(body)
    return json(route, { sha: 'c' + commits.length })
  }
  if (path.endsWith('/git/refs/heads/main') && req.method() === 'PATCH') {
    head = body.sha
    return json(route, { object: { sha: head } })
  }
  return json(route, { message: 'no simulado ' + path }, 500)
})
// Árbol: aplica cada commit sobre files (la simulación guarda el árbol del último POST /git/trees).
const pendingTrees = []
p.on('request', (r) => {
  if (r.url().endsWith('/git/trees') && r.method() === 'POST') pendingTrees.push(JSON.parse(r.postData()).tree)
})
function applyTrees() {
  for (const tree of pendingTrees.splice(0)) {
    for (const e of tree) {
      if (e.sha === null) files.delete(e.path)
      else files.set(e.path, e.content ?? blobs.get(e.sha))
    }
  }
}
// Lo que GitHub Pages serviría tras desplegar.
await ctx.route((u) => u.origin === new URL(url).origin && /\/proyectos\/[^/]+\.json$/.test(u.pathname), (route) => {
  applyTrees()
  const name = new URL(route.request().url()).pathname.split('/').pop()
  const text = files.get('public/proyectos/' + name)
  return text ? route.fulfill({ status: 200, contentType: 'application/json', body: text }) : route.fulfill({ status: 404, body: '' })
})
const click = (s) => p.getByRole('button', { name: s, exact: true }).first().click()
const shot = (s) => p.screenshot({ path: '/tmp/' + s + '.png' })
const countStored = () =>
  p.evaluate(
    () =>
      new Promise((resolve) => {
        const open = indexedDB.open('trazo-local')
        open.onsuccess = () => {
          const req = open.result.transaction('projects').objectStore('projects').count()
          req.onsuccess = () => resolve(req.result)
        }
      }),
  )
try {
  await p.goto(url)
  await p.waitForSelector('.saved:has-text("Guardado")')
  await click('Publicar')
  await p.getByText('Conectar GitHub').waitFor()
  await shot('publicar-conectar')
  await p.getByLabel('Token de GitHub').fill('github_pat_malo')
  await click('Conectar')
  await p.getByRole('alert').filter({ hasText: 'rechazó el token' }).waitFor()
  await p.getByLabel('Token de GitHub').fill('github_pat_prueba')
  await click('Conectar')
  await p.getByText('Conectado como probador').waitFor()
  assert.equal(await p.getByLabel('Nombre del enlace').inputValue(), 'patio-residencial')
  await shot('publicar-formulario')
  await p.locator('.modal form button.primary').click()
  await p.getByText('Publicado.', { exact: false }).waitFor({ timeout: 8000 }).catch(async (e) => {
    console.log('alerta:', await p.getByRole('alert').allTextContents())
    throw e
  })
  await shot('publicar-listo')
  applyTrees()
  assert.equal(commits.length, 1)
  assert.match(commits[0].message, /^Publicar proyecto: /)
  const doc = JSON.parse(files.get('public/proyectos/patio-residencial.json'))
  assert.ok(doc.pieces.length > 0 && doc.content)
  const index = JSON.parse(files.get('public/proyectos/index.json'))
  assert.equal(index.projects[0].slug, 'patio-residencial')
  assert.equal(await p.locator('input[aria-label="Enlace público"]').inputValue(), new URL('?p=patio-residencial', url).href)
  console.log('publicar OK')
  const before = await countStored()
  // Visitante: abre el enlace en solo lectura.
  await p.goto(url + '?p=patio-residencial')
  await p.locator('.float.readonly').waitFor()
  await p.waitForSelector('.saved:has-text("Solo lectura")')
  await p.waitForSelector('.three canvas')
  await p.waitForTimeout(800)
  await shot('publicado-solo-lectura')
  await p.keyboard.press('Control+s')
  await p.getByRole('status').filter({ hasText: 'solo lectura' }).first().waitFor()
  assert.equal(await countStored(), before)
  console.log('solo lectura OK')
  await click('Editar una copia')
  await p.waitForSelector('.float.readonly', { state: 'detached' })
  await p.waitForSelector('.saved:has-text("Guardado")')
  assert.equal(await countStored(), before + 1)
  assert.ok(!p.url().includes('?p='))
  console.log('editar copia OK')
  // La copia recuerda el enlace: volver a publicar actualiza el mismo.
  await click('Publicar')
  assert.equal(await p.getByLabel('Nombre del enlace').inputValue(), 'patio-residencial')
  await p.getByText('Reemplazará la versión publicada', { exact: false }).waitFor()
  await click('Cerrar')
  // Mis proyectos lista los publicados.
  await click('Abrir proyecto')
  await p.getByText('Publicados en el sitio').waitFor()
  await p.getByTitle('Ver Patio residencial').waitFor()
  await shot('mis-proyectos-publicados')
  await click('Cerrar')
  // Retirar.
  await click('Publicar')
  await click('Retirar Patio residencial')
  await click('Retirar')
  await p.getByText('Aún no hay proyectos publicados.').waitFor()
  applyTrees()
  assert.equal(commits.length, 2)
  assert.ok(!files.has('public/proyectos/patio-residencial.json'))
  assert.equal(JSON.parse(files.get('public/proyectos/index.json')).projects.length, 0)
  console.log('retirar OK')
  // Enlace roto: aviso y sigue el proyecto local.
  await p.goto(url + '?p=no-existe')
  await p.getByRole('status').filter({ hasText: 'No se encontró' }).waitFor()
  assert.equal(await p.locator('.float.readonly').count(), 0)
  console.log('enlace roto OK')
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
