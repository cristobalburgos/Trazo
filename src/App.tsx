import {GardenEditor} from './GardenEditor'
import {readGarden,type Garden} from './garden'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import {
  ArrowUpRight, Box, CircleHelp, ClipboardList, Download, Footprints, Grid2X2,
  Layers3, Leaf, Lightbulb, Map, Camera, Moon, RotateCcw, Ruler, SlidersHorizontal, Sun, Upload,
} from 'lucide-react'
import { Budget } from './Budget'
import { createBudget, parseBudgetState } from './budget-data'
import { mainLandscape, defaultGeometry, geometryFields, getIssues, getLayout, getPaverRuns, patioConfig, PAVER_COUNT_MAX } from './model'
import type { Geometry, Item } from './model'
import { PhotoTour } from './PhotoTour'
import { Plan } from './Plan'
import type { CameraKey } from './Viewer'

const Viewer = lazy(() => import('./Viewer').then(module => ({ default: module.Viewer })))
const storeKey = 'patio-codex.v1'
const proposals = {
  A: { name: 'Césped entero', desc: 'Conserva las piezas enteras. Prioriza el recorrido hacia la lavandería.' },
  B: { name: 'Dos cuadrados', desc: 'Dos cuadrados de 2,11 × 2,11 m con un recorrido en L.' },
  C: { name: 'Verde asimétrico', desc: 'Recompone el mismo césped en recortes para diferenciar la zona social y el borde verde.' },
} as const
type Proposal = keyof typeof proposals
type Position = { x: number; z: number; garden?:Garden; scale?: number; rotation?: number }
type Moves = Record<string, Position>
type Settings = ReturnType<typeof defaults>
type Tab = 'tour' | 'visual' | 'budget' | 'geometry'
const cameras: [CameraKey, string][] = [
  ['patio','Patio'], ['aerial', 'Aérea'], ['door', 'Desde puerta'], ['back', 'Desde fondo'],
  ['left', 'Pasillo izq.'], ['right', 'Pasillo der.'], ['laundry', 'Lavandería'],
]
const formats = new Intl.NumberFormat('es-EC', { maximumFractionDigits: 3 })
const number = (value: number) => formats.format(value)
const within = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback
const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}

function defaults() {
  return {
    geometry: { ...defaultGeometry }, budget: createBudget(), proposal: 'A' as Proposal, border:'Concreto bajo' as NonNullable<Item['border']>, mainProposal:'B' as Proposal, solar:true, paintedPots:false,
    count: patioConfig.pavers.count, gap: patioConfig.pavers.gap, snap: .1, moves: {} as Moves,
    finish:'Verde original', cloth:'Original', lampType:'Estaca', entry:'Distribución', night: false, lights: false, pebbles: false, warmWalls: false, whitePillars: false, table: true, pots: true, before: false,
  }
}

