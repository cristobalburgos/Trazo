import { z } from 'zod'
import collection from './collection.json'
import { asset } from '../asset'
export type CatalogItem = {
  name: string
  width: number
  depth: number
  height: number
  category: string
  sub?: string
  tags: string
  source: string
  license: string
  slots: string[]
  styles: string[]
  colors: string[]
  realistic?: boolean
  mount?: 'wall' | 'ceiling'
  // Altura de colocación sobre el piso (lámparas de techo, cuadros, ventiladores).
  elevation?: number
}
export const catalog: Record<string, CatalogItem> = collection as Record<string, CatalogItem>
// Nombre legible de un material del modelo («sofa_03_fringe» → «Flecos»).
const slotWords: Record<string, string> = {
  glass: 'Cristal', legs: 'Patas', feet: 'Patas', pillow: 'Cojín', wood: 'Madera', fabric: 'Tela', metal: 'Metal',
  base: 'Base', leaves: 'Hojas', pot: 'Maceta', artwork: 'Lámina', canvas: 'Lienzo', fringe: 'Flecos',
  drawers: 'Cajones', light: 'Luz', frame: 'Marco', lamps: 'Pantallas', basecolor: 'Estructura', globe: 'Globo',
  chair: 'Silla', table: 'Mesa', seal: 'Sello', cork: 'Corcho', wine: 'Vino', label: 'Etiqueta', brown: 'Marrón',
  black: 'Negro', silk: 'Seda', shot: '', striped: 'Rayas', paisley: 'Cachemir',
}
export function slotLabel(model: string, slot: string) {
  const rest = slot
    .toLowerCase()
    .replace(model.replace(/^wf_/, '').toLowerCase(), '')
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !/^\d+$/.test(w) && !/^[a-z]$/.test(w))
  const words = rest.map((w) => slotWords[w] ?? '').filter(Boolean)
  return words.length ? words.join(' ') : rest.length ? slot : 'Cuerpo'
}
export const fileId = z.string().regex(/^[a-f0-9]{64}$/)
export const media = z.object({
  type: z.enum(['model', 'image']),
  name: z.string().max(100),
  bytes: z.number().int().positive().max(16777216),
  width: z.number().positive(),
  height: z.number().positive(),
  depth: z.number().positive(),
  slots: z.array(z.string().max(100)).max(128),
  thumb: z
    .string()
    .max(90000)
    .regex(/^data:image\/(webp|png);base64,[a-zA-Z0-9+/=]+$/)
    .optional(),
})
export type Media = z.infer<typeof media>
export const finish = z.object({
  key: z.string().max(80),
  color: z.string().regex(/^#[a-f0-9]{6}$/i),
  rough: z.number().min(0).max(1),
  metal: z.number().min(0).max(1),
  scale: z.number().min(0.02).max(50),
  rotation: z.number().min(-360).max(360),
  repeat: z.number().min(0.1).max(50),
})
export type Finish = z.infer<typeof finish>
export const sampleFinish = (key: string, color = '#ffffff', rough = 0.74, metal = 0, scale = 1): Finish => ({
  key,
  color,
  rough,
  metal,
  scale,
  rotation: 0,
  repeat: 1,
})
const surface = (
  key: string,
  name: string,
  category: string,
  color: string,
  path: string | null = null,
  rough = 0.75,
  metal = 0,
  scale = 1,
) => ({ name, category, path, default: sampleFinish(key, path ? '#ffffff' : color, rough, metal, scale), color })
const photo = (key: string, name: string, category: string, color: string, rough = 0.7, scale = 1) =>
  surface(key, name, category, color, asset('/surfaces/' + key + '.webp'), rough, 0, scale)
export const surfaces = [
  surface('paint', 'Blanco lino', 'Pintura', '#f7f6ee'),
  surface('sage', 'Salvia', 'Pintura', '#8b9d8c'),
  surface('blue', 'Azul tinta', 'Pintura', '#334e68'),
  surface('clay', 'Terracota', 'Pintura', '#bf7559'),
  photo('floor-light-oak', 'Roble claro', 'Madera', '#caa782', 0.55, 2),
  photo('floor-walnut', 'Nogal', 'Madera', '#835a40', 0.54, 2),
  photo('pvc-caoba', 'PVC caoba', 'Madera PVC', '#a85d36', 0.5, 2.4),
  photo('pvc-roble', 'PVC roble miel', 'Madera PVC', '#c99560', 0.55, 1.6),
  photo('pvc-nogal', 'PVC nogal', 'Madera PVC', '#6f4a33', 0.5, 2.4),
  photo('floor-porcelain', 'Porcelanato', 'Porcelanato', '#dfd9cc', 0.25, 1.2),
  photo('floor-tile-gray', 'Cerámica gris', 'Cerámica', '#a5a6a6', 0.42, 1.2),
  photo('floor-marble-white', 'Mármol blanco', 'Mármol', '#efeded', 0.2, 1.8),
  photo('concrete', 'Hormigón', 'Hormigón', '#9f9c94'),
  photo('brick', 'Ladrillo', 'Cerámica', '#bb6748'),
  photo('stone', 'Piedra natural', 'Piedra', '#868479'),
  photo('floor-slate', 'Pizarra', 'Piedra', '#747776'),
  surface('plaster', 'Cuarzo', 'Pintura', '#eeeeec', asset('/materiales/estuco-color.webp')),
  surface('crushed', 'Piedra chispa', 'Triturada', '#767a81', asset('/materiales/piedra-color.webp'), 0.9, 0, 0.54),
  surface('gravel', 'Grava', 'Grava', '#aaa496', asset('/materiales/piedra-color.webp'), 0.97, 0, 0.83),
  surface('metal', 'Acero', 'Metal', '#a2acbb', null, 0.32, 0.82),
  surface('plastic', 'Plástico', 'Plástico', '#ddd8ca', null, 0.38),
  surface('glass', 'Vidrio', 'Vidrio', '#abd8e4', null, 0.1),
  surface('grass', 'Césped natural', 'Césped', '#648849'),
  surface('turf', 'Césped sintético', 'Césped', '#5c7837'),
  surface('earth', 'Tierra', 'Tierra', '#76563f'),
  surface('water', 'Agua', 'Agua', '#318eb2', null, 0.13),
  photo('floor-carpet-beige', 'Tejido arena', 'Tela', '#ceb798', 0.93, 0.6),
  photo('floor-carpet-gray', 'Tejido gris', 'Tela', '#84868c', 0.95, 0.6),
]
export const base = (key?: string) => surfaces.find((s) => s.default.key === key)
export const defaultAsset = (files: Record<string, Media>, key: string) =>
  Object.hasOwn(catalog, key) ? catalog[key] : files[key]
export const materialHint = (f?: Finish) =>
  f ? (f.color !== '#ffffff' ? f.color : base(f.key)?.color || '#ede9e2') : undefined
