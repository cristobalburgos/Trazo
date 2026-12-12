import { z } from 'zod'
import { cache } from './files'
import { fileId, type Media } from './finishes'
import type { Project, V } from './model'

// Plano de referencia para calcar: una imagen (o la primera página de un PDF) bajo el plano 2D,
// con su posición, ancho real en metros, giro y opacidad. No sale en 3D, en imágenes ni al publicar.
export const underlaySchema = z.object({
  key: fileId,
  name: z.string().max(100),
  x: z.number().min(-1000).max(1000),
  z: z.number().min(-1000).max(1000),
  width: z.number().min(0.2).max(1000),
  aspect: z.number().min(0.01).max(100),
  rotation: z.number().min(-360).max(360),
  opacity: z.number().min(0.05).max(1),
  locked: z.boolean().optional(),
  hidden: z.boolean().optional(),
})
export type Underlay = z.infer<typeof underlaySchema>

export const underlayHeight = (u: Underlay) => u.width * u.aspect
export function underlayCorners(u: Underlay): V[] {
  const t = (u.rotation * Math.PI) / 180,
    c = Math.cos(t),
    s = Math.sin(t),
    w = u.width / 2,
    h = underlayHeight(u) / 2
  return [
    [-w, -h],
    [w, -h],
    [w, h],
    [-w, h],
  ].map(([x, y]) => [u.x + x * c - y * s, u.z + x * s + y * c] as V)
}

// Escala el plano para que la distancia entre a y b mida `real` metros, sin mover el punto a.
export function calibrate(u: Underlay, a: V, b: V, real: number): Underlay {
  const measured = Math.hypot(b[0] - a[0], b[1] - a[1])
  if (!(measured > 0.001) || !(real > 0)) throw Error('Marca dos puntos distintos y una medida mayor que cero.')
  const k = real / measured
  const width = u.width * k
  if (width < 0.2 || width > 1000) throw Error('La escala resultante no es razonable. Revisa la medida.')
  return { ...u, width, x: a[0] + (u.x - a[0]) * k, z: a[1] + (u.z - a[1]) * k }
}

// Quita el plano de referencia y su imagen (si nada más la usa), por ejemplo antes de publicar.
export function withoutUnderlay(p: Project): Project {
  const u = p.underlay
  if (!u) return p
  const { underlay: _drop, ...rest } = p
  void _drop
  const used = JSON.stringify([p.floors, p.palette, p.pieces]).includes(u.key)
  if (used) return rest
  const { [u.key]: _gone, ...resources } = p.resources
  void _gone
  return { ...rest, resources }
}

const MAX = 3072
async function encode(source: CanvasImageSource, w: number, h: number, name: string) {
  const ratio = Math.min(1, MAX / Math.max(w, h))
  const canvas = document.createElement('canvas')
  const draw = (r: number) => {
    canvas.width = Math.max(1, Math.round(w * r))
    canvas.height = Math.max(1, Math.round(h * r))
    const g = canvas.getContext('2d')!
    // Fondo blanco: los PDF y PNG con transparencia se calcan mejor sobre blanco.
    g.fillStyle = '#ffffff'
    g.fillRect(0, 0, canvas.width, canvas.height)
    g.drawImage(source, 0, 0, canvas.width, canvas.height)
  }
  draw(ratio)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.9))
  if (!blob) throw Error('No se pudo guardar el plano.')
  draw(Math.min(ratio, 160 / Math.max(w, h)))
  const thumb = canvas.toDataURL('image/webp', 0.8)
  const meta: Media = {
    name: name.slice(0, 48),
    bytes: blob.size,
    type: 'image',
    width: 1,
    depth: 1,
    height: 1,
    slots: [],
    thumb,
  }
  return { ...(await cache(await blob.arrayBuffer(), meta)), aspect: h / w }
}

async function pdfPage(file: File) {
  const pdf = await import('pdfjs-dist')
  const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  pdf.GlobalWorkerOptions.workerSrc = worker
  const task = pdf.getDocument({ data: new Uint8Array(await file.arrayBuffer()) })
  const doc = await task.promise
  try {
    const page = await doc.getPage(1)
    const base = page.getViewport({ scale: 1 })
    const view = page.getViewport({ scale: Math.min(6, MAX / Math.max(base.width, base.height)) })
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(view.width)
    canvas.height = Math.round(view.height)
    const g = canvas.getContext('2d')!
    g.fillStyle = '#ffffff'
    g.fillRect(0, 0, canvas.width, canvas.height)
    await page.render({ canvas, canvasContext: g, viewport: view }).promise
    return { canvas, pages: doc.numPages }
  } finally {
    void task.destroy()
  }
}

// Lee una imagen o un PDF y lo guarda como recurso local del proyecto.
export async function readPlan(file: File) {
  const pdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
  if (pdf) {
    if (file.size > 40 * 1024 * 1024) throw Error('Usa un PDF de hasta 40 MB.')
    const { canvas, pages } = await pdfPage(file).catch(() => {
      throw Error('No se pudo leer el PDF.')
    })
    return { ...(await encode(canvas, canvas.width, canvas.height, file.name)), pages }
  }
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 25 * 1024 * 1024)
    throw Error('Usa una imagen JPG, PNG o WebP de hasta 25 MB, o un PDF.')
  const bitmap = await createImageBitmap(file)
  try {
    return { ...(await encode(bitmap, bitmap.width, bitmap.height, file.name)), pages: 1 }
  } finally {
    bitmap.close()
  }
}
