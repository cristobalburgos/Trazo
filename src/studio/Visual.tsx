import { useEffect, useState } from 'react'
import {
  Camera,
  Check,
  Download,
  Footprints,
  Image as Picture,
  Sun,
  Moon,
  Trash2,
  X,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { uid, type Project } from './model'
import { Field } from './Inspector'
import { natural, skies, type Bridge, type Sky, type Shot } from './views'
import './visual.css'

type Api = { current: Bridge | null }
export function WalkPad({ api, stop }: { api: Api; stop: () => void }) {
  return (
    <div className="float walk-pad">
      <button title="Izquierda" onClick={() => api.current?.step(-0.32, 0)}>
        <ChevronLeft />
      </button>
      <button title="Avanzar" onClick={() => api.current?.step(0, 0.32)}>
        <ChevronUp />
      </button>
      <button title="Retroceder" onClick={() => api.current?.step(0, -0.32)}>
        <ChevronDown />
      </button>
      <button title="Derecha" onClick={() => api.current?.step(0.32, 0)}>
        <ChevronRight />
      </button>
      <button onClick={stop}>Salir</button>
    </div>
  )
}
export function Visual({
  api,
  p,
  camera,
  go,
  save,
  warn,
  close,
}: {
  api: Api
  p: Project
  camera: string
  go: (key: string) => void
  save: (p: Project) => void
  warn: (s: string) => void
  close: () => void
}) {
  const sky = p.sky ?? natural,
    shots = p.shots || [],
    active = shots.find((s) => s.id === camera)
  const [name, rename] = useState(''),
    [wait, loading] = useState(false),
    [width, size] = useState(1280),
    [jpg, format] = useState(false),
    [ao, occlusion] = useState(true)
  const [photo, setPhoto] = useState<{ url: string; file: string }>()
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.url)
    },
    [photo],
  )
  const set = (patch: Partial<Sky>) => save({ ...p, sky: { ...sky, ...patch } })
  function shot(v: Partial<Shot>) {
    save({ ...p, shots: shots.map((s) => (s.id === camera ? { ...s, ...v } : s)) })
  }
  function capture(update = false) {
    if (!api.current) return warn('Espera a que se cargue la vista 3D.')
    const data = api.current.read()
    if (update) {
      shot(data)
      return
    }
    if (shots.length >= 32) return warn('Admite hasta 32 cámaras.')
    const id = uid()
    save({ ...p, shots: [...shots, { ...data, id, name: name.trim() || 'Vista ' + (shots.length + 1) }] })
    rename('')
    warn('Cámara guardada en el proyecto.')
  }
  async function render() {
    if (!api.current) return warn('Espera a que se cargue la vista 3D.')
    loading(true)
    try {
      await new Promise((r) => setTimeout(r, 70))
      const blob = await api.current.photo(width, jpg, ao)
      setPhoto({
        url: URL.createObjectURL(blob),
        file: p.name + ' - ' + (active?.name || 'Vista') + ' ' + width + '.' + (jpg ? 'jpg' : 'png'),
      })
    } catch (e) {
      warn((e as Error).message || 'No se pudo renderizar. Prueba HD.')
    } finally {
      loading(false)
    }
  }
  const slider = (key: keyof Sky, label: string, min: number, max: number, step: number, unit = '') => (
    <label className="v-slider">
      {label}
      <output>
        {String(sky[key]).replace('.', ',')}
        {unit}
      </output>
      <input
        type="range"
        key={String(sky[key])}
        aria-label={label}
        min={min}
        max={max}
        step={step}
        defaultValue={Number(sky[key])}
        onInput={(e) => {
          e.currentTarget.previousElementSibling!.textContent = e.currentTarget.value.replace('.', ',') + unit
        }}
        onPointerUp={(e) => set({ [key]: e.currentTarget.valueAsNumber })}
        onKeyUp={(e) => {
          if (e.key.startsWith('Arrow')) set({ [key]: e.currentTarget.valueAsNumber })
        }}
        onBlur={(e) => {
          if (Number(sky[key]) !== e.currentTarget.valueAsNumber) set({ [key]: e.currentTarget.valueAsNumber })
        }}
      />
    </label>
  )
  return (
    <>
      <div className="panel-heading">
        <h2>Visualización</h2>
        <button title="Cerrar visualización" onClick={close}>
          <X />
        </button>
      </div>
      <div className="scroll vision">
        <section>
          <h4>Imagen · 16:9</h4>
          <div className="v-pair">
            <select aria-label="Resolución" value={width} onChange={(e) => size(+e.target.value)}>
              <option value="1280">HD · 720p</option>
              <option value="1920">Full HD · 1080p</option>
            </select>
            <select
              aria-label="Formato"
              value={jpg ? 'JPG' : 'PNG'}
              onChange={(e) => format(e.target.value === 'JPG')}
            >
              <option>PNG</option>
              <option>JPG</option>
            </select>
          </div>
          <label className="row">
            Oclusión ambiental
            <input type="checkbox" checked={ao} onChange={(e) => occlusion(e.target.checked)} />
          </label>
          <button className="primary" onClick={render} disabled={wait}>
            <Picture />
            {wait ? 'Renderizando…' : 'Generar imagen'}
          </button>
          <p className="note">Se ajusta el encuadre a 16:9 y se ocultan cuadrícula y selección.</p>
        </section>
        <section>
          <h4>Cámaras</h4>
          <button
            className={camera === 'walk' ? 'on' : ''}
            onClick={() => go(camera === 'walk' ? 'orbit' : 'walk')}
          >
            <Footprints />
            {camera === 'walk' ? 'Salir del recorrido' : 'Recorrido virtual'}
          </button>
          {camera === 'walk' && (
            <>
              <p className="note">Arrastra para mirar. Usa WASD o las flechas para caminar. Esc para salir.</p>
              {slider('eye', 'Altura de ojos', 0.6, 2.4, 0.05, ' m')}
              {slider('fov', 'Campo visual', 30, 95, 1, '°')}
            </>
          )}
          <div className="v-pair">
            <input
              aria-label="Nombre de cámara"
              placeholder="Nombre de cámara"
              maxLength={60}
              value={name}
              onChange={(e) => rename(e.target.value)}
            />
            <button title="Guardar cámara" onClick={() => capture()}>
              <Camera />
            </button>
          </div>
          {shots.map((s) => (
            <div key={s.id} className="v-pair">
              <button className={active === s ? 'on' : ''} onClick={() => go(s.id)}>
                {s.name}
              </button>
              <button
                title={'Eliminar ' + s.name}
                onClick={() => {
                  if (active === s) go('orbit')
                  save({ ...p, shots: shots.filter((q) => q.id !== s.id) })
                }}
              >
                <Trash2 />
              </button>
            </div>
          ))}
          {active && (
            <details>
              <summary>Editar cámara</summary>
              <button onClick={() => capture(true)}>
                <Check />
                Actualizar encuadre
              </button>
              <div className="fields">
                {(['x', 'z', 'y', 'tx', 'tz', 'ty', 'fov'] as const).map((key, i) => (
                  <Field
                    key={key}
                    label={
                      [
                        'Cámara X',
                        'Cámara Z',
                        'Altura',
                        'Objetivo X',
                        'Objetivo Z',
                        'Altura objetivo',
                        'Ángulo visual',
                      ][i]
                    }
                    n={active[key]}
                    unit={i === 6 ? '°' : 'm'}
                    on={(v) => shot({ [key]: v })}
                  />
                ))}
              </div>
            </details>
          )}
        </section>
        <section>
          <h4>Iluminación</h4>
          <div className="v-pair day">
            <button className={!p.night ? 'on' : ''} onClick={() => save({ ...p, night: false })}>
              <Sun />
              Día
            </button>
            <button className={p.night ? 'on' : ''} onClick={() => save({ ...p, night: true })}>
              <Moon />
              Noche
            </button>
          </div>
          {slider('exposure', 'Exposición', 0.15, 3, 0.05)}
          {slider('ambient', 'Luz ambiental', 0, 3, 0.05)}
          {slider('lamps', 'Luces artificiales', 0, 3, 0.05, '×')}
          {!p.night && (
            <>
              {slider('sun', 'Intensidad solar', 0, 4, 0.05, '×')}
              {slider('azimuth', 'Azimut', -180, 180, 1, '°')}
              {slider('altitude', 'Altura solar', 5, 90, 1, '°')}
              {slider('kelvin', 'Luz solar', 1800, 6500, 100, ' K')}
            </>
          )}
          <label className="row">
            Entorno HDR
            <input type="checkbox" checked={sky.hdr} onChange={(e) => set({ hdr: e.target.checked })} />
          </label>
          <label className="row">
            Cielo
            <select
              value={sky.hdri ?? 'foto'}
              disabled={!sky.hdr}
              onChange={(e) => set({ hdri: e.target.value as Sky['hdri'] })}
            >
              {Object.entries(skies).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="row">
            Cielo de fondo
            <input
              type="checkbox"
              checked={sky.backdrop ?? true}
              disabled={!sky.hdr || p.night || sky.hdri === 'estudio'}
              onChange={(e) => set({ backdrop: e.target.checked })}
            />
          </label>
          <label className="row">
            Sombras solares
            <input type="checkbox" checked={sky.shadows} onChange={(e) => set({ shadows: e.target.checked })} />
          </label>
          <label className="row">
            Tonos
            <select value={sky.tone} onChange={(e) => set({ tone: e.target.value as Sky['tone'] })}>
              <option>Filmic</option>
              <option>AgX</option>
              <option>Neutral</option>
            </select>
          </label>
          <button onClick={() => set(natural)}>Restaurar ajustes</button>
        </section>
      </div>
      {photo && (
        <div className="shade render-preview">
          <section className="modal big" role="dialog" aria-label="Imagen renderizada">
            <div className="panel-heading">
              <h2>Imagen renderizada</h2>
              <button title="Cerrar imagen" onClick={() => setPhoto(undefined)}>
                <X />
              </button>
            </div>
            <img src={photo.url} alt="Resultado del render" />
            <a href={photo.url} download={photo.file}>
              <Download />
              Descargar imagen
            </a>
          </section>
        </div>
      )}
    </>
  )
}
