import type {Asset} from './catalog'
import type {Garden} from './garden'
import patioConfig from '../config/patio.json'

export { patioConfig }

export type LayoutKey = 'actual' | 'A' | 'B' | 'C'

export type Item = {
  id: string
  asset?: Asset
  kind: 'asset' | 'turf' | 'paver' | 'pot' | 'table' | 'bed' | 'lamp'
  x: number
  z: number
  width: number
  depth: number
  border?: 'Concreto bajo' | 'Bloques bajos' | 'Sin borde'
  garden?: Garden
  scale?: number
  rotation?: number
  label?: string
}

export type AccessZone = {
  id: string
  label: string
  x: number
  z: number
  width: number
  depth: number
}

const { patio, turf, pavers } = patioConfig

// Cotas para visualizar lo observado. Las medidas sin confirmar siguen en null en patio.json.
export const defaultGeometry = {
  leftPassageWidth: 1.08,
  rightPassageWidth: 0.94,
  leftPassageLength: 5.25,
  rightPassageLength: 4.45,
  backWallHeight: 1.72,
  leftWallHeight: 2.12,
  rightWallHeight: 1.79,
  wallThickness: 0.16,
  houseHeight: 5.65,
  doorX: 5.5,
  doorWidth: 1.91,
  doorHeight: 2.08,
  lowerWindowX: 2.73,
  lowerWindowWidth: 1.35,
  lowerWindowHeight: 0.96,
  lowerWindowSill: 1.06,
  upperWindowLeftX: 2.65,
  upperWindowRightX: 5.68,
  upperWindowWidth: 1.17,
  upperWindowHeight: 1.12,
  upperWindowSill: 3.62,
  laundryLength: 1.48,
  drainZ: -3.37,
  pillarWidth: 0.22,
  backPillarLeftX: 2.54,
  backPillarRightX: 5.12,
  leftGrayWallEndZ: 2.8,
}

export type Geometry = typeof defaultGeometry

type GeometryField = { key: keyof Geometry; label: string; min: number; max: number; step: number }

export const geometryFields: GeometryField[] = [
  { key: 'leftPassageWidth', label: 'Ancho pasillo lavandería', min: 0.6, max: 2, step: 0.01 },
  { key: 'rightPassageWidth', label: 'Ancho pasillo derecho', min: 0.6, max: 2, step: 0.01 },
  { key: 'leftPassageLength', label: 'Largo pasillo lavandería', min: 2.2, max: 10, step: 0.01 },
  { key: 'rightPassageLength', label: 'Largo pasillo derecho', min: 1.5, max: 10, step: 0.01 },
  { key: 'backWallHeight', label: 'Altura muro del fondo', min: 0.6, max: 4, step: 0.01 },
  { key: 'leftWallHeight', label: 'Altura muro izquierdo', min: 0.6, max: 4, step: 0.01 },
  { key: 'rightWallHeight', label: 'Altura muro derecho', min: 0.6, max: 4, step: 0.01 },
  { key: 'wallThickness', label: 'Espesor de muros', min: 0.08, max: 0.5, step: 0.01 },
  { key: 'houseHeight', label: 'Altura fachada posterior', min: 4, max: 9, step: 0.01 },
  { key: 'doorX', label: 'Centro de la corredera en X', min: 1.45, max: 6.45, step: 0.01 },
  { key: 'doorWidth', label: 'Ancho de la corredera', min: 0.8, max: 3, step: 0.01 },
  { key: 'doorHeight', label: 'Altura de la corredera', min: 1.65, max: 2.65, step: 0.01 },
  { key: 'lowerWindowX', label: 'Centro de la ventana baja en X', min: 1.35, max: 6.55, step: 0.01 },
  { key: 'lowerWindowWidth', label: 'Ancho de la ventana baja', min: 0.5, max: 2.5, step: 0.01 },
  { key: 'lowerWindowHeight', label: 'Alto de la ventana baja', min: 0.5, max: 2, step: 0.01 },
  { key: 'lowerWindowSill', label: 'Alféizar de la ventana baja', min: 0.35, max: 1.75, step: 0.01 },
  { key: 'upperWindowLeftX', label: 'Centro ventana superior izquierda en X', min: 1.35, max: 6.55, step: 0.01 },
  { key: 'upperWindowRightX', label: 'Centro ventana superior derecha en X', min: 1.35, max: 6.55, step: 0.01 },
  { key: 'upperWindowWidth', label: 'Ancho de ventanas superiores', min: 0.5, max: 2.5, step: 0.01 },
  { key: 'upperWindowHeight', label: 'Alto de ventanas superiores', min: 0.5, max: 2, step: 0.01 },
  { key: 'upperWindowSill', label: 'Alféizar de ventanas superiores', min: 2.5, max: 6, step: 0.01 },
  { key: 'laundryLength', label: 'Largo bajo cubierta de lavandería', min: 0.7, max: 4, step: 0.01 },
  { key: 'drainZ', label: 'Centro del registro de lavandería en Z', min: -9.5, max: -0.18, step: 0.01 },
  { key: 'pillarWidth', label: 'Ancho de los pilares', min: 0.12, max: 0.5, step: 0.01 },
  { key: 'backPillarLeftX', label: 'Pilar interior izquierdo del fondo en X', min: 0.35, max: 7.55, step: 0.01 },
  { key: 'backPillarRightX', label: 'Pilar interior derecho del fondo en X', min: 0.35, max: 7.55, step: 0.01 },
  { key: 'leftGrayWallEndZ', label: 'Fin del tramo gris en Z', min: -4.5, max: 5.71, step: 0.01 },
]

