import { type Props } from './Inspector'
import { type Piece } from './model'
import { baseY } from './land'
import { layers } from './layers'

export function LayerPanel({
  p,
  a,
  edit,
  select,
  unit,
}: Pick<Props, 'p' | 'edit' | 'select' | 'unit'> & { a: Piece }) {
  const { rows, lift } = layers(p, a)
  const display = (v: number) =>
    Number((v * (unit === 'cm' ? 100 : unit === 'mm' ? 1000 : 1)).toFixed(unit === 'm' ? 4 : 2))
      .toString()
      .replace('.', ',') +
    ' ' +
    unit
  const issue = rows.some((r) => r.state === 'Mismo nivel' || r.state === 'Se cruzan')
  const slope = rows.some((r) => r.item.zone?.grade)
  return (
    <section className="floor-stack" aria-label="Capas del suelo">
      <div className="stack-head">
        <strong>Capas del suelo</strong>
        <small>De arriba abajo</small>
      </div>
      <div className="stack-list">
        {rows.map(({ item, state, top }) => (
          <button
            type="button"
            key={item.id}
            aria-pressed={item.id === a.id}
            onClick={() => select(item.id)}
            title={'Seleccionar ' + item.label}
          >
            <span>
              <b>{item.label}</b>
              <small>{state}</small>
            </span>
            <span>
              <strong>Tope {display(top)}</strong>
              <small>Base {display(baseY(item, p))}</small>
            </span>
          </button>
        ))}
      </div>
      <div className="stack-base">
        {p.patio ? 'Piedra chispa · referencia' : 'Nivel de referencia'} <b>{display(0)}</b>
      </div>
      {a.kind === 'floor' && (
        <small>La elevación desplaza la losa. El tope incluye el ajuste de acabado del piso.</small>
      )}
      {issue && (
        <p role="status">
          Hay capas que ocupan la misma altura. Selecciona la que debe ir arriba y pulsa «Colocar encima».
        </p>
      )}
      {slope && (
        <p>
          El tope indica la altura máxima en el cruce. Si las pendientes difieren, el apoyo puede dejar huecos.
        </p>
      )}
      <div className="stack-actions">
        {rows.length > 1 && (
          <button
            className="primary"
            disabled={Math.abs(lift - (a.sill ?? 0)) < 1e-7}
            onClick={() => edit({ ...a, sill: lift })}
          >
            Colocar encima
          </button>
        )}
        {Math.abs(a.sill ?? 0) > 1e-7 && <button onClick={() => edit({ ...a, sill: 0 })}>Al suelo</button>}
      </div>
    </section>
  )
}
