import { createStore, get, set } from 'idb-keyval'
import type { Media } from './finishes'
import type { Project } from './model'
const db = () => createStore('trazo-recursos', 'files')
export async function bytesOf(id: string): Promise<ArrayBuffer> {
  const b = await get(id, db())
  if (!(b instanceof ArrayBuffer)) throw Error('Recurso local no disponible. Vuelve a importar el proyecto.')
  return b
}
async function fingerprint(data: ArrayBuffer) {
  const hash = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, '0')).join('')
}
export async function cache(data: ArrayBuffer, meta: Media) {
  const key = await fingerprint(data)
  await set(key, data, db())
  return { key, meta }
}
export function asData(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(Error('No se pudo leer el archivo.'))
    reader.readAsDataURL(blob)
  })
}
export async function pack(p: Project) {
  const content: Record<string, string> = {}
  for (const key of Object.keys(p.resources)) {
    const bytes = await bytesOf(key)
    content[key] = await asData(new Blob([bytes], { type: 'application/octet-stream' }))
  }
  return { ...p, content }
}
export async function unpack(p: Project, content: unknown) {
  for (const [key, r] of Object.entries(p.resources)) {
    const raw = (content as Record<string, string> | undefined)?.[key]
    if (typeof raw !== 'string' || !raw.startsWith('data:application/octet-stream;base64,'))
      throw Error('El archivo no contiene todos sus recursos.')
    const str = atob(raw.split(',')[1])
    const data = Uint8Array.from(str, (c) => c.charCodeAt(0)).buffer
    if (data.byteLength !== r.bytes || (await fingerprint(data)) !== key) throw Error('Recurso dañado.')
    if (r.type === 'model') checkModel(data)
    else {
      const bitmap = await createImageBitmap(new Blob([data]))
      bitmap.close()
    }
    await set(key, data, db())
  }
  return p
}
const decoder = new TextDecoder()
export function checkModel(data: ArrayBuffer) {
  if (data.byteLength < 12 || data.byteLength > 16 * 1024 * 1024) throw Error('Archivo vacío o superior a 16 MB.')
  const view = new DataView(data)
  const binary = view.getUint32(0, true) === 0x46546c67
  if (
    binary &&
    (data.byteLength < 20 || view.getUint32(4, true) !== 2 || view.getUint32(8, true) !== data.byteLength)
  )
    throw Error('GLB inválido. Usa glTF 2.0.')
  const doc = JSON.parse(decoder.decode(binary ? data.slice(20, 20 + view.getUint32(12, true)) : data))
  if (doc?.asset?.version !== '2.0' || !doc.meshes?.length)
    throw Error('Se requiere un modelo glTF 2.0 con geometría.')
  if (
    doc.skins?.length ||
    doc.extensionsRequired?.some((s: string) =>
      ['KHR_draco_mesh_compression', 'EXT_meshopt_compression', 'KHR_texture_basisu'].includes(s),
    )
  )
    throw Error('Convierte el modelo a glTF estático sin compresión Draco, Meshopt o KTX2.')
  if (
    doc.nodes?.length > 5000 ||
    doc.images?.length > 64 ||
    doc.accessors?.some((a: { count: number }) => a.count > 3000000)
  )
    throw Error('Simplifica la geometría y las imágenes antes de importar.')
  for (const file of [...(doc.buffers || []), ...(doc.images || [])]) {
    if (
      file.uri &&
      !/^data:(application\/(octet-stream|gltf-buffer)|image\/(png|jpeg|webp));base64,/i.test(file.uri)
    )
      throw Error('Selecciona el GLTF junto con sus archivos BIN e imágenes locales o usa GLB integrado.')
  }
}
export async function prepare(files: File[]) {
  const roots = files.filter((f) => /\.(gltf|glb)$/i.test(f.name))
  if (roots.length !== 1 || files.reduce((n, f) => n + f.size, 0) > 16 * 1024 * 1024)
    throw Error('Elige un modelo y sus recursos, hasta 16 MB en total.')
  const root = roots[0]
  let data = await root.arrayBuffer()
  if (/\.gltf$/i.test(root.name)) {
    const doc = JSON.parse(decoder.decode(data))
    for (const link of [...(doc.buffers || []), ...(doc.images || [])]) {
      if (!link.uri || link.uri.startsWith('data:')) continue
      const name = decodeURIComponent(link.uri.split('/').pop())
      const file = files.find((f) => f.name === name)
      if (!file) throw Error('Falta ' + name + '. Selecciónalo junto al archivo GLTF.')
      link.uri = await asData(
        new Blob([file], { type: file.type.startsWith('image/') ? file.type : 'application/octet-stream' }),
      )
    }
    data = new TextEncoder().encode(JSON.stringify(doc)).buffer
  }
  checkModel(data)
  return { data, name: root.name.replace(/\.[^.]+$/, '').slice(0, 80) }
}
export async function texture(file: File) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 8 * 1024 * 1024)
    throw Error('Usa JPG, PNG o WebP hasta 8 MB.')
  const bitmap = await createImageBitmap(file),
    ratio = Math.min(1, 1536 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  const draw = (r: number) => {
    canvas.width = Math.max(1, Math.round(bitmap.width * r))
    canvas.height = Math.max(1, Math.round(bitmap.height * r))
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  }
  draw(ratio)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.92))
  if (!blob) throw Error('No se pudo guardar la imagen.')
  draw(ratio * 0.07)
  const thumb = canvas.toDataURL('image/webp', 0.84)
  bitmap.close()
  return cache(await blob.arrayBuffer(), {
    name: file.name.slice(0, 48),
    bytes: blob.size,
    type: 'image',
    width: 1,
    depth: 1,
    height: 1,
    slots: [],
    thumb,
  })
}
