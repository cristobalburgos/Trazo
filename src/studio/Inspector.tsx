import { storey } from './levels'
import { selectionFor, fromKey, updateOriginal, choice, mounting } from './originals/catalog'
import { Options } from './originals/Originals'
import { StairFields } from './StairFields'
import { FixtureFields } from './FixtureFields'
import { fixturePreset } from './fixtures'
import { LayerPanel } from './LayerPanel'
import { isSurface } from './land'
import { OutdoorFields, outdoorTitle } from './Outside'
import { defaultAsset, catalog } from './finishes'
import { PaintBucket } from 'lucide-react'
import { useState } from 'react'
import { Copy, Trash2, ChevronDown, Layers3, Box, Scan, Scaling } from 'lucide-react'
import { type Piece, type Project, type Tool, type V, rooms, fmt, angle, patio } from './model'
import { bounds } from './actions'
import { tools } from './LibraryPanel'
import { geometryFields } from '../model'
import { asset } from '../asset'
import { CeilingFields } from './CeilingFields'
export function Field({
  label,
  n,
  on,
  unit = 'm',
  factor = 1,
}: {
  label: string
  n: number
  on: (v: number) => void
  unit?: string
  factor?: number
}) {
  const value = +(n * factor).toFixed(4)
  return (
    <label className="field2">
      {label}
      <span>
        <input
          key={value}
          aria-label={label}
          type="number"
          step="any"
          defaultValue={value}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
            if (e.key === 'Escape') {
              e.currentTarget.value = String(value)
              e.currentTarget.blur()
            }
          }}
          onBlur={(e) => {
            const num = e.target.valueAsNumber
            e.target.value = String(value)
            if (Number.isFinite(num) && num !== value) on(num / factor)
          }}
        />
        {unit}
      </span>
    </label>
  )
}
export type Props = {
  select: (id: string) => void
  paint: () => void
  p: Project
  save: (p: Project) => void
  id: string
  tool: Tool
  edit: (a: Piece) => void
  erase: () => void
  duplicate: () => void
  put: (t: Tool, a: V, b: V, h?: number, d?: number) => void
  unit: string
  level?: string
}
export function Inspector({ p, save, id, tool, edit, erase, duplicate, put, unit, paint, select, level }: Props) {
  const a = p.pieces.find((i) => i.id === id),
    all = rooms(p),
    room = all.find((r) => r.id === id),
    b = bounds(p)
  const [cfg, set] = useState({ x: 0, z: 0, w: 4, d: 3, h: 2.7, t: 0.15 })
  const u = { unit, factor: unit === 'cm' ? 100 : unit === 'mm' ? 1000 : 1 }
  const picker = p.patio && (
    <div>
      <h4>Muros del patio</h4>
      <select aria-label="Muros del patio" className="nameinput" value={id} onChange={(e) => select(e.target.value)}>
        <option value="">Selecciona un muro o vano</option>
        {p.pieces
          .filter((o) => o.kind === 'wall' || o.host)
          .map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
              {o.patioWall?.adopted ? ' · conservado' : ''} · {fmt(o.height)} m
            </option>
          ))}
      </select>
    </div>
  )
  const rename = (name: string, fn: (s: string) => void) => (
    <input
      aria-label="Nombre"
      key={id + name}
      className="nameinput"
      defaultValue={name}
      maxLength={90}
      onBlur={(e) => {
        const v = e.target.value.trim()
        if (v && name !== v) fn(v)
        else e.target.value = name
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
      }}
    />
  )
  if (tool !== 'select' && tool !== 'hand' && tool !== 'measure') {
    const block = tool.startsWith('zona:') || tool === 'floor' || tool === 'room' || tool === 'ceiling',
      linear = ['wall', 'beam', 'slats', 'panel', 'stair'].includes(tool)
    return (
      <div className="props">
        <h3>
          {tool.startsWith('model:')
            ? fromKey(tool.slice(6))?.base.name??defaultAsset(p.resources, tool.slice(6))?.name
            : tool.startsWith('fx:')
              ? fixturePreset(tool.slice(3))?.name
            : outdoorTitle(tool) || tools.flatMap((g) => g[1]).find((x) => x[0] === tool)?.[1]}
        </h3>
        <p className="note">
          {tool.startsWith('zona:')
            ? 'Marca al menos 3 puntos y pulsa Cerrar zona. También puedes insertar un rectángulo exacto.'
            : block || linear
              ? 'Dibuja con dos puntos en el plano o introduce las medidas aquí.'
              : tool === 'door' || tool === 'window' || tool === 'opening'
                ? 'Pulsa sobre el muro donde quieres abrir el hueco.'
                : 'Pulsa en el suelo para colocar la pieza.'}
        </p>
        <div className="fields">
          {(['x', 'z', 'w', 'd', 'h', 't'] as const)
            .filter(
              (k) =>
                k === 'x' ||
                k === 'z' ||
                (k === 'w' && (block || linear)) ||
                (k === 'd' && block) ||
                ((k === 'h' || k === 't') && ((linear && tool !== 'slats' && tool !== 'panel') || tool === 'room')) ||
                (k === 'h' && tool === 'stair') ||
                (k === 'h' && tool === 'ceiling'),
            )
            .filter((k) => !(k === 't' && tool === 'stair'))
            .map((k) => (
              <Field
                key={k}
                {...u}
                label={
                  {
                    x: 'Origen X',
                    z: 'Origen Z',
                    w: 'Largo',
                    d: 'Fondo',
                    h: tool === 'ceiling' ? 'Altura libre + 0,1' : tool === 'stair' ? 'Altura total' : 'Altura',
                    t: 'Espesor',
                  }[k]
                }
                n={cfg[k]}
                on={(v) => set({ ...cfg, [k]: v })}
              />
            ))}
        </div>
        <button
          className="primary full"
          onClick={() => put(tool, [cfg.x, cfg.z], [cfg.x + cfg.w, cfg.z + (block ? cfg.d : 0)], cfg.h, cfg.t)}
        >
          Insertar por medidas
        </button>
      </div>
    )
  }
  const paintBtn = (
    <button className="paint-btn" onClick={paint}>
      <PaintBucket />
      Editar materiales
    </button>
  )
  if (room)
    return (
      <div className="props">
        <h3>Recinto detectado</h3>
        {paintBtn}
        {rename(room.label, (v) => save({ ...p, names: { ...p.names, [id]: v } }))}
        <p>Área a ejes · {fmt(room.area)} m²</p>
        <p>Perímetro · {fmt(room.perimeter)} m</p>
      </div>
    )
  if (a) {
    const selectedOriginal=selectionFor(a)
    const fixed = ['turf', 'lamp'].includes(a.kind),
      wall = a.kind === 'wall'
    const patch = (changes: Partial<Piece>) => {
      const next = { ...a, ...changes }

      if(selectedOriginal && selectedOriginal.base.placement==='ceiling' && changes.height!==undefined && changes.sill===undefined)
        next.sill=Math.max(0,(a.sill??0)+a.height-next.height)
      if (next.garden) next.garden = { ...next.garden, width: next.width, depth: next.depth, thickness: next.height }
      edit(next)
    }
    const field = (key: 'x' | 'z' | 'width' | 'height' | 'depth' | 'offset' | 'sill', label: string) => (
      <Field
        {...u}
        label={label}
        n={a[key] ?? 0}
        on={(v) => patch({ [key]: v })}
      />
    )
    return (
      <div className="props">
        <h3>Propiedades</h3>
        {(wall || a.host) && picker}
        {a.patioWall?.adopted && (
          <p className="note">Se conservó tu muro en el tramo coincidente, con sus medidas y acabados.</p>
        )}
        {selectedOriginal?<div className="og-inspector">
          <strong>Trazo Originals · {mounting[selectedOriginal.base.placement]}</strong>
          <Options v={selectedOriginal} change={v=>edit(updateOriginal(a,v))}/>
          <button onClick={()=>edit(updateOriginal(a,choice(selectedOriginal.base,1,selectedOriginal.finish)))}>Tamaño original</button>
          {a.finishes&&Object.keys(a.finishes).length>0&&<small>Hay materiales manuales aplicados.</small>}
          {paintBtn}
        </div>:a.model && (
          <div className="origin">
            {catalog[a.model] ? catalog[a.model].source + ' · ' + catalog[a.model].license : 'Archivo personal'}
            <button
              onClick={() => {
                const { width, height, depth } = defaultAsset(p.resources, a.model!)!
                patch({ width, height, depth })
              }}
            >
              Tamaño original
            </button>
          </div>
        )}
        {['zone', 'wall', 'floor', 'beam', 'column', 'door', 'window', 'ceiling', 'slats', 'stair'].includes(a.kind) &&
          paintBtn}
        {rename(a.label, (label) => patch({ label }))}
        {fixed ? (
          <p className="note">
            Medida de referencia · {fmt(a.width)} × {fmt(a.depth)} m
            {a.kind === 'turf' && field('sill', 'Elevación')}
          </p>
        ) : (
          <div className="fields">
            {field('width', wall ? 'Longitud' : a.kind === 'stair' ? 'Largo' : 'Ancho')}
            {!a.host &&
              field('depth', wall ? 'Espesor' : a.kind === 'stair' && a.stair?.type === 'recta' ? 'Ancho' : 'Fondo')}
            {!['pot', 'table'].includes(a.kind) &&
              field(
                'height',
                isSurface(a)
                  ? 'Espesor'
                  : a.kind === 'ceiling'
                    ? 'Canto'
                    : a.kind === 'stair'
                      ? 'Altura total'
                      : 'Altura',
              )}
            {(isSurface(a) ||
              a.flora ||
              a.light ||
              a.host ||
              ['beam', 'floor', 'asset', 'ceiling', 'slats'].includes(a.kind)) &&
              field('sill', a.kind === 'ceiling' ? 'Altura del cielo' : 'Elevación')}
          </div>
        )}
        {isSurface(a) && <LayerPanel p={p} a={a} edit={edit} select={select} unit={unit} />}
        <OutdoorFields a={a} edit={edit} unit={unit} />
        <CeilingFields a={a} patch={patch} u={u} />
        <StairFields a={a} patch={patch} u={u} />
        <FixtureFields a={a} patch={patch} />
        <h4>Posición</h4>
        <div className="fields">
          {a.host ? (
            field('offset', 'Centro desde inicio')
          ) : (
            <>
              {field('x', 'Centro X')}
              {a.kind !== 'lamp' && field('z', 'Centro Z')}
              {a.kind !== 'lamp' && (
                <Field
                  label="Giro"
                  n={angle(a)}
                  unit="°"
                  on={(v) => patch({ rotation: (-(v % 360) * Math.PI) / 180 })}
                />
              )}
            </>
          )}
        </div>
        {!!a.patioWall?.posts.length && (
          <details>
            <summary>
              Pilares del muro <ChevronDown />
            </summary>
            <p className="note">Distancia desde el inicio del muro hasta el centro de cada pilar.</p>
            <div className="fields">
              {a.patioWall.posts.map((f, i) => (
                <Field
                  {...u}
                  key={i}
                  label={'Pilar ' + (i + 1)}
                  n={f * a.width}
                  on={(v) => {
                    const info = a.patioWall!
                    patch({
                      patioWall: {
                        ...info,
                        posts: info.posts.map((n, j) => (i === j ? Math.min(1, Math.max(0, v / a.width)) : n)),
                      },
                    })
                  }}
                />
              ))}
            </div>
          </details>
        )}
        {[
          'plant',
          'fixture',
          'wall',
          'door',
          'window',
          'floor',
          'column',
          'beam',
          'ceiling',
          'slats',
          'stair',
        ].includes(a.kind) && (
          <label className="row">
            {a.kind === 'ceiling' ? 'Color de estructura' : 'Color'}
            <input
              type="color"
              value={a.color}
              onChange={(e) =>
                patch({ color: e.target.value, finishes: a.kind === 'ceiling' ? a.finishes : undefined })
              }
            />
          </label>
        )}
        {p.patio &&
          a.kind === 'table' &&
          (['finish', 'cloth'] as const).map((k) => (
            <label className="row" key={k}>
              {k === 'finish' ? 'Pintura' : 'Mantel'}
              <select value={p.patio![k]} onChange={(e) => save({ ...p, patio: { ...p.patio!, [k]: e.target.value } })}>
                {(k === 'finish'
                  ? ['Grafito', 'Arena', 'Verde original']
                  : ['Lino crudo', 'Terracota', 'Sin mantel', 'Original']
                ).map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          ))}
        {a.kind === 'bed' && (
          <label className="row">
            Límite
            <select value={a.border} onChange={(e) => patch({ border: e.target.value as Piece['border'] })}>
              {['Concreto bajo', 'Bloques bajos', 'Sin borde'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        )}
        <div className="row actions">
          {!fixed && !a.host && a.kind !== 'bed' && (
            <button onClick={duplicate}>
              <Copy />
              Duplicar
            </button>
          )}
          <button onClick={erase}>
            <Trash2 />
            Eliminar
          </button>
        </div>
        {a.host && (
          <p className="note">La posición se mide desde el primer extremo del muro hasta el centro del hueco.</p>
        )}
      </div>
    )
  }
  const turf = p.pieces.filter((a) => a.kind === 'turf').reduce((r, a) => r + a.width * a.depth, 0)
  return (
    <div className="props summary">
      <h3>Propiedades del proyecto</h3>
      <div className="row">
        <span>
          <Layers3 /> Planta
        </span>
        <b>{storey(p, level).name}</b>
      </div>
      <div className="row">
        <span>
          <Scan /> {p.patio ? 'Área principal' : 'Área a ejes'}
        </span>
        <b>{fmt(p.patio ? patio.area : all.reduce((s, r) => s + r.area, 0))} m²</b>
      </div>
      <div className="row">
        <span>
          <Scaling /> Dimensiones
        </span>
        <b>{p.patio ? '7,90 × 5,71' : p.pieces.length ? fmt(b.w) + ' × ' + fmt(b.d) : '0 × 0'} m</b>
      </div>
      <div className="row">
        <span>
          <Box /> Elementos
        </span>
        <b>{p.pieces.length}</b>
      </div>
      {p.patio && (
        <>
          {picker}
          {!!p.patio.skippedOpenings && (
            <p className="note">
              Al convertir el patio se omitieron {p.patio.skippedOpenings} vanos de referencia por falta de espacio o
              por coincidir con otro vano. Revisa la fachada.
            </p>
          )}
          <h4>Materiales del patio</h4>
          {[
            ['Piedra chispa', 'Gris azulado', 'url(' + asset('/materiales/piedra-color.webp') + ')'],
            ['Césped sintético', fmt(turf) + ' m²', '#77974a'],
            ['Cuarzo y látex', 'Blanco puro', 'url(' + asset('/materiales/estuco-color.webp') + ')'],
            ['Búho Nocturno', 'EZ4382', '#44494f'],
          ].map(([name, n, c]) => (
            <div className="row sw" key={name}>
              <span>
                <i style={{ background: c, backgroundSize: 'cover' }} />
                {name}
              </span>
              <small>{n}</small>
            </div>
          ))}
          <details>
            <summary>
              Cotas provisionales
              <ChevronDown />
            </summary>
            <p className="note">
              Las medidas del levantamiento son provisionales. Selecciona cada muro o vano para ajustarlo y comprueba
              las cotas en obra.
            </p>
            {geometryFields
              .filter((f) => ['laundryLength', 'drainZ', 'pillarWidth'].includes(f.key))
              .map((f) => (
                <Field
                  {...u}
                  key={f.key}
                  label={f.label}
                  n={p.patio!.geometry[f.key]}
                  on={(v) =>
                    save({
                      ...p,
                      patio: {
                        ...p.patio!,
                        geometry: { ...p.patio!.geometry, [f.key]: Math.min(f.max, Math.max(f.min, v)) },
                      },
                    })
                  }
                />
              ))}
          </details>
        </>
      )}
    </div>
  )
}
