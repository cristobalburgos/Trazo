import { FixturePlan } from './FixturePlan'
import { peak } from './layers'
import { localRing, ring, reshape, isSurface } from './land'
import { original } from './originals/catalog'
import { catalog, base, materialHint, type Media } from './finishes'
import { useEffect, useLayoutEffect, useRef, useState, useMemo, type PointerEvent } from 'react'
import { type EditorProps, snapPoint, bounds } from './actions'
import { type V, type Piece, type Project, type Tool, rooms, fmt, ends, move, length, angle, corners } from './model'
import { add, sub, dist } from './vendor/geometry'
import { asset } from '../asset'
import { boards, ceilingOf, ceilingSpots, pergolaCells } from './ceilings'
import { stairLayout } from './stairs'
import { bytesOf } from './files'
import { underlayHeight, type Underlay } from './underlay'

// Imagen local (IndexedDB) como URL temporal para el plano de referencia.
function useResource(key?: string) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!key) {
      setUrl(undefined)
      return
    }
    let gone = false,
      made = ''
    bytesOf(key)
      .then((b) => {
        if (gone) return
        made = URL.createObjectURL(new Blob([b], { type: 'image/webp' }))
        setUrl(made)
      })
      .catch(() => setUrl(undefined))
    return () => {
      gone = true
      if (made) URL.revokeObjectURL(made)
    }
  }, [key])
  return url
}

// Escalera en planta: peldaños, mesetas y flecha en el sentido de subida.
function StairPlan({ o, fill }: { o: Piece; fill: string }) {
  const { treads, path } = stairLayout(o)
  const tip = path.at(-1)!,
    prev = path.at(-2)!
  const dir = Math.atan2(tip[1] - prev[1], tip[0] - prev[0])
  const head = [-0.5, 0.5].map((s) => [tip[0] - 0.16 * Math.cos(dir + s), tip[1] - 0.16 * Math.sin(dir + s)].join(' '))
  return (
    <g>
      {treads.map((t, i) => (
        <rect
          key={i}
          x={t.u0}
          y={t.v0}
          width={t.u1 - t.u0}
          height={t.v1 - t.v0}
          fill={fill}
          stroke="#3c4654"
          strokeWidth={t.landing ? 0.018 : 0.01}
        />
      ))}
      <path
        d={'M' + path.map((q) => q.join(' ')).join('L') + 'M' + head[0] + 'L' + tip.join(' ') + 'L' + head[1]}
        fill="none"
        stroke="#1d2533"
        strokeWidth=".025"
        pointerEvents="none"
      />
      <circle cx={path[0][0]} cy={path[0][1]} r=".05" fill="#1d2533" pointerEvents="none" />
    </g>
  )
}

// Techo en planta: contorno discontinuo (está por encima del plano de corte), dirección de las
// tablillas o retícula y luces empotradas. Solo el contorno captura clics para no tapar el piso.
function CeilingPlan({ o, fill }: { o: Piece; fill: string }) {
  const { width: w, depth: d } = o,
    spec = ceilingOf(o)
  const lines: string[] = []
  if (spec.style === 'reticula') {
    const { nx, nz } = pergolaCells(w, d, spec.module)
    for (let i = 1; i < nx; i++) lines.push('M' + (-w / 2 + (i * w) / nx) + ' ' + -d / 2 + 'v' + d)
    for (let j = 1; j < nz; j++) lines.push('M' + -w / 2 + ' ' + (-d / 2 + (j * d) / nz) + 'h' + w)
  } else if (spec.style === 'tablillas') {
    const span = spec.cross ? w : d
    const { n, step } = boards(span, spec.board, spec.gap)
    const every = Math.max(1, Math.ceil(n / 60))
    for (let i = every; i < n; i += every) {
      const off = -span / 2 + i * step
      lines.push(spec.cross ? 'M' + off + ' ' + -d / 2 + 'v' + d : 'M' + -w / 2 + ' ' + off + 'h' + w)
    }
  }
  const spots = ceilingSpots(o)
  return (
    <g>
      <rect x={-w / 2} y={-d / 2} width={w} height={d} fill={fill} opacity=".16" pointerEvents="none" />
      {!!lines.length && (
        <path d={lines.join('')} stroke={fill} strokeWidth=".012" opacity=".55" pointerEvents="none" />
      )}
      {spots.map(([x, z], i) => (
        <circle
          key={i}
          cx={x}
          cy={-z}
          r=".07"
          fill={spec.lit ? '#ffd27a' : '#fff'}
          stroke="#5b4a33"
          strokeWidth=".012"
          pointerEvents="none"
        />
      ))}
      <rect
        x={-w / 2}
        y={-d / 2}
        width={w}
        height={d}
        fill="none"
        stroke="transparent"
        strokeWidth=".18"
        pointerEvents="stroke"
      />
      <rect
        x={-w / 2}
        y={-d / 2}
        width={w}
        height={d}
        fill="none"
        stroke="#5b3a22"
        strokeWidth=".03"
        strokeDasharray=".16 .1"
        pointerEvents="none"
      />
    </g>
  )
}

