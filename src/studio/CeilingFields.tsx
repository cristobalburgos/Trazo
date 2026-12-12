import { Field } from './Inspector'
import { ceilingOf, ceilingStyles, screenOf, type CeilingSpec, type ScreenSpec } from './ceilings'
import type { Piece } from './model'

type Unit = { unit: string; factor: number }
// Ajustes propios del techo (tipo de cielo, tablillas, retícula y luces) y de la celosía.
export function CeilingFields({ a, patch, u }: { a: Piece; patch: (c: Partial<Piece>) => void; u: Unit }) {
  if (a.kind === 'ceiling') {
    const c = ceilingOf(a)
    const set = (v: Partial<CeilingSpec>) => patch({ ceiling: { ...c, ...v } })
    const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
    return (
      <>
        <h4>Cielo</h4>
        <label className="row">
          Tipo
          <select
            aria-label="Tipo de cielo"
            value={c.style}
            onChange={(e) => set({ style: e.target.value as CeilingSpec['style'] })}
          >
            {Object.entries(ceilingStyles).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className="fields">
          {c.style === 'tablillas' && (
            <>
              <Field {...u} label="Ancho de tablilla" n={c.board} on={(v) => set({ board: clamp(v, 0.04, 0.6) })} />
              <Field {...u} label="Junta" n={c.gap} on={(v) => set({ gap: clamp(v, 0, 0.05) })} />
            </>
          )}
          {c.style === 'reticula' && (
            <Field {...u} label="Módulo" n={c.module} on={(v) => set({ module: clamp(v, 0.4, 4) })} />
          )}
          <Field
            label="Luces empotradas"
            unit="ud"
            n={c.lights}
            on={(v) => set({ lights: Math.round(clamp(v, 0, 24)) })}
          />
          {c.lights > 0 && (
            <Field label="Temperatura" unit="K" n={c.kelvin} on={(v) => set({ kelvin: clamp(v, 2200, 6500) })} />
          )}
        </div>
        <label className="row">
          {{ reticula: 'Lamas', tablillas: 'Tablillas', liso: 'Veta' }[c.style]} a lo largo del fondo
          <input type="checkbox" checked={c.cross} onChange={(e) => set({ cross: e.target.checked })} />
        </label>
        <label className="row">
          Marco perimetral
          <input type="checkbox" checked={c.frame} onChange={(e) => set({ frame: e.target.checked })} />
        </label>
        {c.lights > 0 && (
          <label className="row">
            Luces encendidas
            <input type="checkbox" checked={c.lit} onChange={(e) => set({ lit: e.target.checked })} />
          </label>
        )}
        <p className="note">
          El acabado de madera se cambia en Editar materiales. La altura del cielo es la de su cara inferior.
        </p>
      </>
    )
  }
  if (a.kind === 'slats') {
    const c = screenOf(a)
    const set = (v: Partial<ScreenSpec>) => patch({ screen: { ...c, ...v } })
    return (
      <>
        <h4>{c.backing ? 'Panel acanalado' : 'Celosía'}</h4>
        <div className="fields">
          <Field
            {...u}
            label="Ancho de listón"
            n={c.slat}
            on={(v) => set({ slat: Math.min(0.4, Math.max(0.015, v)) })}
          />
          <Field {...u} label="Separación" n={c.gap} on={(v) => set({ gap: Math.min(0.4, Math.max(0, v)) })} />
        </div>
        <label className="row">
          Con fondo continuo
          <input type="checkbox" checked={c.backing} onChange={(e) => set({ backing: e.target.checked })} />
        </label>
      </>
    )
  }
  return null
}
