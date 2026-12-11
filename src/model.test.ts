import { describe, expect, it } from 'vitest'
import {
  defaultGeometry, getAccessZones, getIssues, getLayout,
  getPaverRuns, getTurfArea, patioConfig, PAVER_COUNT_MAX,
} from './model'
import type { Item } from './model'

describe('medidas y planta', () => {
  it('conserva las cotas reales del patio y deja las medidas pendientes sin completar', () => {
    const { width, depth, area } = patioConfig.patio
    expect(width * depth).toBeCloseTo(45.109)
    expect(area).toBe(45.109)
    expect(Object.values(patioConfig.geometryPending).every(value => value === null)).toBe(true)
  })

  it('ubica el césped secundario observado delante del registro de lavandería', () => {
    const items = getLayout('actual', defaultGeometry, 12, 0.15)
    const strip = items.find(item => item.id === 'turf-secondary')!
    const drain = getAccessZones(defaultGeometry).find(zone => zone.id === 'drain')!
    expect(strip.x + strip.width / 2).toBeLessThan(defaultGeometry.leftPassageWidth)
    expect(strip.z - strip.depth / 2).toBeGreaterThan(drain.z + drain.depth / 2)
    expect(getTurfArea(items)).toBeCloseTo(10.339, 6)
    expect(items.some(item => item.kind === 'paver')).toBe(false)
    expect(getIssues(items, defaultGeometry)).toEqual([])
  })

  it.each(['A', 'B', 'C'] as const)('mantiene el material y los accesos en el diseño %s', design => {
    const items = getLayout(design, defaultGeometry, patioConfig.pavers.count, patioConfig.pavers.gap)
    const slabs = items.filter(item => item.kind === 'paver')
    expect(getTurfArea(items)).toBeCloseTo(10.339, 6)
    expect(slabs).toHaveLength(12)
    expect(slabs.every(item => item.width === 0.6 && item.depth === 0.3)).toBe(true)
    expect(slabs.reduce((area, slab) => area + slab.width * slab.depth, 0)).toBeCloseTo(2.16)
    expect(getIssues(items, defaultGeometry)).toEqual([])
  })

  it.each(['A', 'B', 'C'] as const)('mantiene el número de placas y tramos en %s al editar cantidades', design => {
    for (const count of [0, 3, 12, 17, PAVER_COUNT_MAX]) {
      const slabs = getLayout(design, defaultGeometry, count, 0.15).filter(item => item.kind === 'paver')
      expect(slabs).toHaveLength(count)
      expect(getPaverRuns(design, count).reduce((sum, length) => sum + length, 0)).toBe(count)
      expect(getIssues(getLayout(design, defaultGeometry, count, 0.15), defaultGeometry)).toEqual([])
    }
  })

  it('aplica la separación editada en el sentido de marcha', () => {
    const slabs = getLayout('A', defaultGeometry, 3, 0.25).filter(item => item.kind === 'paver')
    expect(slabs[0].x - slabs[1].x - 0.3).toBeCloseTo(0.25)
    expect(slabs[0].z).toBe(slabs[1].z)
    expect(slabs[0].rotation).toBe(Math.PI / 2)
    expect(getPaverRuns('A', 12)).toEqual([12])
    expect(getPaverRuns('B', 12)).toEqual([7, 5])
  })

  it('la alternativa B parte el rollo principal en dos cuadrados de 2,11 m', () => {
    const squares = getLayout('B', defaultGeometry, 12, 0.15)
      .filter(item => item.kind === 'turf' && item.id !== 'turf-secondary')
    expect(squares).toHaveLength(2)
    expect(squares.every(square => square.width === 2.11 && square.depth === 2.11)).toBe(true)
  })
})

describe('alertas de edición', () => {
  it('avisa si una pieza invade un registro, otra pieza o los límites', () => {
    const drain = getAccessZones(defaultGeometry).find(zone => zone.id === 'drain')!
    const slab: Item = { id: 'p', kind: 'paver', x: drain.x, z: drain.z, width: 0.6, depth: 0.3 }
    const warnings = getIssues([slab, { ...slab, id: 'q', z: slab.z + 0.12 }], defaultGeometry)
    expect(warnings.some(alert => alert.includes('registro de lavandería'))).toBe(true)
    expect(warnings.some(alert => alert.includes('solapa con'))).toBe(true)
    expect(warnings.some(alert => alert.includes('fuera de los límites'))).toBe(true)
  })

  it('detecta muebles que bloquean accesos aún cuando están dentro del patio', () => {
    const table: Item = { id: 'mesa', kind: 'table', x: defaultGeometry.doorX, z: 0.5, width: 0.9, depth: 0.6 }
    expect(getIssues([table], defaultGeometry)).toEqual(['mesa invade: acceso de la puerta corredera.'])
  })

  it('respeta la rotación al determinar los límites de una pieza', () => {
    const slab: Item = { id: 'p', kind: 'paver', x: 0.17, z: 1.5, width: 0.6, depth: 0.3, rotation: Math.PI / 2 }
    expect(getIssues([slab], defaultGeometry)).toEqual([])
    expect(getIssues([{ ...slab, rotation: 0 }], defaultGeometry)).toEqual(['p queda fuera de los límites.'])
  })

  it('detecta exceso de césped y permite apoyar sobre él la mesa', () => {
    const lawn: Item = { id: 'verde', kind: 'turf', x: 4, z: 3, width: 4, depth: 3 }
    const table: Item = { id: 'mesa', kind: 'table', x: 4, z: 3, width: 1, depth: 1 }
    expect(getIssues([lawn, table], defaultGeometry)).toEqual(['El césped supera los 10,339 m² disponibles.'])
  })
})
