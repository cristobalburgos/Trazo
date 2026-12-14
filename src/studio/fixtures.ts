import {playCatalog,playColors,playIds} from './play'
import {design,parseDesign} from './series'
import { z } from 'zod'

// Muebles paramétricos propios de Trazo: cocina, closets y baño. La geometría se genera en
// fixtureMeshes.ts a partir de esta especificación y de las medidas de la pieza.
// Coordenadas locales de Three: frente hacia +Z, igual que los modelos del catálogo.

export const fixtureTypes = {
  baseCabinet: 'Mueble bajo',
  drawerBase: 'Cajonera baja',
  sinkBase: 'Mueble fregadero',
  cooktopBase: 'Mueble con placa y horno',
  wallCabinet: 'Mueble alto',
  ovenTower: 'Columna de hornos',
  fridgeTower: 'Columna refrigerador',
  island: 'Isla de cocina',
  closetHinged: 'Closet de puertas',
  closetSliding: 'Closet corredizo',
  closetOpen: 'Vestidor abierto',
  vanity: 'Vanitorio',
  toilet: 'Inodoro',
  shower: 'Ducha con mampara',
  bathtub: 'Tina',
  mirror: 'Espejo con luz',
  // Sala, comedor y dormitorio (línea 2026: curvas suaves, bouclé, travertino, maderas cálidas).
  sofaCurve: 'Sofá curvo',
  sofaModular: 'Sofá modular',
  armchair: 'Sillón lounge',
  coffeeTable: 'Mesa de centro',
  sideTable: 'Mesa auxiliar',
  tvUnit: 'Mueble de TV flotante',
  sideboard: 'Aparador',
  shelving: 'Anaquel',
  diningTable: 'Mesa de comedor',
  diningChair: 'Silla de comedor',
  barStool: 'Taburete alto',
  bed: 'Cama tapizada',
  nightstand: 'Velador',
  // Electrónica y electrohogar actuales, sin marcas.
  tv: 'Pantalla plana',
  laptop: 'Laptop',
  phone: 'Celular',
  fridge: 'Refrigeradora',
  washer: 'Lavadora',
  microwave: 'Microondas',
  // Iluminación LED.
  pendant: 'Lámpara colgante',
  floorLamp: 'Lámpara de pie',
  tableLamp: 'Lámpara de mesa',
} as const
export type FixtureType = keyof typeof fixtureTypes

// Frentes: lacas (color) y chapas de madera (textura PBR en public/fixtures).
export const fronts = {
  'blanco-mate': { name: 'Blanco mate', color: '#ecebe6', rough: 0.62, gloss: 0, family: 'Blanco' },
  'blanco-brillo': { name: 'Blanco brillo', color: '#f4f4f1', rough: 0.2, gloss: 0.9, family: 'Blanco' },
  arena: { name: 'Arena', color: '#cfc2ab', rough: 0.58, gloss: 0, family: 'Beige' },
  grafito: { name: 'Gris grafito', color: '#4a4d50', rough: 0.5, gloss: 0.15, family: 'Gris' },
  'negro-mate': { name: 'Negro mate', color: '#232425', rough: 0.55, gloss: 0, family: 'Negro' },
  salvia: { name: 'Verde salvia', color: '#8d9c86', rough: 0.6, gloss: 0, family: 'Verde' },
  petroleo: { name: 'Azul petróleo', color: '#2f4f5c', rough: 0.52, gloss: 0.1, family: 'Azul' },
  'wood-ash': { name: 'Roble claro', color: '#c9a77f', rough: 0.6, gloss: 0, family: 'Madera clara', texture: 'wood-ash' },
  'wood-walnut': { name: 'Nogal', color: '#7a5235', rough: 0.55, gloss: 0, family: 'Madera oscura', texture: 'wood-walnut' },
  'wood-darkoak': { name: 'Roble ahumado', color: '#4d3a2c', rough: 0.55, gloss: 0, family: 'Madera oscura', texture: 'wood-darkoak' },
  'wood-grey': { name: 'Fresno gris', color: '#8b7b6b', rough: 0.6, gloss: 0, family: 'Gris', texture: 'wood-grey' },
  chocolate: { name: 'Chocolate', color: '#4e382d', rough: 0.55, gloss: 0, family: 'Madera oscura' },
  greige: { name: 'Greige', color: '#b9afa3', rough: 0.6, gloss: 0, family: 'Beige' },
} as const
// Las chapas se tiñen un poco para que el nogal y el roble ahumado se vean cálidos.
export const woodTint: Partial<Record<string, string>> = { 'wood-walnut': '#8f8076', 'wood-darkoak': '#c8a888' }
export type Front = keyof typeof fronts

export const counters = {
  'marble-white': { name: 'Mármol Calacatta', color: '#eeeeec', rough: 0.18, texture: 'marble-white' },
  'marble-black': { name: 'Mármol negro', color: '#24262a', rough: 0.16, texture: 'marble-black' },
  'granite-grey': { name: 'Granito gris', color: '#b9b7b4', rough: 0.3, texture: 'granite-grey' },
  terrazzo: { name: 'Terrazo', color: '#e7e1d9', rough: 0.35, texture: 'terrazzo' },
  quartz: { name: 'Cuarzo blanco', color: '#f2f1ee', rough: 0.25 },
  'wood-ash': { name: 'Madera de roble', color: '#c9a77f', rough: 0.5, texture: 'wood-ash' },
  travertine: { name: 'Travertino', color: '#d6c6ae', rough: 0.45, texture: 'travertine' },
  'wood-walnut': { name: 'Nogal macizo', color: '#7a5235', rough: 0.45, texture: 'wood-walnut' },
} as const
export type Counter = keyof typeof counters

