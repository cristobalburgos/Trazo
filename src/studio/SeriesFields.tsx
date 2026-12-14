import type { Piece } from './model'
import { counters, fabrics, fronts, metals, type FixtureSpec } from './fixtures'
import { design, parts, type Series } from './series'
import { structure } from './structures'
const profiles = ['Cilindro', 'Cono abierto', 'Cintura', 'Globo', 'Ánfora', 'Cono cerrado', 'Copa', 'Doble onda']
const bases = ['Cuatro patas', 'Caballete', 'Pedestal', 'Paneles', 'Dos tambores', 'Patín', 'Cruz', 'Tulipa']
const backs = ['Continuo', 'Dos paños', 'Tres paños', 'Curvo', 'Orejas', 'Desnivel', 'Canales', 'Abrazo']
const bays = [
  'Puerta',
  'Dos puertas',
  'Dos huecos',
  'Tres huecos',
  'Tres cajones',
  'Listones',
  'Dos cajones',
  'Retícula',
]
const flutes = ['Liso', 'Seis ondas', 'Doce ondas', 'Trilobulado']
const feet = ['Disco', 'Peana', 'Cruz', 'Cuatro patas']
const support = ['Zócalo', 'Patas', 'Paneles', 'Cilindros']
type Axes = [string, string[]][]
function fields(f: Series): Axes {
  switch (f.form) {
    case 'seat':
      return [
        ['Respaldo', backs],
        ['Base', bases],
        ['Brazos', ['Sin brazos', 'Enteros', 'Abiertos', 'Ovalados']],
        ['Asiento', ['Liso', 'Dividido', 'A franjas', 'Extendido']],
      ]
    case 'sleep':
      return [
        ['Cabecero', backs],
        ['Base', bases],
        ['Almohadas', ['Una', 'Dos', 'Tres', 'Cuatro']],
        ['Manta', ['Al pie', 'Laterales', 'Acolchada', 'Transversal']],
      ]
    case 'table':
      return [
        ['Tablero', ['Elipse', 'Óvalo suave', 'Cápsula', 'Trébol', 'Pétalos', 'Seis ondas', 'Rectangular', 'Orgánico']],
        ['Apoyo', bases],
        ['Faldón', ['Doble tapa', 'Travesaños', 'Tambor', 'Listones']],
        ['Unión', ['Plataforma', 'Dos bases', 'Barras', 'Patines']],
      ]
    case 'storage':
    case 'station':
      return [
        ['Izquierda', bays],
        ['Derecha', bays],
        [
          'Centro',
          f.form === 'station' || f.id === 'espejo'
            ? ['Tipo I', 'Tipo II', 'Tipo III', 'Tipo IV']
            : ['Dos huecos', 'Tres cajones', 'Dos puertas', 'Retícula'],
        ],
        [f.y ? 'Remate' : 'Apoyo', f.y ? ['Uno', 'Doble', 'Triple', 'Cuádruple'] : support],
      ]
    case 'lamp':
      return [
        ['Pantalla', profiles],
        ['Cuerpo', profiles],
        ['Pliegues', ['Liso', 'Ocho', 'Cuatro', 'Veinticuatro']],
        ['Difusor', ['Central', 'Doble', 'Aro', 'Jaula']],
      ]
    case 'fan':
      return [
        ['Aspas', Array.from({ length: 8 }, (_, i) => String(i + 3))],
        ['Perfil', ['Recta', 'Abanico', 'Hoja', 'Pala', 'Barrida', 'Flecha', 'Ondulada', 'Pétalo']],
        ['Centro', ['Simple', 'Copa', 'Globo', 'Huso']],
        ['Soporte', profiles.slice(0, 4)],
      ]
    case 'plant':
      return [
        ['Maceta', profiles],
        ['Tallos', Array.from({ length: 8 }, (_, i) => String(i + 3))],
        ['Hojas', ['Elíptica', 'Fina', 'Ancha', 'Ondulada']],
        ['Pie', feet],
      ]
    case 'pot':
      return [
        ['Cuerpo', profiles],
        ['Boca', profiles],
        ['Perfil', flutes],
        ['Base', feet],
      ]
  }
}
export function FinishDots({
  label,
  options,
  value,
  choose,
}: {
  label: string
  options: Record<string, { name: string; color: string }>
  value?: string
  choose: (key: string) => void
}) {
  return (
    <div className="fx-palette" role="group" aria-label={label}>
      {Object.entries(options).map(([k, v]) => (
        <button
          type="button"
          title={v.name}
          key={k}
          style={{ backgroundColor: v.color }}
          aria-pressed={k === value}
          aria-label={label + ' ' + v.name}
          onClick={() => choose(k)}
        />
      ))}
    </div>
  )
}
export function SeriesFields({
  f,
  n,
  s,
  a,
  patch,
}: {
  f: Series
  n: number
  s: FixtureSpec
  a: Piece
  patch: (v: Partial<Piece>) => void
}) {
  const values = parts(n),
    used = new Set(structure(f, n).map((p) => p[1]))
  const update = (i: number, v: number) => {
    const next = design(f, n + (v - values[i]) * [1, 8, 64, 256][i])
    patch({ furniture: { ...s, design: next.key }, ...(a.label === design(f, n).name ? { label: next.name } : {}) })
  }
  const palettes = [
    ['fabric', 'Tapiz', fabrics, 'fabric'],
    ['top', 'Tablero', counters, 'top'],
    ['front', 'Cuerpo', fronts, 'wood'],
    ['metal', 'Metal', metals, 'metal'],
  ] as const
  return (
    <>
      <h4>{f.name} · Estructura</h4>
      <div className="design-fields">
        {fields(f).map(([label, list], i) => (
          <label key={label}>
            {label}
            <select aria-label={label} value={values[i]} onChange={(e) => update(i, +e.target.value)}>
              {list.map((opt, j) => (
                <option key={opt} value={j}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {palettes.map(
        ([k, label, options, material]) =>
          used.has(material) && (
            <div key={k}>
              <h4>
                {label} · {(options as Record<string, { name: string }>)[s[k] ?? 'boucle-crema']?.name}
              </h4>
              <FinishDots
                label={label}
                options={options}
                value={s[k]}
                choose={(v) => patch({ furniture: { ...s, [k]: v } })}
              />
            </div>
          ),
      )}
    </>
  )
}
