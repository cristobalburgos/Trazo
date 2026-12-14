import { useSyncExternalStore } from 'react'
import { type Choice, fromKey, configuredKey, selectionFor } from './catalog'
import type { Piece } from '../model'
type Section = 'favorites' | 'recent'
const storageKey = 'trazo.originals.v1'
const listeners = new Set<() => void>()
const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
function read() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) || '{}')
    const items = (k: Section): Choice[] =>
      Array.isArray(data[k]) ? data[k].flatMap((id: string) => (typeof id === 'string' ? (fromKey(id) ?? []) : [])) : []
    return { favorites: items('favorites'), recent: items('recent') }
  } catch {
    return { favorites: [] as Choice[], recent: [] as Choice[] }
  }
}
let saved = read()
export const useSaved = () => useSyncExternalStore(subscribe, () => saved)
function save(section: Section, v: Choice) {
  const old = saved[section],
    rest = old.filter((item) => item.base.id !== v.base.id)
  const next = section === 'recent' ? [v, ...rest].slice(0, 32) : rest.length === old.length ? [v, ...rest] : rest
  saved = { ...saved, [section]: next }
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ favorites: saved.favorites.map(configuredKey), recent: saved.recent.map(configuredKey) }),
    )
  } catch {
    /* La sesión conserva la lista si el navegador bloquea almacenamiento. */
  }
  listeners.forEach((fn) => fn())
}
export const favorite = (v: Choice) => save('favorites', v)
export function used(a: Piece) {
  const v = selectionFor(a)
  if (v) save('recent', v)
}