export const panelStyles = {
  liso: 'Liso',
  acanalado: 'Acanalado',
  listones: 'Listones',
  shaker: 'Shaker (enmarcado)',
  vidrio: 'Vidrio con perfil',
} as const
// Tapicería: bouclé y lino con relieve real (texturas CC0), terciopelo con brillo y cuero.
export const fabrics = {
  'boucle-crema': { name: 'Bouclé crema', color: '#efe8dc', kind: 'boucle', family: 'Blanco' },
  'boucle-arena': { name: 'Bouclé arena', color: '#d8c7ad', kind: 'boucle', family: 'Beige' },
  'lino-gris': { name: 'Lino gris piedra', color: '#a8a49c', kind: 'linen', family: 'Gris' },
  'lino-avena': { name: 'Lino avena', color: '#cdbb9f', kind: 'linen', family: 'Beige' },
  'terciopelo-chocolate': { name: 'Terciopelo chocolate', color: '#5a3a2b', kind: 'velvet', family: 'Madera oscura' },
  'terciopelo-salvia': { name: 'Terciopelo salvia', color: '#7d8c70', kind: 'velvet', family: 'Verde' },
  'terciopelo-terracota': { name: 'Terciopelo terracota', color: '#a7583e', kind: 'velvet', family: 'Naranja' },
  'cuero-cognac': { name: 'Cuero coñac', color: '#8c522d', kind: 'leather', family: 'Madera oscura' },
  'cuero-negro': { name: 'Cuero negro', color: '#1f1f20', kind: 'leather', family: 'Negro' },
} as const
export type Fabric = keyof typeof fabrics
export const handles = {
  'barra-negra': 'Barra negra',
  'barra-acero': 'Barra de acero',
  gola: 'Sin tirador (gola)',
  'boton-laton': 'Botón de latón',
} as const
export const metals = {
  cromo: { name: 'Cromo', color: '#e3e5e8', rough: 0.12 },
  acero: { name: 'Acero cepillado', color: '#b9bcbf', rough: 0.32 },
  negro: { name: 'Negro mate', color: '#1d1e20', rough: 0.45 },
  laton: { name: 'Latón', color: '#c9a25c', rough: 0.28 },
} as const

export const fixtureSpec = z.object({
  play:z.enum(playIds).optional(),
  accent:z.enum(Object.keys(playColors) as [keyof typeof playColors,...(keyof typeof playColors)[]]).optional(),
  design:z.string().max(50).refine(id=>!!parseDesign(id)).optional(),
  type: z.enum(Object.keys(fixtureTypes) as [FixtureType, ...FixtureType[]]),
  front: z.enum(Object.keys(fronts) as [Front, ...Front[]]),
  panel: z.enum(['liso', 'acanalado', 'shaker', 'listones', 'vidrio']),
  handle: z.enum(['barra-negra', 'barra-acero', 'gola', 'boton-laton']),
  top: z.enum(Object.keys(counters) as [Counter, ...Counter[]]),
  metal: z.enum(['cromo', 'acero', 'negro', 'laton']),
  // Forma alternativa según el tipo (ver variantNames).
  variant: z.number().int().min(0).max(3),
  fabric: z.enum(Object.keys(fabrics) as [Fabric, ...Fabric[]]).optional(),
})
export type FixtureSpec = z.infer<typeof fixtureSpec>

export const variantNames: Partial<Record<FixtureType, string[]>> = {
  island: ['Con voladizo para taburetes', 'Cascada (encimera hasta el piso)'],
  vanity: ['Flotante', 'Con patas'],
  toilet: ['Monobloque', 'Suspendido'],
  shower: ['Frontal con puerta', 'De esquina', 'Walk-in'],
  bathtub: ['Exenta ovalada', 'Empotrada'],
  mirror: ['Redondo', 'Rectangular', 'Arco'],
  closetSliding: ['Paneles', 'Con espejo'],
  sofaCurve: ['Media luna', 'Curva abierta'],
  sofaModular: ['Recto', 'Con chaise'],
  armchair: ['Redondo envolvente', 'Bajo con brazos de madera'],
  coffeeTable: ['Redonda de pedestal', 'Ovalada', 'Rectangular baja', 'Nido de dos alturas'],
  sideTable: ['Cilindro', 'Pedestal'],
  diningTable: ['Ovalada de pedestal', 'Rectangular', 'Redonda'],
  diningChair: ['Respaldo curvo', 'Tapizada recta'],
  barStool: ['Respaldo bajo', 'Sin respaldo'],
  bed: ['Cabecera curva', 'Cabecera acanalada', 'Plataforma flotante'],
  shelving: ['Metal y madera', 'Modular abierto'],
  tv: ['En pared', 'Con pie'],
  laptop: ['Abierta', 'Cerrada'],
  fridge: ['Dos puertas', 'French door', 'Congelador abajo'],
  washer: ['Lavadora frontal', 'Secadora', 'Torre lavadora y secadora'],
  pendant: ['Globo opalino', 'Barra LED lineal', 'Cúpula'],
  floorLamp: ['Arco', 'Globo con pie', 'Columna LED'],
  tableLamp: ['Hongo', 'Globo'],
}

