import { useState, type ChangeEvent } from 'react'
import type { BudgetEntry, BudgetState, Takeoff } from './budget-data'
import {
  stageBudgetLines, budgetStatuses, calculateBudget, calculatePavers, calculateTakeoff,
  meshBudgetName, paverBudgetName,
} from './budget-data'
import { PAVER_COUNT_MAX } from './model'
import patio from '../config/patio.json'
import './budget.css'

export { createBudget, parseBudgetState } from './budget-data'

interface BudgetProps {
  value: BudgetState
  onChange: (value: BudgetState) => void
  pavers?: {
    count: number
    gap: number
    runs?: number[]
    onCountChange?: (count: number) => void
  }
}

const currency = new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' })
const decimal = new Intl.NumberFormat('es-EC', { maximumFractionDigits: 3 })
const formatMoney = (amount: number | null) => amount === null ? 'Pendiente' : currency.format(amount)
const formatQuantity = (amount: number | null, unit: string) => amount === null
  ? 'Pendiente'
  : `${decimal.format(amount)} ${unit}`

function readNumber(event: ChangeEvent<HTMLInputElement>) {
  const number = event.currentTarget.valueAsNumber
  return Number.isFinite(number) && number >= 0 ? number : null
}

interface NumberInputProps {
  label: string
  value: number | null
  onChange: (value: number | null) => void
  step?: number | 'any'
  max?: number
}

function NumberInput({ label, value, onChange, step = 'any', max }: NumberInputProps) {
  return (
    <input
      aria-label={label}
      type="number"
      inputMode={step === 1 ? 'numeric' : 'decimal'}
      min="0"
      max={max}
      step={step}
      placeholder="Pendiente"
      value={value ?? ''}
      onChange={event => onChange(readNumber(event))}
    />
  )
}

