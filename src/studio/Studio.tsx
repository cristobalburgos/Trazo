import { fromKey } from './originals/catalog'
import { used } from './originals/saved'
import { Visual, WalkPad } from './Visual'
import { Commands } from './Commands'
import type { Plan } from './commands'
import { SquareTerminal } from 'lucide-react'
import { Aperture } from 'lucide-react'
import type { Bridge } from './views'
import { Outside, Estimate } from './Outside'
import { Trees } from 'lucide-react'
import { isSurface, makeZone, zones } from './land'
import { Objects, Materials, Manipulation } from './Interiors'
import { PaintBucket } from 'lucide-react'
import { selection, transform, duplicateSet, furnished, furnishedReal, kitchenReal, bathReal, bedroomReal, groupChange } from './transforms'
import { defaultAsset } from './finishes'
import type { ObjectTools } from './Viewport'
import { unpack } from './files'
import { Publish, PublishedList, usePublished } from './Publish'
import { CalibrateCard, UnderlayPanel } from './UnderlayPanel'
import { LevelMenu } from './LevelMenu'
import { levelsOf, mergeLevel, multi, onLevel, storey, wallHeight } from './levels'
import { fetchPublished, remember } from './publish'
import { lazy, Suspense, useState, useRef, useEffect, type ReactNode } from 'react'
import {
  Box,
  MousePointer2,
  Hand,
  Ruler,
  Undo2,
  Redo2,
  Save,
  FolderOpen,
  Plus,
  Minus,
  Download,
  Upload,
  CloudCheck,
  Settings2,
  Grid2x2,
  Magnet,
  Scan,
  Maximize,
  Sun,
  Moon,
  ChevronDown,
  LayoutGrid,
  Blocks,
  Armchair,
  Camera,
  Calculator,
  CircleHelp,
  PanelRight,
  SquareSplitHorizontal,
  X,
  ArrowUpRight,
  PenLine,
  Copy,
  Check,
  MoveHorizontal,
  House,
  Trash2,
  FilePlus2,
  Layers,
  Globe,
  Eye,
  Rotate3d,
  BrickWall,
} from 'lucide-react'
import {
  type Tool,
  type V,
  type Piece,
  type Project,
  blank,
  change,
  normalized,
  sample,
  patioProject,
  length,
  fmt,
  decode,
  uid,
  move,
} from './model'
import { insert } from './actions'
import { createHistoryManager } from './vendor/historyManager'
import { migrate, list, store, download } from './repository'
import { LibraryPanel } from './LibraryPanel'
import { Inspector } from './Inspector'
import { Drawing } from './Drawing'
import { PhotoTour } from '../PhotoTour'
import { Budget } from '../Budget'
import '@fontsource-variable/inter/index.css'
import './studio.css'
import './interiors.css'
import './catalog.css'
const Viewport = lazy(() => import('./Viewport'))
type Mode = '2D' | '3D' | 'Dividida'
const menus = [
  'Nuevo proyecto',
  'Mis proyectos',
  'Configuración',
  'Guía rápida',
  'Fotos del patio',
  'Presupuesto del patio',
  'Eliminar muro',
  'Cambiar nombre',
  'Cantidades y precios',
  'Publicar',
]
const modes: Mode[] = ['2D', '3D', 'Dividida']
export function Studio() {
  const [p, setP] = useState<Project>(migrate),
    [recent, setRecent] = useState<Project[]>([]),
    [ready, start] = useState(false)
  const [status, state] = useState('Abriendo…'),
    [tool, setTool] = useState<Tool>('select'),
    [id, setId] = useState(''),
    [extra, setExtra] = useState<string[]>([]),
    [panel, show] = useState(1)
  const [mode, view] = useState<Mode>('2D'),
    [camera, look] = useState('orbit'),
    [zoom, magnify] = useState(1),
    [reset, fit] = useState(0)
  // Solo navegar: en 3D el ratón solo gira, desplaza y acerca; no selecciona ni arrastra piezas.
  const [browse, setBrowse] = useState(() => {
    try {
      return localStorage.getItem('trazo.navegar') === '1'
    } catch {
      return false
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem('trazo.navegar', browse ? '1' : '0')
    } catch {
      /* sin almacenamiento local */
    }
  }, [browse])
  // Muros automáticos: los muros que tapan la vista 3D bajan a un zócalo al girar.
  const [cutaway, setCutaway] = useState(() => {
    try {
      return localStorage.getItem('trazo.muros') !== '0'
    } catch {
      return true
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem('trazo.muros', cutaway ? '1' : '0')
    } catch {
      /* sin almacenamiento local */
    }
  }, [cutaway])
  const [grid, mesh] = useState(true),
    [snap, align] = useState(true),
    [dims, cotas] = useState(true),
    [step, increment] = useState(0.1),
    [unit, units] = useState('m')
  const [dialog, modal] = useState(-1),
    [message, tell] = useState(''),
    [left, leftShow] = useState(innerWidth > 980 || ['juegos','originals'].includes(new URLSearchParams(location.search).get('catalogo')||'')),
    [right, rightShow] = useState(innerWidth > 800)
  const [points, setPoints] = useState<V[]>([])
  const [draft, setDraft] = useState<Plan | null>(null)
  // Planta activa (1F, 2F…): el plano muestra solo sus piezas y lo nuevo se coloca en ella.
  const [floorId, setFloorId] = useState('')
  const level = storey(p, floorId).id
  useEffect(() => setFloorId(''), [p.id])
  const [swapping, setSwapping] = useState(false),
    [calibration, setCalibration] = useState<[V, V] | null>(null)
  // Proyecto publicado abierto en solo lectura (slug del enlace ?p=); no se guarda en este navegador.
  const [viewing, setViewing] = useState<string | null>(null)
  const [publicList] = usePublished(dialog === 1)
  useEffect(() => {
    if (panel !== 11 || !left) setDraft(null)
  }, [panel, left])
  function finishZone() {
    if (!tool.startsWith('zona:')) return
    try {
      const area = makeZone(tool.slice(5) as keyof typeof zones, points)
      const next = normalized({ ...p, pieces: [...p.pieces, area] })
      commit(next)
      activate('select')
      pick(area.id)
    } catch (e) {
      warn((e as Error).message)
    }
  }
  const bridge = useRef<Bridge | null>(null)
  function go(key: string) {
    select('')
    setTool('select')
    setPoints([])
    look(key)
    view('3D')
    fit((n) => n + 1)
    magnify(p.shots?.find((s) => s.id === key)?.zoom ?? 1)
    if (innerWidth < 981) leftShow(false)
  }
  function visualize() {
    view('3D')
    setTool('select')
    select('')
    setPoints([])
    show(10)
    leftShow(true)
    rightShow(false)
  }
  const history = useRef(createHistoryManager<Project>({ limit: 80 })).current
  const input = useRef<HTMLInputElement>(null),
    timer = useRef(0),
    serial = useRef(0)
  const selectedItems = selection(p, [id, ...extra])
  const selected = selectedItems.map((a) => a.id)
  function select(value: string) {
    setId(value)
    setExtra([])
  }
  const item = p.pieces.find((a) => a.id === id)
  function warn(msg: string) {
    tell(msg)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => tell(''), 4300)
  }
  function persist(next: Project, manual = false) {
    const n = ++serial.current
    state('Guardando…')
    store(next)
      .then(() => {
        if (serial.current === n) state('Guardado')
        if (manual) warn('Proyecto guardado en este navegador.')
      })
      .catch(() => {
        state('Sin guardar')
        warn('No hay almacenamiento local disponible. Exporta el JSON para conservar tus cambios.')
      })
  }
  useEffect(() => {
    let live = true
    list()
      .then(({ found, rejected }) => {
        if (!live) return
        if (rejected) warn('Hay archivos incompatibles. Se conservan sin modificar.')
        if (found.length) {
          setP(found[0])
          if (!found[0].patio && found[0].pieces.some((o) => o.model)) look('interior')
          setRecent(found)
          state('Guardado')
        } else {
          setRecent([p])
          persist(p)
        }
        const slug = new URLSearchParams(location.search).get('p')
        if (slug) viewShared(slug)
      })
      .catch(() => {
        if (live) {
          state('Sin guardar')
          warn('Almacenamiento bloqueado. Usa Exportar.')
        }
      })
      .finally(() => {
        if (live) start(true)
      })
    return () => {
      live = false
    }
  }, [])
  const liveProject = useRef(p)
  liveProject.current = p
  function save() {
    if (viewing) warn('Proyecto publicado en solo lectura. Pulsa “Editar una copia” para guardarlo.')
    else persist(p, true)
  }
  function commit(next: Project) {
    if (viewing) {
      warn('Proyecto publicado en solo lectura. Pulsa “Editar una copia” para cambiarlo.')
      return
    }
    if (p !== liveProject.current) {
      warn('El proyecto cambió durante la carga. Repite la importación.')
      return
    }
    try {
      const value = normalized(next)
      if (!history.record(history.snapshot(p), value)) return
      update(value)
    } catch (e) {
      warn((e as Error).message)
    }
  }
  function update(next: Project) {
    setDraft(null)
    const value = { ...next, updated: Date.now() }
    setP(value)
    setRecent((old) => [value, ...old.filter((r) => r.id !== next.id)])
    persist(value)
  }
  function clearLink() {
    if (location.search.includes('p=')) window.history.replaceState(null, '', location.pathname)
  }
  function open(next: Project) {
    history.clear()
    setPoints([])
    select('')
    setTool('select')
    setViewing(null)
    clearLink()
    update(next)
    modal(-1)
    show(0)
    view('2D')
    look(!next.patio && next.pieces.some((o) => o.model) ? 'interior' : 'orbit')
    recenter()
  }
  async function viewShared(slug: string) {
    try {
      const doc = await fetchPublished(slug)
      history.clear()
      setPoints([])
      select('')
      setTool('select')
      setDraft(null)
      setViewing(slug)
      setP(doc)
      modal(-1)
      view('3D')
      // Un patio cubierto se aprecia desde la puerta sin cambiar la geometría publicada.
      const covered = doc.patio && doc.pieces.some((o) => o.kind === 'ceiling' && !o.hidden)
      look(covered ? 'door' : !doc.patio && doc.pieces.some((o) => o.model) ? 'interior' : 'orbit')
      recenter()
      if (new URLSearchParams(location.search).get('p') !== slug) window.history.replaceState(null, '', '?p=' + slug)
    } catch (e) {
      clearLink()
      warn((e as Error).message)
    }
  }
  function editCopy() {
    const copyId = uid()
    if (viewing) remember(copyId, viewing)
    open({ ...p, id: copyId })
    warn('Copia guardada en este navegador. Ya puedes editarla.')
  }
  function recenter() {
    magnify(1)
    fit((n) => n + 1)
  }
  function setZoom(v: number) {
    magnify(Math.max(0.08, Math.min(7, v)))
  }
  function travel(back: boolean) {
    const next: Project | null = back ? history.undo(p) : history.redo(p)
    if (next) {
      // Keep the inspector available when comparing finishes or floor elevations.
      const keep = selected.length === 1 && next.pieces.some((o) => o.id === id && (panel === 6 || isSurface(o) || !!o.furniture))
      if (!keep) select('')
      update(next)
    }
  }
  function pick(s: string, multi = false) {
    const clicked = p.pieces.find((o) => o.id === s)
    if (clicked?.kind === 'asset' && item?.kind === 'asset' && (multi || selected.includes(s))) {
      const unit = selection(p, [s]).map((o) => o.id)
      const ids =
        multi && selected.includes(s)
          ? selected.filter((a) => !unit.includes(a))
          : [s, ...selected.filter((t) => t !== s)]
      setId(ids[0] || '')
      setExtra(ids.slice(1))
    } else select(s)
    if (s && innerWidth > 800) rightShow(true)
    if (s && innerWidth <= 980 && panel === 6) leftShow(true)
  }
  function activate(t: Tool) {
    // Reemplazar modelo: el siguiente modelo elegido en Objetos sustituye al seleccionado.
    if (swapping && t.startsWith('model:') && item?.model) {
      setSwapping(false)
      const v=fromKey(t.slice(6))
      const model = v?.base.id??t.slice(6),
        m = defaultAsset(p.resources, model)
      if (!m) return
      const next={
        ...item,
        originalVariant: v?.id,
        model,
        label: m.name,
        width: m.width,
        depth: m.depth,
        height: m.height,
        finishes: undefined,
        mirror: undefined,
      }
      const replacement=v?{...next,width:v.width,height:v.height,depth:v.depth}:next
      edit(replacement)
      return
    }
    setSwapping(false)
    setCalibration(null)
    setPoints([])
    if (camera === 'walk' && t !== 'select') look('orbit')
    // Colocar algo desde la biblioteca es editar: se sale de solo navegar.
    if (t.startsWith('model:') || t.startsWith('fx:') || t.startsWith('new:') || /^(luz|flora):/.test(t)) setBrowse(false)
    setTool(t)
    select('')
    if (
      mode === '3D' &&
      t !== 'select' &&
      !t.startsWith('model:') &&
      !t.startsWith('fx:') &&
      !t.startsWith('new:') &&
      !/^(luz|flora):/.test(t)
    )
      view('2D')
    if ((t.startsWith('model:') || t.startsWith('fx:')) && innerWidth > 800) rightShow(true)
    if (innerWidth <= 980) leftShow(false)
    if (innerWidth <= 800) rightShow(false)
  }
  function put(t: Tool, a: V, b: V, h?: number, d?: number) {
    if (t === 'measure') {
      warn('Distancia · ' + fmt(length(a, b), 3) + ' m')
      return
    }
    if (t === 'calibrate') {
      setCalibration([a, b])
      setTool('select')
      return
    }
    if (draft) {
      warn('Aplica o descarta la vista previa de comandos.')
      return
    }
    try {
      const active = storey(p, floorId)
      if (multi(p) && h === undefined && (t === 'wall' || t === 'room' || t === 'ceiling')) h = wallHeight(p, active.id)
      if (multi(p) && h === undefined && t === 'stair') h = active.height
      const view = onLevel(p, active.id)
      const next = mergeLevel(p, active.id, view, insert(view, t, a, b, h, d))
      commit(next)
      if(t.startsWith('model:'))used(next.pieces.at(-1)!)
      setPoints([])
      setTool('select')
      pick(t === 'room' ? '' : next.pieces.at(-1)!.id)
      if (h !== undefined || !p.pieces.length) recenter()
    } catch (e) {
      warn((e as Error).message)
    }
  }
  function edit(o: Piece) {
    if (draft) {
      warn('Aplica o descarta la vista previa de comandos.')
      return
    }
    try {
      const prev = p.pieces.find((a) => a.id === o.id)
      if (prev?.locked || selectedItems.some((a) => a.locked)) {
        warn('Desbloquea el objeto antes de moverlo.')
        return
      }
      if (prev && o.kind === 'asset' && selected.length > 1)
        commit(transform(p, selected, 0, 1, o.x - prev.x, o.z - prev.z))
      else {
        commit(change(p, o))
        if (o.originalVariant && (prev?.originalVariant !== o.originalVariant || prev.width !== o.width || prev.depth !== o.depth || prev.height !== o.height)) used(o)
      }
    } catch (e) {
      warn((e as Error).message)
    }
  }
  function erase(confirm = false) {
    if (draft) return
    if (!item || selectedItems.some((a) => a.locked)) return
    if (!confirm && selected.length > 1) {
      modal(6)
      return
    }
    if (!confirm && p.pieces.some((a) => a.host === id)) {
      modal(6)
      return
    }
    commit({
      ...p,
      pieces: p.pieces.filter((a) => !selected.includes(a.id) && a.host !== id),
    })
    select('')
    modal(-1)
  }
  function duplicate() {
    if (!item || item.host || ['bed', 'turf', 'lamp'].includes(item.kind)) return
    if (selectedItems.some((a) => a.locked)) return
    if (selected.length > 1) {
      const { next, copies } = duplicateSet(p, selectedItems)
      if (next.pieces.length > 500) {
        warn('Máximo 500 piezas.')
        return
      }
      commit(next)
      setId(copies[0].id)
      setExtra(copies.slice(1).map((c) => c.id))
      return
    }
    const copy = {
      ...item,
      patioWall: undefined,
      x: item.x + (item.kind === 'wall' ? Math.sin(item.rotation) * (item.depth + 0.8) : 0.45),
      z: item.z + (item.kind === 'wall' ? Math.cos(item.rotation) * (item.depth + 0.8) : 0.45),
      id: uid(),
      label: item.label.slice(0, 84) + ' · copia',
    }
    try {
      commit(normalized({ ...p, pieces: [...p.pieces, copy] }))
      select(copy.id)
    } catch (e) {
      warn((e as Error).message)
    }
  }
  const tools: ObjectTools = {
    turn() {
      if (!item) return
      if (selected.length > 1 && item.kind === 'asset') {
        if (selectedItems.some((a) => a.locked)) return
        commit(transform(p, selected, -Math.PI / 2))
      } else {
        const r = item.rotation - Math.PI / 2
        edit({ ...item, rotation: Math.atan2(Math.sin(r), Math.cos(r)) })
      }
    },
    duplicate,
    mirror() {
      if (item?.model) edit({ ...item, mirror: !item.mirror || undefined })
    },
    replace() {
      if (!item?.model) return
      setSwapping(true)
      show(1)
      leftShow(true)
      warn('Elige en Objetos el modelo que reemplazará a ' + item.label + '. Esc cancela.')
    },
    hide() {
      if (!item || selectedItems.some((a) => a.locked)) return
      commit(groupChange(p, selected, (a) => ({ ...a, hidden: true })))
      select('')
    },
    lock() {
      if (!item) return
      const locked = !item.locked
      commit(
        groupChange(p, selected, (a) => ({
          ...a,
          locked: locked || undefined,
        })),
      )
    },
    erase: () => erase(),
  }
  useEffect(() => {
    const listen = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSwapping(false)
        if (camera === 'walk' && dialog === -1) look('orbit')
        modal(-1)
        activate('select')
        return
      }
      if (dialog !== -1 || /INPUT|TEXTAREA|SELECT/.test((e.target as Element).tagName)) return
      if (tool.startsWith('zona:') && dialog === -1) {
        if (e.key === 'Enter') finishZone()
        if (e.key === 'Backspace') {
          e.preventDefault()
          setPoints(points.slice(0, -1))
        }
        return
      }
      const ctrl = e.ctrlKey || e.metaKey,
        key = e.key.toLowerCase()
      if (ctrl && ['s', 'z', 'y', 'd'].includes(key)) {
        e.preventDefault()
        if (key === 's') save()
        else if (key === 'd') duplicate()
        else travel(key === 'z' && !e.shiftKey)
      } else if (['Delete', 'Backspace'].includes(e.key)) {
        e.preventDefault()
        erase()
      } else if (item && key.startsWith('arrow')) {
        e.preventDefault()
        const s = e.shiftKey ? 0.1 : 0.01
        edit(
          move(p, item, [
            item.x + (key === 'arrowright' ? s : key === 'arrowleft' ? -s : 0),
            item.z + (key === 'arrowup' ? s : key === 'arrowdown' ? -s : 0),
          ]),
        )
      } else if (key === 'v') {
        activate('select')
        setBrowse(false)
      } else if (key === 'n' && !ctrl && mode !== '2D') {
        setBrowse(!browse)
        warn(browse ? 'Editar piezas en 3D' : 'Solo navegar · las piezas no se mueven')
      } else if (key === 'm') activate('wall')
    }
    window.addEventListener('keydown', listen)
    return () => window.removeEventListener('keydown', listen)
  })
  useEffect(() => {
    const responsive = () => {
      if (document.querySelector('dialog.og-detail[open]')) return
      if (innerWidth <= 980) leftShow(false)
      if (innerWidth <= 800) rightShow(false)
    }
    window.addEventListener('resize', responsive)
    return () => window.removeEventListener('resize', responsive)
  }, [])
  const shared = {
    selected: draft ? [...draft.added, ...draft.changed].map((a) => a.id) : selected,
    p: draft?.project ?? p,
    id: draft ? '' : id,
    edit,
    step: snap ? step : 0,
    select: draft ? () => warn('Aplica o descarta la vista previa de comandos.') : pick,
    reset,
    warn,
  }
  const mini2 = mode === '3D',
    mini3 = mode === '2D'
  // El plano 2D trabaja sobre la planta activa; la de abajo se dibuja tenue como guía.
  const storeys = levelsOf(shared.p),
    floorIndex = storeys.findIndex((l) => l.id === level)
  const planView = onLevel(shared.p, level),
    belowView = floorIndex > 0 ? onLevel(shared.p, storeys[floorIndex - 1].id).pieces : undefined
  const btn = (name: string, icon: ReactNode, click: () => void, on = false, disabled = false) => (
    <button
      type="button"
      key={name}
      title={name}
      aria-label={name}
      aria-pressed={on}
      className={on ? 'on' : ''}
      disabled={disabled}
      onClick={click}
    >
      {icon}
    </button>
  )
  const rail = (n: number, title: string, icon: ReactNode) =>
    btn(
      title,
      <>
        {icon}
        <small>{title}</small>
      </>,
      () => {
        if (n > 2 && n !== 6 && n !== 9 && n !== 11) modal(n)
        else {
          leftShow(!left || n !== panel)
          if (innerWidth < 980) rightShow(false)
          show(n)
        }
      },
      panel === n && left,
    )
  const templates = [
    ['En blanco', 'Dibuja desde cero', blank],
    ['Estudio', '6 × 4 m · Con puerta y ventana', sample],
    ['Sala y comedor', '6 × 4 m · 12 objetos editables', furnished],
    ['Sala moderna', '6 × 4 m · Sofá curvo, travertino y nogal', furnishedReal],
    ['Cocina realista', '6 × 4 m · Isla en cascada y muebles de nogal', kitchenReal],
    ['Baño realista', '4 × 2,8 m · Tina, ducha y vanitorio', bathReal],
    ['Dormitorio moderno', '4 × 3,6 m · Cama tapizada y closet acanalado', bedroomReal],
    ['Patio residencial', '7,90 × 5,71 m · Proyecto original', patioProject],
  ] as const
  const hint = tool.startsWith('zona:')
    ? 'Marca esquinas · Intro para cerrar · Esc para cancelar'
    : tool === 'select'
      ? id
        ? 'Arrastra para mover · Flechas para ajustar'
        : 'Selecciona una pieza o arrastra el plano'
      : tool === 'hand'
        ? 'Arrastra para desplazar'
        : tool === 'measure'
          ? 'Marca dos puntos para medir'
          : tool === 'calibrate'
            ? 'Marca los dos extremos de una medida conocida del plano · Esc para salir'
            : tool === 'underlay'
              ? 'Arrastra para mover el plano de referencia · Esc para terminar'
              : ['wall', 'room', 'beam', 'floor', 'ceiling', 'slats', 'panel'].includes(tool)
                ? 'Marca dos puntos o arrastra · Esc para salir'
                : tool === 'door' || tool === 'window' || tool === 'opening'
                  ? 'Selecciona un muro dibujado'
                  : 'Pulsa en el plano para colocar'
  if (!ready) return <div className="boot">Abriendo el estudio…</div>
  return (
    <div className="studio">
      <header className="head">
        <button className="brand" title="Mis proyectos" onClick={() => modal(1)}>
          <svg width="32" height="35" viewBox="0 0 36 38">
            <path d="M2 11L18 2l16 9-16 9z" fill="#2665ff" />
            <path d="M2 14l14.5 8v14L2 28z" fill="#153995" />
            <path d="M20 22l14-8v7l-14 8zm0 10 14-8v4l-14 8z" fill="#4089ff" />
          </svg>
          <strong>Trazo</strong>
        </button>
        <i />
        <button className="proj" title="Cambiar nombre" onClick={() => modal(7)}>
          {p.name}
          <PenLine />
        </button>
        <span className="saved">
          {viewing ? <Eye /> : <CloudCheck />}
          {viewing ? 'Solo lectura' : status}
        </span>
        <div className="headtools">
          {btn('Nuevo proyecto', <FilePlus2 />, () => modal(0))}
          {btn('Abrir proyecto', <FolderOpen />, () => modal(1))}
          {btn('Guardar · Ctrl+S', <Save />, save)}
          <i />
          {btn('Deshacer · Ctrl+Z', <Undo2 />, () => travel(true), false, !history.canUndo)}
          {btn('Rehacer · Ctrl+Y', <Redo2 />, () => travel(false), false, !history.canRedo)}
        </div>
        <div className="end">
          <button
            className="render-trigger"
            aria-label="Renderizar"
            title="Cámaras, luces y render"
            onClick={visualize}
          >
            <Aperture />
            <span>Renderizar</span>
          </button>
          {btn('Configuración', <Settings2 />, () => modal(2))}
          <button
            className="publish-trigger"
            aria-label="Publicar"
            title="Publicar en el sitio para que cualquiera lo vea"
            onClick={() => modal(9)}
          >
            <Globe />
            <span>Publicar</span>
          </button>
          <button className="import" onClick={() => input.current?.click()}>
            <Upload />
            Importar
          </button>
          <button
            className="primary"
            aria-label="Exportar"
            title="Exportar proyecto JSON"
            onClick={() => download(p).catch((e) => warn(e.message))}
          >
            <Download />
            <span>Exportar</span>
          </button>
        </div>
        <input
          ref={input}
          hidden
          type="file"
          accept=".json,application/json"
          onChange={async (e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            try {
              if (f.size > 64 * 1024 * 1024) throw Error('El JSON supera 64 MB.')
              const raw = JSON.parse(await f.text())
              const next = await unpack(decode(raw), raw.content)
              open({ ...next, id: uid() })
            } catch (e) {
              warn(e instanceof SyntaxError ? 'Elige un archivo JSON de Trazo.' : (e as Error).message)
            }
          }}
        />
      </header>
      <div className="body">
        <nav className="rail">
          {rail(0, 'Construir', <Blocks />)}
          {rail(1, 'Objetos', <Armchair />)}
          {rail(9, 'Exteriores', <Trees />)}
          {rail(6, 'Materiales', <PaintBucket />)}
          {rail(2, 'Elementos', <Layers />)}
          {p.patio && (
            <>
              <hr />
              {rail(4, 'Fotos', <Camera />)}
            </>
          )}
          {rail(8, 'Costos', <Calculator />)}
          {rail(11, 'Comandos', <SquareTerminal />)}
          <div style={{ flex: 1 }} />
          {rail(3, 'Ayuda', <CircleHelp />)}
        </nav>
        {left && (
          <aside className="library side">
            {panel === 11 ? (
              <Commands
                p={p}
                draft={draft}
                preview={setDraft}
                apply={(next) => {
                  commit(next.project)
                  warn('Comandos aplicados. Ctrl+Z para deshacer.')
                }}
                close={() => leftShow(false)}
              />
            ) : panel === 10 ? (
              <Visual
                api={bridge}
                camera={camera}
                go={go}
                p={p}
                save={commit}
                warn={warn}
                close={() => leftShow(false)}
              />
            ) : panel === 9 ? (
              <Outside
                save={commit}
                p={p}
                tool={tool}
                activate={activate}
                close={() => leftShow(false)}
                costs={() => modal(8)}
              />
            ) : panel === 1 ? (
              <Objects
                p={p}
                warn={warn}
                close={() => leftShow(false)}
                tool={tool}
                activate={activate}
                add={(key, meta) => {
                  if (
                    Object.values({ ...p.resources, [key]: meta }).reduce((n, a) => n + a.bytes, 0) >
                    32 * 1024 * 1024
                  ) {
                    warn('Máximo 32 MB por proyecto.')
                    return
                  }
                  commit({ ...p, resources: { ...p.resources, [key]: meta } })
                  activate(`model:${key}`)
                  warn('Modelo listo. Pulsa en el suelo para colocarlo.')
                }}
              />
            ) : panel === 6 ? (
              <Materials key={id} p={p} id={id} close={() => leftShow(false)} save={commit} warn={warn} />
            ) : (
              <LibraryPanel
                key={panel}
                p={p}
                panel={panel}
                tool={tool}
                activate={activate}
                select={(s) => {
                  activate('select')
                  pick(s)
                  rightShow(true)
                }}
                id={id}
                close={() => leftShow(false)}
                extra={
                  panel === 0 && !viewing ? (
                    <UnderlayPanel p={p} save={commit} warn={warn} tool={tool} activate={activate} fit={recenter} />
                  ) : undefined
                }
              />
            )}
          </aside>
        )}
        <main className={'stage ' + (mode === 'Dividida' ? 'split' : '')}>
          {viewing && (
            <div className="float readonly" role="status">
              <Eye />
              <span>Proyecto publicado · solo lectura</span>
              <button className="primary" onClick={editCopy}>
                Editar una copia
              </button>
              {btn('Salir del proyecto publicado', <X />, () => open(recent[0] ?? migrate()))}
            </div>
          )}
          <div className={'view plan2 ' + (mini2 ? 'mini' : '')}>
            <Drawing
              {...shared}
              p={planView}
              whole={shared.p}
              below={belowView}
              tool={tool}
              put={put}
              zoom={mini2 ? 1 : zoom}
              setZoom={setZoom}
              grid={grid}
              points={points}
              setPoints={setPoints}
              finishZone={finishZone}
              dims={dims}
              mini={mini2}
              setUnderlay={viewing ? undefined : (u) => commit({ ...p, underlay: u })}
            />
            {calibration && !mini2 && (
              <CalibrateCard p={p} points={calibration} save={commit} warn={warn} done={() => setCalibration(null)} />
            )}
          </div>
          <div className={'view three ' + (mini3 ? 'mini' : '')}>
            {(!mini3 || right) && (
              <Suspense fallback={<div className="boot">Preparando 3D…</div>}>
                <Viewport
                  bridge={bridge}
                  {...shared}
                  tool={tool}
                  put={put}
                  mini={mini3}
                  camera={camera}
                  grid={grid}
                  zoom={zoom}
                  browse={browse && !mini3}
                  tools={viewing ? undefined : tools}
                  cutaway={cutaway}
                  level={level}
                />
              </Suspense>
            )}
          </div>
          <div className="float toolrow">
            {mode !== '3D' && (
              <>
                {btn('Seleccionar · V', <MousePointer2 />, () => activate('select'), tool === 'select')}
                {btn('Desplazar', <Hand />, () => activate('hand'), tool === 'hand')}
                {btn('Medir', <Ruler />, () => activate('measure'), tool === 'measure')}
                <i />
              </>
            )}
            {btn('Deshacer', <Undo2 />, () => travel(true), false, !history.canUndo)}
            {btn('Rehacer', <Redo2 />, () => travel(false), false, !history.canRedo)}
            {item && !item.locked && (
              <>
                <i />
                {btn('Eliminar selección', <Trash2 />, () => erase())}
              </>
            )}
            {mode !== '2D' && (
              <>
                <i />
                <button
                  type="button"
                  className={'browse ' + (browse ? 'on' : '')}
                  title={browse ? 'Solo navegar activo · N para editar piezas' : 'Solo navegar · N'}
                  aria-pressed={browse}
                  onClick={() => setBrowse(!browse)}
                >
                  <Rotate3d />
                  <span>Solo navegar</span>
                </button>
                <button
                  type="button"
                  className={'labeled walls ' + (cutaway ? 'on' : '')}
                  title={
                    cutaway
                      ? 'Ocultar muros activo · los muros que tapan la vista bajan al girar'
                      : 'Ocultar muros que tapan la vista al girar'
                  }
                  aria-label="Ocultar muros"
                  aria-pressed={cutaway}
                  onClick={() => setCutaway(!cutaway)}
                >
                  <BrickWall />
                  <span>Ocultar muros</span>
                </button>
                <select value={camera} aria-label="Cámara" onChange={(e) => go(e.target.value)}>
                  <option value="orbit">Órbita</option>
                  {!p.patio && <option value="interior">Interior</option>}
                  <option value="above">Aérea</option>
                  <option value="walk">Recorrido</option>
                  {p.shots?.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                  {p.patio && <option value="door">Desde puerta</option>}
                </select>
              </>
            )}
          </div>
          <div className="float time">
            {btn(
              p.night ? 'Ver de día' : 'Ver de noche',
              p.night ? <Moon /> : <Sun />,
              () => commit({ ...p, night: !p.night }),
              p.night,
            )}
            {btn(
              'Inspector',
              <PanelRight />,
              () => {
                rightShow(!right)
                if (innerWidth <= 980) leftShow(false)
              },
              right,
            )}
          </div>
          {right && mode !== 'Dividida' && (
            <button
              className="preview"
              title={mini3 ? 'Ampliar 3D' : 'Ampliar plano'}
              onClick={() => view(mini3 ? '3D' : '2D')}
            >
              <span>
                {mini3 ? <Box /> : <LayoutGrid />} Vista {mini3 ? '3D' : '2D'}
              </span>
              <ArrowUpRight />
            </button>
          )}
          {tool.startsWith('zona:') && (
            <div className="float poly-actions">
              <span>{points.length} puntos</span>
              <button disabled={!points.length} onClick={() => setPoints(points.slice(0, -1))}>
                Quitar
              </button>
              <button className="primary" disabled={points.length < 3} onClick={finishZone}>
                Cerrar zona
              </button>
              <button title="Cancelar zona" onClick={() => activate('select')}>
                <X />
              </button>
            </div>
          )}
          {camera === 'walk' && mode !== '2D' && <WalkPad api={bridge} stop={() => go('orbit')} />}
          <div className="float modes">
            {modes.map((m) => (
              <button
                key={m}
                className={m === mode ? 'on' : ''}
                onClick={() => {
                  if (m === '2D' && panel === 10) leftShow(false)
                  view(m)
                  setPoints([])
                  setTool('select')
                  if (innerWidth <= 800) rightShow(false)
                }}
              >
                {m === '3D' ? <Box /> : m === '2D' ? <LayoutGrid /> : <SquareSplitHorizontal />}
                <span>{m}</span>
              </button>
            ))}
          </div>
          <div className="float zoom">
            {btn('Alejar', <Minus />, () => setZoom(zoom / 1.2))}
            <button onClick={recenter}>{Math.round(zoom * 100)}%</button>
            {btn('Acercar', <Plus />, () => setZoom(zoom * 1.2))}
            <i />
            {btn('Centrar proyecto', <Scan />, recenter)}
          </div>
        </main>
        {right && (
          <aside className={'inspector side ' + (mode === 'Dividida' ? 'wide' : '')}>
            <button className="exit" title="Cerrar inspector" onClick={() => rightShow(false)}>
              <X />
            </button>
            <div className="scroll">
              {item?.kind === 'asset' && (
                <Manipulation
                  p={p}
                  ids={selected}
                  save={commit}
                  duplicate={duplicate}
                  erase={() => erase()}
                  paint={() => {
                    show(6)
                    leftShow(true)
                    if (innerWidth < 980) rightShow(false)
                  }}
                />
              )}
              {selected.length <= 1 && !item?.locked && (
                <Inspector
                  level={level}
                  paint={() => {
                    show(6)
                    leftShow(true)
                    if (innerWidth < 980) rightShow(false)
                  }}
                  {...shared}
                  unit={unit}
                  save={commit}
                  tool={tool}
                  put={put}
                  erase={erase}
                  duplicate={duplicate}
                />
              )}
            </div>
          </aside>
        )}
      </div>
      <footer className="foot">
        <LevelMenu
          p={p}
          level={level}
          go={(id) => {
            setFloorId(id)
            select('')
            setPoints([])
          }}
          save={commit}
          warn={warn}
          readOnly={!!viewing}
        />
        <i />
        <span className="hint">
          {camera === 'walk' && mode !== '2D'
            ? 'Arrastra para mirar · WASD o flechas · Esc para salir'
            : mode !== '2D' && browse
              ? 'Solo navegar · Arrastra para girar · Rueda presionada o clic derecho para desplazar · Rueda para acercar · N para editar'
              : mode === '3D' && tool === 'select'
                ? 'Arrastra piezas para mover · Arrastra el fondo para girar · Rueda presionada para desplazar · N para solo navegar'
                : hint}
        </span>
        <div style={{ flex: 1 }} />
        <select aria-label="Unidades" value={unit} onChange={(e) => units(e.target.value)}>
          {['m', 'cm', 'mm'].map((u) => (
            <option key={u}>{u}</option>
          ))}
        </select>
        <i />
        {btn(
          'Cotas',
          <>
            <MoveHorizontal />
            <span>Cotas</span>
          </>,
          () => cotas(!dims),
          dims,
        )}
        {btn(
          'Cuadrícula',
          <>
            <Grid2x2 />
            <span>Cuadrícula</span>
          </>,
          () => mesh(!grid),
          grid,
        )}
        {btn(
          'Ajuste automático',
          <>
            <Magnet />
            <span>Ajuste</span>
          </>,
          () => align(!snap),
          snap,
        )}
        {btn('Pantalla completa', <Maximize />, () => {
          if (!document.fullscreenEnabled) {
            warn('El navegador no admite pantalla completa.')
            return
          }
          ;(document.fullscreenElement
            ? document.exitFullscreen()
            : document.documentElement.requestFullscreen()
          )?.catch(() => warn('Pantalla completa no disponible.'))
        })}
      </footer>
      {dialog >= 0 && (
        <div
          className="shade"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) modal(-1)
          }}
        >
          <section
            className={'modal ' + ([4, 5, 8].includes(dialog) ? 'big' : '')}
            role="dialog"
            aria-label={menus[dialog]}
          >
            <div className="panel-heading">
              <h2>{dialog === 6 && selected.length > 1 ? 'Eliminar selección' : menus[dialog]}</h2>
              <button title="Cerrar" onClick={() => modal(-1)}>
                <X />
              </button>
            </div>
            {dialog === 0 &&
              templates.map(([name, desc, f], n) => (
                <button className="file" key={name} onClick={() => open(f())}>
                  {n === 0 ? <FilePlus2 /> : n === 1 ? <House /> : <Layers />}
                  <span>
                    {name}
                    <small>{desc}</small>
                  </span>
                  <ArrowUpRight />
                </button>
              ))}
            {dialog === 1 && (
              <>
                <button className="primary" onClick={() => modal(0)}>
                  <Plus />
                  Nuevo proyecto
                </button>{' '}
                <button onClick={() => input.current?.click()}>
                  <Upload />
                  Importar JSON
                </button>
                <h4>Recientes en este navegador</h4>
                {recent.map((r) => (
                  <div key={r.id} className="row">
                    <button className="file" onClick={() => open(r)}>
                      <FolderOpen />
                      <span>
                        {r.name}
                        <small>{new Date(r.updated).toLocaleString('es-EC')}</small>
                      </span>
                      {!viewing && p.id === r.id && <Check />}
                    </button>
                    {btn('Duplicar ' + r.name, <Copy />, () =>
                      open({
                        ...r,
                        id: uid(),
                        name: r.name.slice(0, 80) + ' · copia',
                      }),
                    )}
                  </div>
                ))}
                <h4>Publicados en el sitio</h4>
                <PublishedList list={publicList} view={viewShared} warn={warn} />
              </>
            )}
            {dialog === 2 && (
              <>
                <label className="row">
                  Ajuste al mover
                  <select value={step} onChange={(e) => increment(+e.target.value)}>
                    {[0.01, 0.05, 0.1, 0.2, 0.5, 1].map((n) => (
                      <option key={n} value={n}>
                        {n * 100} cm
                      </option>
                    ))}
                  </select>
                </label>
                <label className="row">
                  Unidad del inspector
                  <select value={unit} onChange={(e) => units(e.target.value)}>
                    {['m', 'cm', 'mm'].map((u) => (
                      <option key={u}>{u}</option>
                    ))}
                  </select>
                </label>
                <p className="note">
                  El plano muestra cotas en metros. Tus cambios se guardan en este navegador. Exporta una copia JSON
                  para usarla en otro dispositivo.
                </p>
              </>
            )}
            {dialog === 3 && (
              <p>
                En Objetos, elige un modelo y pulsa el suelo en 2D o 3D. Mayús + clic permite seleccionar varios
                muebles. En Materiales puedes cambiar un acabado o importar una textura. Para GLTF incluye los archivos
                BIN e imágenes locales en la misma selección.
              </p>
            )}
            {dialog === 3 && (
              <>
                <p>
                  Elige una herramienta de Construcción y marca dos puntos en el plano. Para una puerta o ventana, pulsa
                  sobre un muro. Los recintos cerrados generan su piso automáticamente.
                </p>
                <p>
                  Selecciona una pieza en 2D o 3D para cambiar sus medidas. Las flechas mueven 1 cm y Mayús + flecha, 10
                  cm. Usa V para seleccionar, M para muro y Esc para cancelar.
                </p>
                <p>
                  Selecciona los muros del patio en 2D, 3D o en el inspector. Las ventanas altas se editan en 3D o desde
                  Muros del patio. Verifica las medidas en obra.
                </p>
                <p className="note">
                  En Exteriores, marca las esquinas del terreno y cierra la zona. Ajusta los puntos y la pendiente.
                  Costos calcula cantidades. Renderizar abre la iluminación, las cámaras, el recorrido y la exportación
                  de imágenes.
                </p>
              </>
            )}
            {dialog === 4 && (
              <PhotoTour
                onModel={() => {
                  modal(-1)
                  view('3D')
                }}
                onBudget={() => modal(5)}
              />
            )}
            {dialog === 9 && <Publish p={p} viewing={viewing} view={viewShared} warn={warn} />}
            {dialog === 8 && <Estimate p={p} save={commit} legacy={() => modal(5)} />}
            {dialog === 5 && p.patio && (
              <Budget value={p.patio.budget} onChange={(budget) => commit({ ...p, patio: { ...p.patio!, budget } })} />
            )}
            {dialog === 6 && (
              <>
                <p>
                  {selected.length > 1
                    ? 'Se eliminarán ' + selected.length + ' objetos.'
                    : 'También se eliminarán los huecos de este muro.'}{' '}
                  Puedes deshacer la operación.
                </p>
                <button className="primary" onClick={() => erase(true)}>
                  {selected.length > 1 ? 'Eliminar selección' : 'Eliminar con sus huecos'}
                </button>
              </>
            )}
            {dialog === 7 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  const name = String(new FormData(e.currentTarget).get('name')).trim()
                  if (name) {
                    commit({ ...p, name })
                    modal(-1)
                  }
                }}
              >
                <input className="nameinput" name="name" required autoFocus maxLength={100} defaultValue={p.name} />
                <button className="primary">Guardar nombre</button>
              </form>
            )}
          </section>
        </div>
      )}
      {message && (
        <div role="status" className="toast">
          {message}
        </div>
      )}
    </div>
  )
}
