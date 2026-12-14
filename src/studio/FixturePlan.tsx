import {PlayPlan} from './PlayPlan'
import {SeriesPlan} from './SeriesPlan'
import {parseDesign} from './series'
import type { Piece } from './model'
import { counters, fabrics, fixtureOf, fronts } from './fixtures'

// Símbolo en planta del mueble paramétrico. Coordenadas locales del plano: el frente queda en
// y = -fondo/2 (equivale a +Z local en 3D).
export function FixturePlan({ o, selected }: { o: Piece; selected: boolean }) {
  const s = fixtureOf(o),
    w = o.width,
    d = o.depth,
    x = -w / 2,
    y = -d / 2
  const stroke = selected ? '#1669ff' : '#3c4450',
    sw = 0.018
  if(s.play)return <PlayPlan o={o} id={s.play} stroke={stroke}/>
  const family=s.design&&parseDesign(s.design); if(family)return <SeriesPlan o={o} stroke={stroke} {...family}/>
  const front = fronts[s.front].color
  const top = counters[s.top].color
  const cloth = fabrics[s.fabric ?? 'boucle-crema'].color
  const line = { stroke, strokeWidth: sw, fill: 'none' }
  const body = (fill: string) => <rect x={x} y={y} width={w} height={d} fill={fill} stroke={stroke} strokeWidth={sw * 1.4} />
  switch (s.type) {
    case 'baseCabinet':
    case 'drawerBase':
    case 'island':
      return (
        <g>
          {body(top)}
          <line x1={x} y1={y + 0.03} x2={x + w} y2={y + 0.03} {...line} />
          {s.type === 'island' && s.variant === 0 && <line x1={x} y1={y + d - 0.3} x2={x + w} y2={y + d - 0.3} {...line} strokeDasharray=".05 .04" />}
        </g>
      )
    case 'sinkBase': {
      const hw = Math.min(0.72, w - 0.18)
      return (
        <g>
          {body(top)}
          <rect x={-hw / 2} y={-0.21} width={hw} height={0.42} rx={0.04} fill="#c9ccd0" stroke={stroke} strokeWidth={sw} />
          <circle cx={0} cy={0} r={0.03} fill="#555" />
          <circle cx={0} cy={d / 2 - 0.07} r={0.025} fill="#888" />
        </g>
      )
    }
    case 'cooktopBase':
      return (
        <g>
          {body(top)}
          <rect x={-Math.min(0.29, w / 2 - 0.02)} y={-0.245} width={Math.min(0.58, w - 0.04)} height={0.51} fill="#151618" />
          {[
            [-0.25, -0.12, 0.09],
            [0.25, -0.12, 0.075],
            [-0.25, 0.12, 0.075],
            [0.25, 0.12, 0.1],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx * Math.min(0.58, w - 0.04)} cy={cy} r={r} fill="none" stroke="#7a7d82" strokeWidth=".012" />
          ))}
        </g>
      )
    case 'wallCabinet':
      return (
        <g>
          <rect x={x} y={y} width={w} height={d} fill={front} fillOpacity=".55" stroke={stroke} strokeWidth={sw} strokeDasharray=".06 .04" />
          <line x1={x} y1={y} x2={x + w} y2={y + d} {...line} strokeDasharray=".06 .04" />
        </g>
      )
    case 'ovenTower':
    case 'fridgeTower':
      return (
        <g>
          {body(front)}
          <line x1={x} y1={y} x2={x + w} y2={y + d} {...line} />
          <line x1={x + w} y1={y} x2={x} y2={y + d} {...line} />
        </g>
      )
    case 'closetHinged':
    case 'closetSliding':
    case 'closetOpen':
      return (
        <g>
          {body(front)}
          <line x1={x + 0.04} y1={0} x2={x + w - 0.04} y2={0} stroke={stroke} strokeWidth={sw * 1.5} />
          {s.type === 'closetSliding' && (
            <>
              <line x1={x} y1={y + 0.05} x2={0.05} y2={y + 0.05} stroke={stroke} strokeWidth={sw * 2} />
              <line x1={-0.05} y1={y + 0.09} x2={x + w} y2={y + 0.09} stroke={stroke} strokeWidth={sw * 2} />
            </>
          )}
        </g>
      )
    case 'vanity':
      return (
        <g>
          {body(top)}
          {(w >= 1.1 ? [-w / 4, w / 4] : [0]).map((cx) => (
            <ellipse key={cx} cx={cx} cy={-0.02} rx={0.2} ry={0.16} fill="#fbfbf9" stroke={stroke} strokeWidth={sw} />
          ))}
        </g>
      )
    case 'toilet':
      return (
        <g>
          <rect x={x} y={d / 2 - 0.19} width={w} height={0.18} rx={0.03} fill="#fbfbf9" stroke={stroke} strokeWidth={sw} />
          <ellipse cx={0} cy={-0.06} rx={w / 2} ry={d * 0.36} fill="#fbfbf9" stroke={stroke} strokeWidth={sw} />
          <ellipse cx={0} cy={-0.06} rx={w * 0.32} ry={d * 0.24} fill="none" stroke={stroke} strokeWidth={sw * 0.8} />
        </g>
      )
    case 'shower':
      return (
        <g>
          {body('#eef0f1')}
          <line x1={x} y1={y} x2={x + w} y2={y + d} {...line} />
          <line x1={x + w} y1={y} x2={x} y2={y + d} {...line} />
          <line x1={x} y1={y + 0.01} x2={x + w} y2={y + 0.01} stroke="#7fb4c9" strokeWidth={sw * 2} />
        </g>
      )
    case 'bathtub':
      return s.variant === 0 ? (
        <ellipse cx={0} cy={0} rx={w / 2} ry={d / 2} fill="#fbfbf9" stroke={stroke} strokeWidth={sw * 1.4} />
      ) : (
        <g>
          {body('#fbfbf9')}
          <rect x={x + 0.08} y={y + 0.08} width={w - 0.16} height={d - 0.16} rx={0.12} fill="none" stroke={stroke} strokeWidth={sw} />
        </g>
      )
    case 'mirror':
      return <rect x={x} y={y} width={w} height={Math.max(d, 0.03)} fill="#cfe3ea" stroke={stroke} strokeWidth={sw} />
    case 'sofaCurve': {
      // Media luna: arco exterior al fondo y asiento hacia el frente.
      const half = s.variant === 0 ? 1.257 : 0.838,
        R = w / 2 / Math.sin(half),
        cy = d / 2 - R,
        pt = (r: number, a: number) => `${r * Math.sin(a)} ${cy + r * Math.cos(a)}`
      const r0 = R - Math.min(0.92, d * 0.8)
      const path = `M ${pt(R, -half)} A ${R} ${R} 0 0 0 ${pt(R, half)} L ${pt(r0, half)} A ${r0} ${r0} 0 0 1 ${pt(r0, -half)} Z`
      return (
        <g>
          <path d={path} fill={cloth} stroke={stroke} strokeWidth={sw * 1.4} />
          <path d={`M ${pt(R - 0.24, -half)} A ${R - 0.24} ${R - 0.24} 0 0 0 ${pt(R - 0.24, half)}`} {...line} />
        </g>
      )
    }
    case 'sofaModular':
    case 'armchair':
    case 'bed':
    case 'diningChair':
      if (s.type === 'armchair' && s.variant === 0) return <circle cx={0} cy={0} r={Math.min(w, d) / 2} fill={cloth} stroke={stroke} strokeWidth={sw * 1.4} />
      return (
        <g>
          <rect x={x} y={y} width={w} height={d} rx={Math.min(0.06, w / 6)} fill={s.type === 'bed' ? '#f4f2ed' : cloth} stroke={stroke} strokeWidth={sw * 1.4} />
          <rect x={x} y={d / 2 - (s.type === 'bed' ? 0.1 : s.type === 'diningChair' ? 0.08 : 0.24)} width={w} height={s.type === 'bed' ? 0.1 : s.type === 'diningChair' ? 0.08 : 0.24} fill={cloth} stroke={stroke} strokeWidth={sw} />
          {s.type === 'bed' && <line x1={x} y1={y + d * 0.42} x2={x + w} y2={y + d * 0.42} {...line} />}
          {s.type === 'sofaModular' && s.variant === 1 && <line x1={w / 2 - 0.95 - 0.22} y1={y + d * 0.36} x2={w / 2 - 0.22} y2={y + d * 0.36} {...line} strokeDasharray=".05 .04" />}
        </g>
      )
    case 'coffeeTable':
    case 'sideTable':
    case 'diningTable':
    case 'barStool':
    case 'pendant':
    case 'floorLamp':
    case 'tableLamp': {
      const fill = s.type === 'barStool' ? cloth : ['pendant', 'floorLamp', 'tableLamp'].includes(s.type) ? '#fff6dd' : top
      const round = ['sideTable', 'barStool', 'tableLamp'].includes(s.type) || (s.type === 'coffeeTable' && s.variant < 2) || (s.type === 'diningTable' && s.variant !== 1) || (s.type === 'pendant' && s.variant !== 1) || (s.type === 'floorLamp' && s.variant === 1)
      return round ? (
        <ellipse cx={0} cy={0} rx={w / 2} ry={d / 2} fill={fill} stroke={stroke} strokeWidth={sw * 1.4} strokeDasharray={s.type === 'pendant' ? '.05 .04' : undefined} />
      ) : (
        <rect x={x} y={y} width={w} height={d} rx={s.type === 'diningTable' && s.variant === 0 ? d / 2 : 0.03} fill={fill} stroke={stroke} strokeWidth={sw * 1.4} strokeDasharray={s.type === 'pendant' ? '.05 .04' : undefined} />
      )
    }
    default:
      return (
        <g>
          {body(['tv', 'laptop', 'phone'].includes(s.type) ? '#2a2c30' : ['fridge', 'washer', 'microwave'].includes(s.type) ? '#e3e5e7' : front)}
          <line x1={x} y1={y + Math.min(0.03, d / 3)} x2={x + w} y2={y + Math.min(0.03, d / 3)} {...line} />
        </g>
      )
  }
}