// Medidas habituales (ancho, fondo, alto) y elevación sobre el piso.
export const fixtureSize: Record<FixtureType, [number, number, number, number?]> = {
  baseCabinet: [0.8, 0.6, 0.9],
  drawerBase: [0.6, 0.6, 0.9],
  sinkBase: [0.9, 0.6, 0.9],
  cooktopBase: [0.6, 0.6, 0.9],
  wallCabinet: [0.8, 0.35, 0.72, 1.45],
  ovenTower: [0.6, 0.6, 2.2],
  fridgeTower: [0.7, 0.62, 2.2],
  island: [1.8, 0.95, 0.92],
  closetHinged: [1.5, 0.6, 2.4],
  closetSliding: [1.8, 0.65, 2.4],
  closetOpen: [1.8, 0.55, 2.3],
  vanity: [0.8, 0.5, 0.86],
  toilet: [0.38, 0.66, 0.8],
  shower: [1.2, 0.9, 2.0],
  bathtub: [1.7, 0.8, 0.6],
  mirror: [0.7, 0.04, 0.7, 1.15],
  sofaCurve: [2.6, 1.15, 0.78],
  sofaModular: [2.9, 1.0, 0.72],
  armchair: [0.86, 0.84, 0.74],
  coffeeTable: [1.0, 1.0, 0.36],
  sideTable: [0.45, 0.45, 0.5],
  tvUnit: [2.0, 0.42, 0.34, 0.25],
  sideboard: [1.8, 0.46, 0.76],
  shelving: [1.0, 0.38, 1.85],
  diningTable: [2.0, 1.0, 0.75],
  diningChair: [0.52, 0.56, 0.8],
  barStool: [0.46, 0.48, 0.95],
  bed: [1.8, 2.15, 1.05],
  nightstand: [0.5, 0.4, 0.5],
  tv: [1.45, 0.06, 0.84, 1.0],
  laptop: [0.31, 0.22, 0.21, 0.75],
  phone: [0.075, 0.16, 0.009, 0.75],
  fridge: [0.91, 0.74, 1.78],
  washer: [0.6, 0.62, 0.85],
  microwave: [0.5, 0.38, 0.3, 0.92],
  pendant: [0.4, 0.4, 0.9, 1.75],
  floorLamp: [1.4, 0.42, 2.0],
  tableLamp: [0.3, 0.3, 0.42, 0.5],
}
export const fixtureDefaults: FixtureSpec = {
  type: 'baseCabinet',
  front: 'blanco-mate',
  panel: 'liso',
  handle: 'gola',
  top: 'quartz',
  metal: 'acero',
  variant: 0,
  fabric: 'boucle-crema',
}
export const fixtureOf = (a: { furniture?: Partial<FixtureSpec> }): FixtureSpec => ({ ...fixtureDefaults, ...a.furniture })

// Qué opciones aplican a cada tipo.
const cabinetry: FixtureType[] = [
  'baseCabinet',
  'drawerBase',
  'sinkBase',
  'cooktopBase',
  'wallCabinet',
  'ovenTower',
  'fridgeTower',
  'island',
  'closetHinged',
  'closetSliding',
  'closetOpen',
  'vanity',
]
const upholstered: FixtureType[] = ['sofaCurve', 'sofaModular', 'armchair', 'diningChair', 'barStool', 'bed']
export const uses = (t: FixtureType) => ({
  front:
    cabinetry.includes(t) ||
    ['bathtub', 'armchair', 'coffeeTable', 'sideTable', 'tvUnit', 'sideboard', 'shelving', 'diningTable', 'diningChair', 'bed', 'nightstand', 'washer'].includes(t),
  panel: (cabinetry.includes(t) && t !== 'closetOpen') || ['tvUnit', 'sideboard', 'nightstand'].includes(t),
  handle: cabinetry.includes(t) && t !== 'closetOpen',
  top: ['baseCabinet', 'drawerBase', 'sinkBase', 'cooktopBase', 'island', 'vanity', 'coffeeTable', 'sideTable', 'diningTable', 'sideboard', 'nightstand'].includes(t),
  metal: [
    'sinkBase', 'vanity', 'shower', 'bathtub', 'mirror', 'toilet', 'closetOpen', 'closetSliding', 'wallCabinet',
    'sofaModular', 'barStool', 'shelving', 'tv', 'laptop', 'phone', 'fridge', 'microwave', 'pendant', 'floorLamp', 'tableLamp',
  ].includes(t),
  fabric: upholstered.includes(t),
})

