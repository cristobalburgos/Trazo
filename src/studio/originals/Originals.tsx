import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  Box,
  Clock3,
  Heart,
  Search,
  X,
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  RotateCcw,
} from 'lucide-react'
import { asset } from '../../asset'
import { type Tool, fmt } from '../model'
import { favorite, useSaved } from './saved'
import { type Choice, type Original, choice, customSize, designs, mounting, palette, recipe, toolFor } from './catalog'
import './originals.css'
const Preview = lazy(() => import('./Preview'))
const text = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
const capital = (s: string) => s[0].toUpperCase() + s.slice(1)
const thumb = (b: Original) => asset('/originals/' + b.id + '.png')
const index = new Map(
  designs.map((b) => [
    b.id,
    text(
      [
        b.id,
        b.description,
        b.category,
        b.sub,
        b.family,
        ...b.slots,
        ...palette(b).map((f) => f.name),
        ...b.profiles.map((p) => p.name),
      ].join(' '),
    ),
  ]),
)
function matcher(q: string, exact = recipe(q.trim().toLowerCase())) {
  const words = text(q.trim()).split(/\s+/)
  return (b: Original) => (exact ? exact.base === b : words.every((word) => index.get(b.id)!.includes(word)))
}
export const originalMatches = (q: string) => (q.trim() ? designs.filter(matcher(q)).length : designs.length)
type Edit = { v: Choice; change: (next: Choice) => void }
export function Options({ v, change }: Edit) {
  const { base: b, profile, finish } = v
  const swatches = palette(b)
  return (
    <div className="og-options">
      <label>
        Perfil de tamaño
        <select
          aria-label="Perfil de tamaño"
          value={customSize(v) ? '' : profile}
          onChange={(e) => change(choice(b, +e.target.value, finish))}
        >
          {customSize(v) && (
            <option value="" disabled>
              Personalizado
            </option>
          )}
          {b.profiles.map((p, i) => (
            <option key={i} value={i}>
              {capital(p.name)} · {fmt(p.width)} × {fmt(p.depth)} m
            </option>
          ))}
        </select>
      </label>
      <div>
        Acabado <strong>{swatches[finish].name}</strong>
      </div>
      <div className="og-swatches">
        {swatches.map((s, i) => (
          <button
            key={s.name}
            aria-label={'Acabado ' + s.name}
            aria-pressed={i === finish}
            title={s.name}
            onClick={() => change(choice(b, profile, i, v))}
            style={{ background: s.color ?? 'linear-gradient(130deg,#f8eee0 49%,#957960 51%)' }}
          >
            {finish === i && <Check />}
          </button>
        ))}
      </div>
      <small>{b.targets.join(' · ')}</small>
    </div>
  )
}
function Star({ v }: { v: Choice }) {
  const active = useSaved().favorites.some((f) => f.base === v.base)
  const label = (active ? 'Quitar de favoritos ' : 'Añadir a favoritos ') + v.base.name
  return (
    <button className="og-star" title={label} aria-label={label} aria-pressed={active} onClick={() => favorite(v)}>
      <Heart fill={active ? 'currentColor' : 'none'} />
    </button>
  )
}
type Activate = { activate: (t: Tool) => void }
function Detail({ v, change, close, activate }: Edit & Activate & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const b = v.base
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      className="og-detail"
      aria-label={b.name}
      ref={dialog}
      onCancel={close}
      onKeyDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div className="og-layout">
        <div className="og-stage">
          <Suspense fallback={<img src={thumb(b)} alt="Miniatura del modelo base" />}>
            <Preview v={v} />
          </Suspense>
          <div className="og-badge">
            <Box /> Vista 3D
          </div>
        </div>
        <div className="og-info">
          <header>
            <span>
              {b.category} / {b.sub}
            </span>
            <Star v={v} />
            <button aria-label="Cerrar vista previa" onClick={close}>
              <X />
            </button>
          </header>
          <h2>{b.name}</h2>
          <small>
            {mounting[b.placement]} · {customSize(v) ? 'Medidas personalizadas' : v.id}
          </small>
          <Options v={v} change={change} />
          <div className="og-sizes">
            {(['width', 'depth', 'height'] as const).map((k, i) => (
              <label key={k}>
                {['Ancho', 'Fondo', 'Altura'][i]} (m)
                <input
                  key={v[k]}
                  type="number"
                  min=".001"
                  max="200"
                  step="any"
                  defaultValue={v[k]}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.blur()
                  }}
                  onBlur={(e) => {
                    const n = e.target.valueAsNumber
                    if (n >= 0.001 && n <= 200) change({ ...v, [k]: n })
                    else e.target.value = String(v[k])
                  }}
                />
              </label>
            ))}
          </div>
          <button className="og-reset" onClick={() => change(choice(b))}>
            <RotateCcw /> Restablecer original
          </button>
          {b.placement === 'opening' && (
            <p>Acerca la pieza a un vano existente. Este modelo decorativo no abre el muro.</p>
          )}
          {b.placement === 'wall' && <p>Coloca la pieza junto al muro por la cara donde debe quedar.</p>}
          <button
            className="primary"
            onClick={() => {
              close()
              activate(toolFor(v))
            }}
          >
            <Plus /> Colocar en el proyecto
          </button>
        </div>
      </div>
    </dialog>
  )
}
const categories = Array.from(new Set(designs.map((b) => b.category))).sort()
const colors = Array.from(
  new Set(
    designs.flatMap((b) =>
      palette(b)
        .slice(1)
        .map((s) => s.name),
    ),
  ),
).sort()
const materials = Array.from(new Set(designs.map((b) => b.family))).sort()
const baseChoices = designs.map((b) => choice(b))
type Section = 'all' | 'favorites' | 'recent'
export function Originals({
  initial,
  back,
  activate,
  tool,
}: { initial: string; back: () => void; tool: Tool } & Activate) {
  const [q, search] = useState(initial),
    [cat, category] = useState(''),
    [sub, subcat] = useState(''),
    [color, tone] = useState(''),
    [material, finish] = useState('')
  const [tab, section] = useState<Section>('all'),
    [page, go] = useState(0),
    [editing, edit] = useState<Choice>()
  const saved = useSaved()
  const scroll = useRef<HTMLDivElement>(null)
  const items = tab === 'all' ? baseChoices : saved[tab]
  const exact = recipe(q.trim().toLowerCase())
  const matches = matcher(q, exact)
  const result = items.filter(
    ({ base: b }) =>
      (!cat || b.category === cat) &&
      (!sub || b.sub === sub) &&
      (!material || b.family === material) &&
      (!color || palette(b).some((s) => s.name === color)) &&
      matches(b),
  )
  const limit = 16,
    pages = Math.max(1, Math.ceil(result.length / limit)),
    current = Math.min(page, pages - 1)
  const subs = [...new Set(designs.filter((b) => !cat || b.category === cat).map((b) => b.sub))].sort()
  useEffect(() => go(0), [q, cat, sub, color, material, tab])
  useEffect(() => {
    scroll.current?.scrollTo(0, 0)
  }, [q, cat, sub, color, material, tab, current])
  function reset() {
    search('')
    category('')
    subcat('')
    tone('')
    finish('')
  }
  return (
    <div className="og-panel">
      <header>
        <button onClick={back} aria-label="Volver a todos los objetos">
          <ArrowLeft />
        </button>
        <b>Trazo Originals</b>
        <small>{designs.length} diseños</small>
      </header>
      <label className="search">
        <Search />
        <input
          type="search"
          placeholder="Buscar diseño, acabado o ID"
          aria-label="Buscar en Originals"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      <nav>
        {(
          [
            ['all', 'Todos', Box],
            ['favorites', 'Favoritos', Heart],
            ['recent', 'Recientes', Clock3],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            className={id === tab ? 'on' : ''}
            onClick={() => {
              section(id)
              reset()
            }}
          >
            <Icon />
            {label}
          </button>
        ))}
      </nav>
      <div className="og-filters">
        <select
          aria-label="Categoría"
          value={cat}
          onChange={(e) => {
            category(e.target.value)
            subcat('')
          }}
        >
          <option value="">Categoría</option>
          {categories.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        <select aria-label="Subcategoría" value={sub} onChange={(e) => subcat(e.target.value)}>
          <option value="">Subcategoría</option>
          {subs.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        <select aria-label="Material" value={material} onChange={(e) => finish(e.target.value)}>
          <option value="">Material</option>
          {materials.map((n) => (
            <option key={n} value={n}>
              {capital(n)}
            </option>
          ))}
        </select>
        <select aria-label="Color" value={color} onChange={(e) => tone(e.target.value)}>
          <option value="">Color</option>
          {colors.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </div>
      <div className="og-total">
        <span>
          {result.length} {result.length === 1 ? 'diseño' : 'diseños'}
        </span>
        {(cat || q || material || sub || color) && <button onClick={reset}>Limpiar</button>}
        {pages > 1 && (
          <>
            <button aria-label="Página anterior" disabled={!current} onClick={() => go(current - 1)}>
              <ChevronLeft />
            </button>
            {current + 1} / {pages}
            <button aria-label="Página siguiente" disabled={current + 1 === pages} onClick={() => go(current + 1)}>
              <ChevronRight />
            </button>
          </>
        )}
      </div>
      <div className="scroll" ref={scroll}>
        <div className="og-grid">
          {result.slice(current * limit, (current + 1) * limit).map((entry) => {
            const b = entry.base
            const selected = exact ?? entry
            const v = color
              ? choice(
                  b,
                  selected.profile,
                  palette(b).findIndex((s) => s.name === color),
                  selected,
                )
              : selected
            const swatch = palette(b)[v.finish]
            return (
              <article key={b.id} className={tool === toolFor(v) ? 'active' : ''}>
                <button
                  className="og-card"
                  draggable
                  title={'Configurar ' + b.name + ' en 3D'}
                  onDragStart={(e) => e.dataTransfer.setData('trazo', toolFor(v))}
                  onClick={() => edit(v)}
                >
                  <img draggable={false} loading="lazy" src={thumb(b)} alt={'Miniatura base de ' + b.name} />
                  <b>{b.name}</b>
                  <small>
                    {fmt(v.width)} × {fmt(v.depth)} m
                  </small>
                  <span>
                    <i style={{ background: swatch.color ?? '#ddd3c4' }} />
                    {swatch.name}
                  </span>
                </button>
                <Star v={v} />
              </article>
            )
          })}
        </div>
        {!result.length ? (
          <p className="note">
            {!items.length
              ? tab === 'favorites'
                ? 'Pulsa el corazón de un diseño para guardarlo aquí.'
                : 'Aquí aparecen los diseños que coloques en el proyecto.'
              : 'No hay coincidencias. Prueba con otro filtro.'}
          </p>
        ) : (
          <small>Miniaturas del modelo base. Pulsa para configurar en 3D o arrastra al plano.</small>
        )}
      </div>
      {editing && <Detail v={editing} change={edit} close={() => edit(undefined)} activate={activate} />}
    </div>
  )
}
