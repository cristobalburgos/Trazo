import { getAccessZones } from '../model'
import { type Piece, type Project, line, normalized, round, patio } from './model'

// Partes fijas del patio original (lavandería, aire acondicionado, aplique de fachada)
// convertidas en piezas editables. Usa las mismas medidas que dibujaba la escena;
// siguen siendo provisionales como el resto del levantamiento.
type Part = {
  shape: 'box' | 'cylinder'
  at: [number, number, number]
  size: [number, number, number]
  color: string
}
const box = (size: Part['size'], at: Part['at'], color: string): Part => ({ shape: 'box', at, size, color })
const tube = (r: number, h: number, at: Part['at'], color: string): Part => ({
  shape: 'cylinder',
  at,
  size: [r * 2, h, r * 2],
  color,
})

// Las coordenadas de las partes están en metros del plano: x, altura del centro y z.
function asset(id: string, label: string, parts: Part[]): Piece {
  const lo = [0, 1, 2].map((i) => Math.min(...parts.map((p) => p.at[i] - p.size[i] / 2)))
  const hi = [0, 1, 2].map((i) => Math.max(...parts.map((p) => p.at[i] + p.size[i] / 2)))
  const [w, h, d] = [0, 1, 2].map((i) => Math.max(0.01, round(hi[i] - lo[i])))
  const x = round((lo[0] + hi[0]) / 2),
    z = round((lo[2] + hi[2]) / 2),
    sill = round(lo[1])
  const dims = [w, h, d]
  return {
    id,
    kind: 'asset',
    label,
    x,
    z,
    width: w,
    depth: d,
    height: h,
    sill,
    rotation: 0,
    color: parts[0].color,
    asset: {
      name: label,
      width: w,
      depth: d,
      height: h,
      parts: parts.map((p) => ({
        shape: p.shape,
        at: [round((p.at[0] - x) / w) || 0, round((p.at[1] - sill) / h) || 0, round((p.at[2] - z) / d) || 0],
        size: p.size.map((v, i) => round(Math.min(2, Math.max(0.001, v / dims[i])))) as Part['size'],
        color: p.color,
      })),
    },
  }
}