function readSettings(input: unknown): Settings {
  const raw = record(input)
  const base = defaults()
  const geometry = record(raw.geometry)
  base.geometry = Object.fromEntries(geometryFields.map(({ key, min, max }) =>
    [key, within(geometry[key], min, max, defaultGeometry[key])])) as Geometry
  if (raw.proposal === 'A' || raw.proposal === 'B' || raw.proposal === 'C') base.proposal = raw.proposal
  if (raw.border==='Bloques bajos'||raw.border==='Sin borde') base.border=raw.border
  if (raw.mainProposal==='A'||raw.mainProposal==='B'||raw.mainProposal==='C') base.mainProposal=raw.mainProposal
  base.solar=raw.solar!==false
  base.paintedPots=raw.paintedPots===true
  base.count = Math.round(within(raw.count, 0, PAVER_COUNT_MAX, base.count))
  base.gap = within(raw.gap, 0, .6, base.gap)
  base.snap = [.05, .1, .25, .5].includes(Number(raw.snap)) ? Number(raw.snap) : base.snap
  for (const key of ['night', 'lights', 'pebbles', 'warmWalls', 'whitePillars', 'table', 'pots', 'before'] as const) {
    if (typeof raw[key] === 'boolean') base[key] = raw[key]
  }
  if (!raw.mainProposal) { base.before=false; base.table=true }
  base.moves = Object.fromEntries(Object.entries(record(raw.moves)).slice(0, 1000).flatMap(([id, position]) => {
    const { x, z } = record(position)
    return typeof x === 'number' && typeof z === 'number' && Number.isFinite(x) && Number.isFinite(z)
      ? [[id, { x: within(x, -10, 20, 0), z: within(z, -15, 15, 0), garden:readGarden(record(position).garden), scale:within(record(position).scale,.5,2,1), ...(typeof record(position).rotation==="number"?{rotation:within(record(position).rotation,-7,7,0)}:{}) }]] : []
  }))
  for (const [key, values] of Object.entries({finish:['Verde original','Grafito','Arena'], cloth:['Original','Sin mantel','Lino crudo','Terracota'], lampType:['Estaca','Baliza','Aplique','Guirnalda de carámbanos'],entry:['Distribución','Césped','Hormipisos']})) {
    if (values.includes(String(raw[key]))) base[key as 'finish'|'cloth'|'lampType'|'entry'] = String(raw[key])
  }
  if (raw.budget) base.budget = parseBudgetState(raw.budget)
  return base
}

function loadSettings() {
  try { return readSettings(JSON.parse(localStorage.getItem(storeKey) || 'null')) }
  catch { return defaults() }
}

