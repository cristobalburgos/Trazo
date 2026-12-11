import { z } from 'zod'
export const zones = {
  grass: ['Césped natural', 'grass', 0.025],
  turf: ['Césped sintético', 'turf', 0.023],
  gravel: ['Grava', 'gravel', 0.04],
  crushed: ['Piedra chispa', 'crushed', 0.033],
  path: ['Camino', 'floor-slate', 0.05],
  deck: ['Terraza', 'floor-walnut', 0.14],
  garden: ['Jardinera', 'earth', 0.25],
  soil: ['Terreno', 'earth', 0.06],
  pavers: ['Adoquines', 'brick', 0.06],
  tile: ['Losetas', 'floor-tile-gray', 0.04],
  concrete: ['Hormigón', 'concrete', 0.1],
} as const
export const trees = {
  tree: ['Árbol', 1.9, 3.2],
  laurel: ['Laurel', 0.93, 1.9],
  palm: ['Palmera', 1.8, 2.9],
  agave: ['Agave', 0.88, 0.62],
  pot: ['Macetero', 0.51, 0.46],
  shrub: ['Arbusto', 0.93, 0.88],
} as const
export const emitters = {
  bollard: ['Baliza', 0.14, 0.58, 0],
  wall: ['Aplique doble', 0.16, 0.24, 1.32],
  spot: ['Reflector', 0.16, 0.19, 0.04],
  led: ['Tira LED', 1.2, 0.035, 0.12],
  bulb: ['Luz puntual', 0.18, 0.18, 1.8],
} as const
export type Zone = keyof typeof zones
export type GardenTool = `zona:${Zone}` | `flora:${keyof typeof trees}` | `luz:${keyof typeof emitters}`
const coord = z.number().min(-0.500001).max(0.500001)
export const terrain = z.object({
  type: z.enum(Object.keys(zones) as [Zone, ...Zone[]]),
  points: z
    .array(z.tuple([coord, coord]))
    .min(3)
    .max(96),
  grade: z.number().min(-100).max(100),
  rim: z.enum(['none', 'stone', 'wood', 'steel']),
  rise: z.number().min(0.005).max(2),
})
export const botanical = z.object({
  type: z.enum(['tree', 'laurel', 'agave', 'pot', 'shrub', 'palm']),
  potted: z.boolean(),
})
export const fixture = z.object({
  type: z.enum(['bollard', 'wall', 'spot', 'led', 'bulb']),
  kelvin: z.number().min(1800).max(6500),
  power: z.number().min(0).max(5000),
  tilt: z.number().min(-90).max(90),
  on: z.boolean(),
})
const money = z.number().min(0).max(1e7)
export const prices = z.object({
  provider: z.string().trim().min(1).max(64),
  catalog: z.record(z.string().max(64), z.record(z.string().max(170), money)),
  coverage: z.number().min(0.01).max(1000),
  coats: z.number().int().min(1).max(10),
  tileW: z.number().min(0.01).max(5),
  tileD: z.number().min(0.01).max(5),
})
export const defaultPrices: z.infer<typeof prices> = {
  provider: 'Ferrisariato',
  catalog: {},
  coverage: 10,
  coats: 2,
  tileW: 0.6,
  tileD: 0.3,
}