// ---------- Catálogo ----------
export type FixturePreset = {
  key: string
  name: string
  category: string
  sub: string
  tags: string
  styles: string[]
  colors: string[]
  width: number
  depth: number
  height: number
  elevation: number
  spec: FixtureSpec
}
const woodFront = (f: Front) => f.startsWith('wood')
function stylesFor(s: FixtureSpec): string[] {
  const out = new Set<string>()
  if (s.panel === 'liso') out.add(s.handle === 'gola' ? 'Minimalista' : 'Moderno').add('Contemporáneo')
  if (s.panel === 'listones' || s.panel === 'acanalado') out.add('Moderno').add('Contemporáneo')
  if (s.panel === 'acanalado' && (woodFront(s.front) || s.front === 'chocolate' || s.front === 'greige')) out.add('Minimalista cálido')
  if (s.panel === 'shaker') out.add('Clásico').add(woodFront(s.front) ? 'Rústico' : 'Contemporáneo')
  if (s.panel === 'vidrio') out.add('Moderno')
  if (['blanco-mate', 'arena', 'wood-ash', 'salvia', 'greige'].includes(s.front)) out.add('Escandinavo')
  if (['wood-walnut', 'chocolate', 'greige', 'wood-ash'].includes(s.front) && s.handle === 'gola') out.add('Minimalista cálido')
  if (['grafito', 'negro-mate', 'wood-darkoak'].includes(s.front) && s.handle === 'barra-negra') out.add('Industrial')
  if (s.handle === 'boton-laton' || s.front === 'petroleo' || s.top === 'marble-black') out.add('Lujo')
  return [...out]
}
// Parejas de tirador que tienen sentido con cada tipo de panel.
const handlesFor: Record<string, FixtureSpec['handle'][]> = {
  liso: ['gola', 'barra-acero'],
  acanalado: ['gola', 'barra-negra'],
  listones: ['barra-negra', 'gola'],
  shaker: ['boton-laton', 'barra-negra'],
}
const topFor = (f: Front): Counter =>
  ({
    'blanco-mate': 'wood-ash',
    'blanco-brillo': 'marble-white',
    arena: 'terrazzo',
    grafito: 'marble-white',
    'negro-mate': 'marble-black',
    salvia: 'marble-white',
    petroleo: 'quartz',
    'wood-ash': 'quartz',
    'wood-walnut': 'marble-white',
    'wood-darkoak': 'granite-grey',
    'wood-grey': 'marble-black',
    chocolate: 'travertine',
    greige: 'travertine',
  })[f] as Counter
const metalFor = (h: FixtureSpec['handle']): FixtureSpec['metal'] =>
  h === 'barra-negra' ? 'negro' : h === 'boton-laton' ? 'laton' : h === 'gola' ? 'cromo' : 'acero'

const kitchen: [FixtureType, string][] = [
  ['baseCabinet', 'Muebles bajos'],
  ['drawerBase', 'Muebles bajos'],
  ['sinkBase', 'Fregadero'],
  ['cooktopBase', 'Cocción'],
  ['wallCabinet', 'Muebles altos'],
  ['ovenTower', 'Columnas'],
  ['fridgeTower', 'Columnas'],
  ['island', 'Islas'],
]
const closets: FixtureType[] = ['closetHinged', 'closetSliding', 'closetOpen']

function preset(
  key: string,
  name: string,
  category: string,
  sub: string,
  spec: FixtureSpec,
  tags: string,
  colors: string[],
  styles = stylesFor(spec),
  size: Partial<Pick<FixturePreset, 'width' | 'depth' | 'height'>> = {},
): FixturePreset {
  const [width, depth, height, elevation = 0] = fixtureSize[spec.type]
  return { key, name, category, sub, tags, styles, colors, width, depth, height, elevation, spec, ...size }
}