export function getAccessZones(geometry: Geometry): AccessZone[] {
  return [
    { id: 'door', label: 'Acceso de la puerta corredera', x: geometry.doorX, z: 0.43, width: geometry.doorWidth, depth: 0.86 },
    { id: 'left-passage', label: 'Entrada al pasillo de lavandería', x: geometry.leftPassageWidth / 2, z: 0.34, width: geometry.leftPassageWidth, depth: 0.68 },
    { id: 'right-passage', label: 'Entrada al pasillo derecho', x: patio.width - geometry.rightPassageWidth / 2, z: 0.34, width: geometry.rightPassageWidth, depth: 0.68 },
    { id: 'side-door', label: 'Acceso lateral de la lavandería', x: geometry.leftPassageWidth * 0.72, z: -Math.min(geometry.leftPassageLength * 0.51, 2.1), width: geometry.leftPassageWidth * 0.56, depth: 0.80 },
    { id: 'drain', label: 'Registro de lavandería', x: geometry.leftPassageWidth * 0.61, z: geometry.drainZ, width: Math.min(0.56, geometry.leftPassageWidth * 0.65), depth: 0.57 },
  ]
}

const planterDetails = [
  { id: 'pot-laurel-1', label: 'Laurel 1', size: 0.47 },
  { id: 'pot-laurel-2', label: 'Laurel 2', size: 0.43 },
  { id: 'pot-laurel-3', label: 'Laurel 3', size: 0.49 },
  { id: 'pot-cactus', label: 'Cactus', size: 0.40 },
  { id: 'pot-roseta', label: 'Planta de hojas largas', size: 0.54 },
  { id: 'pot-fondo', label: 'Maceta del fondo', size: 0.49 },
  { id: 'pot-lateral', label: 'Maceta lateral', size: 0.36 },
]

const planterPositions: Record<LayoutKey, [number, number][]> = {
  actual: [[2.10, 0.52], [2.64, 0.63], [3.20, 0.56], [7.59, 3.85], [0.38, 2.40], [7.29, 5.30], [7.55, 2.77]],
  A: [[1.87, 0.48], [2.42, 0.54], [3.00, 0.50], [7.62, 3.68], [0.42, 2.55], [7.31, 5.31], [7.51, 2.66]],
  B: [[0.39, 1.83], [0.42, 2.42], [0.34, 3.00], [7.52, 2.75], [0.42, 4.61], [7.46, 5.30], [7.46, 1.88]],
  C: [[0.36, 2.25], [0.48, 2.81], [0.40, 3.43], [7.58, 4.42], [0.54, 4.63], [7.53, 5.27], [3.94, 1.14]],
}

