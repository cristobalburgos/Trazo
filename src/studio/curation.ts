// Selección visible del catálogo de Objetos.
// Todo lo que sale de aquí sigue existiendo: los proyectos guardados con estas claves
// se abren igual y la búsqueda por código («Sillón Cala 0450») encuentra cualquier variante.
// Solo cambia lo que se ofrece al navegar, para que el catálogo muestre piezas modernas y creíbles.
import { family, design, type Series } from './series'
import { quickFinish, type FixturePreset } from './fixtures'

// Variantes escogidas de la colección 2026: [familia, variante, acabado opcional].
// El acabado usa el canal rápido de la ficha (tapiz, encimera, frente o metal).
type Pick = [string, number, string?]
const picks: Pick[] = [
  ['brisa', 89, 'boucle-crema'],
  ['brisa', 3, 'cuero-cognac'],
  ['cala', 89, 'boucle-crema'],
  ['cala', 3, 'cuero-cognac'],
  ['rio', 3],
  ['rio', 89],
  ['olmo', 89],
  ['olmo', 3],
  ['onda', 3],
  ['arco', 89],
  ['juncos', 428],
  ['halo', 428],
  ['alba', 1000],
  ['alba', 3],
  ['duna', 1000],
  ['lira', 1000],
  ['lira', 3],
  ['orbita', 3],
  ['faro', 3],
  ['sal', 82],
  ['sal', 3],
  ['nube', 89, 'lino-avena'],
  ['nube', 3, 'lino-gris'],
  ['terra', 428],
  ['terra', 3],
  ['patio', 428],
  ['patio', 89],
  ['roca', 3],
  ['sol', 3],
  ['palma', 89],
  ['ave', 1000],
  ['agave', 3],
  ['cinta', 3],
  ['ficus', 3],
  ['aura', 89],
  ['aura', 1000],
  ['viento', 1000],
  ['cine', 767],
  ['son', 1000],
  ['pluma', 3],
  ['reunion', 89],
]

export type Featured = FixturePreset & { family: Series }
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
export const featured: Featured[] = picks.map(([id, n, finish]) => {
  const f = family.get(id)!
  const base = design(f, n)
  const key = finish ? base.key + '~@' + finish : base.key
  const spec = finish ? { ...base.spec, [quickFinish(base.spec).channel]: finish } : base.spec
  const twins = picks.filter((p) => p[0] === id).length > 1
  const { options, value } = quickFinish(spec)
  return {
    ...base,
    key,
    spec,
    family: f,
    // Sin números de serie en la ficha. Si hay dos versiones de la misma familia, se distinguen por el acabado.
    name: twins ? f.name + ' · ' + lower(options[value]?.name ?? '') : f.name,
  }
})

// Modelos importados que se ven antiguos, de juguete o fuera de estilo. Se conservan para proyectos existentes.
export const retiredModels = new Set([
  'wf_specular_silk_pouf',
  'modern_coffee_table_02',
  'side_table_01',
  'painted_wooden_chair_01',
  'drawer_cabinet',
  'wooden_display_shelves_01',
  'steel_frame_shelves_03',
  'desk_lamp_arm_01',
  'hanging_industrial_lamp',
  'throw_pillows_01',
  'outdoor_table_chair_set_01',
  'steel_frame_shelves_02',
  'wf_sheen_chair',
  'hanging_picture_frame_02',
])

// Fuentes low-poly (aspecto de dibujo): fuera del catálogo visible.
export const cartoonSource = (source: string) => source.startsWith('Kenney')
