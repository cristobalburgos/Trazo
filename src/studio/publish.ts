// Publicar proyectos en el repositorio git (carpeta public/proyectos) para que GitHub Pages los sirva a cualquiera.
// Sin backend: el navegador escribe con la API de GitHub usando un token personal guardado solo en este navegador.
import { asset } from '../asset'
import { pack, unpack } from './files'
import { withoutUnderlay } from './underlay'
import { type Project, decode } from './model'

export type Entry = {
  slug: string
  name: string
  updated: number
  published: number
  pieces: number
  bytes: number
}
export type Account = { token: string; login: string }

export const repo = (import.meta.env.VITE_TRAZO_REPO as string | undefined) || 'cristobalburgos/Trazo'
const branch = 'main'
const folder = 'public/proyectos'
const accountKey = 'trazo-github'
const linksKey = 'trazo-publicados'
const limit = 50 * 1024 * 1024
const decoder = new TextDecoder()

export function slugify(name: string) {
  const s = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '')
  return s && s !== 'index' ? s : 'proyecto'
}
export const validSlug = (s: string) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) && s.length <= 60 && s !== 'index'

export function link(slug: string) {
  return new URL(import.meta.env.BASE_URL + '?p=' + slug, location.origin).href
}

function parseIndex(raw: unknown): Entry[] {
  const list = (raw as { projects?: unknown })?.projects
  if (!Array.isArray(list)) return []
  return list.filter(
    (e): e is Entry =>
      !!e && typeof e.slug === 'string' && validSlug(e.slug) && typeof e.name === 'string' && e.name.length > 0,
  )
}

// Lectura pública: lo que ya desplegó GitHub Pages (o public/ en desarrollo).
export async function published(): Promise<Entry[]> {
  const r = await fetch(asset('/proyectos/index.json'), { cache: 'no-cache' })
  if (!r.ok) return []
  try {
    return parseIndex(await r.json())
  } catch {
    return []
  }
}
export async function fetchPublished(slug: string): Promise<Project> {
  if (!validSlug(slug)) throw Error('Enlace de proyecto no válido.')
  const r = await fetch(asset('/proyectos/' + slug + '.json'), { cache: 'no-cache' })
  if (!r.ok) throw Error('No se encontró el proyecto publicado. Si se acaba de publicar, espera unos minutos.')
  const raw = await r.json().catch(() => {
    throw Error('El proyecto publicado está dañado.')
  })
  return unpack(decode(raw), raw.content)
}

// Cuenta de GitHub guardada solo en este navegador.
export function account(): Account | null {
  try {
    const a = JSON.parse(localStorage.getItem(accountKey) || 'null')
    return a && typeof a.token === 'string' && typeof a.login === 'string' ? a : null
  } catch {
    return null
  }
}
export function forget() {
  localStorage.removeItem(accountKey)
}
export function linkedSlug(projectId: string): string | undefined {
  try {
    const s = JSON.parse(localStorage.getItem(linksKey) || '{}')[projectId]
    return typeof s === 'string' && validSlug(s) ? s : undefined
  } catch {
    return undefined
  }
}
export function remember(projectId: string, slug: string) {
  try {
    const all = JSON.parse(localStorage.getItem(linksKey) || '{}')
    localStorage.setItem(linksKey, JSON.stringify({ ...all, [projectId]: slug }))
  } catch {}
}

