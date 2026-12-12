import { z } from 'zod'
import { closestOnSegment, distToSegment } from './vendor/geometry'
import type { Project, V } from './model'
const position = z.number().min(-3000).max(3000)
export const shotSchema = z.object({
  id: z.string().max(80),
  name: z.string().min(1).max(60),
  x: position,
  z: position,
  y: position,
  tx: position,
  tz: position,
  ty: position,
  fov: z.number().min(12).max(115),
  zoom: z.number().min(0.05).max(10),
})
export type Shot = z.infer<typeof shotSchema>
export type Lens = Omit<Shot, 'id' | 'name'>
export const skySchema = z.object({
  exposure: z.number().min(0.15).max(3),
  ambient: z.number().min(0).max(3),
  sun: z.number().min(0).max(4),
  azimuth: z.number().min(-180).max(180),
  altitude: z.number().min(5).max(90),
  kelvin: z.number().min(1800).max(6500),
  lamps: z.number().min(0).max(3),
  hdr: z.boolean(),
  shadows: z.boolean(),
  tone: z.enum(['Filmic', 'AgX', 'Neutral']),
  // Opcionales para que los proyectos guardados antes sigan siendo válidos.
  hdri: z.enum(['foto', 'fisico', 'estudio']).optional(),
  backdrop: z.boolean().optional(),
  eye: z.number().min(0.6).max(2.4),
  fov: z.number().min(30).max(95),
})
export type Sky = z.infer<typeof skySchema>
export const skies: Record<NonNullable<Sky['hdri']>, string> = {
  foto: 'Cielo fotográfico',
  fisico: 'Cielo físico (sigue al sol)',
  estudio: 'Estudio neutro',
}
export const natural: Sky = {
  exposure: 1,
  ambient: 1,
  sun: 1,
  azimuth: -14,
  altitude: 44,
  kelvin: 5500,
  lamps: 1,
  hdr: true,
  shadows: true,
  tone: 'Filmic',
  hdri: 'foto',
  backdrop: true,
  eye: 1.6,
  fov: 68,
}
export type Bridge = {
  read: () => Lens
  photo: (width: number, jpg: boolean, ao: boolean) => Promise<Blob>
  step: (x: number, z: number) => void
}
export function walkable(p: Project, pt: V, eye: number) {
  for (const w of p.pieces) {
    if (w.kind !== 'wall') continue
    const u = (Math.cos(w.rotation) * w.width) / 2,
      v = (-Math.sin(w.rotation) * w.width) / 2
    const start: V = [w.x - u, w.z - v],
      end: V = [w.x + u, w.z + v]
    if (distToSegment(pt, start, end) > w.depth / 2 + 0.15) continue
    const s = closestOnSegment(pt, start, end).t * w.width
    if (
      !p.pieces.some(
        (o) =>
          o.host === w.id &&
          o.kind !== 'window' &&
          (o.sill || 0) < 0.19 &&
          o.height >= eye &&
          Math.abs(o.offset! - s) < o.width / 2 - 0.14,
      )
    )
      return false
  }
  return true
}
