import { lounge, playColors } from './play'
import { parseDesign } from './series'
import { FinishDots, SeriesFields } from './SeriesFields'
import type { Piece } from './model'
import {
  counters,
  fabrics,
  fixtureOf,
  fixtureTypes,
  fronts,
  handles,
  metals,
  panelStyles,
  uses,
  variantNames,
  type FixtureSpec,
} from './fixtures'

const metalLabel: Partial<Record<FixtureSpec['type'], string>> = {
  mirror: 'Marco',
  wallCabinet: 'Perfil de vitrina',
  sofaModular: 'Zócalo',
  barStool: 'Estructura',
  shelving: 'Estructura',
  tv: 'Acabado',
  laptop: 'Acabado',
  phone: 'Acabado',
  fridge: 'Acabado',
  microwave: 'Acabado',
  pendant: 'Metal',
  floorLamp: 'Metal',
  tableLamp: 'Metal',
}
// Ajustes del mueble paramétrico: forma, frente, panel, tirador, encimera y metal.
export function FixtureFields({ a, patch }: { a: Piece; patch: (c: Partial<Piece>) => void }) {
  if (!a.furniture) return null
  const s = fixtureOf(a),
    use = uses(s.type)
  if (s.play) {
    const apply = (v: Partial<FixtureSpec>) => patch({ furniture: { ...s, ...v } })
    return (
      <>
        <h4>Color de acento</h4>
        <FinishDots
          label="Acento"
          options={playColors}
          value={s.accent}
          choose={(key) => apply({ accent: key as FixtureSpec['accent'] })}
        />
        {lounge(s.play) && (
          <>
            <h4>Cojines</h4>
            <FinishDots
              label="Cojines"
              options={fabrics}
              value={s.fabric}
              choose={(key) => apply({ fabric: key as FixtureSpec['fabric'] })}
            />
          </>
        )}
        {['pergola', 'garden', 'triple', 'nest'].includes(s.play) && (
          <>
            <h4>Estructura</h4>
            <FinishDots
              label="Estructura"
              options={fronts}
              value={s.front}
              choose={(key) => apply({ front: key as FixtureSpec['front'] })}
            />
          </>
        )}
        <p className="note">
          Dimensiones orientativas. La huella no incluye espacio de movimiento ni distancias de seguridad. Comprueba la
          ficha del fabricante.
        </p>
      </>
    )
  }
  const shape = s.design && parseDesign(s.design)
  if (shape) return <SeriesFields {...shape} s={s} a={a} patch={patch} />
  const set = (v: Partial<FixtureSpec>) => patch({ furniture: { ...s, ...v } })
  const pick = <K extends keyof FixtureSpec>(label: string, key: K, options: Record<string, string>) => (
    <label className="row">
      {label}
      <select
        aria-label={label}
        value={String(s[key])}
        onChange={(e) =>
          set({ [key]: key === 'variant' ? Number(e.target.value) : e.target.value } as Partial<FixtureSpec>)
        }
      >
        {Object.entries(options).map(([k, name]) => (
          <option key={k} value={k}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
  const names = (o: Record<string, { name: string }>) =>
    Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.name]))
  const variants = variantNames[s.type]
  const panels = { ...panelStyles } as Record<string, string>
  if (s.type !== 'wallCabinet') delete panels.vidrio
  return (
    <>
      <h4>{fixtureTypes[s.type]}</h4>
      {variants && pick('Forma', 'variant', Object.fromEntries(variants.map((v, i) => [i, v])))}
      {use.front && pick(s.type === 'bathtub' ? 'Faldón' : 'Frente', 'front', names(fronts))}
      {use.panel && pick('Panel', 'panel', panels)}
      {use.handle && pick('Tirador', 'handle', handles)}
      {use.top && pick('Encimera', 'top', names(counters))}
      {use.fabric && pick('Tapiz', 'fabric', names(fabrics))}
      {use.fabric && (
        <FinishDots
          label="Tapiz"
          options={fabrics}
          value={s.fabric}
          choose={(v) => set({ fabric: v as FixtureSpec['fabric'] })}
        />
      )}
      {use.metal && pick(metalLabel[s.type] ?? 'Grifería y perfiles', 'metal', names(metals))}
      <p className="note">
        Diseño propio de Trazo. Cambia ancho, fondo y alto arriba: el mueble se rehace a la medida.
      </p>
    </>
  )
}
