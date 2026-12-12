import { useState } from 'react'
import {
  TreePine,
  Sprout,
  Sun,
  Flower2,
  X,
  LampWallUp,
  Lightbulb,
  Flashlight,
  Minus,
  Download,
  Calculator,
  Trees,
  Leaf,
  Plus,
} from 'lucide-react'
import { zones, trees, emitters, metrics, quantities, defaultPrices, ring, reshape } from './land'
import { patioProject, fmt, type Piece, type Project, type Tool } from './model'
import { base } from './finishes'
import { Field } from './Inspector'
import './outside.css'

const icons = [TreePine, Trees, Sprout, Leaf, Flower2, Trees, Lightbulb, LampWallUp, Flashlight, Minus, Sun]
export function Outside({
  tool,
  activate,
  close,
  costs,
  p,
  save,
}: {
  save: (p: Project) => void
  tool: Tool
  activate: (t: Tool) => void
  close: () => void
  costs: () => void
  p: Project
}) {
  function section(
    title: string,
    mode: string,
    items: Record<string, readonly [string, ...unknown[]]>,
    offset = 0,
  ) {
    return (
      <section>
        <h4>{title}</h4>
        <div className="out-items">
          {Object.entries(items).map(([key, [name, mat]], i) => {
            const t = (mode + ':' + key) as Tool
            const texture = base(String(mat)),
              Icon = icons[i + offset]
            return (
              <button
                key={key}
                aria-pressed={tool === t}
                className={tool === t ? 'on' : ''}
                onClick={() => activate(tool === t ? 'select' : t)}
              >
                {texture ? (
                  <span
                    className={'tile-sample ' + mat}
                    style={{
                      backgroundColor: texture.color,
                      backgroundImage: texture.path ? 'url(' + texture.path + ')' : undefined,
                    }}
                  />
                ) : (
                  <Icon />
                )}
                {name}
              </button>
            )
          })}
        </div>
      </section>
    )
  }
  return (
    <>
      <div className="panel-heading">
        <h2>Exteriores</h2>
        <button title="Cerrar exteriores" onClick={close}>
          <X />
        </button>
      </div>
      <div className="scroll outdoor">
        <button className="addfile" onClick={costs}>
          <Calculator />
          Cantidades y precios
        </button>
        <p className="note">
          {p.patio ? 'El patio conserva sus materiales. Las nuevas zonas son alternativas. ' : ''}Elige un suelo y
          marca las esquinas en el plano. Cierra en el primer punto.
        </p>
        {p.patio && (
          <details>
            <summary>Reutilizar 10,34 m²</summary>
            <p className="note">Recoloca solo las piezas originales. No hace cortes físicos. Puedes deshacer.</p>
            {['Entero', 'Dos cuadrados', 'Asimétrico'].map((name, i) => (
              <button
                key={name}
                className="full"
                onClick={() => {
                  const turf = patioProject({
                    geometry: p.patio!.geometry,
                    mainProposal: ['A', 'B', 'C'][i],
                  }).pieces.filter((a) => a.kind === 'turf')
                  activate('select')
                  save({ ...p, pieces: [...turf, ...p.pieces.filter((a) => a.kind !== 'turf')] })
                }}
              >
                {name}
              </button>
            ))}
          </details>
        )}
        {section('Suelos y caminos', 'zona', zones)}
        {section('Vegetación y macetas', 'flora', trees)}
        {section('Iluminación exterior', 'luz', emitters, 6)}
      </div>
    </>
  )
}
export const outdoorTitle = (tool: Tool) => {
  const [type, key] = tool.split(':')
  return type === 'zona'
    ? zones[key as keyof typeof zones]?.[0]
    : type === 'flora'
      ? trees[key as keyof typeof trees]?.[0]
      : type === 'luz'
        ? emitters[key as keyof typeof emitters]?.[0]
        : undefined
}
export function OutdoorFields({ a, edit, unit }: { a: Piece; edit: (a: Piece) => void; unit: string }) {
  const u = { unit, factor: unit === 'mm' ? 1000 : unit === 'cm' ? 100 : 1 }
  if (a.flora && a.flora.type !== 'pot')
    return (
      <label className="row">
        Con macetero
        <input
          type="checkbox"
          checked={a.flora.potted}
          onChange={(e) => edit({ ...a, flora: { ...a.flora!, potted: e.target.checked } })}
        />
      </label>
    )
  if (a.light || a.kind === 'lamp') {
    const l = a.light || { type: 'wall' as const, kelvin: 2800, power: 112, tilt: 0, on: true }
    return (
      <>
        <h4>Iluminación</h4>
        <label className="row">
          Encendida
          <input
            type="checkbox"
            checked={l.on}
            onChange={(e) => edit({ ...a, light: { ...l, on: e.target.checked } })}
          />
        </label>
        <div className="fields">
          <Field
            label="Temperatura"
            n={l.kelvin}
            unit="K"
            on={(v) => edit({ ...a, light: { ...l, kelvin: v } })}
          />
          <Field label="Flujo" n={l.power} unit="lm" on={(v) => edit({ ...a, light: { ...l, power: v } })} />
          {l.type === 'spot' && (
            <Field label="Inclinación" n={l.tilt} unit="°" on={(v) => edit({ ...a, light: { ...l, tilt: v } })} />
          )}
        </div>
        <p className="note">1800–6500 K · 0–5000 lm. Para luz cálida, 2700–3000 K.</p>
      </>
    )
  }
  if (!a.zone) return null
  const { surface, area, edge, volume } = metrics(a),
    z = a.zone,
    pts = ring(a)
  return (
    <>
      <h4>Terreno</h4>
      <div className="row">
        Área en planta <b>{fmt(area)} m²</b>
      </div>
      <div className="row">
        Superficie <b>{fmt(surface)} m²</b>
      </div>
      <div className="row">
        Perímetro <b>{fmt(edge)} m</b>
      </div>
      <div className="row">
        Volumen <b>{fmt(volume, 3)} m³</b>
      </div>
      <label className="row">
        Borde
        <select
          aria-label="Borde"
          value={z.rim}
          onChange={(e) => edit({ ...a, zone: { ...z, rim: e.target.value as typeof z.rim } })}
        >
          <option value="none">Sin borde</option>
          <option value="stone">Piedra</option>
          <option value="wood">Madera</option>
          <option value="steel">Metal</option>
        </select>
      </label>
      <div className="fields">
        <Field label="Pendiente" unit="%" n={z.grade} on={(v) => edit({ ...a, zone: { ...z, grade: v } })} />
        {z.rim !== 'none' && (
          <Field {...u} label="Alto del borde" n={z.rise} on={(v) => edit({ ...a, zone: { ...z, rise: v } })} />
        )}
      </div>
      <p className="note">La pendiente sigue el ancho. Usa el giro para cambiar su dirección.</p>
      <details>
        <summary>Vértices · {pts.length}</summary>
        {pts.map(([x, y], i) => (
          <div className="vert" key={i}>
            <Field
              {...u}
              label={'X ' + (i + 1)}
              n={x}
              on={(v) =>
                edit(
                  reshape(
                    a,
                    pts.map((pt, j) => (i === j ? [v, y] : pt)),
                  ),
                )
              }
            />
            <Field
              {...u}
              label={'Z ' + (i + 1)}
              n={y}
              on={(v) =>
                edit(
                  reshape(
                    a,
                    pts.map((pt, j) => (i === j ? [x, v] : pt)),
                  ),
                )
              }
            />
            <button
              title="Dividir lado"
              onClick={() => {
                const [u, v] = pts[(i + 1) % pts.length]
                pts.splice(i + 1, 0, [(u + x) / 2, (v + y) / 2])
                edit(reshape(a, pts))
              }}
            >
              <Plus />
            </button>
            <button
              title="Quitar punto"
              disabled={pts.length <= 3}
              onClick={() =>
                edit(
                  reshape(
                    a,
                    pts.filter((_, j) => i !== j),
                  ),
                )
              }
            >
              <Minus />
            </button>
          </div>
        ))}
      </details>
    </>
  )
}