export function App() {
  const [settings, setSettings] = useState(loadSettings)
  const [tab, setTab] = useState<Tab>('visual')
  const [floorStudy, setFloorStudy] = useState(false)
  const [mode, setMode] = useState<'3d' | 'plan'>('3d')
  const [camera, setCamera] = useState<CameraKey>('patio')
  const [reset, setReset] = useState(0)
  const [failure, setFailure] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const { before, proposal, geometry, count, gap, moves, night, lights, pebbles, warmWalls, whitePillars, table, pots, snap } = settings
  const [selection,selectItem]=useState('')
  const design=floorStudy?proposal:settings.mainProposal
  const moveKey=floorStudy?proposal:'principal-'+design
  const layout = before ? 'actual' : design
  const baseItems = useMemo(() => {
    const base=getLayout(layout,geometry,floorStudy?count:0,gap)
    if (floorStudy || before) return base
    const strip:Item={id:'strip',kind:'bed',label:'Chispa pintada de blanco',x:3.95,z:5.36,
      width:7.5,depth:.468,border:settings.border,
      garden:{width:7.5,depth:.468,thickness:.033,stone:'painted'}}
    return [...mainLandscape(base,design,geometry.doorX),strip]
  },[layout,geometry,floorStudy,before,design,count,gap,settings.border])
  const items = useMemo(() => baseItems
    .concat(floorStudy && !before ? [
      ...(pebbles ? [{id:'garden',kind:'bed' as const,label:'Jardinera de piedra',x:3.8,z:5.22,width:2.25,depth:.78}] : []),
      ...(lights && settings.lampType!=='Guirnalda de carámbanos' ? [1,2,3].map((n):Item=>({id:'light-'+n,kind:'lamp',label:'Luz '+n,x:1.25+(n-1)*2.6,z:5.12,width:.24,depth:.24})) : [])
    ] : [])
    .concat(!floorStudy && !before && settings.solar ? [1,2].map((n):Item=>({id:'solar-'+n,kind:'lamp',label:'Aplique solar '+n,x:n===1?1.48:6.42,z:5.55,width:.17,depth:.11})) : [])
    .map(item => {
      if (floorStudy && !before && settings.entry==='Césped' && item.id==='turf-main') return {...item,x:Math.min(7.9-item.width/2,geometry.doorX),z:item.depth/2+.12}
      if (floorStudy && !before && settings.entry==='Hormipisos' && ['paver-1','paver-2','paver-3','paver-4'].includes(item.id)) {
        const n=Number(item.id.slice(6))-1
        return {...item,x:geometry.doorX+(n%2-.5)*.62,z:.29+Math.floor(n/2)*.32,rotation:0}
      }
      return item
    })
    .filter(item => (before || table || item.kind !== 'table') && (before || !floorStudy || pots || item.kind !== 'pot'))
    .map(item => !before && moves[`${moveKey}/${item.id}`] ? { ...item, ...moves[`${moveKey}/${item.id}`], ...(!floorStudy && (item.kind==='turf'||item.id==='strip')?{scale:1}:{}) } : item)
    .map(item => ({...item,width:(item.garden?.width??item.width)*(item.scale??1),depth:(item.garden?.depth??item.depth)*(item.scale??1)}))
    .map(item => {
      if(item.id.startsWith('solar-')) return {...item,z:5.55}
      if(item.kind!=='lamp' || settings.lampType!=='Aplique') return item
      const nearest=Math.min(item.x,7.9-item.x,5.71-item.z)
      return nearest===item.x ? {...item,x:.08} : nearest===7.9-item.x ? {...item,x:7.82} : {...item,z:5.63}
    }),
  [baseItems,moveKey,settings.solar,layout, floorStudy, before, table, pots, geometry, count, gap, moves, proposal, lights, pebbles, settings.entry, settings.lampType])
  const bed=items.find(i=>i.kind==='bed')
  const garden:Garden|undefined=bed && {width:bed.width,depth:bed.depth,thickness:(bed.garden?.thickness??.055)*(bed.scale??1),stone:bed.garden?.stone??'marble'}
  const active=items.find(i=>i.id===selection)
  const issues = useMemo(() => before ? [] : getIssues(items, geometry), [items, geometry, before, floorStudy])
  const options = useMemo(() => ({ geometry, items, finish:before?'Verde original':floorStudy?settings.finish:'Grafito', cloth:before?'Original':floorStudy?settings.cloth:'Lino crudo', paintedPots:floorStudy||settings.paintedPots, lampType:floorStudy?settings.lampType:'Solar bidireccional', before, night, originalFloor: before, lights: !before && (floorStudy?lights:settings.solar), pebbles: !before && (!floorStudy || pebbles), warmWalls:floorStudy&&warmWalls, whitePillars:floorStudy&&whitePillars }),
    [settings.paintedPots,settings.solar,settings.finish, settings.cloth, settings.lampType, geometry, items, before, floorStudy, night, lights, pebbles, warmWalls, whitePillars])
  const turfArea = items.filter(item => item.kind === 'turf').reduce((sum, item) => sum + item.width * item.depth, 0)

  useEffect(() => {
    try { localStorage.setItem(storeKey, JSON.stringify(settings)) }
    catch { setMessage('El navegador no pudo guardar los cambios. Puedes exportarlos como JSON.') }
  }, [settings])

  function patch<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings(current => ({ ...current, [key]: value }))
  }

  function setPosition(id: Item['id'], x: number, z: number) {
    setSettings(current => ({ ...current, moves: { ...current.moves, [`${moveKey}/${id}`]: { ...current.moves[`${moveKey}/${id}`], x, z } } }))
  }

  function transformItem(change:Partial<Position>) {
    if(!active) return
    const key=moveKey+'/'+active.id
    setSettings(s=>({...s,moves:{...s.moves,[key]:{...(s.moves[key]??{x:active.x,z:active.z}),...change}}}))
  }
  function editLayout() {
    patch('before',false); setTab('visual'); setMode('3d'); setCamera('aerial'); setReset(n=>n+1)
  }
  function setEntry(entry:string) {
    setSettings(current=>{
      const moves={...current.moves}
      for(const id of ['turf-main','paver-1','paver-2','paver-3','paver-4']) delete moves[current.proposal+'/'+id]
      return {...current,entry,moves,count:entry==='Hormipisos'?Math.max(4,current.count):current.count}
    })
  }
  function clearPositions() {
    patch('moves', Object.fromEntries(Object.entries(moves).filter(([id]) => !id.startsWith(`${moveKey}/`))))
  }

  function exportProject() {
    const blob = new Blob([JSON.stringify({ schemaVersion: 1, ...settings }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'patio-proyecto.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMessage('Proyecto exportado.')
  }

  async function importProject(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      if (file.size > 1_000_000) throw new Error('Archivo demasiado grande')
      const data = record(JSON.parse(await file.text()))
      if (data.schemaVersion !== 1 || !data.geometry || !data.budget) throw new Error('Formato de proyecto desconocido')
      setSettings(readSettings(data))
      setMessage('Proyecto importado.')
    } catch { setMessage('No se pudo importar. Elige un JSON exportado por Patio en estudio.') }
  }

  const plan = <Plan selected={selection} setSelected={selectItem} garland={floorStudy && options.lights && settings.lampType==='Guirnalda de carámbanos'} items={items} geometry={geometry} editable={!before} snap={snap} onMove={setPosition} />
  return <>
    <header className="topbar">
      <div className="top-inner">
        <a className="brand" href="./" aria-label="Patio en estudio, inicio"><span className="brand-mark"><Leaf size={19} /></span>Patio en estudio</a>
        <nav aria-label="Secciones del proyecto">
          <button className={tab === 'tour' ? 'active' : ''} aria-current={tab === 'tour' ? 'page' : undefined} onClick={() => setTab('tour')}><Camera size={17}/> Recorrido</button>
          <button className={tab === 'visual' ? 'active' : ''} aria-current={tab === 'visual' ? 'page' : undefined} onClick={() => setTab('visual')}><Layers3 size={17} /> Modelo 3D</button>
          <button className={tab === 'budget' ? 'active' : ''} aria-current={tab === 'budget' ? 'page' : undefined} onClick={() => setTab('budget')}><ClipboardList size={17} /> Presupuesto</button>
          <button className={tab === 'geometry' ? 'active' : ''} aria-current={tab === 'geometry' ? 'page' : undefined} onClick={() => setTab('geometry')}><Ruler size={17} /> Medidas</button>
        </nav>
      </div>
    </header>

    <main className="page">
      <section className="intro">
        <div>
          <div className="location"><span /> GUAYAQUIL, ECUADOR</div>
          <h1>{tab === 'tour' ? 'Patio de Guayaquil' : tab === 'visual' ? 'Remodelación del patio' : tab === 'budget' ? 'Presupuesto del patio' : 'Medidas del modelo'}</h1>
          <p>{tab === 'tour' ? 'Recorre el patio desde seis puntos y compara la pintura sobre las fotografías reales.' : tab === 'visual' ? 'Compara la distribución del césped y los acabados de día o de noche.' : tab === 'budget' ? 'Revisa los materiales, las cantidades y las cotizaciones pendientes.' : 'Ajusta la geometría provisional a medida que verifiques las cotas en sitio.'}</p>
        </div>
        <div className="file-actions">
          <input ref={fileInput} type="file" accept=".json,application/json" className="sr-only" aria-label="Archivo de proyecto JSON" onChange={importProject} />
          <button className="btn icon-only" title="Importar proyecto" aria-label="Importar proyecto" onClick={() => fileInput.current?.click()}><Upload size={17} /></button>
          <button className="btn" aria-label="Exportar proyecto" onClick={exportProject}><Download size={17} /> Exportar<span className="export-label"> proyecto</span></button>
        </div>
      </section>
      {message && <p className="status" role="status">{message}<button aria-label="Cerrar mensaje" onClick={() => setMessage('')}>×</button></p>}

      {tab === 'tour' && <button className='btn' onClick={()=>{setSettings(s=>({...s,solar:true,night:true,before:false}));setTab('visual');setFloorStudy(false);setMode('3d');setCamera('door');setReset(n=>n+1)}}>Ver apliques solares de noche</button>}
      {tab === 'tour' && <button className='btn' onClick={editLayout}>Mover elementos y probar luces</button>}
      {tab === 'tour' && <PhotoTour onModel={() => { setTab('visual'); setMode('3d'); setFloorStudy(false); setCamera('back'); setReset(n => n + 1) }} onBudget={() => setTab('budget')} />}
      {tab === 'visual' && <>
        <div className="stage-select" aria-label="Etapa del proyecto"><button className="btn" onClick={editLayout}>Mover elementos</button>
          <button className="btn" aria-pressed={!floorStudy} onClick={() => setFloorStudy(false)}>Diseño principal</button>
          <button className="btn" aria-pressed={floorStudy} onClick={() => setFloorStudy(true)}>Alternativas futuras</button>
        </div>
        <div className="workspace">
          <section className="panel visual-panel" aria-label="Vista del patio">
            <div className="view-toolbar">
              <div className="segmented" aria-label="Modo de visualización">
                <button aria-pressed={mode === '3d'} onClick={() => setMode('3d')}><Box size={16} /> Vista 3D</button>
                <button aria-pressed={mode === 'plan'} onClick={() => setMode('plan')}><Map size={16} /> Plano 2D</button>
              </div>
              <div className="scene-actions">
                <button className="btn icon-only" title={night ? 'Activar modo día' : 'Activar modo noche'} aria-label={night ? 'Activar modo día' : 'Activar modo noche'} onClick={() => patch('night', !night)}>{night ? <Moon size={17} /> : <Sun size={17} />}</button>
                <button className="btn icon-only" title="Restablecer cámara" aria-label="Restablecer cámara" onClick={() => { setCamera('aerial'); setReset(reset + 1) }}><RotateCcw size={16} /></button>
              </div>
            </div>
            <div className={`drawing ${mode === 'plan' || failure ? 'drawing-plan' : ''}`}>
              {mode === '3d' && <Suspense fallback={<p className="loading">Preparando la vista 3D…</p>}><Viewer editable={!before} selected={selection} onSelect={selectItem} onMove={setPosition} snap={snap} options={options} camera={camera} reset={reset} onFailure={setFailure} /></Suspense>}
              {(mode === 'plan' || failure) && plan}
            </div>
            {!before && <div className="piece-tools">
              <label>Pieza <select aria-label="Pieza seleccionada" value={active?.id??''} onChange={e=>selectItem(e.target.value)}><option value="">Selecciona en la vista</option>{items.map(i=><option key={i.id} value={i.id}>{i.label||i.id}</option>)}</select></label>
              {active && <>{active.kind!=='bed' && (floorStudy || active.kind!=='turf') && <><button className="btn" disabled={(active.scale??1)<=.5} onClick={()=>transformItem({scale:Math.max(.5,Math.round(((active.scale??1)-.1)*10)/10)})}>Reducir</button>
              <b>{Math.round((active.scale??1)*100)} %</b><button className="btn" disabled={(active.scale??1)>=2} onClick={()=>transformItem({scale:Math.min(2,Math.round(((active.scale??1)+.1)*10)/10)})}>Ampliar</button></>}
              <button className="btn" onClick={()=>transformItem({rotation:((active.rotation??0)+Math.PI/4)%(2*Math.PI)})}>Girar 45°</button>
              {([['←',-1,0],['→',1,0],['↑',0,-1],['↓',0,1]] as const).map(([arrow,x,z])=><button className="btn" key={arrow} aria-label={'Mover '+arrow} onClick={()=>setPosition(active.id,Math.max(0,Math.min(7.9,active.x+x*snap)),Math.max(-Math.max(geometry.leftPassageLength,geometry.rightPassageLength),Math.min(5.71,active.z+z*snap)))}>{arrow}</button>)}</>}
            </div>}
            <div className="view-footer">
              {mode === '3d' && !failure
                ? <div className="camera-controls" aria-label="Posición de cámara">{cameras.map(([key, label]) =>
                    <button key={key} aria-pressed={key === camera} onClick={() => { setCamera(key); setReset(reset + 1) }}>{label}</button>)}</div>
                : <span>{before ? 'Distribución existente · cotas aproximadas' : 'Arrastra los elementos o usa las flechas al seleccionarlos.'}</span>}
              <button className="measurement-link" onClick={() => setTab('geometry')}><Ruler size={14} /> Cotas provisionales <ArrowUpRight size={13} /></button>
            </div>
          </section>

          <aside className="sidebar" aria-label="Opciones del diseño">
            {floorStudy && !before && <section className="panel options-panel"><h2>Diseña tu patio</h2>
              <p>Toca una pieza en 3D y arrástrala. Usa los controles bajo la vista para ajustar su tamaño y giro. Coloca las macetas dentro de la jardinera para agrupar las plantas.</p>
              <button className="btn" onClick={()=>{setMode('3d');patch('night',true);setCamera('door');setReset(n=>n+1)}}>Ver desde la puerta de noche</button>
              <label className="field">Mesa<select value={table?settings.finish:'Retirada'} onChange={e=>setSettings(s=>({...s,table:e.target.value!=='Retirada',finish:e.target.value==='Retirada'?s.finish:e.target.value}))}>{['Verde original','Grafito','Arena','Retirada'].map(v=><option key={v}>{v}</option>)}</select></label>
              <label className="field">Mantel<select disabled={!table} value={settings.cloth} onChange={e=>patch('cloth',e.target.value)}>{['Original','Sin mantel','Lino crudo','Terracota'].map(v=><option key={v}>{v}</option>)}</select></label>
              <label><input type="checkbox" checked={pebbles} onChange={e=>patch('pebbles',e.target.checked)}/> Jardinera de piedra</label>
              {bed && garden && <GardenEditor key={[proposal,garden.width,garden.depth,garden.thickness,garden.stone].join('/')} garden={garden} save={value=>{
                const key=proposal+'/garden'
                setSettings(s=>({...s,moves:{...s.moves,[key]:{...(s.moves[key]??{x:bed.x,z:bed.z}),scale:1,garden:value}}}))
                selectItem('garden')
              }}/>}
              <label className="field">Iluminación<select aria-label="Iluminación" value={lights?settings.lampType:'Apagada'} onChange={e=>setSettings(s=>({...s,lights:e.target.value!=='Apagada',lampType:e.target.value==='Apagada'?s.lampType:e.target.value}))}>{['Apagada','Estaca','Baliza','Aplique','Guirnalda de carámbanos'].map(v=><option key={v}>{v}</option>)}</select></label>
              <p>{lights && settings.lampType==='Guirnalda de carámbanos' ? 'Blanco cálido fijo · caídas de 20 a 40 cm a lo largo del muro del fondo.' : 'Arrastra cada luz. Los apliques se fijan al muro más cercano.'}</p>
              <label className="field">Salida de la corredera<select value={settings.entry} onChange={e=>setEntry(e.target.value)}>{['Distribución','Césped','Hormipisos'].map(v=><option key={v}>{v}</option>)}</select></label>
            </section>}
            <section className="panel options-panel">
              <h2>{floorStudy ? 'Distribución futura' : 'Paisajismo del patio'}</h2>
              <div className="segmented comparer" aria-label="Comparar estados">
                <button aria-pressed={before} onClick={() => patch('before', true)}>Antes</button>
                <button aria-pressed={!before} onClick={() => patch('before', false)}>Después</button>
              </div>
              {<div className="layouts">
                {(Object.entries(proposals) as [Proposal, (typeof proposals)[Proposal]][]).map(([key, value]) =>
                  <button className="layout-card" key={key} aria-pressed={!before && key === design}
                    onClick={() => setSettings(current => ({ ...current, [floorStudy?'proposal':'mainProposal']: key, before: false }))}>
                    <span className="layout-letter">{key}</span>
                    <span><strong>{value.name}</strong><small>{floorStudy?value.desc:({A:'Reutiliza las dos piezas enteras.',B:'Dos cuadrados juntos de 2,11 m y la tira en la corredera. Puedes dejar la pieza entera mientras estén juntos.',C:'Dos rectángulos desiguales y la tira existente.'})[key]}</small></span>
                  </button>
                )}
              </div>}
              {!floorStudy && <>
                <label className="field">Separación de la franja
                  <select aria-label="Separación de la franja" value={settings.border} disabled={before} onChange={e=>patch('border',e.target.value as NonNullable<Item['border']>)}>
                    <option>Concreto bajo</option><option>Bloques bajos</option><option>Sin borde</option>
                  </select>
                </label>
                <p className="phase-note">Chispa existente pintada de blanco · 7,50 × 0,468 m · espesor de 3,3 cm. El borde frontal deja los extremos libres para el drenaje.</p>
                <div className="toggle-grid">
                <label><input type="checkbox" disabled={before} checked={!before && settings.solar} onChange={e=>patch('solar',e.target.checked)}/> Propuesta · dos apliques solares negros, 2700–3000 K</label>
                <label><input type="checkbox" disabled={before} checked={!before && settings.paintedPots} onChange={e=>patch('paintedPots',e.target.checked)}/> Simular aerosol Evans gris oscuro SE301 en maceteros existentes</label>
              </div>
              <button className="btn" onClick={clearPositions}>Restaurar distribución</button>
              {issues.map(issue=><p key={issue} className="phase-note">{issue}</p>)}
              </>}
            </section>

            {floorStudy && <section className="panel options-panel">
              <h2><SlidersHorizontal size={17} /> Ajustes</h2>
              {floorStudy && <div className="control-grid">
                <label className="field">Losetas<input type="number" step="1" min="0" max={PAVER_COUNT_MAX} value={count} disabled={before} onChange={event => patch('count', Math.round(within(event.target.valueAsNumber, 0, PAVER_COUNT_MAX, 0)))} /></label>
                <label className="field">Separación (cm)<input type="number" step="1" min="0" max="60" value={Math.round(gap * 100)} disabled={before} onChange={event => patch('gap', within(event.target.valueAsNumber / 100, 0, .6, 0))} /></label>
              </div>}
              <details>
                <summary>Materiales y elementos</summary>
                <div className="toggle-grid">
                  {([['table', 'Mesa existente'], ['pots', 'Macetas'], ['pebbles', 'Borde de piedra blanca'], ['lights', 'Luces cálidas opcionales'], ['warmWalls', 'Blanco cálido'], ['whitePillars', 'Pilares blancos']] as const).map(([id, label]) =>
                    <label key={id}><input type="checkbox" disabled={before || (!floorStudy && (id === 'pebbles' || (id === 'lights' && settings.lampType !== 'Guirnalda de carámbanos')))} checked={(!floorStudy && (id === 'pebbles' || (id === 'lights' && settings.lampType !== 'Guirnalda de carámbanos'))) ? false : settings[id]} onChange={event => patch(id, event.target.checked)} /> {label}</label>
                  )}
                </div>
              </details>
              {floorStudy && <details>
                <summary>Editor de planta</summary>
                <label className="field editor-field">Ajuste de arrastre<select value={snap} onChange={event => patch('snap', Number(event.target.value))}>
                  <option value=".05">5 cm</option><option value=".1">10 cm</option><option value=".25">25 cm</option><option value=".5">50 cm</option>
                </select></label>
                <button className="btn" disabled={before} onClick={clearPositions}><RotateCcw size={14} /> Restaurar posiciones</button>
              </details>}
              {issues.length > 0 && <details className="issues" open><summary>{issues.length} avisos de colocación</summary><ul>{issues.map(issue => <li key={issue}>{issue}</li>)}</ul></details>}
            </section>}
          </aside>
        </div>
        <div className="metrics" aria-label="Cantidades de referencia">
          <div><span className="metric-icon"><Grid2X2 size={19} /></span><span><strong>{number(patioConfig.patio.area)} m²</strong><small>Patio principal</small></span></div>
          <div><span className="metric-icon"><Leaf size={19} /></span><span><strong>{turfArea.toLocaleString('es-EC',{maximumFractionDigits:2})} m²</strong><small>Césped sintético existente</small></span></div>
          {!floorStudy ? <div><span className="metric-icon"><Footprints size={19} /></span><span><strong>7,90 × 5,71 m</strong><small>Chispa gris azulada existente</small></span></div> : <div><span className="metric-icon"><Footprints size={19} /></span><span><strong>{before || !floorStudy ? 0 : count} piezas</strong><small>Losetas del diseño mostrado</small></span></div>}
          <button className="metric-link" onClick={() => setTab('budget')}><span className="metric-icon"><ClipboardList size={18} /></span><span><strong>Ver presupuesto</strong><small>Materiales y cantidades</small></span><ArrowUpRight size={15} /></button>
        </div>
        <details className="help">
          <summary><CircleHelp size={17} /> Alcance y materiales</summary>
          <p>La casa, los pasos laterales y la lavandería se reconstruyeron de forma esquemática a partir de las fotos. Los acabados digitales aproximan la grava gris azulada, el blanco de los muros y el tono Búho Nocturno de los pilares. Los apliques y el borde son propuestas visuales. Verifica la pendiente y la salida del agua antes de definir el borde.</p>
          {floorStudy && <p><Lightbulb size={15} /> Confirma con Hormipisos la instalación de losetas aisladas. La malla permeable controla maleza y la estabilidad de la grava depende de la base.</p>}
        </details>
      </>}

      {tab === 'budget' && <Budget value={settings.budget} onChange={budget => patch('budget', budget)}
        pavers={{ count, gap, runs: getPaverRuns(proposal, count), onCountChange: amount => patch('count', amount) }} />}

      {tab === 'geometry' && <section className="panel geometry-panel">
        <div className="geometry-header">
          <div><h2>Patio principal · 7,90 × 5,71 m</h2><p>{number(patioConfig.patio.area)} m² de superficie de trabajo. Los pasillos se modelan aparte.</p></div>
          <button className="btn" onClick={() => patch('geometry', { ...defaultGeometry })}><RotateCcw size={16} /> Restaurar cotas</button>
        </div>
        <h3>Cotas provisionales <span>(m)</span></h3>
        <div className="geometry-grid">
          {geometryFields.map(field => <label key={field.key} className="field">{field.label}<input type="number" inputMode="decimal" step={field.step} min={field.min} max={field.max} defaultValue={geometry[field.key]}
            key={`${field.key}/${geometry[field.key]}`} onBlur={event => {
              const value = within(event.target.valueAsNumber, field.min, field.max, geometry[field.key])
              event.target.value = String(value)
              patch('geometry', { ...geometry, [field.key]: value })
            }} onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur() }} /></label>)}
        </div>
        <h3>Verificación en sitio</h3>
        <p>Prioridad de medición: pasos y registros para ajustar la circulación, seguidos por fachada y pilares. Confirma también la pendiente, el espesor de la grava y los detalles de la cubierta.</p>
        <button className="btn" onClick={() => { setTab('visual'); setMode('plan') }}><Map size={16} /> Revisar en el plano</button>
      </section>}
    </main>
  </>
}
