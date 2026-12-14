import type { FixturePreset, FixtureSpec, FixtureType, Front, Fabric } from './fixtures'

// Stable ids, independent of the sort order and material library. Each family has
// four independent structural decisions. No colour, size or texture in the id.
type Form = 'seat' | 'table' | 'storage' | 'lamp' | 'pot' | 'plant' | 'fan' | 'sleep' | 'station'
export type Series = {
  id: string
  category: string
  name: string
  sub: string
  form: Form
  type: FixtureType
  w: number
  d: number
  h: number
  y: number
  styles: string[]
  tags: string
}
export const series: Series[] = []
type Row = [string, string, string, Form, FixtureType, number, number, number, number?, string?]
function room(category: string, rows: Row[]) {
  for (const [id, name, sub, form, type, w, d, h, y = 0, tags = ''] of rows) {
    const styles =
      category === 'Clásico y vintage'
        ? ['Vintage', 'Clásico']
        : category === 'Básicos'
          ? ['Básico', 'Minimalista']
          : [
              'Moderno',
              ...{
                seat: ['Minimalista cálido', 'Contemporáneo'],
                lamp: ['Lujo', 'Contemporáneo'],
                table: ['Japandi', 'Minimalista'],
                storage: ['Escandinavo', 'Minimalista'],
                station: ['Industrial', 'Contemporáneo'],
                plant: ['Japandi', 'Rústico'],
                pot: ['Japandi', 'Minimalista cálido'],
                sleep: ['Escandinavo', 'Minimalista cálido'],
                fan: ['Industrial', 'Minimalista'],
              }[form],
            ]
    series.push({ category, id, name, sub, form, type, w, d, h, y, styles, tags })
  }
}
room('Sala y comedor', [
  ['brisa', 'Sofá Brisa', 'Sofás', 'seat', 'sofaModular', 2.42, 1, 0.86],
  ['cala', 'Sillón Cala', 'Sillones', 'seat', 'armchair', 0.91, 0.9, 0.84],
  ['rio', 'Mesa Río', 'Mesas de centro', 'table', 'coffeeTable', 1.21, 0.78, 0.38],
  ['siena', 'Aparador Siena', 'Aparadores', 'storage', 'sideboard', 1.92, 0.44, 0.82],
  ['olmo', 'Comedor Olmo', 'Mesas de comedor', 'table', 'diningTable', 2, 0.99, 0.76],
])
room('Decoración', [
  ['onda', 'Jarrón Onda', 'Jarrones', 'pot', 'sideTable', 0.27, 0.27, 0.42, 0, 'florero cerámica'],
  ['luna', 'Centro Luna', 'Cuencos', 'pot', 'sideTable', 0.45, 0.45, 0.18],
  ['arco', 'Consola Arco', 'Consolas', 'table', 'sideTable', 1.12, 0.39, 0.79],
  ['juncos', 'Ramo Juncos', 'Arreglos', 'plant', 'sideTable', 0.5, 0.44, 0.69],
  ['halo', 'Farol Halo', 'Faroles', 'lamp', 'tableLamp', 0.24, 0.24, 0.38],
])
room('Iluminación', [
  ['alba', 'Colgante Alba', 'Colgantes', 'lamp', 'pendant', 0.5, 0.5, 0.94, 1.65],
  ['duna', 'Lámpara Duna', 'Lámparas de mesa', 'lamp', 'tableLamp', 0.36, 0.36, 0.53],
  ['lira', 'Lámpara Lira', 'Lámparas de pie', 'lamp', 'floorLamp', 0.52, 0.52, 1.62],
  ['orbita', 'Trío Órbita', 'Colgantes', 'lamp', 'pendant', 1.22, 0.36, 0.96, 1.64],
  ['faro', 'Aplique Faro', 'Apliques', 'lamp', 'tableLamp', 0.23, 0.24, 0.42, 1.54],
])
room('Cocina', [
  ['bahia', 'Isla Bahía', 'Islas', 'storage', 'island', 2.1, 1.05, 0.92],
  ['miga', 'Despensa Miga', 'Columnas', 'storage', 'closetHinged', 1.55, 0.63, 2.25],
  ['savia', 'Bajo Savia', 'Muebles bajos', 'storage', 'baseCabinet', 1.65, 0.62, 0.91],
  ['sal', 'Taburete Sal', 'Taburetes', 'seat', 'barStool', 0.52, 0.54, 1.03],
  ['trigo', 'Vitrina Trigo', 'Muebles altos', 'storage', 'wallCabinet', 1.7, 0.37, 0.81, 1.41],
])
room('Dormitorio', [
  ['nube', 'Cama Nube', 'Camas', 'sleep', 'bed', 1.98, 2.19, 1.21],
  ['nido', 'Velador Nido', 'Veladores', 'storage', 'nightstand', 0.73, 0.41, 0.56],
  ['lino', 'Closet Lino', 'Closets', 'storage', 'closetHinged', 2.46, 0.61, 2.35],
  ['seda', 'Banco Seda', 'Bancos', 'seat', 'sofaModular', 1.45, 0.63, 0.73],
  ['luz', 'Tocador Luz', 'Tocadores', 'table', 'sideTable', 1.29, 0.52, 0.77],
])
room('Baño', [
  ['poza', 'Lavabo Poza', 'Lavabos', 'pot', 'sideTable', 0.52, 0.39, 0.18, 0.78],
  ['delta', 'Vanitorio Delta', 'Vanitorios', 'storage', 'vanity', 1.55, 0.57, 0.91],
  ['fuente', 'Vanitorio doble Fuente', 'Vanitorios', 'storage', 'vanity', 2.02, 0.6, 0.92],
  ['rioja', 'Columna Rioja', 'Almacenamiento', 'storage', 'shelving', 0.89, 0.38, 1.82],
  ['espejo', 'Botiquín con espejo', 'Espejos', 'storage', 'mirror', 1.25, 0.19, 0.79, 1.06],
])
room('Exteriores', [
  ['terra', 'Sofá Terra', 'Muebles de exterior', 'seat', 'sofaModular', 2.12, 0.94, 0.8],
  ['puna', 'Mesa Puna', 'Mesas de terraza', 'table', 'coffeeTable', 0.97, 0.97, 0.39],
  ['patio', 'Banca Patio', 'Bancos', 'seat', 'sofaModular', 1.74, 0.71, 0.89],
  ['roca', 'Maceta Roca', 'Maceteros', 'pot', 'sideTable', 0.56, 0.56, 0.68],
  ['sol', 'Baliza Sol', 'Faroles', 'lamp', 'floorLamp', 0.27, 0.27, 0.8],
])
room('Plantas', [
  ['palma', 'Palmera', 'Palmeras', 'plant', 'sideTable', 1.17, 1.12, 1.91],
  ['ave', 'Ave del paraíso', 'Plantas de interior', 'plant', 'sideTable', 0.99, 0.98, 1.51],
  ['agave', 'Agave', 'Suculentas', 'plant', 'sideTable', 0.69, 0.69, 0.62],
  ['cinta', 'Cinta', 'Plantas de interior', 'plant', 'sideTable', 0.61, 0.61, 0.55],
  ['ficus', 'Ficus', 'Árboles', 'plant', 'sideTable', 0.98, 0.92, 1.76],
])
room('Ventilación', [
  ['aura', 'Ventilador Aura', 'Ventiladores de techo', 'fan', 'pendant', 1.32, 1.32, 0.4, 2.23],
  ['boreal', 'Ventilador con aro Boreal', 'Ventiladores de techo', 'fan', 'pendant', 1.06, 1.06, 0.34, 2.29],
  ['viento', 'Ventilador Viento', 'Ventiladores de pie', 'fan', 'floorLamp', 0.51, 0.46, 1.31],
  ['giro', 'Ventilador Giro', 'Ventiladores de mesa', 'fan', 'tableLamp', 0.37, 0.28, 0.48],
  ['muro', 'Ventilador de pared', 'Ventiladores de pared', 'fan', 'tableLamp', 0.53, 0.32, 0.59, 1.7],
])
room('Electrónica', [
  ['cine', 'Cine con altavoces', 'Televisores', 'station', 'tv', 2.9, 0.48, 1.89],
  ['son', 'Sistema de audio', 'Audio', 'station', 'tvUnit', 1.69, 0.44, 1.15],
  ['vinilo', 'Estación de vinilos', 'Audio', 'station', 'sideboard', 1.59, 0.49, 0.96],
  ['pixel', 'Escritorio con monitor', 'Computadoras', 'station', 'laptop', 1.93, 0.76, 1.43],
  ['duo', 'Estudio de doble pantalla', 'Computadoras', 'station', 'laptop', 2.36, 0.76, 1.48],
])
room('Electrohogar', [
  ['cafe', 'Estación de café', 'Cocina', 'station', 'microwave', 1.49, 0.61, 1.62],
  ['frio', 'Refrigeradora integrada', 'Refrigeradoras', 'station', 'fridge', 2.05, 0.73, 2.25],
  ['horno', 'Torre de cocción', 'Cocina', 'station', 'ovenTower', 1.65, 0.64, 2.14],
  ['vapor', 'Microondas integrado', 'Cocina', 'station', 'microwave', 1.33, 0.54, 1.5],
  ['cava', 'Cava refrigerada', 'Refrigeradoras', 'station', 'fridge', 1.42, 0.61, 1.31],
])
room('Lavandería', [
  ['girodos', 'Lavadora empotrada', 'Lavado y secado', 'station', 'washer', 1.47, 0.73, 1.12],
  ['torre', 'Torre de lavado', 'Lavado y secado', 'station', 'washer', 1.45, 0.71, 2.18],
  ['agua', 'Lavadero Agua', 'Lavaderos', 'storage', 'sinkBase', 1.56, 0.69, 0.92],
  ['dobla', 'Mesa de doblado', 'Mesas', 'table', 'sideTable', 1.74, 0.72, 0.91],
  ['ropa', 'Armario de ropa', 'Almacenamiento', 'storage', 'closetOpen', 1.64, 0.6, 2.07],
])
room('Oficina', [
  ['pluma', 'Escritorio Pluma', 'Escritorios', 'table', 'sideTable', 1.69, 0.76, 0.75],
  ['foro', 'Silla de visita Foro', 'Sillas', 'seat', 'diningChair', 0.64, 0.66, 0.86],
  ['folio', 'Librero Folio', 'Estanterías', 'storage', 'shelving', 1.85, 0.35, 1.92],
  ['reunion', 'Mesa de reuniones', 'Mesas', 'table', 'diningTable', 2.81, 1.23, 0.76],
  ['espera', 'Sillón de espera', 'Sillones', 'seat', 'armchair', 1.13, 0.82, 0.81],
])
room('Clásico y vintage', [
  ['club', 'Sofá Club', 'Sofás', 'seat', 'sofaModular', 2.23, 1.01, 0.9],
  ['artdeco', 'Aparador Déco', 'Aparadores', 'storage', 'sideboard', 1.81, 0.51, 0.95],
  ['urna', 'Ánfora', 'Jarrones', 'pot', 'sideTable', 0.34, 0.34, 0.59],
  ['paris', 'Lámpara París', 'Lámparas de mesa', 'lamp', 'tableLamp', 0.41, 0.41, 0.64],
  ['tulipa', 'Mesa Tulipa', 'Mesas auxiliares', 'table', 'sideTable', 0.66, 0.66, 0.61],
])
room('Básicos', [
  ['mini', 'Mesa infantil', 'Mesas', 'table', 'sideTable', 0.95, 0.68, 0.53],
  ['uno', 'Silla infantil', 'Sillas', 'seat', 'diningChair', 0.41, 0.43, 0.59],
  ['modulo', 'Casillero', 'Almacenamiento', 'storage', 'shelving', 1.16, 0.41, 1.2],
  ['junior', 'Cama individual', 'Camas', 'sleep', 'bed', 1.12, 2.03, 0.9],
  ['bote', 'Portaútiles', 'Accesorios', 'pot', 'sideTable', 0.13, 0.13, 0.16],
])
export const family = new Map(series.map((f) => [f.id, f]))
export const countPerSeries = 1024
export function parts(n: number) {
  return [n % 8, (n >> 3) % 8, (n >> 6) % 4, n >> 8] as const
}
export const indices = Array.from({ length: countPerSeries }, (_, i) => (i * 685 + 82) % 1024)
const woods: Front[] = [
  'wood-walnut',
  'wood-ash',
  'chocolate',
  'salvia',
  'blanco-mate',
  'wood-darkoak',
  'arena',
  'petroleo',
]
const cloth: Fabric[] = [
  'boucle-crema',
  'terciopelo-salvia',
  'cuero-cognac',
  'lino-avena',
  'terciopelo-terracota',
  'lino-gris',
  'terciopelo-chocolate',
  'boucle-arena',
]
export const designKey = (f: Series, n: number) => 'fx26_' + f.id + '_' + n
export function design(f: Series, n: number): FixturePreset {
  const key = designKey(f, n)
  const i = (n + f.id.charCodeAt(0) + f.id.length) % 8
  const spec: FixtureSpec = {
    type: f.type,
    design: key,
    front: woods[i],
    metal: i % 3 === 0 ? 'laton' : i % 3 === 1 ? 'negro' : 'acero',
    fabric: cloth[i],
    top: (['travertine', 'wood-walnut', 'marble-white', 'marble-black'] as const)[i % 4],
    variant: 0,
    panel: 'liso',
    handle: 'gola',
  }
  return {
    key,
    name: f.name + ' · ' + String(n + 1).padStart(4, '0'),
    width: f.w,
    depth: f.d,
    height: f.h,
    elevation: f.y,
    category: f.category,
    sub: f.sub,
    styles: f.styles,
    colors: [],
    tags: f.tags,
    spec,
  }
}
export function parseDesign(key: string) {
  const match = /^fx26_([a-z]+)_(0|[1-9]\d{0,3})$/.exec(key)
  if (!match) return
  const f = family.get(match[1]),
    n = +match[2]
  if (f && n < countPerSeries) return { f, n }
}