function Shrub({ n }: { n: number }) {
  return (
    <g transform={'rotate(' + n * 71 + ')'}>
      <circle r=".44" fill="#395629" stroke="#273426" strokeWidth=".06" />
      {Array.from({ length: 29 }, (_, i) => (
        <ellipse
          key={i}
          transform={'rotate(' + i * 137.5 + ')'}
          cx={0.15 + (i % 6) * 0.042}
          cy={0.014}
          rx={0.26 - (i % 3) * 0.041}
          ry=".093"
          fill={['#577638', '#88a555', '#47692b', '#698f3e', '#abc477', '#759d46'][i % 6]}
          stroke="#355326"
          strokeWidth=".01"
        />
      ))}
      <circle r=".06" fill="#bcd88d" />
    </g>
  )
}
function Symbol({
  o,
  n,
  selected,
  files,
  pw = 0.22,
}: {
  pw?: number
  o: Piece
  n: number
  selected: boolean
  files: Record<string, Media>
}) {
  const { width: w, depth: d, kind: k } = o,
    x = -w / 2,
    y = -d / 2
  const cut = !!o.host
  const picture = o.model
    ? Object.hasOwn(catalog, o.model) || original(o.model)
      ? asset('/thumbs/' + o.model + '-plan.webp')
      : files[o.model]?.thumb
    : undefined
  const coating = o.finishes?.all || o.finishes?.top || o.finishes?.part0 || o.finishes?.part1
  const fill =
    materialHint(coating) ??
    (k === 'wall'
      ? '#505966'
      : k === 'turf'
        ? 'url(#grass)'
        : k === 'bed'
          ? 'url(#sand)'
          : k === 'table'
            ? '#faf6e9'
            : k === 'lamp'
              ? '#252e38'
              : cut
                ? '#fff'
                : o.asset?.parts[0].color || o.color)
  return (
    <g
      data-pick={o.id}
      transform={'translate(' + o.x + ' ' + o.z + ') rotate(' + angle(o) + ')'}
      style={{ cursor: 'grab' }}
    >
      <title>{o.label}</title>
      {o.zone ? (
        <polygon
          points={localRing(o).join(' ')}
          fill={fill}
          stroke={selected ? '#1669ff' : o.zone.rim === 'wood' ? '#946945' : '#455463'}
          strokeWidth={o.zone.rim === 'none' ? 0.022 : 0.064}
        />
      ) : o.light ? (
        <g>
          <rect
            x={x}
            y={y}
            width={w}
            height={d}
            fill={o.light.on ? '#ffcd6f' : '#878b90'}
            stroke="#383f4d"
            strokeWidth=".032"
          />
          <circle r=".04" fill="#fff" />
        </g>
      ) : o.furniture ? (
        <FixturePlan o={o} selected={selected} />
      ) : picture ? (
        <>
          <rect x={x} y={y} width={w} height={d} fill="transparent" />
          <image
            href={picture}
            x={x}
            y={y}
            width={w}
            height={d}
            preserveAspectRatio="none"
            transform="scale(1 -1)"
            filter="url(#shade)"
          />
          {coating && <rect x={x} y={y} width={w} height={d} fill={fill} opacity=".57" />}
        </>
      ) : k === 'ceiling' ? (
        <CeilingPlan o={o} fill={fill} />
      ) : k === 'stair' ? (
        <StairPlan o={o} fill={fill} />
      ) : k === 'pot' || o.flora ? (
        <g transform={'scale(' + w + ')'} filter="url(#shade)">
          <Shrub n={n} />
        </g>
      ) : (
        <rect
          x={x}
          y={y}
          width={w}
          height={d}
          rx={k === 'table' ? 0.045 : 0.003}
          fill={fill}
          stroke={cut ? '#535f69' : k === 'turf' ? '#507535' : '#384354'}
          strokeWidth={k === 'wall' ? 0.018 : 0.009}
          filter={['table', 'column', 'asset'].includes(k) ? 'url(#shade)' : undefined}
        />
      )}
      {o.patioWall?.posts.map((f, i) => (
        <rect key={i} x={x + f * w - pw / 2} y={y - 0.04} width={pw} height={d + 0.08} fill="#272f36" />
      ))}
      {k === 'table' && (
        <>
          <rect
            x={x + 0.055}
            y={y + 0.055}
            width={w - 0.11}
            height={d - 0.11}
            fill="none"
            stroke="#c3b79e"
            strokeWidth=".012"
          />
          <path d={'M-.11 ' + y + 'v' + d + 'h.22v-' + d} fill="#d3c1a2" />
        </>
      )}
      {k === 'door' && !o.glazing && (
        <path
          d={'M' + x + ' 0v' + w + ' A' + w + ' ' + w + ' 0 0 0 ' + w / 2 + ' 0'}
          stroke="#4c6376"
          fill="transparent"
          strokeWidth=".018"
        />
      )}
      {(k === 'window' || o.glazing) && (
        <rect x={x} y={y * 0.6} width={w} height={d * 0.6} fill={o.color} stroke="#415161" strokeWidth=".012" />
      )}
      {selected && !o.zone && (
        <rect
          x={x - 0.02}
          y={y - 0.02}
          width={w + 0.04}
          height={d + 0.04}
          fill="#246eff22"
          stroke="#1364ff"
          strokeWidth=".033"
        />
      )}
    </g>
  )
}
export function Drawing({
  p,
  id,
  selected,
  select,
  step,
  edit,
  warn,
  tool,
  put,
  zoom,
  setZoom,
  grid,
  dims,
  reset,
  points,
  setPoints,
  finishZone,
  setUnderlay,
  whole,
  below,
  mini = false,
}: EditorProps & {
  tool: Tool
  put: (t: Tool, a: V, b: V) => void
  zoom: number
  setZoom: (n: number) => void
  grid: boolean
  dims: boolean
  points: V[]
  setPoints: (pts: V[]) => void
  finishZone: () => void
  setUnderlay?: (u: Underlay) => void
  // Edificio completo (para encuadrar) y piezas de la planta de abajo (guía tenue, sin selección).
  whole?: Project
  below?: Piece[]
  mini?: boolean
}) {
  const ref = useRef<SVGSVGElement>(null)
  const [size, resize] = useState([800, 660]),
    [pan, setPan] = useState<V>([0, 0])
  const [start, begin] = useState<V>(),
    [cursor, hover] = useState<V>(),
    [ghost, preview] = useState<Piece>(),
    [nudge, setNudge] = useState<V>()
  const drag = useRef<{ handle?: string; pt: V; item?: Piece; pan?: V; screen: V; underlay?: boolean } | undefined>(
    undefined,
  )
  const under = p.underlay,
    underUrl = useResource(under?.key)
  // Calibrar marca puntos exactos sobre la imagen, sin imán a la cuadrícula.
  const snap = (q: V) => (tool === 'calibrate' ? q : snapPoint(p, q, step, true))
  const framing = useMemo(() => bounds(whole ?? p), [p.id, reset])
  const detected = useMemo(() => rooms(p), [p])
  useLayoutEffect(() => {
    begin(undefined)
    hover(undefined)
    preview(undefined)
    setNudge(undefined)
    drag.current = undefined
  }, [tool, p, reset])
  useLayoutEffect(() => {
    setPan([0, 0])
  }, [p.id, reset])
  useLayoutEffect(() => {
    const obs = new ResizeObserver(([e]) => resize([e.contentRect.width, e.contentRect.height]))
    obs.observe(ref.current!)
    return () => obs.disconnect()
  }, [])
  const [sw, sh] = size
  const scale = Math.max(
    0.001,
    Math.min(sw / (framing.w + (mini ? 0.65 : 1.92)), sh / (framing.d + (mini ? 0.55 : 2.48))) * zoom,
  )
  const w = sw / scale,
    d = sh / scale
  const left = framing.x - w / 2 - pan[0],
    top = -framing.z - d / 2 - pan[1]
  function coords(e: { clientX: number; clientY: number }): V {
    const r = ref.current!.getBoundingClientRect()
    return [left + (e.clientX - r.left) / scale, -top - (e.clientY - r.top) / scale]
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (mini) return
    const raw = coords(e),
      pt = snap(raw)
    const key =
      (e.target as Element).closest('[data-grip-id]')?.getAttribute('data-grip-id') ||
      (e.target as Element).closest('[data-pick]')?.getAttribute('data-pick') ||
      ''
    const item = p.pieces.find((a) => a.id === key)
    e.currentTarget.setPointerCapture(e.pointerId)
    if (tool.startsWith('zona:') && e.button === 0) {
      if (points.length >= 3 && dist(raw, points[0]) * scale < 13) finishZone()
      else if (points.length < 96 && (!points.length || dist(pt, points.at(-1)!) > 0.005)) setPoints([...points, pt])
      hover(pt)
      return
    }
    if (tool === 'hand' || e.button === 1) {
      drag.current = { pt: raw, pan, screen: [e.clientX, e.clientY] }
      return
    }
    if (tool === 'underlay') {
      if (under && !under.locked) drag.current = { pt: raw, screen: [e.clientX, e.clientY], underlay: true }
      return
    }
    if (tool === 'select') {
      const handle = (e.target as Element).closest('[data-handle]')?.getAttribute('data-handle') || undefined
      select(key, e.shiftKey || e.ctrlKey || e.metaKey)
      if (item?.locked || e.shiftKey || e.ctrlKey || e.metaKey) return
      drag.current = { handle, pt: raw, item, screen: [e.clientX, e.clientY], pan: key ? undefined : pan }
    } else if (
      ['room', 'wall', 'floor', 'measure', 'beam', 'ceiling', 'slats', 'panel', 'stair', 'calibrate'].includes(tool)
    ) {
      if (!start) {
        begin(pt)
        hover(pt)
        drag.current = { pt, screen: [e.clientX, e.clientY] }
      } else {
        put(tool, start, pt)
        begin(undefined)
      }
    } else put(tool, pt, pt)
  }
  function motion(e: PointerEvent<SVGSVGElement>) {
    if (mini) return
    const r = drag.current,
      pt = coords(e)
    if (tool.startsWith('zona:') && !r?.pan) {
      hover(snapPoint(p, pt, step, true))
      return
    }
    if (r?.pan) {
      setPan(add(r.pan, [(e.clientX - r.screen[0]) / scale, (e.clientY - r.screen[1]) / scale]))
      return
    }
    if (r?.underlay) {
      setNudge(sub(pt, r.pt))
      return
    }
    if (r?.item && dist([e.clientX, e.clientY], r.screen) > 3) {
      const o = r.item
      if (r.handle?.startsWith('point') && o.zone) {
        const pts = ring(o)
        pts[Number(r.handle.slice(5))] = snapPoint(p, pt, step)
        preview(reshape(o, pts))
        return
      }
      if (r.handle) {
        const from = Math.atan2(r.pt[1] - o.z, r.pt[0] - o.x)
        const to = Math.atan2(pt[1] - o.z, pt[0] - o.x)
        const ratio = Math.max(
          0.02,
          Math.min(
            12 / Math.max(o.width, o.depth, o.height),
            dist(pt, [o.x, o.z]) / Math.max(0.001, dist(r.pt, [o.x, o.z])),
          ),
        )
        const angle = o.rotation + from - to
        preview(
          r.handle === 'turn'
            ? { ...o, rotation: step ? (Math.round((angle * 36) / Math.PI) * Math.PI) / 36 : angle }
            : { ...o, width: o.width * ratio, height: o.height * ratio, depth: o.depth * ratio },
        )
        return
      }
      preview(move(p, o, snapPoint(p, add([o.x, o.z], sub(pt, r.pt)), step)))
    } else if (start) hover(snap(pt))
  }
  function up(e: PointerEvent<SVGSVGElement>) {
    if (drag.current?.underlay && nudge && under) {
      setUnderlay?.({ ...under, x: under.x + nudge[0], z: under.z + nudge[1] })
      setNudge(undefined)
    } else if (ghost) edit(ghost)
    else if (start && drag.current && !drag.current.pan && dist([e.clientX, e.clientY], drag.current.screen) > 5) {
      put(tool, start, snap(coords(e)))
      begin(undefined)
    }
    drag.current = undefined
    preview(undefined)
  }
  const font = Math.min(0.42, Math.max(0.075, 13 / scale))
  function label(x: number, z: number, text: string, s = font, color = '#414e5c', rot = 0) {
    return (
      <text
        transform={'translate(' + x + ' ' + z + ') scale(1,-1) rotate(' + rot + ')'}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={s}
        fontWeight="600"
        fill={color}
        stroke="#f8fafc"
        strokeWidth={s * 0.32}
        paintOrder="stroke"
        pointerEvents="none"
      >
        {text}
      </text>
    )
  }
  function dim(x: number, z: number, l: number, deg = 0, flip = false) {
    return (
      <g transform={'translate(' + x + ' ' + z + ') rotate(' + deg + ')'} pointerEvents="none">
        <path
          d={'M0 -.12V.12M0 0H' + l + 'm0 -.12v.24M-.05 -.05l.1 .1M' + (l - 0.05) + ' -.05l.1 .1'}
          stroke="#667381"
          strokeWidth={1 / scale}
        />
        {label(l / 2, 0, ' ' + fmt(l) + ' m ', font, '#414e5c', flip ? 180 : 0)}
      </g>
    )
  }
  const g = p.patio?.geometry
  const chosen = ghost || p.pieces.find((o) => o.id === id)
  const grip = Math.min(0.22, 10 / scale)
  const decorated = p.pieces.some((o) => o.kind === 'asset' && !o.hidden)
  const urls = Object.entries(p.floors).map(([k, f]) => ({
    k,
    f,
    url: base(f.key)?.path || p.resources[f.key]?.thumb,
  }))
  const order = (a: Piece) => (isSurface(a) ? 0 : a.kind === 'ceiling' ? 4 : a.kind === 'wall' ? 1 : a.host ? 3 : 2)
  return (
    <svg
      className="drawing"
      role="application"
      aria-label="Plano editable"
      ref={ref}
      viewBox={[left, top, w || 1, d || 1].join(' ')}
      style={{
        cursor: tool === 'hand' ? 'grab' : tool === 'select' ? 'default' : tool === 'underlay' ? 'move' : 'crosshair',
      }}
      onPointerDown={down}
      onMouseDown={(e) => {
        // La rueda presionada desplaza el plano; sin esto Windows activa su desplazamiento automático.
        if (e.button === 1) e.preventDefault()
      }}
      onPointerMove={motion}
      onPointerUp={up}
      onPointerCancel={() => {
        preview(undefined)
        drag.current = undefined
        begin(undefined)
      }}
      onWheel={(e) => !mini && setZoom(zoom * (e.deltaY > 0 ? 0.9 : 1.1))}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        const t = e.dataTransfer.getData('trazo') as Tool
        if (t && !mini) {
          const a = snapPoint(p, coords(e), step)
          put(t, a, add(a, ['wall', 'beam', 'slats', 'panel'].includes(t) ? [2, 0] : [3, 2]))
        }
      }}
    >
      <defs>
        {urls.map(
          ({ k, f, url }) =>
            url && (
              <pattern
                id={'surface-' + k}
                key={k}
                width={f.scale / f.repeat}
                height={f.scale / f.repeat}
                patternUnits="userSpaceOnUse"
                patternTransform={'rotate(' + f.rotation + ')'}
              >
                <image href={url} width={256} height={256} transform={'scale(' + f.scale / f.repeat / 256 + ')'} />
              </pattern>
            ),
        )}
        <filter id="shade" x="-50%" y="-50%" width="210%" height="220%">
          <feDropShadow dx=".045" dy="-.075" stdDeviation=".045" floodOpacity=".35" />
        </filter>
        <pattern id="mesh" width="1" height="1" patternUnits="userSpaceOnUse">
          <path d="M0 0H1V1H0Z" stroke="#dce1e7" fill="none" strokeWidth={1.3 / scale} />
          {!mini &&
            [0.2, 0.4, 0.6, 0.8].map((n) => (
              <path key={n} d={'M0 ' + n + 'H1M' + n + ' 0V1'} stroke="#e7eaee" strokeWidth={0.7 / scale} />
            ))}
        </pattern>
        {['gravel', 'grass', 'sand'].map((s, i) => (
          <pattern key={s} id={s} width="1.2" height="1.2" patternUnits="userSpaceOnUse">
            <rect width="1.21" height="1.21" fill={['#d2d6d9', '#88ae58', '#fffdf7'][i]} />
            <image
              href={asset('/materiales/piedra-color.webp')}
              transform="scale(.0047)"
              width="256"
              height="256"
              opacity={[0.38, 0.32, 0.24][i]}
              style={{ mixBlendMode: 'multiply' }}
            />
          </pattern>
        ))}
      </defs>
      {grid && <rect x={left} y={top} width={w} height={d} fill="url(#mesh)" />}
      <g transform="scale(1,-1)">
        {under && !under.hidden && underUrl && (
          <g
            className="underlay"
            pointerEvents="none"
            transform={
              'translate(' +
              (under.x + (nudge?.[0] ?? 0)) +
              ' ' +
              (under.z + (nudge?.[1] ?? 0)) +
              ') rotate(' +
              under.rotation +
              ') scale(1,-1)'
            }
          >
            <image
              href={underUrl}
              x={-under.width / 2}
              y={-underlayHeight(under) / 2}
              width={under.width}
              height={underlayHeight(under)}
              preserveAspectRatio="none"
              opacity={under.opacity}
            />
            {tool === 'underlay' && (
              <rect
                x={-under.width / 2}
                y={-underlayHeight(under) / 2}
                width={under.width}
                height={underlayHeight(under)}
                fill="none"
                stroke="#2468fc"
                strokeWidth={1.5 / scale}
                strokeDasharray={6 / scale + ' ' + 4 / scale}
              />
            )}
          </g>
        )}
        {below?.length ? (
          <g className="below" pointerEvents="none" fill="none" stroke="#9aa8ba" strokeWidth={1.2 / scale}>
            {below
              .filter((a) => a.kind === 'wall' || a.kind === 'stair' || a.kind === 'column')
              .map((a) => (
                <path
                  key={a.id}
                  d={'M' + corners(a).map(([x, z]) => x + ' ' + z).join('L') + 'Z'}
                  strokeDasharray={a.kind === 'stair' ? 'none' : 5 / scale + ' ' + 3 / scale}
                  fill={a.kind === 'stair' ? '#9aa8ba22' : 'none'}
                />
              ))}
          </g>
        ) : null}
        {g && (
          <>
            <path
              d={
                'M0 -' +
                g.leftPassageLength +
                'V5.71H7.9V-' +
                g.rightPassageLength +
                'h-' +
                g.rightPassageWidth +
                'V0H' +
                g.leftPassageWidth +
                'V-' +
                g.leftPassageLength +
                'Z'
              }
              fill="url(#gravel)"
            />
            <rect
              x={g.leftPassageWidth}
              y={-Math.max(g.leftPassageLength, g.rightPassageLength)}
              width={7.9 - g.leftPassageWidth - g.rightPassageWidth}
              height={Math.max(g.leftPassageLength, g.rightPassageLength)}
              fill="#e9eaf0"
            />
            {!mini && (
              <>
                {label(3.98, -0.46, 'Fachada de la vivienda', font * 0.93, '#7c8694')}
                {label(g.leftPassageWidth / 2, -0.43, '↓', font * 1.45)}
                {label(7.9 - g.rightPassageWidth / 2, -0.43, '↓', font * 1.45)}
              </>
            )}
          </>
        )}
        {p.pieces
          .filter((o) => o.kind === 'wall')
          .flatMap((a) =>
            ends(ghost?.id === a.id ? ghost : a).map(([x, y], i) => (
              <rect
                key={a.id + i}
                x={x - a.depth / 2}
                y={y - a.depth / 2}
                width={a.depth}
                height={a.depth}
                fill="#505966"
              />
            )),
          )}
        {detected.map((r) => (
          <g key={r.id} data-pick={r.id}>
            <path
              d={[r.ring, ...r.holes].map((pts) => 'M' + pts.join('L') + 'Z').join('')}
              fillRule="evenodd"
              fill={
                urls.find((el) => el.k === r.id)?.url
                  ? 'url(#surface-' + r.id + ')'
                  : materialHint(p.floors[r.id]) || '#ece1d3'
              }
              stroke={id === r.id ? '#216bfa' : 'none'}
              strokeWidth={0.06}
            />
            {!mini && !decorated && (
              <>
                {label(r.c[0], r.c[1] + 0.14, r.label, font * 1.12)}
                {label(r.c[0], r.c[1] - 0.14, fmt(r.area) + ' m²')}
              </>
            )}
          </g>
        ))}
        {p.pieces
          .filter((o) => !o.hidden && (o.id === id || !['bars', 'upper'].includes(o.glazing || '')))
          .sort((a, b) => order(a) - order(b) || (isSurface(a) ? peak(a,p) - peak(b,p) : 0))
          .map((item, n) => {
            const o =
              item.id === ghost?.id
                ? ghost
                : ghost && selected.includes(item.id) && item.kind === 'asset'
                  ? {
                      ...item,
                      x: item.x + ghost.x - p.pieces.find((i) => i.id === ghost.id)!.x,
                      z: item.z + ghost.z - p.pieces.find((i) => i.id === ghost.id)!.z,
                    }
                  : item
            return (
              <g key={o.id}>
                <Symbol pw={g?.pillarWidth} o={o} n={n} selected={selected.includes(o.id)} files={p.resources} />
                {!mini && dims && (o.id === id || (!g && (o.kind === 'wall' || o.kind === 'floor'))) && (
                  <g transform={'translate(' + o.x + ' ' + o.z + ') rotate(' + angle(o) + ')'}>
                    {dim(
                      -o.width / 2,
                      (o.kind === 'wall' &&
                      (framing.x - o.x) * Math.sin(o.rotation) + (framing.z - o.z) * Math.cos(o.rotation) > 0
                        ? -1
                        : 1) *
                        (o.depth / 2 + (o.host ? 0.64 : 0.24)),
                      o.width,
                      0,
                      Math.cos(o.rotation) < -0.00001 || Math.sin(o.rotation) > 0.99999,
                    )}
                    {!o.host &&
                      o.kind !== 'wall' &&
                      dim(-o.width / 2 - 0.25, -o.depth / 2, o.depth, 90, Math.sin(o.rotation) < -0.001)}
                  </g>
                )}
              </g>
            )
          })}
        {chosen?.zone && !mini && tool === 'select' && (
          <g data-grip-id={chosen.id}>
            {ring(chosen).map(([x, z], i) => (
              <circle
                data-handle={'point' + i}
                key={i}
                cx={x}
                cy={z}
                r={7 / scale}
                fill="white"
                stroke="#1762f1"
                strokeWidth={2 / scale}
                style={{ cursor: 'grab' }}
              />
            ))}
          </g>
        )}
        {!mini && tool.startsWith('zona:') && points.length > 0 && (
          <g pointerEvents="none">
            <polygon
              points={[...points, cursor || points.at(-1)!].join(' ')}
              fill="#2369ee26"
              stroke="#265fdf"
              strokeWidth={2 / scale}
            />
            {points.map(([x, z], i) => (
              <circle
                key={i}
                cx={x}
                cy={z}
                r={(i ? 5 : 8) / scale}
                fill={i ? 'white' : '#295edf'}
                stroke="#1d59db"
                strokeWidth={2 / scale}
              />
            ))}
            {cursor && label(cursor[0], cursor[1] + 22 / scale, fmt(dist(cursor, points.at(-1)!)) + ' m')}
          </g>
        )}
        {chosen?.kind === 'asset' &&
          !chosen.locked &&
          !chosen.hidden &&
          !mini &&
          tool === 'select' &&
          selected.length === 1 && (
            <g
              data-grip-id={chosen.id}
              transform={'translate(' + chosen.x + ' ' + chosen.z + ') rotate(' + angle(chosen) + ')'}
              fill="white"
              stroke="#2368ed"
              strokeWidth={grip * 0.19}
            >
              <path d={'M0 ' + chosen.depth / 2 + 'v' + grip * 3} />
              <g
                data-handle="turn"
                style={{ cursor: 'grab' }}
                transform={'translate(0 ' + (chosen.depth / 2 + grip * 3) + ')'}
              >
                <title>Girar</title>
                <circle r={grip * 1.1} />
                <path
                  transform={'scale(' + grip + ')'}
                  d="M.42 .24A.54 .54 0 1 0 .44 -.26M.1 .2l.44 -.18l.04 .48"
                  strokeWidth=".16"
                  fill="none"
                />
              </g>
              <g
                data-handle="resize"
                style={{ cursor: 'nwse-resize' }}
                transform={'translate(' + chosen.width / 2 + ' ' + -chosen.depth / 2 + ')'}
              >
                <title>Escalar</title>
                <circle r={grip * 1.08} />
                <path
                  transform={'scale(' + grip + ')'}
                  d="M-.42 .42 L.42 -.42M-.5 .08V.5H-.08M.5 -.08V-.5H.08"
                  strokeWidth=".16"
                  fill="none"
                />
              </g>
            </g>
          )}
        {p.patio && !mini && !p.pieces.some((o) => o.zone) && !tool.startsWith('zona:') && (
          <>
            {label(3.95, 2.11, 'Patio principal', font * 1.2, '#283640')}
            {label(3.95, 2.11 - font * 1.55, '45,11 m²', font, '#485868')}
          </>
        )}
        {start && cursor && (
          <g pointerEvents="none">
            {tool === 'floor' || tool === 'room' || tool === 'ceiling' ? (
              <rect
                x={Math.min(start[0], cursor[0])}
                y={Math.min(start[1], cursor[1])}
                width={Math.abs(start[0] - cursor[0])}
                height={Math.abs(start[1] - cursor[1])}
                fill="#2563ff18"
                stroke="#2468fc"
                strokeWidth=".03"
              />
            ) : (
              <line x1={start[0]} x2={cursor[0]} y1={start[1]} y2={cursor[1]} stroke="#2468fc" strokeWidth=".04" />
            )}
            {label(
              cursor[0],
              cursor[1] + 0.32,
              (tool === 'room' || tool === 'floor' || tool === 'ceiling'
                ? sub(cursor, start)
                    .map((n) => fmt(Math.abs(n)))
                    .join(' × ')
                : fmt(length(start, cursor))) + ' m',
              font,
              '#1457cf',
            )}
          </g>
        )}
      </g>
    </svg>
  )
}
