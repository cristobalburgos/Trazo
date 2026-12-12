import { useState, useRef, type ReactNode } from 'react'
import {
  Upload,
  Search,
  Box,
  X,
  Check,
  RotateCcw,
  Bookmark,
  PaintBucket,
  Eye,
  EyeOff,
  Lock,
  LockOpen,
  Group,
  Ungroup,
  RotateCw,
  Copy,
  Trash2,
  TriangleAlert,
} from 'lucide-react'
import { catalog, defaultAsset, surfaces, base, materialKinds, sampleFinish, type Finish, type Media } from './finishes'
import { type Piece, type Project, type Tool, fmt, uid } from './model'
import { collision, groupChange, transform, lineUp } from './transforms'
import { texture } from './files'
import { tools, Thumb } from './LibraryPanel'
import { asset } from '../asset'
type Common = { p: Project; save: (next: Project) => void; warn: (s: string) => void; close: () => void }
function Heading({ name, close }: { name: string; close: () => void }) {
  return (
    <div className="panel-heading">
      <h2>{name}</h2>
      <button title="Ocultar biblioteca" onClick={close}>
        <X />
      </button>
    </div>
  )
}
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
export function Objects({
  p,
  add,
  warn,
  close,
  activate,
  tool,
}: {
  p: Project
  add: (key: string, meta: Media) => void
  warn: (msg: string) => void
  close: () => void
  activate: (t: Tool) => void
  tool: Tool
}) {
  const [q, query] = useState(''),
    [cat, category] = useState('Todos'),
    [busy, busySet] = useState(false)
  const ref = useRef<HTMLInputElement>(null)
  const custom = Object.entries(p.resources)
    .filter(([, m]) => m.type === 'model')
    .map(([key, m]) => ({ ...m, key, tags: '', path: m.thumb, category: 'Mis modelos' }))
  const items = [
    ...custom,
    ...Object.entries(catalog).map(([key, m]) => ({ ...m, key, path: asset('/thumbs/' + key + '.webp') })),
  ]
  const choices = ['Todos', ...new Set(items.map((m) => m.category)), 'Básicos']
  const matches = (text: string) => normalize(text).includes(normalize(q))
  const shown = items.filter(
    (m) => (cat === 'Todos' || cat === m.category) && matches([m.name, m.tags, m.category].join(' ')),
  )
  const basics = ['Todos', 'Básicos'].includes(cat)
    ? tools
        .slice(4)
        .flatMap((g) => g[1])
        .filter(([, title]) => matches(title))
    : []
  function tile(t: Tool, label: string, img: ReactNode, info: string) {
    return (
      <button
        key={t}
        title={label + ' · ' + info}
        className={tool === t ? 'on' : ''}
        draggable
        onDragStart={(e) => e.dataTransfer.setData('trazo', t)}
        onClick={() => activate(t)}
      >
        {img}
        <span>{label}</span>
        <small>{info}</small>
      </button>
    )
  }
  return (
    <>
      <Heading name="Objetos" close={close} />
      <label className="search">
        <Search />
        <input
          placeholder="Buscar sofá, cama, planta…"
          aria-label="Buscar objetos"
          value={q}
          onChange={(e) => query(e.target.value)}
        />
      </label>
      <div className="catalog-controls">
        <select aria-label="Categoría" value={cat} onChange={(e) => category(e.target.value)}>
          {choices.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <button
          className="addfile"
          title="Selecciona un GLB o un GLTF junto con sus archivos BIN e imágenes, hasta 16 MB"
          disabled={busy}
          onClick={() => ref.current?.click()}
        >
          <Upload />
          {busy ? 'Cargando…' : 'GLB / GLTF'}
        </button>
      </div>
      <input
        ref={ref}
        hidden
        type="file"
        aria-label="Modelo GLB o GLTF"
        multiple
        accept=".glb,.gltf,.bin,.webp,.png,.jpeg,.jpg"
        onChange={async (e) => {
          const files = Array.from(e.target.files || [])
          e.target.value = ''
          if (!files.length) return
          busySet(true)
          try {
            const { importModel } = await import('./meshes')
            const { key, meta } = await importModel(files)
            add(key, meta)
            category('Mis modelos')
            query('')
          } catch (e) {
            warn(e instanceof SyntaxError ? 'Modelo dañado o incompatible.' : (e as Error).message)
          } finally {
            busySet(false)
          }
        }}
      />
      <div className="catalog-info">{shown.length + basics.length} objetos · Pulsa o arrastra a la vista</div>
      <div className="scroll catalog-scroll">
        <div className="tiles products">
          {shown.map((m) =>
            tile(
              `model:${m.key}`,
              m.name,
              m.path ? <img loading="lazy" draggable={false} src={m.path} alt="" /> : <Box />,
              fmt(m.width) + ' × ' + fmt(m.depth) + ' m',
            ),
          )}
          {basics.map(([t, label]) => tile(t, label, <Thumb t={t} />, 'Trazo'))}
        </div>
        {!shown.length && !basics.length && <p className="note">Prueba otra categoría o palabra.</p>}
      </div>
    </>
  )
}

export function canPaint(a?: Piece, id = '') {
  return (
    id.startsWith('r-') ||
    (!!a && ['zone', 'asset', 'wall', 'floor', 'beam', 'column', 'door', 'window', 'ceiling', 'slats'].includes(a.kind))
  )
}
const slotNames: Record<string, string> = {
  carpetBlue: 'Tapizado azul',
  carpet: 'Tapizado',
  carpetDarker: 'Borde',
  metal: 'Metal',
  metalDark: 'Metal oscuro',
  wood: 'Madera',
  carpetWhite: 'Tejido blanco',
  leaf: 'Hojas',
  plant: 'Planta',
  glass: 'Cristal',
  ceramic: 'Cerámica',
}
// Keep incomplete digits local. Only a complete, validated entry updates the project.
function ColorCodes({
  color,
  commit,
  warn,
}: {
  color: string
  commit: (next: string) => void
  warn: (message: string) => void
}) {
  const [draft, setDraft] = useState<{ field: number; text: string }>()
  return (
    <div className="color-codes">
      {['HEX', 'R', 'G', 'B'].map((label, i) => {
        const index = i * 2 - 1
        const value = i === 0 ? color.toUpperCase() : String(parseInt(color.slice(index, index + 2), 16))
        return (
          <label key={label}>
            {label}
            <input
              type="text"
              inputMode={i ? 'numeric' : 'text'}
              aria-label={['Código HEX', 'Rojo', 'Verde', 'Azul'][i]}
              autoComplete="off"
              spellCheck={false}
              value={draft?.field === i ? draft.text : value}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => setDraft({ field: i, text: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
                if (e.key === 'Escape') {
                  e.stopPropagation()
                  setDraft(undefined)
                  e.currentTarget.select()
                }
              }}
              onBlur={() => {
                if (draft?.field !== i) return
                const v = draft.text.trim()
                setDraft(undefined)
                if (i ? !/^\d{1,3}$/.test(v) || Number(v) > 255 : !/^#?[a-f0-9]{6}$/i.test(v)) {
                  warn(i ? 'Usa un número entero de 0 a 255.' : 'Escribe seis dígitos HEX, por ejemplo #E3E2DD.')
                  return
                }
                const next = i
                  ? color.slice(0, index) + Number(v).toString(16).padStart(2, '0') + color.slice(index + 2)
                  : '#' + v.replace(/^#/, '').toLowerCase()
                if (next !== color.toLowerCase()) commit(next)
              }}
            />
          </label>
        )
      })}
    </div>
  )
}

export function Materials({ p, id, save, warn, close }: { id: string } & Common) {
  const a = p.pieces.find((o) => o.id === id),
    room = id.startsWith('r-')
  const enabled = canPaint(a, id) && !a?.locked
  const [slot, face] = useState('all'),
    [q, search] = useState(''),
    [kind, pick] = useState('Todos'),
    [name, rename] = useState('')
  const ref = useRef<HTMLInputElement>(null)
  const slots = a?.model
    ? defaultAsset(p.resources, a.model).slots
    : a?.asset?.parts.map((_, i) => 'Pieza ' + (i + 1)) || []
  const f = room ? p.floors[id] : a?.finishes?.[slot] || a?.finishes?.all
  const current = f || sampleFinish('paint', a?.color || '#dfc8a8')
  const images = Object.entries(p.resources).filter(([, el]) => el.type === 'image')
  const textureTitle = f ? base(f.key)?.name || p.resources[f.key]?.name : 'Original'
  function apply(next?: Finish, project = p) {
    if (!enabled) {
      warn('Selecciona un mueble, una superficie o un muro editable.')
      return
    }
    if (room) {
      const floors = { ...project.floors }
      if (next) floors[id] = next
      else delete floors[id]
      save({ ...project, floors })
      return
    }
    const finishes: Record<string, Finish> = slot === 'all' ? {} : { ...a?.finishes }
    if (next) finishes[slot] = next
    else delete finishes[slot]
    save(groupChange(project, [id], (o) => ({ ...o, finishes })))
  }
  function swatch(label: string, v: Finish, image?: string | null) {
    if (q && !normalize(label + ' ' + (base(v.key)?.category || '')).includes(normalize(q))) return null
    if (kind !== 'Todos' && base(v.key)?.category !== kind) return null
    return (
      <button
        key={label + v.key}
        aria-label={label}
        title={label}
        className={f?.key === v.key ? 'chosen' : ''}
        onClick={() => apply(v)}
      >
        <span style={{ backgroundColor: v.color, backgroundImage: image ? 'url(' + image + ')' : undefined }}>
          {f?.key === v.key && <Check />}
        </span>
        {label}
      </button>
    )
  }
  function field(key: 'scale' | 'rough' | 'metal' | 'rotation' | 'repeat', label: string, min: number, max: number) {
    const v = current[key]
    return (
      <label>
        {label}
        <input
          aria-label={label}
          type="number"
          step="any"
          min={min}
          max={max}
          key={slot + v}
          defaultValue={v}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
          onBlur={(e) => {
            const val = e.currentTarget.valueAsNumber
            e.currentTarget.value = String(v)
            if (val === v) return
            if (!Number.isFinite(val) || val < min || val > max) {
              warn('Usa un valor entre ' + min + ' y ' + max + '.')
              return
            }
            apply({ ...current, [key]: val })
          }}
        />
      </label>
    )
  }
  return (
    <>
      <Heading name="Materiales" close={close} />
      {enabled ? (
        <div className="surface-head">
          <span>{a?.label || 'Piso de la habitación'}</span>
          {a && (
            <select aria-label="Superficie" value={slot} onChange={(e) => face(e.target.value)}>
              <option value="all">Todo el elemento</option>
              {a.kind === 'wall' && (
                <>
                  <option value="front">Cara A</option>
                  <option value="back">Cara B</option>
                  <option value="top">Coronación</option>
                </>
              )}
              {['floor', 'beam', 'column'].includes(a.kind) && <option value="top">Cara superior</option>}
              {slots.map((s, i) => (
                <option key={i} value={'part' + i}>
                  {i + 1} · {slotNames[s] || s}
                </option>
              ))}
            </select>
          )}
        </div>
      ) : (
        <p className="catalog-info">Selecciona un mueble, piso o muro editable para aplicar un acabado.</p>
      )}
      <div className="scroll">
        {enabled && (
          <div className="finish-form">
            <div className="row">
              <b>{textureTitle}</b>
              <button title="Restaurar acabado" onClick={() => apply()}>
                <RotateCcw />
              </button>
            </div>
            <div className="properties-grid">
              <label>
                Color
                <input
                  type="color"
                  value={current.color}
                  onChange={(e) => apply({ ...current, color: e.target.value })}
                />
              </label>
              {field('rough', 'Rugosidad', 0, 1)}
              <ColorCodes color={current.color} commit={(color) => apply({ ...current, color })} warn={warn} />
              {field('metal', 'Metalizado', 0, 1)}
              {field('scale', 'Escala (m)', 0.02, 50)}
              {field('rotation', 'Giro (°)', -360, 360)}
              {field('repeat', 'Repetición', 0.1, 50)}
            </div>
            <form
              className="savefinish"
              onSubmit={(e) => {
                e.preventDefault()
                if (!name.trim()) return
                save({ ...p, palette: { ...p.palette, [name.trim()]: current } })
                rename('')
                warn('Material guardado en este proyecto.')
              }}
            >
              <input
                value={name}
                onChange={(e) => rename(e.target.value)}
                placeholder="Nombre del material"
                required
                maxLength={48}
              />
              <button title="Guardar material">
                <Bookmark />
              </button>
            </form>
            <button className="addfile" onClick={() => ref.current?.click()}>
              <Upload />
              Importar textura
            </button>
            <input
              hidden
              type="file"
              aria-label="Imagen de textura"
              ref={ref}
              accept="image/png,image/webp,image/jpeg"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (!file) return
                try {
                  const { key, meta } = await texture(file)
                  apply(sampleFinish(key), { ...p, resources: { ...p.resources, [key]: meta } })
                } catch {
                  warn('Elige una textura PNG, JPG o WebP válida de hasta 8 MB.')
                }
              }}
            />
          </div>
        )}
        <label className="search">
          <Search />
          <input value={q} onChange={(e) => search(e.target.value)} placeholder="Buscar material" />
        </label>
        <div className="kinds" role="group" aria-label="Tipo de material">
          {['Todos', ...materialKinds].map((k) => (
            <button key={k} className={k === kind ? 'on' : ''} aria-pressed={k === kind} onClick={() => pick(k)}>
              {k}
            </button>
          ))}
        </div>
        <div className="finishes">
          {Object.entries(p.palette).map(([label, v]) =>
            swatch(label, v, base(v.key)?.path || p.resources[v.key]?.thumb),
          )}
          {images.map(([key, m]) => swatch(m.name, sampleFinish(key), m.thumb))}
          {surfaces.map((s) => swatch(s.name, s.default, s.path))}
        </div>
      </div>
    </>
  )
}
export function Manipulation({
  p,
  ids,
  save,
  duplicate,
  erase,
  paint,
}: {
  p: Project
  ids: string[]
  save: (v: Project) => void
  duplicate: () => void
  erase: () => void
  paint: () => void
}) {
  const active = p.pieces.filter((o) => ids.includes(o.id)),
    many = ids.length > 1
  const locked = active.some((a) => a.locked),
    hidden = active.some((a) => a.hidden)
  const grouped = active.some((a) => a.group),
    overlap = collision(p, ids)
  const patch = (changes: Partial<Piece>) => save(groupChange(p, ids, (a) => ({ ...a, ...changes })))
  return (
    <div className="manip">
      {many && <h3>{active.length} objetos seleccionados</h3>}
      <div className="quick">
        <button title={locked ? 'Desbloquear' : 'Bloquear'} onClick={() => patch({ locked: !locked })}>
          {locked ? <Lock /> : <LockOpen />}
          {locked ? 'Desbloquear' : 'Bloquear'}
        </button>
        <button title={hidden ? 'Mostrar' : 'Ocultar'} onClick={() => patch({ hidden: !hidden })}>
          {hidden ? <EyeOff /> : <Eye />}
          {hidden ? 'Mostrar' : 'Ocultar'}
        </button>
      </div>
      {!locked && (
        <>
          <div className="quick">
            {many ? (
              <button onClick={() => patch({ group: grouped ? undefined : uid() })}>
                {grouped ? <Ungroup /> : <Group />}
                {grouped ? 'Desagrupar' : 'Agrupar'}
              </button>
            ) : (
              <button onClick={paint}>
                <PaintBucket />
                Materiales
              </button>
            )}
            <button onClick={() => save(transform(p, ids, -Math.PI / 4))}>
              <RotateCw />
              Girar 45°
            </button>
            <button onClick={() => save(transform(p, ids, 0, 0.9))}>−10 %</button>
            <button onClick={() => save(transform(p, ids, 0, 1.1))}>+10 %</button>
            {many &&
              (['x', 'z'] as const).map((axis) => (
                <button key={axis} onClick={() => save(lineUp(p, ids, axis))}>
                  Alinear {axis.toUpperCase()}
                </button>
              ))}
            {ids.length > 2 &&
              (['x', 'z'] as const).map((axis) => (
                <button key={axis} onClick={() => save(lineUp(p, ids, axis, true))}>
                  Distribuir {axis.toUpperCase()}
                </button>
              ))}
            {many && (
              <>
                <button onClick={duplicate}>
                  <Copy />
                  Duplicar
                </button>
                <button onClick={erase}>
                  <Trash2 />
                  Eliminar
                </button>
              </>
            )}
          </div>
        </>
      )}
      {overlap && (
        <p className="overlap">
          <TriangleAlert />
          Posible cruce con {overlap}
        </p>
      )}
    </div>
  )
}
