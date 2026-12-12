import { useEffect, useRef, useState } from 'react'
import { Check, ChevronUp, Copy, Layers3, Plus, Trash2 } from 'lucide-react'
import { type Project, fmt, uid } from './model'
import { addLevel, changeLevel, copyWallsFromBelow, levelsOf, removeLevel, storey } from './levels'

// Selector de plantas en la barra inferior: cambiar de planta, crear una planta superior y ajustar
// nombre, altura de planta y espesor de forjado.
export function LevelMenu({
  p,
  level,
  go,
  save,
  warn,
  readOnly,
}: {
  p: Project
  level: string
  go: (id: string) => void
  save: (next: Project) => void
  warn: (s: string) => void
  readOnly?: boolean
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('pointerdown', away)
    return () => window.removeEventListener('pointerdown', away)
  }, [open])
  const all = levelsOf(p),
    active = storey(p, level)
  const empty = !p.pieces.some((a) => (a.level ?? all[0].id) === active.id && a.kind === 'wall')
  function create() {
    const { next, id } = addLevel(p)
    save(next)
    go(id)
    warn('Planta nueva. Dibuja sus muros o copia los de la planta de abajo.')
  }
  const field = (label: string, value: number, min: number, max: number, set: (n: number) => void) => (
    <label>
      {label}
      <span className="input">
        <input
          key={active.id + label + value}
          aria-label={label}
          inputMode="decimal"
          defaultValue={fmt(value)}
          onBlur={(e) => {
            const n = Number(e.target.value.replace(',', '.'))
            if (Number.isFinite(n) && n >= min && n <= max && Math.abs(n - value) > 1e-6) set(n)
            else e.target.value = fmt(value)
          }}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        />
        m
      </span>
    </label>
  )
  return (
    <div className="levels" ref={ref}>
      <button
        className="level-button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={'Planta: ' + active.name}
        onClick={() => setOpen(!open)}
      >
        <Layers3 />
        {active.name}
        <ChevronUp />
      </button>
      {open && (
        <div className="level-menu" role="menu" aria-label="Plantas">
          <ul>
            {[...all].reverse().map((l) => (
              <li key={l.id}>
                <button
                  role="menuitemradio"
                  aria-checked={l.id === active.id}
                  className={l.id === active.id ? 'on' : ''}
                  onClick={() => go(l.id)}
                >
                  <b>{l.index + 1}F</b>
                  <span>
                    {l.name}
                    <small>
                      {fmt(l.elevation)} m · {fmt(l.height)} m de altura
                    </small>
                  </span>
                  {l.id === active.id && <Check />}
                </button>
              </li>
            ))}
          </ul>
          {!readOnly && (
            <>
              <button className="level-add" disabled={all.length >= 12} onClick={create}>
                <Plus /> Nueva planta superior
              </button>
              <div className="level-fields">
                <label className="wide">
                  Nombre
                  <input
                    key={active.id + active.name}
                    aria-label="Nombre de la planta"
                    defaultValue={active.name}
                    maxLength={40}
                    onBlur={(e) => {
                      const name = e.target.value.trim()
                      if (name && name !== active.name) save(changeLevel(p, active.id, { name }))
                    }}
                  />
                </label>
                {field('Altura de planta', active.height, 2, 12, (height) =>
                  save(changeLevel(p, active.id, { height })),
                )}
                {active.index > 0 &&
                  field('Espesor de forjado', active.slab, 0.05, 1, (slab) =>
                    save(changeLevel(p, active.id, { slab })),
                  )}
              </div>
              {active.index > 0 && empty && (
                <button
                  className="level-copy"
                  onClick={() => {
                    try {
                      save(copyWallsFromBelow(p, active.id, uid))
                    } catch (e) {
                      warn((e as Error).message)
                    }
                  }}
                >
                  <Copy /> Copiar muros de la planta de abajo
                </button>
              )}
              {active.index > 0 && (
                <button
                  className="level-remove"
                  onClick={() => {
                    save(removeLevel(p, active.id))
                    go(all[active.index - 1].id)
                    warn('Planta eliminada. Ctrl+Z para deshacer.')
                  }}
                >
                  <Trash2 /> Eliminar esta planta
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
