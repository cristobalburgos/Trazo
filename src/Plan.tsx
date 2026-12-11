import {stones} from './garden'
import { useRef } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { getAccessZones, patioConfig } from './model'
import type { Geometry, Item } from './model'

const { width, depth } = patioConfig.patio
const fills = {asset:"#b28e65", bed:'#e6dec9', lamp:'#d99827', turf: '#6f8956', paver: '#bcbab1', pot: '#526453', table: '#436b60' }
const labels = {asset:"Artículo", bed:'Jardinera', lamp:'Luz', turf: 'Césped', paver: 'Loseta', pot: 'Maceta', table: 'Mesa' }

type Props = {
  selected:string
  setSelected:(id:string)=>void
  garland:boolean
  geometry: Geometry
  items: Item[]
  snap: number
  editable: boolean
  onMove: (id: string, x: number, z: number) => void
}

export function Plan({ selected,setSelected,garland, geometry, items, snap, editable, onMove }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<{ id: string; pointer: number; dx: number; dz: number } | null>(null)

  const active = items.find(item => item.id === selected)
  const left = geometry.leftPassageWidth
  const right = geometry.rightPassageWidth
  const passages = Math.max(geometry.leftPassageLength, geometry.rightPassageLength)
  const move = (id: string, x: number, z: number) => {
    const round = (value: number) => Math.round(value / snap) * snap
    onMove(id, Math.max(0, Math.min(width, round(x))), Math.max(-passages, Math.min(depth, round(z))))
  }
  const coordinates = (event: PointerEvent<SVGElement>) => {
    const transform = svg.current?.getScreenCTM()
    return transform && new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse())
  }
  function start(event: PointerEvent<SVGGElement>, item: Item) {
    setSelected(item.id)
    if (!editable || event.button !== 0) return
    event.preventDefault()
    const point = coordinates(event)
    if (!point) return
    svg.current?.setPointerCapture(event.pointerId)
    drag.current = { id: item.id, pointer: event.pointerId, dx: item.x - point.x, dz: item.z - point.y }
  }
  function update(event: PointerEvent<SVGSVGElement>) {
    const current = drag.current
    if (!current || event.pointerId !== current.pointer) return
    const point = coordinates(event)
    if (point) move(current.id, point.x + current.dx, point.y + current.dz)
  }
  function moveWithKeys(event: KeyboardEvent<SVGGElement>, item: Item) {
    const directions: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
    const direction = directions[event.key]
    if (!editable || !direction) return
    event.preventDefault()
    move(item.id, item.x + direction[0] * snap, item.z + direction[1] * snap)
  }
  const building = Math.min(passages, 2.85)
  return <div className="plan">
    <svg ref={svg} role="group" aria-label="Plano acotado del patio, fachada arriba" viewBox={`-.8 ${-passages - .6} ${width + 1.6} ${depth + passages + 1.8}`}
      onPointerMove={update} onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}>
      <defs>
        <pattern id="patio-gravel-grid" width=".18" height=".18" patternUnits="userSpaceOnUse">
          <rect width=".18" height=".18" fill="#e0e2dc" />
          <circle cx=".03" cy=".10" r=".009" fill="#a2aaa3" />
          <circle cx=".14" cy=".04" r=".011" fill="#a2aaa3" />
        </pattern>
        <pattern id="patio-access-hatch" width=".16" height=".16" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <line x1="0" y1="0" x2="0" y2=".16" stroke="#9b7844" strokeWidth=".035"/>
        </pattern>
      </defs>
      <g fill="url(#patio-gravel-grid)" stroke="#758279" strokeWidth=".035">
        <rect x={0} y={0} width={width} height={depth} />
        <rect x={0} y={-geometry.leftPassageLength} width={left} height={geometry.leftPassageLength + .45}/>
        <rect x={width - right} y={-geometry.rightPassageLength} width={right} height={geometry.rightPassageLength + .45}/>
      </g>
      <rect x={left} y={-building} width={width - left - right} height={building} fill="#d0d5cd" stroke="#758279" strokeWidth=".05"/>
      <text x={width / 2} y={-building / 2} textAnchor="middle" className="plan-label plan-building">Fachada posterior</text>
      <text x={left / 2} y={-.45} transform={`rotate(-90 ${left / 2} -.45)`} className="plan-label">Izq. · Lavandería</text>
      <text x={width - right / 2} y={-.45} transform={`rotate(-90 ${width - right / 2} -.45)`} className="plan-label">Pasillo derecho</text>
      <path d={`M0 0 V${depth} H${width} V0`} fill="none" stroke="#6c7b71" strokeWidth=".08" />
      <g className="plan-label" textAnchor="middle">
        <path d={`M0 ${depth + .36} H${width} M0 ${depth + .25} v.22 M${width} ${depth + .25} v.22 M${width + .38} 0 V${depth} M${width + .27} 0 h.22 M${width + .27} ${depth} h.22`} stroke="#52645a" strokeWidth=".023" fill="none"/>
        <text x={width / 2} y={depth + .69}>7,90 m · Muro de fondo</text>
        <text x={width + .72} y={depth / 2} transform={`rotate(90 ${width + .72} ${depth / 2})`}>5,71 m</text>
      </g>
      {getAccessZones(geometry).map(zone => <rect key={zone.id} x={zone.x - zone.width / 2} y={zone.z - zone.depth / 2} width={zone.width} height={zone.depth} fill="url(#patio-access-hatch)" stroke="#9b7844" strokeWidth=".022" strokeDasharray=".08 .06"><title>{zone.label}</title></rect>)}
      {[...items].sort((a,b)=>Number(b.kind==='bed')-Number(a.kind==='bed')).map(item => {
        const name = item.label || labels[item.kind]
        return <g key={item.id} role={editable ? 'button' : undefined} tabIndex={editable ? 0 : undefined} aria-label={name}
          className={`plan-item ${editable ? 'editable' : ''}`} transform={`translate(${item.x} ${item.z}) rotate(${(item.rotation || 0) * 180 / Math.PI})`}
          onPointerDown={event => start(event, item)} onFocus={() => setSelected(item.id)} onKeyDown={event => moveWithKeys(event, item)}>
          <title>{name}</title>
          {item.border && item.border!=='Sin borde' && <line x1={-item.width/2+.05} x2={item.width/2-.05} y1={-item.depth/2-.03} y2={-item.depth/2-.03} stroke="#70706a" strokeWidth=".06" strokeDasharray={item.border==='Bloques bajos'?'.37 .02':undefined}/>}
          <rect x={-item.width / 2} y={-item.depth / 2} width={item.width} height={item.depth} rx={item.kind === 'pot' ? item.width / 2 : .02}
            fill={item.kind==='bed'?stones[item.garden?.stone??'marble'].color:fills[item.kind]} vectorEffect="non-scaling-stroke" stroke={selected === item.id ? '#c04e0b' : '#34483c'} strokeWidth={selected === item.id ? 3 : 1}/>
        </g>
      })}
      {garland && <g aria-label="Guirnalda en el muro del fondo"><title>Guirnalda en el muro del fondo</title><path d={`M.08 ${depth-.07} H${width-.08}`} stroke="#77552d" strokeWidth=".06"/>{Array.from({length:36},(_,i)=><circle key={i} cx={.12+i*(width-.24)/35} cy={depth-.07} r=".045" fill="#ffce71"/>)}</g>}
    </svg>
    <div className="plan-legend"><span><i style={{background: fills.turf}}/>Césped</span><span><i style={{background: fills.paver}}/>Losetas</span><span><i style={{background: fills.pot}}/>Macetas</span><span><i style={{background:fills.bed}}/>Franja de piedra</span><span><i style={{background:fills.lamp}}/>Luces</span><span><i className="hatch"/>Accesos y registros</span>
      {active && <b>{active.label || labels[active.kind]} · {active.x.toLocaleString('es', {maximumFractionDigits: 2})}, {active.z.toLocaleString('es', {maximumFractionDigits: 2})} m</b>}
    </div>
  </div>
}
