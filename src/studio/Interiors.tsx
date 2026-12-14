import { Originals, originalMatches } from './originals/Originals'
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
import previews from './thumbnails.json'
import { fixtureThumb } from './fixtureMeshes'
import { playPresets, fixturePresets, fixturePreset, canTint, quickFinish } from './fixtures'
import { series, design, countPerSeries, type Series } from './series'
import { featured, retiredModels, cartoonSource } from './curation'
import { collision, groupChange, transform, lineUp } from './transforms'
import { texture } from './files'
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
// Primera vista: siluetas y materiales variados antes de aplicar filtros.
const highlights = [
  'wf_glam_velvet_sofa',
  'fx_shape_armchair_0',
  'potted_plant_02',
  'fx26_brisa_89~@boucle-crema',
  'coffee_table_round_01',
  'fx_shape_bed_1',
  'fx26_lira_1000',
  'ceramic_vase_01',
  'modern_arm_chair_01',
  'fx_shape_pendant_2',
  'fx26_terra_428',
  'fx_shape_diningTable_0',
]
const priority = (list: string[], key: string) => {
  const n = list.indexOf(key)
  return n < 0 ? list.length : n
}
const STEP = 36
type Item = {
  key: string
  name: string
  width: number
  depth: number
  category: string
  sub: string
  tags: string
  styles: string[]
  colors: string[]
  path: string
  realistic: boolean
  fx: boolean
  family?: Series
  play?: boolean
}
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
const rendered = new Set(previews)
function LazyFixture({ id }: { id: string }) {
  const [src, setSrc] = useState('')
  const [failed, setFailed] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let alive = true
    const io = new IntersectionObserver(
      (entries) => {
        if (!alive || !entries.some((e) => e.isIntersecting)) return
        io.disconnect()
        const f = fixturePreset(id)
        if (!f) return
        void fixtureThumb(
          id,
          { ...piece('asset', f.name, 0, 0, f.width, f.depth, f.height), furniture: f.spec },
          () => alive,
        )
          .then(async (url) => {
            if (!alive) return
            if (!url) {
              url = await fixtureThumb(id, {
                ...piece('asset', f.name, 0, 0, f.width, f.depth, f.height),
                furniture: f.spec,
              })
            }
            if (alive) setSrc(url)
          })
          .catch(() => {
            if (alive) setFailed(true)
          })
      },
      { rootMargin: '90px 0px' },
    )
    io.observe(el)
    return () => {
      alive = false
      io.disconnect()
    }
  }, [id])
  return (
    <span ref={ref} className="fxthumb">
      {src ? (
        <img draggable={false} src={src} alt="" />
      ) : failed ? (
        <small>Vista previa no disponible</small>
      ) : (
        <i className="fxload" />
      )}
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
  const [originals, openOriginals] = useState(new URLSearchParams(location.search).get('catalogo') === 'originals')
  const patioGames = new URLSearchParams(location.search).get('catalogo') === 'juegos'
  const [q, query] = useState(patioGames ? 'juegos de patio' : ''),
    [cat, category] = useState(patioGames ? 'Exteriores' : 'Todos'),
    [sub, subSet] = useState(''),
    [style, styleSet] = useState('Todos'),
    [color, colorSet] = useState(''),
    [busy, busySet] = useState(false),
    [limit, setLimit] = useState(STEP),
    [finishes, setFinishes] = useState<Record<string, string>>({})
  const ref = useRef<HTMLInputElement>(null)
  const scroll = useRef<HTMLDivElement>(null)
  const more = useRef<HTMLDivElement>(null)
  const custom: Item[] = Object.entries(p.resources)
    .filter(([, m]) => m.type === 'model')
    .map(([key, m]) => ({
      key,
      name: m.name,
      width: m.width,
      depth: m.depth,
      tags: '',
      path: m.thumb || '',
      category: 'Mis modelos',
      sub: '',
      styles: [],
      colors: [],
      realistic: false,
      fx: false,
    }))
  // Solo piezas actuales y creíbles. Lo retirado sigue abriendo en proyectos guardados.
  const bundled: Item[] = Object.entries(catalog)
    .filter(([key, m]) => !retiredModels.has(key) && !cartoonSource(m.source))
    .map(([key, m]) => ({
      ...m,
      key,
      sub: m.sub || '',
      realistic: !!m.realistic,
      path: asset('/thumbs/' + key + '.webp'),
      fx: false,
    }))
  const items: Item[] = [
    ...custom,
    ...[...fixturePresets, ...featured].map((f) => ({ ...f, path: '', realistic: true, fx: true })),
    ...playPresets.map((f) => ({ ...f, path: '', realistic: true, fx: true, play: true })),
    ...bundled,
  ]
  const choices = [
    'Todos',
    ...new Set(items.map((m) => m.category).filter((c) => c !== VINTAGE)),
    ...(items.some((m) => m.category === VINTAGE) ? [VINTAGE] : []),
  ]
  const subs =
    cat === 'Todos'
      ? []
      : q === 'juegos de patio'
        ? [...new Set(playPresets.map((m) => m.sub))]
        : [...new Set(items.filter((m) => m.category === cat && m.sub).map((m) => m.sub))]
  const words = normalize(q).trim().split(/\s+/).filter(Boolean)
  const matches = (text: string) => words.every((part) => normalize(text).includes(part))
  const tinted = (m: Item) => (m.family ? canTint(m.family, color) : m.colors.includes(color))
  const list = items.filter(
    (m) =>
      // «Todos» sin búsqueda: mobiliario actual. Lo vintage y los juegos infantiles quedan en su categoría.
      (cat === 'Todos' ? q || (m.category !== VINTAGE && !m.play) : cat === m.category) &&
      (!sub || m.sub === sub) &&
      (style === 'Todos' || m.styles.includes(style)) &&
      (!color || tinted(m)) &&
      matches([m.name, m.tags, m.category, m.sub, ...m.styles, ...m.colors].join(' ')),
  )
  // Código de serie («Sillón Cala 0450»): abre esa variante exacta de la colección 2026.
  const code = q.match(/(?:^|[\s·])(\d{1,4})\s*$/)?.[1]
  if (code && +code > 0 && +code <= countPerSeries) {
    const text = normalize(q.slice(0, q.lastIndexOf(code)).replace(/·?\s*$/, '')).trim()
    for (const f of series)
      if (text && normalize(f.name).includes(text)) {
        const d = design(f, +code - 1)
        if (!list.some((m) => m.key === d.key)) list.unshift({ ...d, family: f, path: '', realistic: true, fx: true })
      }
  }
  if (q) {
    // Búsqueda: primero lo que coincide por nombre, luego por etiqueta o categoría.
    const score = (m: Item) => {
      const name = normalize(m.name)
      return name.startsWith(words[0] ?? '') ? 0 : words.every((w) => name.includes(w)) ? 1 : 2
    }
    list.sort((a, b) => score(a) - score(b))
  } else {
    // Primera vista variada: destacados y luego una pieza de cada subcategoría antes de repetir.
    const first = new Set<string>()
    const rank = new Map(
      list.map((m) => {
        const s = m.category + '_' + m.sub
        const order = first.has(s) ? 1 : 0
        first.add(s)
        return [m.key, order]
      }),
    )
    list.sort(
      (a, b) => priority(highlights, a.key) - priority(highlights, b.key) || rank.get(a.key)! - rank.get(b.key)!,
    )
  }
  useEffect(() => {
    setLimit(STEP)
    scroll.current?.scrollTo(0, 0)
  }, [cat, sub, color, q, style])
  // Carga más fichas al llegar al final de la lista.
  useEffect(() => {
    const el = more.current
    if (!el) return
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setLimit((n) => n + STEP), {
      root: scroll.current,
      rootMargin: '240px 0px',
    })
    io.observe(el)
    return () => io.disconnect()
  }, [limit, list.length])
  const shown = list.slice(0, limit)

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
  const hits = originalMatches(q)
  if (originals)
    return (
      <>
        <Heading name="Objetos" close={close} />
        <Originals initial={q} back={() => openOriginals(false)} activate={activate} tool={tool} />
      </>
    )
  return (
    <div className="catalog">
      <Heading name="Objetos" close={close} />
      <label className="search">
        <Search />
        <input
          placeholder="Buscar sofá, cama, planta…"
          aria-label="Buscar objetos"
          value={q}
          onChange={(e) => query(e.target.value)}
        />
        {q && (
          <button className="search-clear" aria-label="Borrar búsqueda" onClick={() => query('')}>
            <X />
          </button>
        )}
      </label>
      <div className="catalog-controls">
        <select
          aria-label="Categoría"
          value={cat}
          onChange={(e) => {
            if (q === 'juegos de patio') query('')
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
            <button
              key={s || 'todo'}
              className={sub === s ? 'on' : ''}
              onClick={() => {
                if (!s && q === 'juegos de patio') query('')
                subSet(s)
              }}
            >
              {s || 'Todo'}
            </button>
          ))}
        </div>
      )}
      <div className="catalog-info">
        <strong data-count={list.length}>
          {list.length.toLocaleString('es-EC')} {list.length === 1 ? 'objeto' : 'objetos'}
          {color ? ' · ' + color : ''}
        </strong>
        {hits > 0 && (
          <button className="og-link" onClick={() => openOriginals(true)}>
            <Box /> Originals <span>{hits}</span>
          </button>
        )}
      </div>
      <div className="scroll catalog-scroll" ref={scroll}>
        <div className="tiles products">
          {shown.map((m) => {
            const size = fmt(m.width) + ' × ' + fmt(m.depth) + ' m'
            if (!m.fx)
              return tile(
                ('model:' + m.key) as Tool,
                m.name,
                m.path ? <img loading="lazy" draggable={false} src={m.path} alt="" /> : <Box />,
                size,
                m.realistic,
              )
            const base = m.key.split('~')[0]
            const key = color ? base + '~' + color : m.key
            const id = finishes[key] || key
            const preset = fixturePreset(id)
            if (!preset) return null
            const { options, value } = quickFinish(preset.spec)
            const image = rendered.has(id) ? (
              <span className="fxthumb">
                <img loading="lazy" draggable={false} alt="" src={asset('/preview26/' + id + '.webp')} />
              </span>
            ) : (
              <LazyFixture key={id} id={id} />
            )
            return (
              <div className="article-tile" key={key}>
                {tile(`fx:${id}`, m.name, image, size, true)}
                <label
                  className="article-tint"
                  title={'Acabado: ' + (options[value]?.name ?? '')}
                  style={{ background: options[value]?.color }}
                >
                  <select
                    value={value}
                    aria-label={'Acabado de ' + m.name}
                    onChange={(e) => {
                      const next = base + '~@' + e.target.value
                      setFinishes((old) => ({ ...old, [key]: next }))
                      if (tool === 'fx:' + id) activate(`fx:${next}`)
                    }}
                  >
                    {Object.entries(options).map(([v, item]) => (
                      <option key={v} value={v}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )
          })}
        </div>
        {list.length > limit && <div className="catalog-more" ref={more} aria-hidden="true" />}
        {!list.length && (
          <p className="note">
            {hits ? 'Hay coincidencias en Trazo Originals.' : 'Sin resultados. Prueba otra categoría o palabra.'}
          </p>
        )}
      </div>
    </div>
  )
}
export function canPaint(a?: Piece, id = '') {
  return (
    id.startsWith('r-') ||
    (!!a &&
      !a.furniture &&
      ['zone', 'asset', 'wall', 'floor', 'beam', 'column', 'door', 'window', 'ceiling', 'slats'].includes(a.kind))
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
    ? defaultAsset(p.resources, a.model)!.slots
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
