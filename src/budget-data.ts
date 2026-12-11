import source from '../config/presupuesto.csv?raw'
import patio from '../config/patio.json'

export const budgetStatuses = {
  adquirido: 'Adquirido · falta importe real',
  seleccionado: 'Seleccionado',
  comprado: 'Comprado',
  estimado: 'Estimado',
  previsto: 'Previsto',
  pendiente: 'Pendiente',
  opcional: 'Opcional',
}

type BudgetStatus = keyof typeof budgetStatuses

export interface BudgetEntry {
  quantity: number | null
  unitPrice: number | null
  status: BudgetStatus
}

interface BudgetSource extends BudgetEntry {
  name: string
  unit: string
  note: string
}

export interface Takeoff {
  meshArea: number | null
  meshOverlap: number | null
  gravelArea: number | null
  gravelDepthCm: number | null
  gravelDensity: number | null
}

export interface BudgetState {
  target: number | null
  items: Record<string, BudgetEntry>
  takeoff: Takeoff
}

export const paverBudgetName = patio.pavers.model
export const meshBudgetName = 'Malla antimaleza'

const defaultTakeoff: Takeoff = {
  meshArea: null,
  meshOverlap: null,
  gravelArea: null,
  gravelDepthCm: null,
  gravelDensity: null,
}

const csvQuantity = (value: string) => value.trim() === '' ? null : Number(value)

export function parseBudgetCsv(csv: string): BudgetSource[] {
  return csv.trim().split(/\r?\n/).slice(1).filter(Boolean).map(line => {
    const [name, unit, quantity, unitPrice, , note] = line.split(',').map(cell => cell.trim())
    const firstWord = note.split(/[ ;]/, 1)[0]
    const status = firstWord === 'pagado' ? 'comprado' : firstWord as BudgetStatus
    return {
      name,
      unit,
      quantity: csvQuantity(quantity),
      unitPrice: csvQuantity(unitPrice),
      status,
      note,
    }
  })
}

const sourceItems = parseBudgetCsv(source)

export function createBudget(): BudgetState {
  return {
    target: patio.budgetUsd.target,
    items: Object.fromEntries(sourceItems.map(({ name, quantity, unitPrice, status }) => [
      name,
      { quantity, unitPrice, status },
    ])),
    takeoff: { ...defaultTakeoff },
  }
}

function objectRecord(input: unknown): Record<string, unknown> {
  return input != null && typeof input === 'object' && !Array.isArray(input)
    ? input as Record<string, unknown>
    : {}
}

function nonnegativeOrDefault(value: unknown, fallback: number | null) {
  if (value === null) return null
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback
}

function isBudgetStatus(value: unknown): value is BudgetStatus {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(budgetStatuses, value)
}

export function parseBudgetState(input: unknown): BudgetState {
  const budget = createBudget()
  const saved = objectRecord(input)
  const savedItems = objectRecord(saved.items)
  const aliases:Record<string,string>={"Látex exterior Tipo 1 blanco puro": "Pintura blanca Tipo 1", "Búho Nocturno EZ4382": "Búho Nocturno EZ 4382", "Uniseal antibacterial y antihongos": "Uniseal Megalón", "Cuarzo Latina Tipo 2": "Cuarzo tipo 2", "Supremo Elastomérico blanco": "Supremo Elastomérico Megalón", "Pegablok Tipo N": "Pegablok N", "Evans gris oscuro SE301": "Evans gris oscuro"}
  const savedTakeoff = objectRecord(saved.takeoff)
  budget.target = nonnegativeOrDefault(saved.target, budget.target)
  for (const [name, item] of Object.entries(budget.items)) {
    const savedItem = objectRecord(savedItems[name] ?? savedItems[aliases[name]])
    item.quantity = nonnegativeOrDefault(savedItem.quantity, item.quantity)
    item.unitPrice = nonnegativeOrDefault(savedItem.unitPrice, item.unitPrice)
    if (isBudgetStatus(savedItem.status) && (savedItems[name] || savedItem.status==='comprado')) item.status = savedItem.status
  }
  for (const key of Object.keys(budget.takeoff) as Array<keyof Takeoff>) {
    budget.takeoff[key] = nonnegativeOrDefault(savedTakeoff[key], budget.takeoff[key])
  }
  return budget
}

export function budgetLines(value: BudgetState, paverCount?: number) {
  return sourceItems.map(sourceItem => {
    const line = { ...sourceItem, ...value.items[sourceItem.name] }
    if (line.name === paverBudgetName && paverCount !== undefined) line.quantity = paverCount
    const subtotalCents = line.unitPrice === null || line.quantity === null
      ? null
      : Math.round((line.unitPrice * line.quantity + Number.EPSILON) * 100)
    return { ...line, subtotalCents }
  })
}

const deferredMaterials = new Set([paverBudgetName, meshBudgetName, 'Base de losetas', 'Delimitador', 'Piedra blanca ornamental', 'Luces'])

export function stageBudgetLines(value: BudgetState, paverCount: number | undefined, wallsOnly: boolean) {
  const lines = budgetLines(value, paverCount)
  return wallsOnly ? lines.filter(line => !deferredMaterials.has(line.name) || line.status === 'comprado') : lines
}

export function calculateBudget(value: BudgetState, paverCount?: number, wallsOnly = false) {
  const byStatusCents: Record<BudgetStatus, number> = {
    adquirido: 0, seleccionado: 0, comprado: 0, estimado: 0, previsto: 0, pendiente: 0, opcional: 0,
  }
  let unpriced = 0
  let optional = 0
  for (const line of stageBudgetLines(value, paverCount, wallsOnly)) {
    if (line.status === 'opcional') optional++
    else if (line.subtotalCents === null) unpriced++
    byStatusCents[line.status] += line.subtotalCents ?? 0
  }
  const paid = byStatusCents.comprado / 100
  const projectedCents = Object.values(byStatusCents).reduce((total, amount) => total + amount, 0)
    - byStatusCents.opcional
  const remaining = value.target === null ? null : (Math.round(value.target * 100) - projectedCents) / 100
  return { projected: projectedCents / 100, paid, remaining, unpriced, optional, byStatusCents }
}

function runLength(count: number, gap: number) {
  return count * patio.pavers.width + Math.max(count - 1, 0) * gap
}

export function calculatePavers(count: number, gap: number, runs?: number[]) {
  const area = count * patio.pavers.length * patio.pavers.width
  return {
    area,
    weight: area * patio.pavers.weightPerSquareMeterKg,
    linearLength: runLength(count, gap),
    runLengths: runs?.map(run => runLength(run, gap)),
  }
}

export function calculateTakeoff(takeoff: Takeoff) {
  const { meshArea, meshOverlap, gravelArea, gravelDepthCm, gravelDensity } = takeoff
  const mesh = meshArea === null || meshOverlap === null ? null : meshArea * (1 + meshOverlap / 100)
  const gravelVolume = gravelArea === null || gravelDepthCm === null ? null : gravelArea * gravelDepthCm / 100
  const gravelWeight = gravelVolume === null || gravelDensity === null ? null : gravelVolume * gravelDensity
  return { mesh, gravelVolume, gravelWeight }
}