function build(): FixturePreset[] {
  const list: FixturePreset[] = []
  const frontKeys = Object.keys(fronts) as Front[]
  // Cocina y closets: tipo × frente × panel × tirador.
  for (const [type, sub] of kitchen)
    for (const front of frontKeys)
      for (const panel of ['liso', 'acanalado', 'listones', 'shaker'] as const)
        for (const handle of handlesFor[panel]) {
          const top = topFor(front)
          const spec: FixtureSpec = { ...fixtureDefaults, type, front, panel, handle, top, metal: metalFor(handle) }
          const p = panelStyles[panel].split(' ')[0].toLowerCase()
          list.push(
            preset(
              `fx_${type}_${front}_${panel}_${handle}`,
              `${fixtureTypes[type]} ${p} · ${fronts[front].name}`,
              'Cocina',
              sub,
              spec,
              `cocina modular ${handles[handle]} ${counters[top].name}`,
              [fronts[front].family],
            ),
          )
        }
  // Muebles altos con vitrina.
  for (const front of frontKeys)
    for (const metal of ['negro', 'laton'] as const) {
      const spec: FixtureSpec = { ...fixtureDefaults, type: 'wallCabinet', front, panel: 'vidrio', handle: 'gola', metal }
      list.push(
        preset(
          `fx_wallCabinet_${front}_vidrio_${metal}`,
          `Mueble alto vitrina perfil ${metal === 'negro' ? 'negro' : 'latón'} · ${fronts[front].name}`,
          'Cocina',
          'Muebles altos',
          spec,
          'cocina vitrina cristal',
          [fronts[front].family],
        ),
      )
    }
  for (const type of closets)
    for (const front of frontKeys)
      for (const panel of type === 'closetOpen' ? (['liso'] as const) : (['liso', 'acanalado', 'listones', 'shaker'] as const))
        for (const handle of type === 'closetOpen' ? (['gola'] as const) : handlesFor[panel])
          for (const variant of type === 'closetSliding' ? [0, 1] : [0]) {
            if (variant === 1 && panel !== 'liso') continue
            const spec: FixtureSpec = { ...fixtureDefaults, type, front, panel, handle, metal: metalFor(handle), variant }
            const label =
              type === 'closetOpen'
                ? `${fixtureTypes[type]} · ${fronts[front].name}`
                : `${fixtureTypes[type]}${variant ? ' con espejo' : ' ' + panelStyles[panel].split(' ')[0].toLowerCase()} · ${fronts[front].name}`
            list.push(
              preset(
                `fx_${type}_${front}_${panel}_${handle}_${variant}`,
                label,
                'Dormitorio',
                'Closets',
                spec,
                'ropero armario guardarropa clóset',
                [fronts[front].family],
              ),
            )
          }
  // Baño.
  for (const front of frontKeys)
    for (const variant of [0, 1])
      for (const panel of ['liso', 'acanalado', 'listones', 'shaker'] as const) {
        const handle = handlesFor[panel][0]
        const top: Counter = variant ? 'marble-white' : woodFront(front) ? 'quartz' : 'terrazzo'
        const spec: FixtureSpec = { ...fixtureDefaults, type: 'vanity', front, panel, handle, top, metal: metalFor(handle), variant }
        list.push(
          preset(
            `fx_vanity_${front}_${panel}_${variant}`,
            `Vanitorio ${variantNames.vanity![variant].toLowerCase()} ${panelStyles[panel].split(' ')[0].toLowerCase()} · ${fronts[front].name}`,
            'Baño',
            'Vanitorios',
            spec,
            'lavamanos lavabo mueble baño',
            [fronts[front].family],
          ),
        )
      }
  const metalKeys = Object.keys(metals) as FixtureSpec['metal'][]
  for (const variant of [0, 1])
    for (const metal of ['cromo', 'negro'] as const)
      list.push(
        preset(
          `fx_toilet_${variant}_${metal}`,
          `Inodoro ${variantNames.toilet![variant].toLowerCase()} · pulsador ${metals[metal].name.toLowerCase()}`,
          'Baño',
          'Inodoros',
          { ...fixtureDefaults, type: 'toilet', metal, variant },
          'wc sanitario taza',
          ['Blanco'],
          variant ? ['Moderno', 'Minimalista'] : ['Clásico', 'Contemporáneo'],
        ),
      )
  for (const variant of [0, 1, 2])
    for (const metal of metalKeys)
      list.push(
        preset(
          `fx_shower_${variant}_${metal}`,
          `Ducha ${variantNames.shower![variant].toLowerCase()} · ${metals[metal].name.toLowerCase()}`,
          'Baño',
          'Duchas',
          { ...fixtureDefaults, type: 'shower', metal, variant },
          'mampara regadera cristal plato',
          [metal === 'negro' ? 'Negro' : metal === 'laton' ? 'Dorado' : 'Gris'],
          metal === 'negro' ? ['Industrial', 'Moderno'] : metal === 'laton' ? ['Lujo', 'Contemporáneo'] : ['Moderno', 'Minimalista'],
        ),
      )
  for (const variant of [0, 1])
    for (const metal of metalKeys)
      list.push(
        preset(
          `fx_bathtub_${variant}_${metal}`,
          `Tina ${variantNames.bathtub![variant].toLowerCase()} · grifería ${metals[metal].name.toLowerCase()}`,
          'Baño',
          'Tinas',
          { ...fixtureDefaults, type: 'bathtub', metal, variant, front: 'blanco-brillo' },
          'bañera jacuzzi',
          ['Blanco'],
          variant ? ['Contemporáneo', 'Minimalista'] : ['Lujo', 'Moderno', 'Clásico'],
        ),
      )
  for (const variant of [0, 1, 2])
    for (const metal of metalKeys)
      list.push(
        preset(
          `fx_mirror_${variant}_${metal}`,
          `Espejo ${variantNames.mirror![variant].toLowerCase()} con luz · marco ${metals[metal].name.toLowerCase()}`,
          'Baño',
          'Espejos',
          { ...fixtureDefaults, type: 'mirror', metal, variant },
          'espejo led retroiluminado',
          [metal === 'negro' ? 'Negro' : metal === 'laton' ? 'Dorado' : 'Gris'],
          variant === 2 ? ['Lujo', 'Clásico'] : ['Moderno', 'Minimalista'],
        ),
      )
  // Las piezas modernas propias van primero en el catálogo.
  return [...modern(), ...list]
}

