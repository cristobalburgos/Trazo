import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Eye, EyeOff, FileImage, Lock, LockOpen, Move, Ruler, Trash2 } from 'lucide-react'
import { type Project, type Tool, type V, fmt } from './model'
import { bounds } from './actions'
import { calibrate, readPlan, withoutUnderlay, type Underlay } from './underlay'

// Plano de referencia en Construcción: importar una imagen o un PDF, calibrar la escala con una medida
// conocida, moverlo, girarlo, cambiar su opacidad, fijarlo u ocultarlo.
export function UnderlayPanel({
  p,
  save,
  warn,
  tool,
  activate,
  fit,
}: {
  p: Project
  save: (next: Project) => void
  warn: (s: string) => void
  tool: Tool
  activate: (t: Tool) => void
  fit: () => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const u = p.underlay
  const set = (patch: Partial<Underlay>) => u && save({ ...p, underlay: { ...u, ...patch } })
  async function load(file: File) {
    setBusy(true)
    try {
      const plan = await readPlan(file)
      const rest = withoutUnderlay(p)
      const resources = { ...rest.resources, [plan.key]: plan.meta }
      if (Object.values(resources).reduce((n, a) => n + a.bytes, 0) > 32 * 1024 * 1024)
        throw Error('Máximo 32 MB por proyecto.')
      // Ancho provisional: el del proyecto actual (o 12 m), hasta calibrar con una medida real.
      const b = bounds(rest)
      const width = p.pieces.length ? Math.max(b.w, b.d / plan.aspect) * 1.1 : 12
      save({
        ...rest,
        resources,
        underlay: {
          key: plan.key,
          name: plan.meta.name,
          x: b.x,
          z: b.z,
          width,
          aspect: plan.aspect,
          rotation: 0,
          opacity: 0.6,
        },
      })
      activate('calibrate')
      fit()
      warn(
        (plan.pages > 1 ? 'Se usó la primera página del PDF. ' : '') +
          'Marca dos puntos de una medida conocida para ajustar la escala.',
      )
    } catch (e) {
      warn((e as Error).message)
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }
  const btn = (label: string, icon: ReactNode, onClick: () => void, on = false) => (
    <button className={on ? 'on' : ''} aria-pressed={on} title={label} aria-label={label} onClick={onClick}>
      {icon}
    </button>
  )
  return (
    <section className="underlay-panel" aria-label="Plano de referencia">
      <input
        ref={input}
        type="file"
        hidden
        aria-label="Archivo del plano"
        accept="image/jpeg,image/png,image/webp,application/pdf,.pdf"
        onChange={(e) => e.target.files?.[0] && load(e.target.files[0])}
      />
      {!u ? (
        <button className="underlay-import" disabled={busy} onClick={() => input.current?.click()}>
          <FileImage />
          <span>
            {busy ? 'Leyendo plano…' : 'Calcar un plano'}
            <small>Imagen o PDF de fondo para dibujar encima</small>
          </span>
        </button>
      ) : (
        <>
          <div className="underlay-head">
            {p.resources[u.key]?.thumb && <img src={p.resources[u.key].thumb} alt="" />}
            <span>
              Plano de referencia
              <small>
                {u.name} · {fmt(u.width)} m de ancho
              </small>
            </span>
          </div>
          <div className="underlay-tools">
            <button
              className={'labeled ' + (tool === 'calibrate' ? 'on' : '')}
              onClick={() => activate(tool === 'calibrate' ? 'select' : 'calibrate')}
            >
              <Ruler />
              Calibrar escala
            </button>
            {btn(
              u.locked ? 'Plano fijo' : 'Mover plano',
              <Move />,
              () => activate(tool === 'underlay' ? 'select' : 'underlay'),
              tool === 'underlay',
            )}
            {btn(u.hidden ? 'Mostrar plano' : 'Ocultar plano', u.hidden ? <EyeOff /> : <Eye />, () =>
              set({ hidden: u.hidden ? undefined : true }),
            )}
            {btn(
              u.locked ? 'Desbloquear plano' : 'Bloquear plano',
              u.locked ? <Lock /> : <LockOpen />,
              () => {
                if (!u.locked && tool === 'underlay') activate('select')
                set({ locked: u.locked ? undefined : true })
              },
              !!u.locked,
            )}
            {btn('Quitar plano', <Trash2 />, () => {
              if (tool === 'underlay' || tool === 'calibrate') activate('select')
              save(withoutUnderlay(p))
            })}
          </div>
          <label className="underlay-row">
            Opacidad
            <input
              type="range"
              min={10}
              max={100}
              step={5}
              aria-label="Opacidad del plano"
              value={Math.round(u.opacity * 100)}
              onChange={(e) => set({ opacity: +e.target.value / 100 })}
            />
            <output>{Math.round(u.opacity * 100)} %</output>
          </label>
          <div className="underlay-fields">
            <Field label="Ancho" unit="m" value={u.width} min={0.2} onSet={(width) => set({ width })} />
            <Field label="Giro" unit="°" value={u.rotation} min={-360} onSet={(rotation) => set({ rotation })} />
          </div>
        </>
      )}
    </section>
  )
}

function Field({
  label,
  unit,
  value,
  min,
  onSet,
}: {
  label: string
  unit: string
  value: number
  min: number
  onSet: (n: number) => void
}) {
  const [text, setText] = useState<string>()
  const commit = () => {
    if (text === undefined) return
    const n = Number(text.replace(',', '.'))
    if (Number.isFinite(n) && n >= min) onSet(n)
    setText(undefined)
  }
  return (
    <label>
      {label}
      <span className="input">
        <input
          aria-label={label + ' del plano'}
          inputMode="decimal"
          value={text ?? String(Math.round(value * 100) / 100).replace('.', ',')}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && commit()}
        />
        {unit}
      </span>
    </label>
  )
}

// Tarjeta tras marcar los dos puntos: medida real entre ellos.
export function CalibrateCard({
  p,
  points,
  save,
  warn,
  done,
}: {
  p: Project
  points: [V, V]
  save: (next: Project) => void
  warn: (s: string) => void
  done: () => void
}) {
  const measured = Math.hypot(points[1][0] - points[0][0], points[1][1] - points[0][1])
  const [text, setText] = useState('')
  function apply(e: FormEvent) {
    e.preventDefault()
    if (!p.underlay) return done()
    try {
      const real = Number(text.replace(',', '.'))
      save({ ...p, underlay: calibrate(p.underlay, points[0], points[1], real) })
      warn('Escala ajustada. Ya puedes dibujar los muros encima.')
      done()
    } catch (err) {
      warn((err as Error).message)
    }
  }
  return (
    <form className="float calibrate" onSubmit={apply} aria-label="Calibrar escala">
      <span>
        Medida real entre los dos puntos
        <small>En el plano mide {fmt(measured)} m</small>
      </span>
      <span className="input">
        <input
          autoFocus
          aria-label="Medida real"
          inputMode="decimal"
          placeholder="Ej. 4,50"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        m
      </span>
      <button className="primary">Aplicar</button>
      <button type="button" onClick={done}>
        Cancelar
      </button>
    </form>
  )
}