export function Budget({ value, onChange, pavers }: BudgetProps) {
  const count = pavers?.count ?? value.items[paverBudgetName]?.quantity ?? null
  const [wallsOnly, setWallsOnly] = useState(true)
  const lines = stageBudgetLines(value, pavers?.count, wallsOnly)
  const totals = calculateBudget(value, pavers?.count, wallsOnly)
  const amounts = count === null ? null : calculatePavers(count, pavers?.gap ?? patio.pavers.gap, pavers?.runs)
  const materials = calculateTakeoff(value.takeoff)
  const meshQuantity = materials.mesh === null ? null : Math.round(materials.mesh * 1000) / 1000

  function changeLine(name: string, change: Partial<BudgetEntry>) {
    onChange({ ...value, items: { ...value.items, [name]: { ...value.items[name], ...change } } })
  }

  function changeTakeoff(key: keyof Takeoff, next: number | null) {
    onChange({ ...value, takeoff: { ...value.takeoff, [key]: next } })
  }

  return (
    <section className="panel budget-panel" aria-labelledby="budget-heading">
      <div className="budget-heading">
        <div>
          <h2 id="budget-heading">Presupuesto y cantidades</h2>
          <p className="muted">Los montos están en dólares estadounidenses.</p>
        </div>
        <label className="budget-target">
          <span>Presupuesto objetivo (USD)</span>
          <NumberInput
            label="Presupuesto objetivo (USD)"
            value={value.target}
            step={0.01}
            onChange={target => onChange({ ...value, target })}
          />
        </label>
      </div>

      <div className="stage-select" aria-label="Alcance del presupuesto">
        <button className="btn" aria-pressed={wallsOnly} onClick={() => setWallsOnly(true)}>Diseño principal</button>
        <button className="btn" aria-pressed={!wallsOnly} onClick={() => setWallsOnly(false)}>Con alternativas futuras</button>
      </div>
      {wallsOnly && <p className="muted budget-summary">Las partidas adquiridas conservan los precios de referencia disponibles. Ingresa los importes reales y selecciona «Comprado» para sumarlos al pago registrado.</p>}
      <dl className="budget-metrics">
        <div><dt>Proyectado</dt><dd>{formatMoney(totals.projected)}</dd></div>
        <div><dt>Pago registrado</dt><dd>{formatMoney(totals.paid)}</dd></div>
        <div>
          <dt>{totals.remaining !== null && totals.remaining < 0 ? 'Exceso sobre el objetivo' : 'Saldo nominal'}</dt>
          <dd>{formatMoney(totals.remaining === null ? null : Math.abs(totals.remaining))}</dd>
        </div>
      </dl>
      <p className="muted budget-summary">
        {totals.unpriced === 1 ? '1 partida sin cuantificar' : `${totals.unpriced} partidas sin cuantificar`}
        {totals.optional > 0 && ` · ${totals.optional} opcionales fuera de la proyección`}
      </p>
      <dl className="budget-status-totals">
        <div><dt>Seleccionado</dt><dd>{formatMoney(totals.byStatusCents.seleccionado / 100)}</dd></div>
        <div><dt>Estimado</dt><dd>{formatMoney(totals.byStatusCents.estimado / 100)}</dd></div>
        <div><dt>Previsto</dt><dd>{formatMoney(totals.byStatusCents.previsto / 100)}</dd></div>
        {totals.byStatusCents.pendiente > 0 && (
          <div><dt>Pendiente cuantificado</dt><dd>{formatMoney(totals.byStatusCents.pendiente / 100)}</dd></div>
        )}
      </dl>

      <div className="budget-table-wrap">
        <table className="budget-table" aria-label="Partidas del presupuesto">
          <thead>
            <tr>
              <th scope="col">Material o herramienta</th>
              <th scope="col">Cantidad</th>
              <th scope="col">Precio unitario</th>
              <th scope="col">Estado</th>
              <th scope="col">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {lines.map(line => {
              const controlledCount = line.name === paverBudgetName && pavers
              const detail = line.status==='comprado' && line.note.startsWith('adquirido') ? '' : line.note === 'pagado factura'
                ? 'Factura registrada en el presupuesto original'
                : line.note.split('; ')[1] ?? (line.note.startsWith('pendiente ') ? line.note : '')

              return (
                <tr key={line.name}>
                  <th scope="row">
                    {line.name}
                    <small>{line.unit}{detail && ` · ${detail}`}</small>
                  </th>
                  <td data-label="Cantidad">
                    {controlledCount && !pavers?.onCountChange
                      ? <span>{line.quantity}</span>
                      : <NumberInput
                          label={`Cantidad de ${line.name}`}
                          value={line.quantity}
                          step={line.name === paverBudgetName ? 1 : 'any'}
                          max={line.name === paverBudgetName ? PAVER_COUNT_MAX : undefined}
                          onChange={quantity => {
                            const next = line.name === paverBudgetName && quantity !== null
                              ? Math.min(PAVER_COUNT_MAX, Math.round(quantity))
                              : quantity
                            if (controlledCount) pavers?.onCountChange?.(next ?? 0)
                            else changeLine(line.name, { quantity: next })
                          }}
                        />
                    }
                  </td>
                  <td data-label="Precio unitario">
                    <NumberInput
                      label={`Precio unitario de ${line.name} en USD`}
                      value={line.unitPrice}
                      step={0.01}
                      onChange={unitPrice => changeLine(line.name, { unitPrice })}
                    />
                  </td>
                  <td data-label="Estado">
                    <select
                      aria-label={`Estado de ${line.name}`}
                      value={line.status}
                      onChange={event => changeLine(line.name, { status: event.currentTarget.value as BudgetEntry['status'] })}
                    >
                      {Object.entries(budgetStatuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                    </select>
                  </td>
                  <td data-label="Subtotal" className="budget-subtotal">
                    {formatMoney(line.subtotalCents === null ? null : line.subtotalCents / 100)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {!wallsOnly && <><h3 className="budget-quantities-heading">Cantidades de obra</h3>
      <div className="budget-quantities">
        <section aria-labelledby="paver-heading">
          <h4 id="paver-heading">Losetas Español regular</h4>
          <p className="muted">60 × 30 × 8 cm. Separación de {decimal.format((pavers?.gap ?? patio.pavers.gap) * 100)} cm.</p>
          <dl className="budget-measures">
            <div><dt>Piezas</dt><dd>{count ?? 'Pendiente'}</dd></div>
            <div><dt>Superficie de placas</dt><dd>{formatQuantity(amounts?.area ?? null, 'm²')}</dd></div>
            <div><dt>Peso aproximado</dt><dd>{formatQuantity(amounts?.weight ?? null, 'kg')}</dd></div>
            <div><dt>En una sola fila</dt><dd>{formatQuantity(amounts?.linearLength ?? null, 'm')}</dd></div>
            {amounts?.runLengths?.map((length, index) => (
              <div key={index}><dt>Tramo {index + 1}</dt><dd>{formatQuantity(length, 'm')}</dd></div>
            ))}
          </dl>
          <p className="muted">Instalación en pasos separados pendiente de confirmación con Hormipisos.</p>
        </section>
        <section aria-labelledby="mesh-heading">
          <h4 id="mesh-heading">Malla antimaleza</h4>
          <label className="budget-estimate-field">
            Área a cubrir (m²)
            <NumberInput label="Área de malla a cubrir en metros cuadrados" value={value.takeoff.meshArea} onChange={area => changeTakeoff('meshArea', area)} />
          </label>
          <label className="budget-estimate-field">
            Margen por solapes (%)
            <NumberInput label="Margen porcentual por solapes" value={value.takeoff.meshOverlap} onChange={percent => changeTakeoff('meshOverlap', percent)} />
          </label>
          <dl className="budget-measures">
            <div><dt>Área con solapes</dt><dd>{formatQuantity(materials.mesh, 'm²')}</dd></div>
          </dl>
          {meshQuantity !== null && (
            <button className="btn budget-use-estimate" type="button" onClick={() => changeLine(meshBudgetName, { quantity: meshQuantity })}>
              Aplicar al presupuesto
            </button>
          )}
          <p className="muted">La malla reduce la maleza. Para evaluar la estabilidad de la grava se requiere una prueba de compactación.</p>
        </section>
        <section aria-labelledby="gravel-heading">
          <h4 id="gravel-heading">Piedra chispa</h4>
          <label className="budget-estimate-field">
            Área de grava (m²)
            <NumberInput label="Área de grava en metros cuadrados" value={value.takeoff.gravelArea} onChange={area => changeTakeoff('gravelArea', area)} />
          </label>
          <label className="budget-estimate-field">
            Espesor (cm)
            <NumberInput label="Espesor de grava en centímetros" value={value.takeoff.gravelDepthCm} onChange={depth => changeTakeoff('gravelDepthCm', depth)} />
          </label>
          <label className="budget-estimate-field">
            Densidad aparente (kg/m³)
            <NumberInput label="Densidad aparente de grava en kilogramos por metro cúbico" value={value.takeoff.gravelDensity} onChange={density => changeTakeoff('gravelDensity', density)} />
          </label>
          <dl className="budget-measures">
            <div><dt>Volumen</dt><dd>{formatQuantity(materials.gravelVolume, 'm³')}</dd></div>
            <div><dt>Peso estimado</dt><dd>{formatQuantity(materials.gravelWeight, 'kg')}</dd></div>
          </dl>
        </section>
      </div></>}
    </section>
  )
}