const tablePositions: Record<LayoutKey, [number, number]> = {
  actual: [5.26, 1.57],
  A: [5.38, 3.55],
  B: [6.62, 4.50],
  C: [4.64, 4.62],
}

function getPlantsAndTable(layout: LayoutKey): Item[] {
  const plants = planterDetails.map(({ id, size, label }, index): Item => {
    const [x, z] = planterPositions[layout][index]
    return { id, kind: 'pot', label, x, z, width: size, depth: size }
  })
  const [x, z] = tablePositions[layout]
  return [...plants, { id: 'table', kind: 'table', label: 'Mesa existente', x, z, width: 1.1, depth: 0.71 }]
}

function turfPiece(id: string, label: string, x: number, z: number, width: number, depth: number): Item {
  return { id, kind: 'turf', label, x, z, width, depth }
}

function getTurf(layout: LayoutKey, geometry: Geometry): Item[] {
  const { main, secondary } = turf
  switch (layout) {
    case 'actual':
      return [
        turfPiece('turf-main', 'Césped principal', 4.77, 1.18, main.length, main.width),
        turfPiece('turf-secondary', 'Tira de césped del pasillo', geometry.leftPassageWidth / 2, -1.48, secondary.width, secondary.length),
      ]
    case 'A':
      return [
        turfPiece('turf-main', 'Césped principal entero', 5.14, 3.77, main.length, main.width),
        turfPiece('turf-secondary', 'Tira de césped entera', 1.62, 4.97, secondary.length, secondary.width),
      ]
    case 'B':
      return [
        turfPiece('turf-main', 'Cuadrado de césped 1', 1.54, 4.34, main.length / 2, main.width),
        turfPiece('turf-cut-2', 'Cuadrado de césped 2', 6.77, 4.57, main.length / 2, main.width),
        turfPiece('turf-secondary', 'Tira de césped entera', 3.79, 5.18, secondary.length, secondary.width),
      ]
    case 'C': {
      const longCut = 2.8
      return [
        turfPiece('turf-main', 'Corte principal de césped', 2.50, 3.84, longCut, main.width),
        turfPiece('turf-cut-2', 'Corte restante de césped', 6.10, 3.51, main.length - longCut, main.width),
        turfPiece('turf-secondary', 'Tira de césped entera', 6.35, 5.09, secondary.length, secondary.width),
      ]
    }
  }
}

export const PAVER_COUNT_MAX = 24

const runCapacities: Record<Exclude<LayoutKey, 'actual'>, number[]> = {
  A: [12, 12],
  B: [7, 5, 6, 6],
  C: [7, 5, 6, 6],
}

export function getPaverRuns(layout: LayoutKey, count: number): number[] {
  if (layout === 'actual' || !Number.isFinite(count)) return []
  let remaining = Math.max(0, Math.min(PAVER_COUNT_MAX, Math.floor(count)))
  return runCapacities[layout].map(capacity => {
    const inRun = Math.min(capacity, remaining)
    remaining -= inRun
    return inRun
  }).filter(Boolean)
}

type Run = { x: number; z: number; axis: 'x' | 'z'; direction: 1 | -1 }

