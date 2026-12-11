import { readGarden, type Garden } from './garden'
import { createBudget, parseBudgetState } from './budget-data'
import { defaultGeometry, geometryFields, patioConfig, PAVER_COUNT_MAX, type Geometry, type Item } from './model'
type Proposal = 'A' | 'B' | 'C'
export type Position = { x: number; z: number; garden?: Garden; scale?: number; rotation?: number }
type Moves = Record<string, Position>
type Settings = ReturnType<typeof defaults>
export const within = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback
export const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}

function defaults() {
  return {
    geometry: { ...defaultGeometry },
    budget: createBudget(),
    proposal: 'A' as Proposal,
    border: 'Concreto bajo' as NonNullable<Item['border']>,
    mainProposal: 'B' as Proposal,
    solar: true,
    paintedPots: false,
    count: patioConfig.pavers.count,
    gap: patioConfig.pavers.gap,
    snap: 0.1,
    moves: {} as Moves,
    finish: 'Verde original',
    cloth: 'Original',
    lampType: 'Estaca',
    entry: 'Distribución',
    night: false,
    lights: false,
    pebbles: false,
    warmWalls: false,
    whitePillars: false,
    table: true,
    pots: true,
    before: false,
  }
}

export function readSettings(input: unknown): Settings {
  const raw = record(input)
  const base = defaults()
  const geometry = record(raw.geometry)
  base.geometry = Object.fromEntries(
    geometryFields.map(({ key, min, max }) => [key, within(geometry[key], min, max, defaultGeometry[key])]),
  ) as Geometry
  if (raw.proposal === 'A' || raw.proposal === 'B' || raw.proposal === 'C') base.proposal = raw.proposal
  if (raw.border === 'Bloques bajos' || raw.border === 'Sin borde') base.border = raw.border
  if (raw.mainProposal === 'A' || raw.mainProposal === 'B' || raw.mainProposal === 'C')
    base.mainProposal = raw.mainProposal
  base.solar = raw.solar !== false
  base.paintedPots = raw.paintedPots === true
  base.count = Math.round(within(raw.count, 0, PAVER_COUNT_MAX, base.count))
  base.gap = within(raw.gap, 0, 0.6, base.gap)
  base.snap = [0.05, 0.1, 0.25, 0.5].includes(Number(raw.snap)) ? Number(raw.snap) : base.snap
  for (const key of [
    'night',
    'lights',
    'pebbles',
    'warmWalls',
    'whitePillars',
    'table',
    'pots',
    'before',
  ] as const) {
    if (typeof raw[key] === 'boolean') base[key] = raw[key]
  }
  if (!raw.mainProposal) {
    base.before = false
    base.table = true
  }
  base.moves = Object.fromEntries(
    Object.entries(record(raw.moves))
      .slice(0, 1000)
      .flatMap(([id, position]) => {
        const { x, z } = record(position)
        return typeof x === 'number' && typeof z === 'number' && Number.isFinite(x) && Number.isFinite(z)
          ? [
              [
                id,
                {
                  x: within(x, -10, 20, 0),
                  z: within(z, -15, 15, 0),
                  garden: readGarden(record(position).garden),
                  scale: within(record(position).scale, 0.5, 2, 1),
                  ...(typeof record(position).rotation === 'number'
                    ? { rotation: within(record(position).rotation, -7, 7, 0) }
                    : {}),
                },
              ],
            ]
          : []
      }),
  )
  for (const [key, values] of Object.entries({
    finish: ['Verde original', 'Grafito', 'Arena'],
    cloth: ['Original', 'Sin mantel', 'Lino crudo', 'Terracota'],
    lampType: ['Estaca', 'Baliza', 'Aplique', 'Guirnalda de carámbanos'],
    entry: ['Distribución', 'Césped', 'Hormipisos'],
  })) {
    if (values.includes(String(raw[key])))
      base[key as 'finish' | 'cloth' | 'lampType' | 'entry'] = String(raw[key])
  }
  if (raw.budget) base.budget = parseBudgetState(raw.budget)
  return base
}
