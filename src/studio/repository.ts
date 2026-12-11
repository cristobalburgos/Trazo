import { pack } from './files'
import { createStore, entries, set } from 'idb-keyval'
import { type Project, decode, patioProject } from './model'
const db = createStore('trazo-local', 'projects')
async function restore(data: unknown) {
  const doc = decode(data)
  const raw = data as { patio?: { wallVersion?: number } }
  if (raw.patio && !raw.patio.wallVersion && doc.patio?.wallVersion) {
    // Keep the original document independently of the editable copy and of the undo stack.
    const backup = createStore('trazo-before-walls', 'projects')
    await set(doc.id, data, backup).catch(() => {})
  }
  return doc
}
export async function list() {
  const found: Project[] = []
  let rejected = 0
  for (const [, data] of await entries(db)) {
    try {
      found.push(await restore(data))
    } catch {
      rejected++
    }
  }
  try {
    const draft = localStorage.getItem('trazo-pending')
    if (draft) {
      const current = await restore(JSON.parse(draft))
      const index = found.findIndex((v) => v.id === current.id)
      if (index === -1 || current.updated >= found[index].updated) {
        if (index !== -1) found.splice(index, 1)
        found.push(current)
        await store(current)
      }
    }
  } catch {
    rejected++
  }
  return { found: found.sort((a, b) => b.updated - a.updated), rejected }
}
export async function store(p: Project) {
  // Bridge page reloads before the IndexedDB transaction commits.
  const text = JSON.stringify(p)
  try {
    localStorage.setItem('trazo-pending', text)
  } catch {}
  await set(p.id, p, db)
  try {
    if (localStorage.getItem('trazo-pending') === text) localStorage.removeItem('trazo-pending')
  } catch {}
}
export function migrate() {
  try {
    const raw = localStorage.getItem('patio-codex.v1')
    if (raw) return patioProject(JSON.parse(raw))
  } catch {}
  return patioProject()
}
export async function download(p: Project) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(await pack(p), null, 2)], { type: 'application/json' }))
  a.download = p.name + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