const cash = (v: number) => '$' + fmt(v)
export function Estimate({ p, save, legacy }: { p: Project; save: (p: Project) => void; legacy: () => void }) {
  const [newName, setName] = useState('')
  const data = p.prices || defaultPrices,
    { provider, catalog } = data
  const { items, groundArea, grass, walls, length, total, tiles } = quantities(p)
  const missing = items.filter((i) => i.price === undefined).length
  const change = (v: Partial<typeof data>) => save({ ...p, prices: { ...data, ...v } })
  const providers = Array.from(
    new Set(['Ferrisariato', 'Promart', 'Grifine', 'Hormipisos', ...Object.keys(catalog), provider]),
  )
  function csv() {
    const cell = (v: string) => '"' + (/^[=+@\-\t\r]/.test(v) ? "'" : '') + v.replaceAll('"', '""') + '"'
    const list = [
      ['Proveedor', 'Material', 'Unidad', 'Cantidad', 'Unitario USD', 'Importe USD'],
      ...items.map((i) => [
        provider,
        i.name,
        i.unit,
        fmt(i.qty, 4),
        i.price === undefined ? '' : fmt(i.price, 4),
        i.cost === undefined ? '' : fmt(i.cost),
      ]),
      [provider, 'Subtotal cotizado', '', '', '', fmt(total)],
    ]
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob(['\uFEFF' + list.map((row) => row.map(cell).join(';')).join('\r\n')], {
        type: 'text/csv;charset=utf-8',
      }),
    )
    a.download = p.name + ' - ' + provider + '.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  }
  return (
    <div className="estimate">
      <div className="est-head">
        <select aria-label="Proveedor" value={provider} onChange={(e) => change({ provider: e.target.value })}>
          {providers.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const s = newName.trim()
            if (!s || Object.hasOwn(Object.prototype, s)) return
            change({ provider: s, catalog: { ...catalog, [s]: catalog[s] || {} } })
            setName('')
          }}
        >
          <input
            placeholder="Nuevo proveedor"
            value={newName}
            maxLength={64}
            onChange={(e) => setName(e.target.value)}
          />
          <button title="Añadir proveedor">
            <Plus />
          </button>
        </form>
        {p.patio && <button onClick={legacy}>Presupuesto original</button>}
        <button className="primary" onClick={csv}>
          <Download />
          CSV
        </button>
      </div>
      <div className="est-totals">
        {[
          ['Pisos y zonas', groundArea, 'm²'],
          ['Césped', grass, 'm²'],
          ['Longitud de muros', length, 'm'],
          ['Muros netos · 1 cara', walls, 'm²'],
        ].map(([t, n, u]) => (
          <div key={t}>
            {t}
            <strong>
              {fmt(+n)} {u}
            </strong>
          </div>
        ))}
      </div>
      <details>
        <summary>Supuestos de cálculo</summary>
        <div className="est-head">
          <Field label="Rendimiento" n={data.coverage} unit="m²/L" on={(v) => change({ coverage: v })} />
          <Field label="Manos" n={data.coats} unit="" on={(v) => change({ coats: v })} />
          <Field label="Largo de pieza" n={data.tileW} on={(v) => change({ tileW: v })} />
          <Field label="Ancho de pieza" n={data.tileD} on={(v) => change({ tileD: v })} />
        </div>
        <p>
          Se descuenta cada vano. Se estima una cara de todos los muros. Pavimento modular de {fmt(tiles)} m² sin
          desperdicio. Los volúmenes usan el espesor vertical. Las capas superpuestas se suman por separado.
        </p>
      </details>
      <p>
        Estimación por proveedor en USD. Deja vacíos los precios desconocidos. Para material reutilizado sin costo
        ingresa 0. No incluye mano de obra ni certifica cantidades de obra.
      </p>
      <div className="est-list">
        <div className="est-row">
          <b>Material</b>
          <b>Cantidad</b>
          <b>$/unidad</b>
          <b>Importe</b>
        </div>
        {items.map((i) => (
          <div className="est-row" key={provider + i.key}>
            <span>{i.name}</span>
            <span>
              {fmt(i.qty, i.unit === 'ud' ? 0 : 3)} {i.unit}
            </span>
            <input
              type="number"
              step="any"
              min="0"
              max="10000000"
              aria-label={'Precio de ' + i.name}
              placeholder="Sin precio"
              key={i.price ?? 'empty'}
              defaultValue={i.price ?? ''}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
              }}
              onBlur={(e) => {
                const el = e.currentTarget,
                  next = { ...catalog[provider] }
                if (!el.validity.valid) {
                  el.value = String(i.price ?? '')
                  return
                }
                if (el.value === '') delete next[i.key]
                else next[i.key] = el.valueAsNumber
                if (next[i.key] !== i.price) change({ catalog: { ...catalog, [provider]: next } })
              }}
            />
            <span>{i.cost === undefined ? '—' : cash(i.cost)}</span>
          </div>
        ))}
      </div>
      {!items.length && <p>Añade elementos o dibuja un área para calcular cantidades.</p>}
      <div className="est-foot">
        {missing ? 'Subtotal · ' + missing + ' sin precio' : 'Total estimado'} <b>{cash(total)}</b>
      </div>
    </div>
  )
}