class GitHubError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}
async function gh<T = any>(token: string, path: string, method = 'GET', body?: unknown): Promise<T> {
  let r: Response
  try {
    r = await fetch('https://api.github.com' + path, {
      method,
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: 'Bearer ' + token,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new GitHubError(0, 'Sin conexión con GitHub. Revisa tu internet.')
  }
  if (!r.ok) {
    const detail = await r.json().catch(() => ({}))
    const text =
      r.status === 401
        ? 'GitHub rechazó el token: puede haber vencido. Conecta uno nuevo.'
        : r.status === 403 || r.status === 404
          ? 'El token no tiene permiso de escritura en ' + repo + '. Revisa “Contents: Read and write”.'
          : 'GitHub respondió ' + r.status + (detail.message ? ': ' + detail.message : '.')
    throw new GitHubError(r.status, text)
  }
  return r.status === 204 ? (undefined as T) : r.json()
}

export async function connect(token: string): Promise<Account> {
  token = token.trim()
  if (!token) throw Error('Pega el token de GitHub.')
  const [user, info] = await Promise.all([
    gh<{ login: string }>(token, '/user'),
    gh<{ permissions?: { push?: boolean } }>(token, '/repos/' + repo),
  ])
  if (info.permissions && !info.permissions.push)
    throw Error('El token no puede escribir en ' + repo + '. Dale “Contents: Read and write”.')
  const a = { token, login: user.login }
  localStorage.setItem(accountKey, JSON.stringify(a))
  return a
}

function fromBase64(s: string) {
  return decoder.decode(Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0)))
}
async function readIndex(token: string, ref: string): Promise<Entry[]> {
  try {
    const file = await gh<{ content: string }>(
      token,
      `/repos/${repo}/contents/${folder}/index.json?ref=${ref}`,
    )
    return parseIndex(JSON.parse(fromBase64(file.content)))
  } catch (e) {
    if (e instanceof GitHubError && e.status === 404) return []
    throw e
  }
}
type Write = { path: string; content: string | null }
// Un solo commit en main con el proyecto y el índice; reintenta si main avanzó mientras tanto.
async function commit(token: string, message: string, edit: (index: Entry[]) => { index: Entry[]; files: Write[] }) {
  for (let attempt = 0; ; attempt++) {
    const ref = await gh(token, `/repos/${repo}/git/ref/heads/${branch}`)
    const head: string = ref.object.sha
    const base = await gh(token, `/repos/${repo}/git/commits/${head}`)
    const { index, files } = edit(await readIndex(token, head))
    const tree = []
    for (const f of files) {
      if (f.content === null) tree.push({ path: f.path, mode: '100644', type: 'blob', sha: null })
      else {
        const blob = await gh(token, `/repos/${repo}/git/blobs`, 'POST', { content: f.content, encoding: 'utf-8' })
        tree.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha })
      }
    }
    tree.push({
      path: folder + '/index.json',
      mode: '100644',
      type: 'blob',
      content: JSON.stringify({ version: 1, projects: index }, null, 2) + '\n',
    })
    const t = await gh(token, `/repos/${repo}/git/trees`, 'POST', { base_tree: base.tree.sha, tree })
    const c = await gh(token, `/repos/${repo}/git/commits`, 'POST', { message, tree: t.sha, parents: [head] })
    try {
      await gh(token, `/repos/${repo}/git/refs/heads/${branch}`, 'PATCH', { sha: c.sha, force: false })
      return
    } catch (e) {
      if (!(e instanceof GitHubError && e.status === 422) || attempt >= 2) throw e
    }
  }
}

export async function publish(p: Project, slug: string, a: Account): Promise<Entry> {
  if (!validSlug(slug)) throw Error('Usa solo letras, números y guiones en el nombre del enlace.')
  // El plano de referencia (puede ser un plano privado) nunca se publica.
  const text = JSON.stringify(await pack(withoutUnderlay(p)))
  if (text.length > limit) throw Error('El proyecto supera 50 MB y no se puede publicar.')
  const entry: Entry = {
    slug,
    name: p.name.slice(0, 100),
    updated: p.updated,
    published: Date.now(),
    pieces: p.pieces.length,
    bytes: text.length,
  }
  await commit(a.token, 'Publicar proyecto: ' + entry.name, (index) => ({
    index: [entry, ...index.filter((e) => e.slug !== slug)],
    files: [{ path: `${folder}/${slug}.json`, content: text }],
  }))
  return entry
}

export async function withdraw(slug: string, a: Account) {
  if (!validSlug(slug)) throw Error('Enlace no válido.')
  await commit(a.token, 'Retirar proyecto publicado: ' + slug, (index) => {
    const gone = !index.some((e) => e.slug === slug)
    return {
      index: index.filter((e) => e.slug !== slug),
      files: gone ? [] : [{ path: `${folder}/${slug}.json`, content: null }],
    }
  })
}
