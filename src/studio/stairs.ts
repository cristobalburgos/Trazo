import { z } from 'zod'

// Escaleras. La huella es la de siempre: ancho (X local, sentido de subida del primer tramo) ×
// fondo (Y del plano local). height es la altura total que salva la escalera.
export const stairTypes = { recta: 'Recta', L: 'En L', U: 'En U' } as const
export const stairSpec = z.object({
  type: z.enum(['recta', 'L', 'U']),
  // Hacia dónde gira el segundo tramo en las escaleras en L o en U.
  turn: z.enum(['izquierda', 'derecha']),
  // Ancho de paso de cada tramo (en la recta es el fondo de la pieza).
  flight: z.number().min(0.6).max(3),
  style: z.enum(['maciza', 'abierta']),
  rail: z.boolean(),
})
export type StairSpec = z.infer<typeof stairSpec>
export const stairDefaults: StairSpec = { type: 'recta', turn: 'izquierda', flight: 0.9, style: 'maciza', rail: true }
export const stairOf = (a: { stair?: StairSpec }) => ({ ...stairDefaults, ...a.stair })

// Rectángulo en coordenadas locales del plano (u a lo largo del ancho, v a lo largo del fondo) y
// altura de su cara superior.
export type Tread = { u0: number; u1: number; v0: number; v1: number; top: number; landing?: boolean }
export type Rail = [[number, number, number], [number, number, number]]
export type StairLayout = {
  treads: Tread[]
  risers: number
  rise: number
  going: number
  rails: Rail[]
  path: [number, number][]
}

// Número de contrahuellas para una altura de unos 17,5 cm cada una.
export const risersFor = (h: number) => Math.max(2, Math.min(60, Math.round(h / 0.175)))

export function stairLayout(a: { width: number; depth: number; height: number; stair?: StairSpec }): StairLayout {
  const s = stairOf(a),
    W = a.width,
    D = a.depth,
    n = risersFor(a.height),
    r = a.height / n
  const treads: Tread[] = [],
    rails: Rail[] = [],
    path: [number, number][] = []
  const side = s.turn === 'derecha' ? -1 : 1
  let going = Infinity
  // Tramo recto de k peldaños entre dos puntos del eje, con banda [v0, v1]; el primero sube a base + r.
  const flight = (k: number, base: number, from: number, to: number, v0: number, v1: number, alongV = false) => {
    const step = (to - from) / k
    going = Math.min(going, Math.abs(step))
    for (let i = 0; i < k; i++) {
      const p = from + i * step,
        q = p + step
      const top = base + (i + 1) * r
      treads.push(
        alongV
          ? { u0: v0, u1: v1, v0: Math.min(p, q), v1: Math.max(p, q), top }
          : { u0: Math.min(p, q), u1: Math.max(p, q), v0, v1, top },
      )
    }
    if (s.rail)
      for (const e of [v0 + 0.04, v1 - 0.04]) {
        const y0 = base + r + 0.9,
          y1 = base + k * r + 0.9
        rails.push(
          alongV
            ? [
                [e, y0, from],
                [e, y1, to],
              ]
            : [
                [from, y0, e],
                [to, y1, e],
              ],
        )
      }
  }
  if (s.type === 'recta') {
    flight(n, 0, -W / 2, W / 2, -D / 2, D / 2)
    path.push([-W / 2 + 0.1, 0], [W / 2 - 0.1, 0])
  } else if (s.type === 'L') {
    const f = Math.min(s.flight, D * 0.8, W * 0.8),
      L1 = W - f,
      L2 = D - f
    const n1 = Math.max(1, Math.min(n - 2, Math.round(((n - 1) * L1) / (L1 + L2)))),
      n2 = n - 1 - n1
    // Primer tramo junto al borde -v (o +v si gira a la derecha), meseta en la esquina y segundo tramo.
    const b0 = side > 0 ? -D / 2 : D / 2 - f,
      b1 = b0 + f
    flight(n1, 0, -W / 2, W / 2 - f, b0, b1)
    treads.push({ u0: W / 2 - f, u1: W / 2, v0: b0, v1: b1, top: (n1 + 1) * r, landing: true })
    const start = side > 0 ? -D / 2 + f : D / 2 - f,
      end = side > 0 ? D / 2 : -D / 2
    flight(n2, (n1 + 1) * r, start, end, W / 2 - f, W / 2, true)
    const mid = (b0 + b1) / 2
    path.push([-W / 2 + 0.1, mid], [W / 2 - f / 2, mid], [W / 2 - f / 2, end - side * 0.1])
  } else {
    const f = Math.min(s.flight, D / 2, W * 0.8),
      n1 = Math.max(1, Math.floor((n - 1) / 2)),
      n2 = n - 1 - n1
    const b0 = side > 0 ? -D / 2 : D / 2 - f,
      c0 = side > 0 ? D / 2 - f : -D / 2
    flight(n1, 0, -W / 2, W / 2 - f, b0, b0 + f)
    treads.push({ u0: W / 2 - f, u1: W / 2, v0: -D / 2, v1: D / 2, top: (n1 + 1) * r, landing: true })
    flight(n2, (n1 + 1) * r, W / 2 - f, -W / 2, c0, c0 + f)
    path.push(
      [-W / 2 + 0.1, b0 + f / 2],
      [W / 2 - f / 2, b0 + f / 2],
      [W / 2 - f / 2, c0 + f / 2],
      [-W / 2 + 0.1, c0 + f / 2],
    )
  }
  return { treads, risers: n, rise: r, going, rails, path }
}
