import { dimensions, fromKey, mountingHeight } from './originals/catalog'
import { underlayCorners } from './underlay'
import { outdoor, type GardenTool } from './land'
import { defaultAsset } from './finishes'
import {
  type V,
  type Piece,
  type Project,
  type Tool,
  move,
  rectangle,
  line,
  at,
  aperture,
  piece,
  normalized,
  corners,
  ends,
} from './model'
import { dist, distToSegment } from './vendor/geometry'
import { presets } from '../catalog'
import { stairDefaults } from './stairs'
import { fixturePreset } from './fixtures'
import { ceilingDefaults, ceilingFinish, panelDefaults, panelFinish, screenDefaults, suggestedLights } from './ceilings'
export function bounds(p: Project) {
  const pts: V[] = p.pieces.filter((o) => !p.patio || (!o.patioWall && !o.glazing)).flatMap(corners)
  if (p.patio) pts.push([-0.2, -0.84], [8.1, 5.95])
  if (p.underlay && !p.underlay.hidden) pts.push(...underlayCorners(p.underlay))
  if (!pts.length) pts.push([0, 0], [8, 6])
  const [x, z] = [0, 1].map((i) => Math.min(...pts.map((pt) => pt[i])))
  const [right, back] = [0, 1].map((i) => Math.max(...pts.map((pt) => pt[i])))
  return { x: (x + right) / 2, z: (z + back) / 2, w: Math.max(3, right - x), d: Math.max(3, back - z) }
}
export function snapPoint(p: Project, pt: V, step: number, vertices = false): V {
  if (!step) return pt
  if (vertices) {
    for (const w of p.pieces) if (w.kind === 'wall') for (const a of ends(w)) if (dist(pt, a) < 0.12) return a
  }
  return pt.map((v) => Math.round(v / step) * step) as V
}
export function insert(p: Project, t: Tool, a: V, b: V, h = 2.7, d = 0.15) {
  let next: Piece[] = []
  if (/^(zona|luz|flora):/.test(t)) {
    const item = outdoor(t as GardenTool, a, b)
    next = [t === 'luz:wall' ? move(p, item, a) : item]
  } else if (t === 'wall' || t === 'beam') {
    const w = line(a, b, h, d)
    next = [t === 'wall' ? w : { ...w, kind: 'beam', label: 'Viga', height: 0.25, sill: Math.max(0, h - 0.25) }]
  } else if (t === 'room') next = rectangle(a, b, h, d)
  else if (t === 'floor')
    next = [
      piece(
        'floor',
        'Piso',
        (a[0] + b[0]) / 2,
        (a[1] + b[1]) / 2,
        Math.abs(a[0] - b[0]),
        Math.abs(a[1] - b[1]),
        0.08,
        '#d9c5ab',
      ),
    ]
  else if (t === 'stair') {
    // Se dibuja en el sentido de subida; un clic deja una escalera recta de 3 m.
    const end: V = dist(a, b) < 0.3 ? [a[0] + 3, a[1]] : b
    next = [
      {
        ...line(a, end, h, stairDefaults.flight),
        kind: 'stair',
        label: 'Escalera',
        color: '#d9d4cb',
        stair: { ...stairDefaults },
      },
    ]
  } else if (t === 'ceiling') {
    const w = Math.max(0.3, Math.abs(a[0] - b[0])),
      d = Math.max(0.3, Math.abs(a[1] - b[1]))
    next = [
      {
        ...piece('ceiling', 'Techo', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, w, d, 0.15, '#2c2e30'),
        sill: Math.max(0.3, h - 0.1),
        ceiling: { ...ceilingDefaults, lights: suggestedLights(w, d) },
        finishes: { all: ceilingFinish() },
      },
    ]
  } else if (t === 'slats' || t === 'panel') {
    const w = line(a, dist(a, b) < 0.1 ? [a[0] + 1.2, a[1]] : b, 2.4, t === 'panel' ? 0.03 : 0.05)
    next = [
      t === 'slats'
        ? { ...w, kind: 'slats', label: 'Celosía', color: '#1f2123', sill: 0, screen: { ...screenDefaults } }
        : {
            ...w,
            kind: 'slats',
            label: 'Panel acanalado',
            color: '#6b4a32',
            sill: 0,
            screen: { ...panelDefaults },
            finishes: { all: panelFinish() },
          },
    ]
  } else if (t === 'column') next = [piece('column', 'Columna', ...a, 0.25, 0.25, h, '#989da4')]
  else if (t === 'door' || t === 'window' || t === 'opening') {
    const near = (w: Piece) => distToSegment(a, at(w, 0), at(w, w.width))
    const wall = p.pieces.filter((w) => w.kind === 'wall').sort((x, y) => near(x) - near(y))[0]
    if (!wall || near(wall) > 0.38) throw Error('Coloca el hueco sobre un muro dibujado.')
    next = [aperture(wall, t, a)]
  } else if (t.startsWith('model:')) {
    const config=fromKey(t.slice(6))
    const model = config?.base.id ?? t.slice(6),
      m = defaultAsset(p.resources, model)
    if (!m) throw Error('No se encontró el modelo.')
    if(config) {
      const o={...piece('asset',m.name,...a,m.width,m.depth,m.height),...dimensions(config),model,
        originalVariant:config.id,sill:mountingHeight(p,config,a)}
      next=[move(p,o,a)]
    } else next = [
      {
        ...piece('asset', m.name, ...a, m.width, m.depth, m.height),
        model,
        // Altura de colocación del catálogo (muebles altos, ventiladores colgados del techo).
        sill: (m as { elevation?: number }).elevation ?? (model === 'kitchenCabinetUpperDouble' ? 1.5 : 0),
      },
    ]
  } else if (t.startsWith('fx:')) {
    const fx = fixturePreset(t.slice(3))
    if (!fx) throw Error('No se encontró el mueble.')
    next = [
      {
        ...piece('asset', fx.name, ...a, fx.width, fx.depth, fx.height),
        furniture: { ...fx.spec },
        sill: fx.elevation,
      },
    ]
  } else if (t.startsWith('new:')) {
    const asset = presets[t.slice(4)]
    next = [{ ...piece('asset', asset.name, ...a, asset.width, asset.depth, asset.height), asset }]
  }
  if (!next.length) throw Error('Selecciona una herramienta.')
  const unique = next.filter(
    (w) =>
      w.kind !== 'wall' ||
      !p.pieces.some((o) => o.kind === 'wall' && ends(w).every((pt) => ends(o).some((e) => dist(pt, e) < 0.001))),
  )
  if (!unique.length) throw Error('Ese tramo ya existe.')
  return normalized({ ...p, pieces: [...p.pieces, ...unique] })
}
export type EditorProps = {
  p: Project
  id: string
  select: (s: string, multi?: boolean) => void
  selected: string[]
  step: number
  edit: (o: Piece) => void
  warn: (message: string) => void
  reset: number
}