function getRunStarts(layout: Exclude<LayoutKey, 'actual'>, geometry: Geometry, gap: number): Run[] {
  const { doorX, leftPassageWidth, rightPassageWidth } = geometry
  const doorStartZ = 0.62
  const westApproach = Math.max(0.48, leftPassageWidth / 2)
  const eastApproach = Math.min(patio.width - 0.46, patio.width - rightPassageWidth / 2)
  switch (layout) {
    case 'A':
      return [
        { x: doorX, z: 1.21, axis: 'x', direction: -1 },
        { x: westApproach + 0.1, z: 1.98, axis: 'x', direction: 1 },
      ]
    case 'B': {
      const turnZ = doorStartZ + (runCapacities.B[0] - 1) * (pavers.width + gap)
      const cornerStep = (pavers.length + pavers.width) / 2 + gap
      return [
        { x: doorX, z: doorStartZ, axis: 'z', direction: 1 },
        { x: doorX - cornerStep, z: turnZ, axis: 'x', direction: -1 },
        { x: westApproach + 0.14, z: 1.13, axis: 'x', direction: 1 },
        { x: westApproach + 0.55, z: 1.93, axis: 'x', direction: 1 },
      ]
    }
    case 'C':
      return [
        { x: westApproach, z: 0.89, axis: 'x', direction: 1 },
        { x: eastApproach, z: 0.89, axis: 'x', direction: -1 },
        { x: 4.58, z: 1.60, axis: 'z', direction: 1 },
        { x: 7.46, z: 1.60, axis: 'z', direction: 1 },
      ]
  }
}

function getPavers(layout: LayoutKey, geometry: Geometry, count: number, gap: number): Item[] {
  if (layout === 'actual') return []
  const separation = Number.isFinite(gap) ? Math.max(0, gap) : pavers.gap
  const starts = getRunStarts(layout, geometry, separation)
  let number = 0
  return getPaverRuns(layout, count).flatMap((quantity, runIndex) => {
    const run = starts[runIndex]
    return Array.from({ length: quantity }, (_, index): Item => {
      const offset = index * (pavers.width + separation) * run.direction
      number += 1
      return {
        id: 'paver-' + number,
        kind: 'paver',
        label: 'Loseta ' + number,
        x: run.x + (run.axis === 'x' ? offset : 0),
        z: run.z + (run.axis === 'z' ? offset : 0),
        width: pavers.length,
        depth: pavers.width,
        rotation: run.axis === 'x' ? Math.PI / 2 : 0,
      }
    })
  })
}

export function getLayout(layout: LayoutKey, geometry: Geometry, count: number, gap: number): Item[] {
  return [...getTurf(layout, geometry), ...getPavers(layout, geometry, count, gap), ...getPlantsAndTable(layout)]
}

export function getTurfArea(items: Item[]): number {
  return items.reduce((area, item) => item.kind === 'turf' ? area + item.width * item.depth : area, 0)
}

type Footprint = Pick<Item, 'x' | 'z' | 'width' | 'depth' | 'rotation'>
type Axis = [number, number]

const tolerance = 0.00001
const worldX: Axis = [1, 0]
const worldZ: Axis = [0, 1]

function getAxes(rotation = 0): [Axis, Axis] {
  const cos = Math.cos(rotation)
  const sin = Math.sin(rotation)
  return [[cos, sin], [-sin, cos]]
}

function projectionRadius(shape: Footprint, axes: [Axis, Axis], axis: Axis): number {
  const dot = ([x, z]: Axis) => Math.abs(x * axis[0] + z * axis[1])
  return (shape.width * dot(axes[0]) + shape.depth * dot(axes[1])) / 2
}

function overlaps(first: Footprint, second: Footprint): boolean {
  const firstAxes = getAxes(first.rotation)
  const secondAxes = getAxes(second.rotation)
  return [...firstAxes, ...secondAxes].every(axis => {
    const centerDistance = Math.abs((first.x - second.x) * axis[0] + (first.z - second.z) * axis[1])
    return projectionRadius(first, firstAxes, axis) + projectionRadius(second, secondAxes, axis) - centerDistance > tolerance
  })
}

function isInside(item: Item, geometry: Geometry): boolean {
  const axes = getAxes(item.rotation)
  const halfWidth = projectionRadius(item, axes, worldX)
  const halfDepth = projectionRadius(item, axes, worldZ)
  const insidePatio = item.x - halfWidth >= -tolerance && item.x + halfWidth <= patio.width + tolerance
    && item.z - halfDepth >= -tolerance && item.z + halfDepth <= patio.depth + tolerance
  const isLaundryStrip = item.kind === 'turf' && item.id === 'turf-secondary'
    && item.x - halfWidth >= -tolerance && item.x + halfWidth <= geometry.leftPassageWidth + tolerance
    && item.z - halfDepth >= -geometry.leftPassageLength - tolerance && item.z + halfDepth <= tolerance
  return insidePatio || isLaundryStrip
}