export function editableFixtures(p: Project): Project {
  if (!p.patio || p.patio.fixtureVersion) return p
  const g = p.patio.geometry
  const left = g.leftPassageWidth,
    l = g.leftPassageLength
  const ids = new Set(p.pieces.map((o) => o.id))
  const key = (name: string) => {
    let id = 'patio-' + name
    for (let i = 2; ids.has(id); i++) id = 'patio-' + name + '-' + i
    ids.add(id)
    return id
  }
  const cement = '#a6a69c',
    cover = '#8a786b',
    metal = '#3e4545',
    fixture = '#d9d6cb',
    roof = '#737774',
    gray = '#898a83'
  const covered = Math.min(g.laundryLength, l * 0.65)
  const laundryZ = -l + covered / 2
  const roofY = Math.min(Math.max(g.leftWallHeight + 0.16, 2.16), 2.86)
  const washX = left * 0.52,
    washZ = -l + 0.41
  const basinW = Math.min(left * 0.52, 0.53),
    basinX = left - basinW / 2 - 0.035,
    basinZ = laundryZ + covered * 0.27
  const added: Piece[] = []

  added.push(asset(key('lavanderia-losa'), 'Losa de lavandería', [box([left - 0.05, 0.015, covered], [left / 2, 0.0075, laundryZ], cement)]))
  const back = line([-0.0175, -l - 0.025], [left + 0.0175, -l - 0.025], round(roofY - 0.06), 0.09)
  added.push({ ...back, id: key('lavanderia-muro'), label: 'Muro de lavandería', color: cement })
  // Lámina del techo: plancha con nervaduras, plana en vez de con la pendiente original.
  const sheetW = left + 0.09
  const ribs: Part[] = []
  for (let i = 0; i < 10; i++)
    ribs.push(box([0.02, 0.026, covered], [left / 2 - sheetW / 2 + (i + 0.5) * (sheetW / 10), roofY + 0.02, laundryZ], roof))
  added.push(
    asset(key('lavanderia-techo'), 'Techo de lavandería', [
      box([sheetW, 0.014, covered], [left / 2, roofY, laundryZ], roof),
      box([sheetW, 0.08, 0.068], [left / 2, roofY - 0.033, laundryZ + covered / 2], roof),
      ...ribs,
    ]),
  )
  added.push(
    asset(key('lavanderia-poste'), 'Poste de lavandería', [
      box([0.035, roofY, 0.035], [0.098, roofY / 2, laundryZ + covered / 2 - 0.09], metal),
    ]),
  )
  added.push(
    asset(key('lavanderia-mueble'), 'Mueble de lavandería', [
      box([left * 0.7, 1.01, 0.65], [washX, 0.51, washZ], cover),
      box([left * 0.75, 0.064, 0.69], [washX, 1.035, washZ], cover),
    ]),
  )
  const basin: Part[] = [
    box([basinW, 0.12, 0.61], [basinX, 0.73, basinZ], cement),
    box([0.09, 0.72, 0.4], [basinX + basinW * 0.32, 0.36, basinZ], cement),
  ]
  for (const s of [-1, 1]) {
    basin.push(box([0.048, 0.17, 0.61], [basinX + s * (basinW / 2 - 0.024), 0.814, basinZ], fixture))
    basin.push(box([basinW - 0.08, 0.17, 0.05], [basinX, 0.814, basinZ + s * 0.28], fixture))
  }
  basin.push(tube(0.017, 0.27, [left - 0.105, 0.995, basinZ], metal))
  basin.push(box([left - 0.105 - basinX, 0.034, 0.034], [(left - 0.105 + basinX) / 2, 1.13, basinZ], metal))
  added.push(asset(key('lavanderia-lavadero'), 'Lavadero de cemento', basin))
  const drain = getAccessZones(g).find((zone) => zone.id === 'drain')
  if (drain)
    added.push(
      asset(key('registro'), 'Registro sanitario', [
        box([drain.width, 0.038, drain.depth], [drain.x, 0.022, drain.z], cement),
        box([drain.width - 0.08, 0.009, drain.depth - 0.1], [drain.x, 0.045, drain.z], gray),
        box([0.09, 0.01, 0.024], [drain.x, 0.052, drain.z - 0.1], metal),
      ]),
    )
  const acZ = -0.37,
    acY = g.houseHeight * 0.69,
    ac: Part[] = [box([0.34, 0.43, round(patio.width * 0.089)], [left - 0.14, acY, acZ], fixture)]
  ac.push(box([0.013, 0.28, 0.28], [left - 0.318, acY, acZ + 0.11], metal))
  for (let band = -2; band <= 2; band++) ac.push(box([0.016, 0.019, 0.19], [left - 0.332, acY + band * 0.043, acZ + 0.11], fixture))
  for (const dz of [-0.24, 0.19]) ac.push(box([0.31, 0.037, 0.029], [left - 0.13, acY - 0.235, acZ + dz], metal))
  ac.push(tube(0.014, acY - 0.23 - 0.53, [left - 0.028, (acY - 0.23 + 0.53) / 2, acZ - 0.2], metal))
  added.push(asset(key('aire-acondicionado'), 'Aire acondicionado', ac))
  const lampX = (g.doorX + g.lowerWindowX) / 2,
    lampY = Math.min(g.doorHeight + 0.38, g.upperWindowSill - 0.3)
  added.push(
    asset(key('aplique-fachada'), 'Aplique de fachada', [
      box([0.13, 0.21, 0.052], [lampX, lampY, 0.035], metal),
      box([0.093, 0.147, 0.091], [lampX, lampY, 0.088], '#fff1d8'),
    ]),
  )
  return normalized({ ...p, pieces: [...p.pieces, ...added], patio: { ...p.patio, fixtureVersion: 1 } })
}
