import { useState, useRef, useEffect, type ReactNode } from 'react'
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
import {
  catalog,
  defaultAsset,
  surfaces,
  base,
  materialKinds,
  sampleFinish,
  slotLabel,
  type Finish,
  type Media,
} from './finishes'
import { type Piece, type Project, type Tool, fmt, uid, piece } from './model'
import { fixturePresets, fixturePreset } from './fixtures'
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
const VINTAGE = 'Clásico y vintage'
export const catalogStyles = [
  'Todos',
  'Moderno',
  'Minimalista cálido',
  'Japandi',
  'Contemporáneo',
  'Minimalista',
  'Escandinavo',
  'Industrial',
  'Clásico',
  'Lujo',
  'Rústico',
  'Vintage',
  'Oriental',
  'Básico',
]
export const catalogColors: Record<string, string> = {
  Blanco: '#f4f2ee',
  Beige: '#d8c6a5',
  Gris: '#9aa0a6',
  Negro: '#25272b',
  'Madera clara': '#c89b62',
  'Madera oscura': '#6b4429',
  Marrón: '#7a4e2d',
  Verde: '#5b7f4a',
  Azul: '#2f5d9a',
  Morado: '#6d3f8f',
  Naranja: '#e07a3a',
  Dorado: '#c9a23f',
  Multicolor: 'conic-gradient(#e07a3a, #c9a23f, #5b7f4a, #2f5d9a, #6d3f8f, #e07a3a)',
}
// Miniatura de un mueble paramétrico: se renderiza cuando el recuadro entra en pantalla.
function LazyFixture({ id }: { id: string }) {
  const [src, setSrc] = useState('')
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let alive = true
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return
      io.disconnect()
      const f = fixturePreset(id)
      if (!f) return
      void import('./fixtureMeshes')
        .then(({ fixtureThumb }) =>
          fixtureThumb(id, { ...piece('asset', f.name, 0, 0, f.width, f.depth, f.height), furniture: f.spec }),
        )
        .then((url) => alive && setSrc(url))
        .catch(() => {})
    })
    io.observe(el)
    return () => {
      alive = false
      io.disconnect()
    }
  }, [id])
  return (
    <span ref={ref} className="fxthumb">
      {src ? <img draggable={false} src={src} alt="" /> : <i className="fxload" />}
    </span>
  )
}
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
    [sub, subSet] = useState(''),
    [style, styleSet] = useState('Todos'),
    [color, colorSet] = useState(''),
    [busy, busySet] = useState(false)
  const ref = useRef<HTMLInputElement>(null)
  const custom = Object.entries(p.resources)
    .filter(([, m]) => m.type === 'model')
    .map(([key, m]) => ({
      ...m,
      key,
      tags: '',
      path: m.thumb,
      category: 'Mis modelos',
      sub: '',
      styles: [] as string[],
      colors: [] as string[],
      realistic: false,
      fx: false,
    }))
  // Orden: diseños propios modernos, modelos realistas modernos, y al final lo clásico y el kit básico.
  // «Todos» muestra lo actual; lo clásico y vintage y los básicos tienen su propia categoría.
  const bundled = Object.entries(catalog).map(([key, m]) => ({
    ...m,
    key,
    sub: m.sub || '',
    category: m.realistic || !m.source.startsWith('Kenney') ? m.category : 'Básicos',
    path: asset('/thumbs/' + key + '.webp'),
    fx: false,
  }))
  const made = fixturePresets.map((f) => ({ ...f, path: '', realistic: true, fx: true }))
  const real = bundled.filter((m) => m.realistic)
  const items = [
    ...custom,
    ...made,
    ...real.filter((m) => m.category !== VINTAGE),
    ...bundled.filter((m) => !m.realistic && m.category !== 'Básicos'),
    ...real.filter((m) => m.category === VINTAGE),
    ...bundled.filter((m) => m.category === 'Básicos'),
  ]
  const choices = ['Todos', ...new Set(items.map((m) => m.category).filter((c) => c !== VINTAGE && c !== 'Básicos')), VINTAGE, 'Básicos']
  const subs = cat === 'Todos' ? [] : [...new Set(items.filter((m) => m.category === cat && m.sub).map((m) => m.sub))]
  const matches = (text: string) => normalize(text).includes(normalize(q))
  const shown = items.filter(
    (m) =>
      (cat === 'Todos' ? q || (m.category !== VINTAGE && m.category !== 'Básicos') : cat === m.category) &&
      (!sub || m.sub === sub) &&
      (style === 'Todos' || m.styles.includes(style)) &&
      (!color || m.colors.includes(color)) &&
      matches([m.name, m.tags, m.category, m.sub, ...m.styles, ...m.colors].join(' ')),
  )
  const basics =
    (cat === 'Básicos' || (cat === 'Todos' && q)) && !color && ['Todos', 'Básico'].includes(style)
      ? tools
          .slice(4)
          .flatMap((g) => g[1])
          .filter(([, title]) => matches(title))
      : []
  function tile(t: Tool, label: string, img: ReactNode, info: string, real = false) {
    return (
      <button
        key={t}
        title={label + ' · ' + info}
        className={(tool === t ? 'on ' : '') + (real ? 'real' : '')}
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
        <select
          aria-label="Categoría"
          value={cat}
          onChange={(e) => {
            category(e.target.value)
            subSet('')
          }}
        >
          {choices.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select aria-label="Estilo" value={style} onChange={(e) => styleSet(e.target.value)}>
          {catalogStyles.map((c) => (
            <option key={c} value={c}>
              {c === 'Todos' ? 'Estilo' : c}
            </option>
          ))}
        </select>
        <button
          className="addfile icon-only"
          title="Importar tu modelo: GLB o GLTF con sus archivos BIN e imágenes, hasta 16 MB"
          aria-label={busy ? 'Cargando modelo' : 'Importar GLB / GLTF'}
          disabled={busy}
          onClick={() => ref.current?.click()}
        >
          <Upload />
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
      <div className="swatches" role="group" aria-label="Color">
        {Object.entries(catalogColors).map(([name, fill]) => (
          <button
            key={name}
            title={name}
            aria-label={'Color ' + name}
            aria-pressed={color === name}
            className={color === name ? 'on' : ''}
            style={{ background: fill }}
            onClick={() => colorSet(color === name ? '' : name)}
          />
        ))}
      </div>
      {subs.length > 1 && (
        <div className="subcats">
          {['', ...subs].map((s) => (
            <button key={s || 'todo'} className={sub === s ? 'on' : ''} onClick={() => subSet(s)}>
              {s || 'Todo'}
            </button>
          ))}
        </div>
      )}
      <div className="catalog-info">
        {shown.length + basics.length} objetos{color ? ' · ' + color : ''} · Pulsa o arrastra a la vista
      </div>
      <div className="scroll catalog-scroll">
        <div className="tiles products">
          {shown.map((m) =>
            tile(
              m.fx ? `fx:${m.key}` : `model:${m.key}`,
              m.name,
              m.fx ? (
                <LazyFixture id={m.key} />
              ) : m.path ? (
                <img loading="lazy" draggable={false} src={m.path} alt="" />
              ) : (
                <Box />
              ),
              fmt(m.width) + ' × ' + fmt(m.depth) + ' m',
              m.realistic,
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
    (!!a && !a.furniture && ['zone', 'asset', 'wall', 'floor', 'beam', 'column', 'door', 'window', 'ceiling', 'slats'].includes(a.kind))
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
  const images = Object.entries(p.resources).filter(([k, el]) => el.type === 'image' && k !== p.underlay?.key)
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
                  {i + 1} · {slotNames[s] || (a?.model && catalog[a.model]?.realistic ? slotLabel(a.model, s) : s)}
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
