import { describe, expect, it } from 'vitest'
import {
  budgetLines, calculateBudget, calculatePavers, calculateTakeoff, createBudget,
  meshBudgetName, parseBudgetState, paverBudgetName,
} from './budget-data'

describe('presupuesto', () => {
  it('vincula los datos del CSV y separa la inversión prevista del pago confirmado', () => {
    const budget = createBudget()
    expect(calculateBudget(budget)).toMatchObject({
      projected: 141.83, paid: 5.39, remaining: 58.17, unpriced: 4, optional: 3,
    })
    expect(budgetLines(budget).find(line => line.name === paverBudgetName)).toMatchObject({
      quantity: 12, unitPrice: null, subtotalCents: null,
    })
  })

  it('actualiza el presupuesto según la cantidad del plano y conserva la cotización vacía', () => {
    const budget = createBudget()
    expect(calculateBudget(budget, 14).projected).toBe(141.83)
    budget.items[paverBudgetName].unitPrice = 2.5
    expect(calculateBudget(budget, 14)).toMatchObject({ projected: 176.83, remaining: 23.17 })
    budget.items[paverBudgetName].status = 'comprado'
    expect(calculateBudget(budget, 14).paid).toBe(40.39)
  })

  it('preserva la distinción entre un precio cero y un precio sin cotizar', () => {
    const budget = createBudget()
    budget.items[meshBudgetName] = { quantity: 20, unitPrice: 0, status: 'seleccionado' }
    expect(budgetLines(budget).find(line => line.name === meshBudgetName)?.subtotalCents).toBe(0)
    expect(calculateBudget(budget).unpriced).toBe(3)
  })

  it('restaura ediciones válidas y conserva valores base de los campos ausentes o inválidos', () => {
    const saved = parseBudgetState({
      target: 220,
      items: {
        [paverBudgetName]: { unitPrice: 2.5 },
        [meshBudgetName]: { quantity: -30, status: 'desconocido' },
      },
      takeoff: { meshOverlap: 5, gravelArea: '22' },
    })
    expect(saved.target).toBe(220)
    expect(saved.items[paverBudgetName]).toEqual({ quantity: 12, unitPrice: 2.5, status: 'pendiente' })
    expect(saved.items[meshBudgetName]).toEqual({ quantity: null, unitPrice: null, status: 'pendiente' })
    expect(saved.takeoff).toMatchObject({ meshOverlap: 5, gravelArea: null })
  })
})

describe('cantidades de obra', () => {
  it('calcula las doce losetas y excluye el hueco final de cada tramo', () => {
    const result = calculatePavers(12, 0.15, [8, 4])
    expect(result.area).toBeCloseTo(2.16)
    expect(result.weight).toBeCloseTo(367.2)
    expect(result.linearLength).toBeCloseTo(5.25)
    expect(result.runLengths?.[0]).toBeCloseTo(3.45)
    expect(result.runLengths?.[1]).toBeCloseTo(1.65)
    expect(calculatePavers(0, 0.15).linearLength).toBe(0)
  })

  it('calcula malla con solapes y volumen y masa de grava con mediciones completas', () => {
    const takeoff = createBudget().takeoff
    expect(calculateTakeoff(takeoff)).toEqual({ mesh: null, gravelVolume: null, gravelWeight: null })
    const result = calculateTakeoff({
      ...takeoff, meshArea: 25, meshOverlap: 12, gravelArea: 20, gravelDepthCm: 4, gravelDensity: 1600,
    })
    expect(result.mesh).toBeCloseTo(28)
    expect(result.gravelVolume).toBeCloseTo(0.8)
    expect(result.gravelWeight).toBeCloseTo(1280)
  })
})