// ---------- Sala, comedor, dormitorio, electrónica, electrohogar e iluminación ----------
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
const metalColor = (m: FixtureSpec['metal']) => (m === 'negro' ? 'Negro' : m === 'laton' ? 'Dorado' : 'Gris')
function modern(): FixturePreset[] {
  const out: FixturePreset[] = []
  const add = (
    type: FixtureType,
    key: string,
    name: string,
    category: string,
    sub: string,
    spec: Partial<FixtureSpec>,
    tags: string,
    colors: string[],
    styles: string[],
    size?: Partial<Pick<FixturePreset, 'width' | 'depth' | 'height'>>,
  ) => out.push(preset(`fx_${type}_${key}`, name, category, sub, { ...fixtureDefaults, ...spec, type }, tags, colors, styles, size))
  const fabricKeys = Object.keys(fabrics) as Fabric[]
  const fabricStyles = (f: Fabric) =>
    fabrics[f].kind === 'boucle'
      ? ['Moderno', 'Minimalista cálido', 'Japandi']
      : fabrics[f].kind === 'linen'
        ? ['Moderno', 'Escandinavo', 'Japandi']
        : fabrics[f].kind === 'velvet'
          ? ['Moderno', 'Contemporáneo', 'Lujo']
          : ['Moderno', 'Contemporáneo', 'Industrial']
  const seat = (type: FixtureType, sub: string, category: string, tags: string, variants: number[], extra: (f: Fabric, v: number) => Partial<FixtureSpec>[] = () => [{}]) => {
    for (const v of variants)
      for (const fabric of fabricKeys)
        for (const e of extra(fabric, v)) {
          const spec = { fabric, variant: v, ...e }
          const tail = e.front ? ' · ' + lower(fronts[e.front].name) : e.metal ? ' · ' + lower(metals[e.metal].name) : ''
          add(
            type,
            [fabric, v, e.front, e.metal].filter((x) => x !== undefined).join('_'),
            `${fixtureTypes[type]} ${lower(variantNames[type]?.[v] ?? '')} · ${lower(fabrics[fabric].name)}${tail}`.replace('  ', ' '),
            category,
            sub,
            spec,
            tags,
            [fabrics[fabric].family],
            fabricStyles(fabric),
          )
        }
  }
  seat('sofaCurve', 'Sofás', 'Sala y comedor', 'sofá curvo redondeado bouclé 2026', [0, 1])
  seat('sofaModular', 'Sofás', 'Sala y comedor', 'sofá modular seccional chaise lounge', [0, 1])
  seat('armchair', 'Sillones', 'Sala y comedor', 'sillón butaca lounge envolvente', [0, 1], (_, v) =>
    v === 1 ? [{ front: 'wood-walnut' }, { front: 'wood-ash' }] : [{}],
  )
  seat('diningChair', 'Sillas', 'Sala y comedor', 'silla comedor tapizada', [0, 1], () => [
    { front: 'wood-walnut' },
    { front: 'wood-ash' },
    { front: 'negro-mate' },
  ])
  seat('barStool', 'Taburetes', 'Cocina', 'taburete banco alto barra isla', [0, 1], () => [{ metal: 'negro' }, { metal: 'laton' }])
  seat('bed', 'Camas', 'Dormitorio', 'cama matrimonial queen king tapizada', [0, 1, 2])
  // Mesas: piedra y madera.
  const tops: Counter[] = ['travertine', 'marble-white', 'marble-black', 'wood-walnut', 'wood-ash', 'terrazzo']
  const baseFor = (t: Counter): Front => (t === 'wood-ash' ? 'wood-ash' : t === 'marble-black' ? 'negro-mate' : t === 'wood-walnut' ? 'wood-walnut' : t === 'travertine' ? 'greige' : 'chocolate')
  const tableStyles = (t: Counter) =>
    t === 'travertine' || t === 'terrazzo' ? ['Moderno', 'Minimalista cálido', 'Japandi'] : t.startsWith('marble') ? ['Moderno', 'Lujo', 'Contemporáneo'] : ['Moderno', 'Escandinavo', 'Japandi']
  const tableColor = (t: Counter) => (t === 'marble-black' ? 'Negro' : t === 'wood-walnut' ? 'Madera oscura' : t === 'wood-ash' ? 'Madera clara' : t === 'marble-white' ? 'Blanco' : 'Beige')
  const tables: [FixtureType, string, number[], string][] = [
    ['coffeeTable', 'Mesas de centro', [0, 1, 2, 3], 'mesa centro sala'],
    ['sideTable', 'Mesas auxiliares', [0, 1], 'mesa lateral auxiliar'],
    ['diningTable', 'Mesas de comedor', [0, 1, 2], 'mesa comedor 6 puestos'],
  ]
  for (const [type, sub, variants, tags] of tables)
    for (const variant of variants)
      for (const top of tops)
        add(
          type,
          `${top}_${variant}`,
          `${fixtureTypes[type]} ${lower(variantNames[type]![variant])} · ${lower(counters[top].name)}`,
          'Sala y comedor',
          sub,
          { top, variant, front: baseFor(top) },
          tags + ' ' + counters[top].name,
          [tableColor(top)],
          tableStyles(top),
          type === 'diningTable' && variant === 2 ? { width: 1.3, depth: 1.3 } : type === 'coffeeTable' && variant === 2 ? { width: 1.3, depth: 0.7, height: 0.3 } : type === 'coffeeTable' && variant === 1 ? { width: 1.3, depth: 0.75 } : {},
        )
  // Muebles de frentes lisos, acanalados o de listones, sin tiradores (push to open).
  const caseFronts: Front[] = ['wood-walnut', 'wood-ash', 'wood-darkoak', 'chocolate', 'greige', 'blanco-mate', 'negro-mate', 'salvia', 'grafito']
  const cases: [FixtureType, string, string, string][] = [
    ['tvUnit', 'Sala y comedor', 'Muebles TV', 'rack mueble tv suspendido'],
    ['sideboard', 'Sala y comedor', 'Aparadores', 'aparador bufetera credenza'],
    ['nightstand', 'Dormitorio', 'Veladores', 'velador mesa de noche'],
  ]
  for (const [type, category, sub, tags] of cases)
    for (const front of caseFronts)
      for (const panel of ['acanalado', 'liso', 'listones'] as const) {
        const spec: Partial<FixtureSpec> = { front, panel, handle: 'gola', top: front === 'negro-mate' ? 'marble-black' : 'travertine' }
        add(
          type,
          `${front}_${panel}`,
          `${fixtureTypes[type]} ${lower(panelStyles[panel])} · ${lower(fronts[front].name)}`,
          category,
          sub,
          spec,
          tags,
          [fronts[front].family],
          stylesFor({ ...fixtureDefaults, ...spec, type }),
        )
      }
  for (const variant of [0, 1])
    for (const front of ['wood-walnut', 'wood-ash', 'negro-mate'] as Front[])
      for (const metal of ['negro', 'laton', 'acero'] as FixtureSpec['metal'][])
        add(
          'shelving',
          `${variant}_${front}_${metal}`,
          `Anaquel ${lower(variantNames.shelving![variant])} · ${lower(fronts[front].name)} y ${lower(metals[metal].name)}`,
          'Sala y comedor',
          'Estanterías',
          { variant, front, metal },
          'anaquel estante librero repisa',
          [fronts[front].family, metalColor(metal)],
          metal === 'negro' ? ['Moderno', 'Industrial', 'Japandi'] : ['Moderno', 'Contemporáneo'],
        )
  // Pantallas de 43 a 85 pulgadas.
  for (const variant of [0, 1])
    for (const [inch, w] of [[43, 0.97], [50, 1.12], [55, 1.23], [65, 1.45], [75, 1.68], [85, 1.9]] as const)
      add(
        'tv',
        `${inch}_${variant}`,
        `Pantalla plana ${inch}" ${variant ? 'con pie' : 'en pared'}`,
        'Electrónica',
        'Televisores',
        { variant, metal: 'negro' },
        `televisor tv smart oled qled ${inch} pulgadas`,
        ['Negro'],
        ['Moderno', 'Minimalista'],
        { width: w, height: +(w * 0.5625 + (variant ? 0.08 : 0.02)).toFixed(3), depth: variant ? 0.26 : 0.05 },
      )
  for (const variant of [0, 1])
    for (const metal of ['acero', 'negro', 'laton'] as const)
      add('laptop', `${variant}_${metal}`, `Laptop ${variant ? 'cerrada' : 'abierta'} · ${metal === 'acero' ? 'plata' : metal === 'laton' ? 'dorada' : 'grafito'}`, 'Electrónica', 'Computadoras', { variant, metal }, 'laptop portátil notebook computadora', [metalColor(metal)], ['Moderno', 'Minimalista'], variant ? { height: 0.016 } : {})
  for (const metal of ['acero', 'negro', 'laton', 'cromo'] as const)
    add('phone', metal, `Celular · ${metal === 'acero' ? 'titanio' : metal === 'laton' ? 'dorado' : metal === 'cromo' ? 'plata' : 'negro'}`, 'Electrónica', 'Celulares', { metal }, 'celular smartphone teléfono móvil', [metalColor(metal)], ['Moderno', 'Minimalista'])
  for (const variant of [0, 1, 2])
    for (const metal of ['acero', 'negro', 'cromo'] as const)
      add(
        'fridge',
        `${variant}_${metal}`,
        `Refrigeradora ${lower(variantNames.fridge![variant])} · ${metal === 'negro' ? 'negra' : metal === 'cromo' ? 'blanca' : 'inox'}`,
        'Electrohogar',
        'Refrigeradoras',
        { variant, metal },
        'refrigeradora nevera frigorífico side by side',
        [metal === 'negro' ? 'Negro' : metal === 'cromo' ? 'Blanco' : 'Gris'],
        ['Moderno', 'Minimalista'],
        variant === 2 ? { width: 0.6, depth: 0.68, height: 1.86 } : variant === 1 ? { width: 0.84, height: 1.8 } : {},
      )
  for (const variant of [0, 1, 2])
    for (const front of ['blanco-brillo', 'grafito', 'negro-mate'] as Front[])
      add(
        'washer',
        `${variant}_${front}`,
        `${variantNames.washer![variant]} · ${lower(fronts[front].name)}`,
        'Electrohogar',
        'Lavado y secado',
        { variant, front, metal: front === 'blanco-brillo' ? 'cromo' : 'negro' },
        'lavadora secadora carga frontal lavandería',
        [fronts[front].family],
        ['Moderno', 'Minimalista'],
        variant === 2 ? { height: 1.75 } : {},
      )
  for (const metal of ['acero', 'negro', 'cromo'] as const)
    add('microwave', metal, `Microondas · ${metal === 'negro' ? 'negro' : metal === 'cromo' ? 'blanco' : 'inox'}`, 'Electrohogar', 'Cocina', { metal }, 'microondas horno', [metal === 'negro' ? 'Negro' : metal === 'cromo' ? 'Blanco' : 'Gris'], ['Moderno', 'Minimalista'])
  const lamps: [FixtureType, string, number[]][] = [
    ['pendant', 'Colgantes', [0, 1, 2]],
    ['floorLamp', 'Lámparas de pie', [0, 1, 2]],
    ['tableLamp', 'Lámparas de mesa', [0, 1]],
  ]
  for (const [type, sub, variants] of lamps)
    for (const variant of variants)
      for (const metal of ['negro', 'laton', 'acero', 'cromo'] as const)
        add(
          type,
          `${variant}_${metal}`,
          `${fixtureTypes[type]} ${lower(variantNames[type]![variant])} · ${lower(metals[metal].name)}`,
          'Iluminación',
          sub,
          { variant, metal, fabric: 'lino-avena' },
          'lámpara luz led iluminación',
          [metalColor(metal)],
          metal === 'laton' ? ['Moderno', 'Lujo', 'Contemporáneo'] : ['Moderno', 'Minimalista', 'Japandi'],
          type === 'pendant' && variant === 1 ? { width: 1.2, depth: 0.08, height: 0.75 } : type === 'floorLamp' && variant > 0 ? { width: 0.4, depth: 0.4, height: variant === 2 ? 1.5 : 1.6 } : {},
        )
  return out
}
// Keys used by older projects and room templates still resolve to the original finishes.
const archived = new Map(build().map((m) => [m.key, m]))
const grouped = new Map<string, FixturePreset[]>()
for (const m of archived.values()) {
  const key = 'fx_shape_' + m.spec.type + '_' + m.spec.variant
  if (!grouped.has(key)) grouped.set(key, [])
  grouped.get(key)!.push(m)
}
export const fixturePresets: FixturePreset[] = Array.from(grouped, ([key, set]) => {
  const item = set[0],
    { type, variant } = item.spec
  const shape = variantNames[type]?.[variant]
  // La lavadora ya nombra el aparato en su forma («Secadora», «Torre lavadora y secadora»).
  const name = type === 'washer' && shape ? shape : fixtureTypes[type] + (shape ? ' · ' + shape.toLowerCase() : '')
  return {
    ...item,
    key,
    name,
    styles: [...new Set(set.flatMap((m) => m.styles))],
    colors: [...new Set(set.flatMap((m) => m.colors))],
  }
})
export const playPresets=playCatalog(fixtureDefaults)
const visible = new Map([...fixturePresets,...playPresets].map((m) => [m.key, m]))
export function fixturePreset(key: string) {
  const [keyBase, tint] = key.split('~')
  const parsed = parseDesign(keyBase)
  const preset = parsed ? design(parsed.f, parsed.n) : (visible.get(keyBase) ?? archived.get(keyBase))
  if (!preset || !tint) return preset
  if (tint.startsWith('@')) {
    const { channel, options } = quickFinish(preset.spec)
    const finish = tint.slice(1)
    if (Object.hasOwn(options, finish)) return { ...preset, spec: { ...preset.spec, [channel]: finish } }
    return preset
  }
  if(preset.spec.play) {
    const accent=(Object.keys(playColors) as (keyof typeof playColors)[]).find(k=>playColors[k].name===tint)
    if(accent)return {...preset,spec:{...preset.spec,accent}}
  }
  if (parsed) return { ...preset, spec: { ...preset.spec, ...tintFor(parsed.f, tint) } }
  const variant = grouped.get(keyBase)?.find((x) => x.colors.includes(tint))
  if (variant) return { ...preset, spec: variant.spec }
  return preset
}