function isFurniture(item: Item): boolean {
  return item.kind === 'table' || item.kind === 'pot'
}

function canShareFootprint(first: Item, second: Item): boolean {
  // La mesa y las macetas sí pueden apoyarse sobre el césped existente.
  if ((first.kind === 'bed' && ['pot','lamp'].includes(second.kind)) || (second.kind === 'bed' && ['pot','lamp'].includes(first.kind))) return true
  return first.kind === 'turf' && isFurniture(second) || second.kind === 'turf' && isFurniture(first)
}

export function getIssues(items: Item[], geometry: Geometry): string[] {
  const zones = getAccessZones(geometry)
  const warnings: string[] = []
  if (getTurfArea(items) > turf.totalArea + tolerance) warnings.push('El césped supera los 10,339 m² disponibles.')
  const fitsFacade = (x: number, width: number) =>
    x - width / 2 >= geometry.leftPassageWidth && x + width / 2 <= patio.width - geometry.rightPassageWidth
  if (!fitsFacade(geometry.doorX, geometry.doorWidth)) {
    warnings.push('La corredera rebasa el ancho de la fachada entre los dos pasillos.')
  }
  if (!fitsFacade(geometry.lowerWindowX, geometry.lowerWindowWidth)
    || !fitsFacade(geometry.upperWindowLeftX, geometry.upperWindowWidth)
    || !fitsFacade(geometry.upperWindowRightX, geometry.upperWindowWidth)) {
    warnings.push('Alguna ventana rebasa el ancho de la fachada entre los dos pasillos.')
  }
  if (geometry.upperWindowSill + geometry.upperWindowHeight > geometry.houseHeight) {
    warnings.push('Las ventanas superiores rebasan la altura de la fachada.')
  }
  if (geometry.backPillarRightX - geometry.backPillarLeftX < geometry.pillarWidth) {
    warnings.push('Revisa las posiciones y el ancho de los pilares del fondo.')
  }
  if (geometry.laundryLength > geometry.leftPassageLength || geometry.drainZ - 0.285 < -geometry.leftPassageLength) {
    warnings.push('Revisa el largo del pasillo de lavandería, la cubierta y el registro.')
  }
  items.forEach((item, index) => {
    const name = item.label ?? item.id
    if (!isInside(item, geometry)) warnings.push(name + ' queda fuera de los límites.')
    zones.filter(zone => (isFurniture(item) || zone.id === 'drain') && overlaps(item, zone))
      .forEach(zone => warnings.push(name + ' invade: ' + zone.label.toLowerCase() + '.'))
    items.slice(index + 1).filter(other => !canShareFootprint(item, other) && overlaps(item, other))
      .forEach(other => warnings.push(name + ' se solapa con ' + (other.label ?? other.id).toLowerCase() + '.'))
  })
  return warnings
}

// La pieza de 4,22 m cabe entera en la posición de los dos cuadrados.
export function mainLandscape(items: Item[], layout: LayoutKey, doorX: number): Item[] {
  const locations: Record<string, [number, number]> = {
    'pot-laurel-1': [.43, 2.15], 'pot-laurel-2': [.46, 4.24], 'pot-laurel-3': [7.41, 4.89],
    'pot-cactus': [.44, 4.95], 'pot-roseta': [3.37, .53],
    'pot-fondo': [7.44, 4.24], 'pot-lateral': [.43, 3.77],
    'turf-secondary': [Math.min(6.68,doorX), .55],
    'turf-main': [layout==='B'?2.895:layout==='C'?3.24:3.95, 4.02],
    'turf-cut-2': [layout==='B'?5.005:5.51, 4.02],
    table: [2.88,4.02],
  }
  return items.map(item=>{
    const position=locations[item.id]
    return position ? {...item,x:position[0],z:position[1]} : item
  })
}
