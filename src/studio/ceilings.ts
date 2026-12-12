import { z } from 'zod'
import { sampleFinish } from './finishes'

// Techos y cielos (pérgolas, terrazas cubiertas) y celosías o paneles acanalados.
// La pieza usa la huella de siempre: ancho (X local) × fondo (Z local). En el techo, sill es la
// altura de la cara inferior del cielo y height el canto total de la estructura.
export const ceilingStyles = {
  tablillas: 'Cielo deck en tablillas',
  liso: 'Panel continuo',
  reticula: 'Retícula de pérgola con lamas',
} as const
export const ceilingSpec = z.object({
  style: z.enum(['tablillas', 'liso', 'reticula']),
  // Ancho de cada tablilla y junta entre ellas, en metros.
  board: z.number().min(0.04).max(0.6),
  gap: z.number().min(0).max(0.05),
  // true: tablillas a lo largo del fondo (Z local) en lugar del ancho.
  cross: z.boolean(),
  // Lado del módulo de la retícula de pérgola.
  module: z.number().min(0.4).max(4),
  frame: z.boolean(),
  lights: z.number().int().min(0).max(24),
  lit: z.boolean(),
  kelvin: z.number().min(2200).max(6500),
})
export type CeilingSpec = z.infer<typeof ceilingSpec>
export const screenSpec = z.object({
  // Ancho visto de cada listón y separación entre listones.
  slat: z.number().min(0.015).max(0.4),
  gap: z.number().min(0).max(0.4),
  // Con fondo: panel acanalado sobre una base continua. Sin fondo: celosía calada.
  backing: z.boolean(),
})
export type ScreenSpec = z.infer<typeof screenSpec>

export const ceilingDefaults: CeilingSpec = {
  style: 'tablillas',
  board: 0.15,
  gap: 0.008,
  cross: false,
  module: 1,
  frame: true,
  lights: 4,
  lit: true,
  kelvin: 3000,
}
export const screenDefaults: ScreenSpec = { slat: 0.05, gap: 0.06, backing: false }
export const panelDefaults: ScreenSpec = { slat: 0.03, gap: 0.012, backing: true }
export const ceilingFinish = () => sampleFinish('pvc-caoba', '#ffffff', 0.5, 0, 2.4)
export const panelFinish = () => sampleFinish('pvc-roble', '#ffffff', 0.55, 0, 1.6)
export const ceilingOf = (a: { ceiling?: CeilingSpec }) => ({ ...ceilingDefaults, ...a.ceiling })
export const screenOf = (a: { screen?: ScreenSpec }) => ({ ...screenDefaults, ...a.screen })

// Una luz cada 3 m² aprox., hasta 12, repartidas en una cuadrícula proporcional a la huella.
export const suggestedLights = (w: number, d: number) => Math.max(1, Math.min(12, Math.round((w * d) / 3)))
export function lightSpots(w: number, d: number, n: number): [number, number][] {
  if (n <= 0) return []
  const cols = Math.max(1, Math.min(n, Math.round(Math.sqrt((n * w) / d)))),
    rows = Math.ceil(n / cols)
  const out: [number, number][] = []
  for (let r = 0; r < rows; r++) {
    const inRow = r === rows - 1 ? n - cols * (rows - 1) : cols
    for (let c = 0; c < inRow; c++) out.push([((c + 0.5) / inRow - 0.5) * w, ((r + 0.5) / rows - 0.5) * d])
  }
  return out
}
// Retícula de pérgola: módulos alternos de panel de madera y de lamas, como un damero.
export function pergolaCells(w: number, d: number, module: number) {
  const nx = Math.max(1, Math.round(w / module)),
    nz = Math.max(1, Math.round(d / module))
  const cw = w / nx,
    cd = d / nz
  const cells: { x: number; z: number; wood: boolean }[] = []
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++)
      cells.push({ x: -w / 2 + (i + 0.5) * cw, z: -d / 2 + (j + 0.5) * cd, wood: (i + j) % 2 === 0 })
  return { nx, nz, cw, cd, cells }
}
// Posición local [x, z] (Z de Three) de cada luz empotrada. En la pérgola van en los paneles de madera.
export function ceilingSpots(a: { width: number; depth: number; ceiling?: CeilingSpec }): [number, number][] {
  const c = ceilingOf(a)
  if (c.style !== 'reticula') return lightSpots(a.width, a.depth, c.lights)
  return pergolaCells(a.width, a.depth, c.module)
    .cells.filter((cell) => cell.wood)
    .slice(0, c.lights)
    .map((cell): [number, number] => [cell.x, cell.z])
}
// Tablillas a lo largo de la luz: cuántas caben y su paso real para cubrir el tramo sin huecos.
export function boards(span: number, board: number, gap: number) {
  const pitch = board + gap
  let n = Math.max(1, Math.round(span / pitch))
  // Más de 320 mallas por techo no aporta detalle visible y pesa en móvil.
  n = Math.min(n, 320)
  const step = span / n
  return { n, step, width: Math.max(0.005, step - gap) }
}