// The palette changes the finish passed to insertion, never the geometry id.
function tintChannel(f: import('./series').Series) {
  return f.form === 'lamp' && f.type === 'pendant'
    ? 'metal'
    : f.form === 'seat' || f.form === 'sleep'
      ? 'fabric'
      : f.form === 'table'
        ? 'top'
        : 'front'
}
const palette = { fabric: fabrics, top: counters, front: fronts, metal: metals }
function tintFor(f: import('./series').Series, color: string) {
  const channel = tintChannel(f)
  const option = Object.entries(palette[channel]).find(
    ([k, v]) =>
      ('family' in v
        ? v.family
        : channel === 'metal'
          ? metalColor(k as FixtureSpec['metal'])
          : k === 'quartz' || k === 'marble-white'
            ? 'Blanco'
            : k === 'marble-black'
              ? 'Negro'
              : k === 'wood-walnut'
                ? 'Madera oscura'
                : k === 'wood-ash'
                  ? 'Madera clara'
                  : k === 'travertine'
                    ? 'Beige'
                    : k === 'granite-grey'
                      ? 'Gris'
                      : 'Multicolor') === color,
  )
  return option && { [channel]: option[0] }
}
export const canTint = (f: import('./series').Series, color: string) => !!tintFor(f, color)

export function quickFinish(s: FixtureSpec) {
  if(s.play)return {channel:'accent' as const,options:playColors as Record<string,{name:string;color:string}>,value:s.accent??'azul'}
  const shape = s.design ? parseDesign(s.design) : undefined
  const use = uses(s.type)
  const channel = shape
    ? tintChannel(shape.f)
    : use.fabric
      ? 'fabric'
      : use.top && !use.panel
        ? 'top'
        : use.front
          ? 'front'
          : 'metal'
  const options: Record<string, { name: string; color: string }> = channel === 'metal' ? metals : palette[channel]
  return { channel, options, value: s[channel] || 'boucle-crema' }
}
