import type { FixturePreset, FixtureSpec } from './fixtures'

export const playColors = {
  azul: { name: 'Azul', color: '#1267d8' },
  turquesa: { name: 'Turquesa', color: '#00a9b4' },
  amarillo: { name: 'Amarillo', color: '#ffbc12' },
  rojo: { name: 'Rojo', color: '#ec3541' },
  verde: { name: 'Verde', color: '#45a252' },
  arena: { name: 'Beige', color: '#ead6b8' },
  negro: { name: 'Negro', color: '#252d37' },
}
export const playIds = [
  'mini',
  'hoop',
  'pair',
  'shade',
  'spiral',
  'tube',
  'double',
  'junior',
  'nest',
  'triple',
  'garden',
  'pergola',
] as const
export type PlayId = (typeof playIds)[number]
type Row = [PlayId, string, string, number, number, number, keyof typeof playColors, string]
const slides = 'tobogán resbaladera resbaladilla parque infantil juegos niños',
  swing = 'columpio hamaca infantil niños',
  tramp = 'trampolín cama elástica saltarín malla red juegos'
const rows: Row[] = [
  [
    'mini',
    'Columpio y resbaladera',
    'Juegos infantiles',
    1.83,
    1.98,
    1.34,
    'azul',
    slides + ' ' + swing + ' aro básquet patio compacto',
  ],
  ['hoop', 'Trampolín con canasta', 'Trampolines', 3.05, 3.41, 2.67, 'azul', tramp + ' escalera básquet'],
  ['pair', 'Columpio doble', 'Columpios', 2.85, 1.87, 2.16, 'amarillo', swing + ' dos asientos'],
  [
    'shade',
    'Balancín con toldo',
    'Balancines',
    2.13,
    1.41,
    1.84,
    'arena',
    'columpio de jardín terraza sofá exterior cojines',
  ],
  ['spiral', 'Torre con espiral', 'Juegos infantiles', 3.84, 3.38, 3.06, 'amarillo', slides + ' curvo'],
  ['tube', 'Puente y dos túneles', 'Juegos infantiles', 7.2, 4.5, 3.71, 'turquesa', slides + ' tubo puente torres'],
  ['double', 'Torre de doble pista', 'Juegos infantiles', 1.69, 3.85, 2.94, 'azul', slides + ' doble'],
  ['junior', 'Trampolín circular', 'Trampolines', 2.44, 2.44, 2.3, 'turquesa', tramp + ' compacto'],
  ['nest', 'Columpio nido', 'Columpios', 2.32, 1.94, 2.18, 'verde', swing + ' circular cuerda madera'],
  ['triple', 'Columpio triple', 'Columpios', 3.59, 2, 2.24, 'rojo', swing + ' madera tres asientos'],
  [
    'garden',
    'Banca suspendida',
    'Balancines',
    2.36,
    1.69,
    2.15,
    'verde',
    'columpio jardín terraza madera respaldo listones',
  ],
  [
    'pergola',
    'Columpio con pérgola',
    'Balancines',
    2.55,
    1.64,
    2.32,
    'arena',
    'columpio jardín terraza guirnalda banco luces',
  ],
]
export const lounge = (id: PlayId) => ['shade', 'garden', 'pergola'].includes(id)
export function playCatalog(defaults: FixtureSpec): FixturePreset[] {
  return rows.map(([play, name, sub, width, depth, height, accent, tags]) => ({
    name,
    key: 'play_' + play,
    sub,
    width,
    depth,
    height,
    tags:tags+' juegos de patio',
    elevation: 0,
    category: 'Exteriores',
    styles: ['Contemporáneo', 'Moderno'],
    colors: Object.values(playColors).map((c) => c.name),
    spec: {
      ...defaults,
      type: 'armchair',
      play,
      accent,
      front: 'wood-walnut',
      fabric: play === 'pergola' ? 'lino-avena' : 'boucle-crema',
    },
  }))
}
