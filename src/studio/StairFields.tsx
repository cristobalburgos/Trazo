import { Field } from './Inspector'
import type { Piece } from './model'
import { fmt } from './model'
import { stairLayout, stairOf, stairTypes, type StairSpec } from './stairs'

type Unit = { unit: string; factor: number }
// Ajustes propios de la escalera: tipo, giro, ancho de paso, peldaños y pasamanos.
export function StairFields({ a, patch, u }: { a: Piece; patch: (c: Partial<Piece>) => void; u: Unit }) {
  if (a.kind !== 'stair') return null
  const s = stairOf(a),
    { risers, rise, going } = stairLayout(a)
  const set = (v: Partial<StairSpec>, extra: Partial<Piece> = {}) => patch({ stair: { ...s, ...v }, ...extra })
  // Al cambiar de tipo se ajusta el fondo para que quepan los tramos.
  const shape = (type: StairSpec['type']) =>
    set(
      { type },
      {
        depth:
          type === 'recta'
            ? s.flight
            : type === 'L'
              ? Math.max(a.depth, s.flight + 1.2)
              : Math.max(a.depth, s.flight * 2 + 0.1),
        width: type === 'recta' ? a.width : Math.max(a.width, s.flight + 1.5),
      },
    )
  const comfort = 2 * rise + going
  return (
    <>
      <h4>Escalera</h4>
      <label className="row">
        Tipo
        <select
          aria-label="Tipo de escalera"
          value={s.type}
          onChange={(e) => shape(e.target.value as StairSpec['type'])}
        >
          {Object.entries(stairTypes).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {s.type !== 'recta' && (
        <label className="row">
          Gira hacia
          <select
            aria-label="Giro de la escalera"
            value={s.turn}
            onChange={(e) => set({ turn: e.target.value as StairSpec['turn'] })}
          >
            <option value="izquierda">Izquierda</option>
            <option value="derecha">Derecha</option>
          </select>
        </label>
      )}
      <label className="row">
        Estilo
        <select
          aria-label="Estilo de escalera"
          value={s.style}
          onChange={(e) => set({ style: e.target.value as StairSpec['style'] })}
        >
          <option value="maciza">Maciza</option>
          <option value="abierta">Peldaños abiertos</option>
        </select>
      </label>
      {s.type !== 'recta' && (
        <div className="fields">
          <Field {...u} label="Ancho de paso" n={s.flight} on={(v) => set({ flight: Math.min(3, Math.max(0.6, v)) })} />
        </div>
      )}
      <label className="row">
        Pasamanos
        <input type="checkbox" checked={s.rail} onChange={(e) => set({ rail: e.target.checked })} />
      </label>
      <p className="note">
        {risers} peldaños · contrahuella {fmt(rise * 100, 1)} cm · huella {fmt(going * 100, 1)} cm
        {comfort < 0.6 || comfort > 0.66 ? ' · revisa la comodidad (2C + H entre 60 y 66 cm)' : ''}
      </p>
    </>
  )
}
