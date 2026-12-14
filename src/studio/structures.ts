import { parts, type Series } from './series'
export type Finish =
  | 'wood'
  | 'top'
  | 'fabric'
  | 'metal'
  | 'linen'
  | 'brass'
  | 'white'
  | 'dark'
  | 'glass'
  | 'light'
  | 'green'
  | 'lime'
  | 'mirror'
  | 'screen'
  | 'grey'
export type Shape = 'box' | 'rod' | 'revolve' | 'slab' | 'leaf' | 'blade' | 'ring'
export type Part = [Shape, Finish, ...number[]]
const pi = Math.PI,
  cos = Math.cos,
  sin = Math.sin
// Metric solids shared by the web viewer, plan and geometry audit. Local front +Z.
export function structure(f: Series, n: number) {
  const [a, b, c, d] = parts(n),
    { id, w: W, h: H, d: D, form } = f
  const out: Part[] = []
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    m: Finish = 'wood',
    r = 0.008,
    angle = 0,
    lean = 0,
  ) => out.push(['box', m, x, y, z, w, h, l, r, angle, lean])
  const rod = (
    x: number,
    y: number,
    z: number,
    u: number,
    v: number,
    t: number,
    r: number,
    m: Finish = 'metal',
    r2 = r,
  ) => out.push(['rod', m, x, y, z, u, v, t, r, r2])
  const lathe = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    p: number,
    m: Finish = 'wood',
    lobes = 0,
  ) => out.push(['revolve', m, x, y, z, w, h, l, p, lobes])
  const plate = (x: number, y: number, z: number, w: number, h: number, l: number, p: number, m: Finish = 'top') =>
    out.push(['slab', m, x, y, z, w, h, l, p])
  const ring = (x: number, y: number, z: number, r: number, t: number, m: Finish, vertical = 0) =>
    out.push(['ring', m, x, y, z, r, t, vertical])
  const sides = [-1, 1]
  const repeat = (k: number, fn: (x: number, i: number) => void) => {
    for (let i = 0; i < k; i++) fn((i + 0.5) / k - 0.5, i)
  }
  function feet(h: number, w: number, l: number, t: number) {
    const r = Math.min(0.033, w * 0.063, l * 0.063)
    if (t === 0 || t === 1)
      for (const i of sides)
        for (const j of sides) {
          rod(
            i * w * (t ? 0.41 : 0.33),
            0,
            j * l * (t ? 0.4 : 0.33),
            i * w * 0.32,
            h,
            j * l * 0.31,
            r * 0.69,
            t ? 'wood' : 'metal',
            r * 1.25,
          )
          if (t && j === 1) rod(i * w * 0.365, h * 0.5, l * 0.35, i * w * 0.365, h * 0.5, -l * 0.35, r * 0.52)
        }
    if (t === 2) lathe(0, 0, 0, w * 0.68, h, l * 0.72, 2)
    if (t === 3) for (const i of sides) box(i * w * 0.31, h / 2, 0, r * 2, h, l * 0.62, 'wood', r / 3, i * 0.25)
    if (t === 4) for (const i of sides) lathe(i * w * 0.24, 0, 0, w * 0.28, h, l * 0.51, 1, 'wood', 18)
    if (t === 5)
      for (const i of sides) {
        for (const j of sides) rod(i * w * 0.3, 0, j * l * 0.32, i * w * 0.3, h, j * l * 0.32, r * 0.7)
        rod(i * w * 0.3, r * 0.7, -l * 0.32, i * w * 0.3, r * 0.7, l * 0.32, r * 0.7)
      }
    if (t === 6) for (const i of sides) box(0, h / 2, 0, Math.min(w, l) * 0.76, h, r * 1.9, 'wood', 0.012, i * 0.76)
    if (t === 7) {
      lathe(0, 0, 0, w * 0.6, h * 0.12, l * 0.6, 0, 'metal')
      lathe(0, h * 0.1, 0, w * 0.33, h * 0.9, l * 0.33, 5, 'wood')
    }
  }
  if (form === 'seat' || form === 'sleep') {
    const sleep = form === 'sleep',
      stool = id === 'sal',
      beach = id === 'patio' || id === 'terra',
      multi = W > 1.4 && !sleep
    const sy = H * (sleep ? 0.43 : stool ? 0.72 : beach ? 0.48 : 0.515),
      cushion = sy * (sleep ? 0.46 : stool ? 0.16 : 0.33),
      low = sy - cushion,
      base = low * (stool ? 0.87 : sleep ? 0.47 : 0.68)
    const m = beach ? 'wood' : 'fabric'
    feet(base, W, D, b)
    box(0, (base + low) / 2, 0, W * 0.96, low - base + 0.002, D * 0.91, m, 0.033)
    if (stool) {
      ring(0, base * 0.46, 0, 0.19, 0.014, 'metal')
      rod(-0.19, base * 0.46, 0, 0.19, base * 0.46, 0, 0.012)
      rod(0, base * 0.46, 0, 0, base, 0, 0.013)
    }
    const back = H - sy,
      bz = -D * 0.404
    const segments = [1, 2, 3, 5, 1, 2, 8, 3][a]
    const backW = W * (a === 4 ? 0.82 : 1)
    repeat(segments, (u, i) => {
      const rise =
        back * (a === 5 ? 0.75 + i * 0.25 : a === 7 && i !== 1 ? 0.67 : a === 3 || a === 6 ? 1 - u * u * 1.35 : 1)
      const arc = a === 3 || a === 7
      box(
        u * backW,
        sy + rise * 0.5 - cushion * 0.5,
        bz + (arc ? u * u * D * 0.53 : 0),
        (backW / segments) * 0.996,
        rise + cushion,
        D * (sleep ? 0.087 : 0.19),
        m,
        (a === 4 ? 0.24 : 0.09) * Math.min(W, 1),
        arc ? u * 0.84 : 0,
        -0.065,
      )
    })
    if (a === 4) for (const i of sides) lathe(i * W * 0.445, low, bz + D * 0.08, W * 0.11, H - low, D * 0.29, 0, m)
    if (sleep) {
      box(0, sy - cushion / 2, D * 0.04, W * 0.97, cushion, D * 0.9, 'linen', 0.07)
      box(0, sy + 0.028, D * 0.155, W, 0.098, D * 0.7, 'fabric', 0.064)
      repeat(1 + c, (u) =>
        box(u * W * 0.88, sy + 0.09, -D * 0.25, (W * 0.86) / (c + 1), 0.19, D * 0.22, 'linen', 0.095, 0, -0.27),
      )
      if (d === 0) box(0, sy + 0.1, D * 0.34, W, 0.052, D * 0.19, 'linen', 0.025)
      if (d === 1)
        for (const i of sides) box(i * W * 0.32, sy + 0.12, D * 0.12, W * 0.19, 0.092, D * 0.69, 'linen', 0.045)
      if (d === 2) repeat(6, (u) => box(W * u, sy + 0.088, D * 0.29, W / 6 - 0.004, 0.055, D * 0.39, 'linen', 0.028))
      if (d === 3) box(0, sy + 0.095, D * 0.19, W, 0.07, D * 0.12, 'linen', 0.038)
      if (id === 'junior') for (const i of sides) box(i * W * 0.48, sy, 0, 0.049, 0.22, D * 0.74, 'wood')
    } else {
      const armW = W * (multi ? 0.067 : 0.114)
      const sw = W - (c === 0 ? 0 : 2 * armW)
      const seats = (multi ? 2 : 1) + (d === 1 ? 1 : d === 2 ? 2 : 0)
      repeat(seats, (u, i) => {
        const extended = d === 3 && i === seats - 1
        const depth = D * (extended ? 1.02 : 0.805)
        box(u * sw, sy - cushion * 0.5, -0.31 * D + depth / 2, (sw / seats) * 0.988, cushion, depth, 'fabric', 0.095)
        if (extended) box(u * sw, low / 2, 0.52 * D, (sw / seats) * 0.97, low, 0.325 * D, m, 0.05)
      })
      for (const i of sides) {
        const x = (W - armW) * 0.5 * i
        if (c === 1) box(x, sy, 0, armW, cushion * 2.43, 0.85 * D, m, 0.095)
        if (c === 2) {
          box(x, sy + back * 0.47, 0, armW, 0.058, 0.8 * D, 'wood', 0.025)
          for (const j of sides) rod(x, low, j * D * 0.34, x, sy + back * 0.47, j * D * 0.34, armW * 0.21, 'wood')
        }
        if (c === 3) lathe(x, low, D * 0.01, armW * 1.1, cushion + back * 0.68, D * 0.77, 4, m)
        if (multi && (!beach || id === 'terra'))
          box(i * sw * 0.315, sy + 0.157, -D * 0.172, 0.33, 0.346, 0.145, 'linen', 0.07, i * 0.22, -0.25)
      }
      if (id === 'club')
        repeat(7, (u) => lathe(u * W * 0.91, sy + back * 0.45, bz + 0.092, 0.039, 0.032, 0.039, 3, 'brass'))
      if (beach) repeat(10, (u) => box(W * u, low * 0.87, D * 0.464, W * 0.075, low * 0.24, 0.025, 'wood'))
      if (id === 'seda') box(0, low, 0, W, 0.049, D, 'wood')
      if (id === 'foro') box(0, base + 0.02, 0, W, 0.05, D, 'wood')
      if (id === 'espera') box(0, sy + 0.11, -D * 0.13, W * 0.58, 0.22, 0.16, 'linen', 0.08)
      if (id === 'uno') box(0, low, 0.01, W, 0.022, D, 'wood')
    }
  }
  if (form === 'table') {
    const t = H * 0.095,
      y = H - t
    feet(y, W, D, b)
    plate(0, y, 0, W, t, D, a)
    if (c === 0) plate(0, y - 0.05 * H, 0, 0.75 * W, 0.05 * H, 0.75 * D, a, 'wood')
    if (c === 1) for (const j of sides) box(0, y - H * 0.066, j * D * 0.27, 0.62 * W, 0.134 * H, 0.038)
    if (c === 2) lathe(0, y - 0.105 * H, 0, W * 0.66, H * 0.105, D * 0.66, 7, 'wood', 26)
    if (c === 3) repeat(5, (u) => box(W * u * 0.64, y - H * 0.065, 0, W * 0.096, H * 0.13, D * 0.52, 'wood', 0.016))
    if (d === 0) plate(0, 0, 0, W * 0.89, H * 0.055, D * 0.89, a, 'metal')
    if (d === 1) for (const i of sides) box(i * W * 0.235, H * 0.027, 0, W * 0.44, H * 0.054, D * 0.85, 'wood')
    if (d === 2)
      for (const j of sides)
        rod(-W * 0.35, y - 0.01, D * 0.21 * j, W * 0.35, y - 0.01, D * 0.21 * j, H * 0.046, 'brass')
    if (d === 3) for (const j of sides) box(0, H * 0.03, j * D * 0.215, 0.83 * W, H * 0.06, D * 0.43, 'wood', 0.018)
    if (id === 'tulipa') lathe(0, y - 0.17, 0, 0.2, 0.17, 0.2, 2, 'brass')
    if (id === 'pluma') box(0, H + 0.037, -D * 0.31, 0.7 * W, 0.074, 0.19, 'wood', 0.02)
    if (id === 'dobla') for (const i of sides) box(i * W * 0.32, H + 0.018, 0, 0.021, 0.045, D * 0.6, 'metal')
    if (id === 'reunion') box(0, H, 0, 0.45 * W, 0.012, 0.11, 'dark')
    if (id === 'puna') repeat(9, (u) => box(W * 0.59 * u, H, 0, 0.028, 0.017, D * 0.5, 'wood'))
    if (id === 'mini') box(0, H + 0.013, 0, 0.32, 0.03, 0.17, 'wood')
    if (id === 'arco') for (const i of sides) lathe(i * W * 0.31, 0, 0, 0.079, y, 0.08, 1, 'metal')
    if (id === 'luz') {
      rod(0, H, -D * 0.32, 0, H + 0.41, -D * 0.32, 0.019)
      rod(0, H + 0.37, -D * 0.34, 0, H + 0.37, -D * 0.3, 0.294, 'mirror')
      ring(0, H + 0.37, -D * 0.3, 0.294, 0.013, 'metal', 1)
    }
    if (id === 'rio') plate(0, y - 0.027, 0, W * 0.92, 0.028, D * 0.92, a, 'metal')
  }
  if (form === 'storage' || form === 'station') {
    const sink = ['delta', 'agua', 'fuente'].includes(id),
      mirror = id === 'espejo',
      screen = ['cine', 'duo', 'pixel', 'vinilo', 'son'].includes(id)
    const y = sink ? H * 0.75 : screen ? H * (id === 'cine' ? 0.24 : id === 'vinilo' ? 0.81 : 0.53) : H
    const bottom = f.y ? 0 : y * (id === 'bahia' ? 0.078 : 0.12)
    const gap = 0.007,
      cap = 0.032,
      ht = y - bottom - cap
    const center =
      W *
      (form === 'station'
        ? id === 'cine'
          ? 0.62
          : id === 'duo'
            ? 0.69
            : 0.46
        : mirror
          ? 0.49
          : id === 'folio'
            ? 0.3
            : 0.36)
    const side = (W - center) * 0.5
    const full = id === 'bahia' || id === 'savia' || id === 'agua'
    const depth = D * (id === 'bahia' ? 0.68 : 0.97),
      z0 = (depth - D) / 2
    function bay(x: number, w: number, h: number, style: number, by: number) {
      const edge = Math.min(0.022, w * 0.07)
      const q = depth * 0.87,
        z = z0 - depth * 0.065
      const face = z + q / 2
      if (style === 0 || style === 1 || style === 4 || style === 6) {
        box(x, by + h / 2, z, w, h, q, 'wood', 0.009)
        const cols = style === 1 ? 2 : 1,
          rows = style === 4 ? 3 : style === 6 ? 2 : 1
        repeat(cols, (u) =>
          repeat(rows, (v) => {
            const lift = by + (v + 0.5) * h,
              ww = w / cols
            box(x + u * w, lift, face + 0.012, ww - gap, h / rows - gap, 0.024, 'wood', 0.005)
            if (style === 1 || style === 0)
              box(
                x + u * w + ww * (u > 0 ? -0.35 : 0.35),
                lift,
                face + 0.036,
                0.013,
                Math.min(0.32, h * 0.37),
                0.028,
                'metal',
              )
            else box(x, lift + (h / rows) * 0.33, face + 0.035, ww * 0.42, 0.019, 0.023, 'metal')
          }),
        )
      } else {
        const rows = style === 2 ? 2 : style === 3 ? 3 : style === 5 ? 1 : 4
        box(x, by + h * 0.5, z - q / 2, w, h, 0.019, 'wood')
        for (const i of sides) box(x + (i * (w - edge)) / 2, by + h / 2, z, edge, h, q)
        for (let i = 0; i <= rows; i++) box(x, by + edge * 0.5 + ((h - edge) * i) / rows, z, w, edge, q)
        if (style === 5)
          repeat(5, (u) => box(x + w * u * 0.86, by + h * 0.51, face + 0.008, edge, h * 0.96, 0.042, 'wood', 0.006))
        if (style === 7) box(x, by + h * 0.5, z, edge, h, q, 'wood')
      }
    }
    for (const i of sides) {
      const x = (side + center) * 0.5 * i
      bay(x, side - 0.003, ht, i < 0 ? a : b, bottom)
      if (bottom > 0) {
        if (d === 0) box(x, bottom / 2, z0, side * 0.78, bottom, depth * 0.72, 'dark')
        if (d === 1)
          for (const j of sides)
            for (const k of sides)
              rod(
                x + side * 0.35 * j,
                0,
                z0 + depth * 0.33 * k,
                x + side * 0.27 * j,
                bottom,
                z0 + depth * 0.3 * k,
                0.018,
                'metal',
                0.031,
              )
        if (d === 2) box(x, bottom / 2, z0, side * 0.24, bottom, depth * 0.84, 'wood', 0.017, i * 0.28)
        if (d === 3) lathe(x, 0, z0, side * 0.64, bottom, depth * 0.68, 1, 'wood', 15)
      } else
        for (let k = 0; k <= d; k++)
          box(x + (k - d / 2) * side * 0.21, y + 0.056, z0, side * 0.18, 0.114, depth * 0.9, 'wood', 0.025)
    }
    box(0, y - cap / 2, 0, W, cap, D, full || sink || id === 'nido' ? 'top' : 'wood', id === 'bahia' ? 0.027 : 0.009)
    if (form === 'storage') {
      if (mirror) {
        box(0, y * 0.49, z0, center, ht, depth * 0.93, 'mirror')
        for (let i = 0; i <= c; i++)
          box((i - c / 2) * center * 0.26, y * 0.48, z0 + depth * 0.47, 0.015, ht, 0.012, 'light')
      } else bay(0, center - 0.004, ht, [2, 4, 1, 7][c], bottom)
      if (id === 'bahia') for (const i of sides) box(i * (W / 2 - 0.023), y * 0.5, 0, 0.046, y, D, 'top')
      if (id === 'savia') box(0, y + 0.049, -D * 0.476, W, 0.098, 0.029, 'top')
      if (id === 'nido') box(0, bottom / 2, 0, center, bottom, depth * 0.9, 'wood')
      if (id === 'artdeco')
        repeat(9, (u) =>
          rod(u * center * 0.93, bottom, depth * 0.47, u * center * 0.93, y - cap, depth * 0.47, 0.009, 'brass'),
        )
      if (id === 'miga') box(0, y + 0.037, 0, W * 0.96, 0.074, D * 0.92, 'wood')
      if (id === 'lino') for (const i of sides) box(i * W * 0.25, y + 0.037, 0, W * 0.49, 0.074, D * 0.92, 'metal')
      if (id === 'rioja') for (const j of sides) box(j * W * 0.46, H + 0.008, 0, 0.044, 0.026, D * 0.95, 'top')
      if (id === 'modulo') box(0, H + 0.017, 0, W * 0.6, 0.034, D * 0.7, 'wood')
      if (id === 'ropa') box(0, y + 0.11, 0, W * 0.73, 0.22, D * 0.87, 'wood', 0.021)
      if (id === 'trigo') box(0, -0.013, 0.09, W * 0.93, 0.025, 0.064, 'light')
      if (id === 'folio') for (const i of sides) box(i * W * 0.495, y * 0.5, 0, 0.018, y, D, 'metal')
      if (sink)
        repeat(id === 'fuente' ? 2 : 1, (u) => {
          const x = u * W
          if (id === 'agua') box(x, y + 0.068, D * 0.06, 0.74, 0.136, 0.44, 'white', 0.049)
          lathe(x, y, D * 0.06, id === 'agua' ? 0.74 : 0.53, 0.14, 0.38, 6, 'white')
          rod(x, y, -D * 0.35, x, H, -D * 0.35, 0.018)
          rod(x, H, -D * 0.35, x, H, -D * 0.05, 0.018)
          rod(x, H, -D * 0.05, x, H - 0.035, -D * 0.05, 0.018)
        })
    } else if (screen) {
      if (id !== 'pixel' && id !== 'duo') bay(0, center - gap, ht, [6, 1, 3, 0][c], bottom)
      else repeat(c + 1, (u) => box(u * center, y - 0.05, 0, center / (c + 1) - gap, 0.09, D * 0.9, 'wood'))
      if (id === 'son' || id === 'cine')
        for (const i of sides) {
          const x = i * (center + side) * 0.5
          box(x, y + (H - y) * 0.45, 0, side * 0.58, (H - y) * 0.9, D * 0.66, 'dark')
          for (const j of sides) {
            rod(
              x,
              y + (H - y) * (0.45 + 0.19 * j),
              D * 0.33,
              x,
              y + (H - y) * (0.45 + 0.19 * j),
              D * 0.36,
              Math.min(side * 0.205, H * 0.071),
              'grey',
            )
            rod(
              x,
              y + (H - y) * (0.45 + 0.19 * j),
              D * 0.36,
              x,
              y + (H - y) * (0.45 + 0.19 * j),
              D * 0.39,
              Math.min(side * 0.085, H * 0.028),
              'dark',
            )
          }
        }
      if (id === 'vinilo' || id === 'son') {
        box(0, y + 0.045, 0, center, 0.09, D * 0.91, 'dark')
        if (id === 'vinilo') {
          lathe(-0.06, y + 0.09, 0, 0.37, 0.028, 0.37, 0, 'screen')
          lathe(-0.06, y + 0.117, 0, 0.12, 0.009, 0.12, 0, 'brass')
          rod(0.24, y + 0.135, -0.12, 0.089, y + 0.135, 0.12, 0.009)
        } else
          repeat(5, (u) => rod(center * 0.85 * u, y + 0.045, D * 0.45, center * 0.85 * u, y + 0.045, D * 0.49, 0.024))
      } else
        repeat(id === 'duo' ? 2 : 1, (u) => {
          const x = u * center,
            w = center * (id === 'duo' ? 0.48 : 0.97),
            h = w * 0.58
          box(x, y + 0.015, 0, w * 0.48, 0.026, D * 0.38, 'metal')
          box(x, y + (H - y) * 0.22, -D * 0.06, 0.06, (H - y) * 0.44, 0.045, 'metal')
          box(x, H - h * 0.5, -D * 0.065, w, h, 0.063, 'dark', 0.022)
          box(x, H - h * 0.5, -D * 0.065 + 0.033, w - 0.032, h - 0.032, 0.007, 'screen')
          if (id !== 'cine') box(x, y + 0.025, D * 0.31, 0.44, 0.038, 0.15, 'dark')
        })
    } else {
      const wash = id === 'girodos' || id === 'torre',
        oven = id === 'horno' || id === 'vapor' || id === 'cafe'
      const band = ht * [0.07, 0.16, 0.23, 0.31][c],
        h = ht - band
      bay(0, center - gap, band, [0, 6, 2, 1][c], bottom + (oven ? 0 : h))
      const low = bottom + (oven ? band : 0)
      repeat(id === 'torre' || id === 'horno' ? 2 : 1, (u) => {
        const h1 = h / (id === 'torre' || id === 'horno' ? 2 : 1),
          v = low + h * 0.5 + u * h
        box(0, v, z0, center - 0.009, h1 - 0.008, depth * 0.94, 'grey', 0.022)
        const z = z0 + depth * 0.47
        if (wash) {
          const r = Math.min(center * 0.37, h1 * 0.34)
          rod(0, v - 0.03, z, 0, v - 0.03, z + 0.042, r, 'metal')
          rod(0, v - 0.03, z + 0.042, 0, v - 0.03, z + 0.058, r * 0.81, 'screen')
        } else if (id === 'frio') {
          for (const j of sides) {
            box(j * center * 0.25, v, z, center * 0.49, h1 - 0.012, 0.077, 'grey', 0.019)
            box(j * 0.052, v, z + 0.062, 0.025, h1 * 0.39, 0.047, 'metal')
          }
        } else if (id === 'cafe') {
          box(0, v, z + 0.01, center * 0.75, h1 * 0.66, 0.027, 'dark')
          box(0, v + h1 * 0.17, z + 0.1, 0.25, 0.12, 0.2, 'metal')
          box(0, v - 0.22, z + 0.09, 0.4, 0.051, 0.19, 'dark')
          lathe(0, v - 0.19, z + 0.09, 0.145, 0.12, 0.145, 6, 'white')
        } else {
          box(0, v - h1 * 0.044, z, center * 0.92, h1 * 0.74, 0.056, 'screen', 0.016)
          if (id === 'cava')
            repeat(5, (u) => box(0, v - h1 * 0.04 + h1 * u * 0.72, z + 0.03, center * 0.84, 0.022, 0.02, 'wood'))
          box(0, v + h1 * 0.22, z + 0.055, center * 0.8, 0.029, 0.051, 'metal')
        }
        box(0, v + h1 * 0.404, z + 0.009, center * 0.46, 0.058, 0.025, 'dark')
        box(0, v + h1 * 0.404, z + 0.023, 0.075, 0.019, 0.005, 'light')
      })
    }
  }
  if (form === 'pot' || form === 'plant') {
    const planting = form === 'plant',
      large = id === 'ficus' || id === 'palma'
    const h = H * (planting ? (large ? 0.235 : id === 'agave' ? 0.43 : 0.36) : 1)
    const w = W * (planting ? (large ? 0.41 : 0.56) : 1),
      l = (w * D) / W
    const base = h * [0.065, 0.17, 0.25, 0.32][d]
    if (d === 0) lathe(0, 0, 0, w * 0.6, base, l * 0.6, 0, 'metal')
    else if (d === 1) lathe(0, 0, 0, w * 0.67, base, l * 0.67, 2, 'wood')
    else if (d === 2) for (const j of sides) box(0, base / 2, 0, w * 0.67, base, l * 0.14, 'wood', 0.012, j * 0.76)
    else {
      for (const i of sides)
        for (const j of sides) rod(i * w * 0.3, 0, j * l * 0.3, i * w * 0.18, base, j * l * 0.18, w * 0.036)
      lathe(0, base * 0.89, 0, w * 0.71, base * 0.11, l * 0.71, 0, 'metal')
    }
    const body = planting ? h - base : (h - base) * 0.72
    lathe(0, base, 0, w, body, l, a, 'wood', [0, 6, 12, 3][c])
    if (planting) {
      lathe(0, h - 0.035 * h, 0, w * 0.53, 0.03 * h, l * 0.53, 0, 'dark')
      const stems = 3 + b
      repeat(stems, (_, k) => {
        const ang = k * 2.39996
        const r = (0.085 + (k % 3) * 0.069) * W
        const ty = (H - h) * (0.31 + (0.49 * (k + 1)) / stems) + h
        const x = r * cos(ang),
          z = r * sin(ang)
        if (large || id === 'juncos') rod(0, h * 0.9, 0, x, ty, z, W * (large ? 0.012 : 0.007), 'green', W * 0.005)
        const count = large ? 6 : 3
        repeat(count, (_, j) => {
          const theta = ang + j * 2.4
          const isPalm = id === 'palma'
          const start = large || id === 'juncos' ? ty - (H - h) * 0.04 * j : h
          const len = (id === 'ficus' ? 0.177 : isPalm ? 0.31 : large ? 0.23 : 0.29) * W
          const breadth = (id === 'ave' ? 0.086 : isPalm ? 0.024 : id === 'cinta' ? 0.022 : 0.063) * W
          const up = (H - h) * (large ? 0.19 : id === 'agave' ? 0.65 : 0.71) * (1 - (0.65 * j) / count)
          out.push([
            'leaf',
            (k + j) % 3 ? 'green' : 'lime',
            large || id === 'juncos' ? x : 0,
            start,
            large || id === 'juncos' ? z : 0,
            theta,
            len,
            breadth,
            up,
            c,
            id === 'cinta' || isPalm ? 0.75 : 0.28,
          ])
        })
      })
    } else {
      lathe(0, base + body, 0, w * 0.79, h - base - body, 0.79 * l, b, 'wood', [0, 6, 12, 3][c])
      if (id === 'luna') for (const j of sides) box(j * w * 0.485, h * 0.8, 0, 0.1, 0.031, 0.085, 'metal', 0.014)
      if (id === 'urna') for (const s of sides) ring(s * w * 0.42, h * 0.69, 0, w * 0.15, 0.017, 'brass', 1)
      if (id === 'poza') lathe(0, h * 0.87, 0, w * 0.64, h * 0.1, l * 0.64, 0, 'white')
      if (id === 'bote') repeat(3, (u) => rod(0, h * 0.84, 0, u * 0.15, h * 1.37, u * 0.08, 0.006, 'brass'))
      if (id === 'roca') plate(0, 0, 0, W, 0.04, D, 0, 'metal')
    }
  }
  if (form === 'lamp') {
    const hanging = f.type === 'pendant',
      k = id === 'orbita' ? 3 : 1
    repeat(k, (u, i) => {
      const x = u * W,
        r = Math.min(W / k, D),
        h = H * (k === 3 ? 1 - 0.15 * i : 1),
        shade = h * (id === 'lira' ? 0.26 : id === 'sol' ? 0.32 : hanging ? 0.35 : 0.5)
      const y = hanging ? H - h : H - shade
      if (hanging) {
        lathe(x, H - 0.045, 0, r * 0.43, 0.045, r * 0.43, 0, 'metal')
        rod(x, y + shade * 0.8, 0, x, H, 0, 0.006, 'dark')
        lathe(x, y + shade * 0.82, 0, r * 0.47, h * 0.33, r * 0.47, b, 'metal')
      } else {
        lathe(x, 0, 0, r * 0.7, H * 0.045, r * 0.7, 0, 'metal')
        rod(x, 0.02, 0, x, y + 0.02, 0, r * 0.032)
        lathe(
          x,
          H * 0.045,
          0,
          r * (id === 'lira' ? 0.26 : 0.62),
          y - H * 0.045,
          r * (id === 'lira' ? 0.26 : 0.62),
          b,
          'wood',
        )
      }
      lathe(x, y, 0, r, shade, r, a, 'linen', [0, 8, 4, 24][c])
      if (d === 0) lathe(x, y - 0.064 * shade, 0, r * 0.46, shade * 0.12, r * 0.46, 3, 'light')
      if (d === 1)
        for (const j of sides)
          lathe(x + j * r * 0.215, y - 0.11 * shade, 0, r * 0.27, shade * 0.24, r * 0.27, 3, 'light')
      if (d === 2) {
        rod(x - r * 0.51, y + 0.14 * shade, 0, x + r * 0.51, y + 0.14 * shade, 0, r * 0.013, 'brass')
        ring(x, y + 0.14 * shade, 0, r * 0.51, r * 0.024, 'brass')
        lathe(x, y - 0.06 * shade, 0, r * 0.28, shade * 0.29, r * 0.28, 3, 'light')
      }
      if (d === 3) {
        rod(x - r * 0.54, y, 0, x + r * 0.54, y, 0, r * 0.018)
        for (const j of sides) rod(x + j * r * 0.54, y, 0, x + j * r * 0.54, y + shade, 0, r * 0.018)
        rod(x - r * 0.54, y + shade, 0, x + r * 0.54, y + shade, 0, r * 0.018)
      }
      if (id === 'paris')
        repeat(12, (u) =>
          rod(
            x + cos(u * pi * 2) * r * 0.41,
            y,
            sin(u * pi * 2) * r * 0.41,
            x + cos(u * pi * 2) * r * 0.41,
            y - 0.056,
            sin(u * pi * 2) * r * 0.41,
            0.004,
            'brass',
          ),
        )
      if (id === 'faro') box(0, H * 0.54, -D / 2, W * 0.48, H * 0.8, 0.037, 'metal')
      if (id === 'halo') ring(0, H, 0, r * 0.245, 0.009, 'metal', 1)
    })
  }
  if (form === 'fan') {
    const ceiling = f.type === 'pendant',
      y = ceiling ? H * 0.45 : H - W * 0.5
    const r = W * 0.5
    if (ceiling) {
      rod(0, y, 0, 0, H, 0, 0.018)
      lathe(0, y, 0, W * 0.19, H * 0.55, W * 0.19, d, 'metal')
      lathe(0, 0, 0, W * 0.235, y, W * 0.235, [0, 6, 3, 5][c], 'white')
      if (id === 'boreal') {
        ring(0, y, 0, r, 0.024, 'metal')
        for (const j of sides) rod(-r * 0.69, y + 0.024, -r * 0.69 * j, r * 0.69, y + 0.024, r * 0.69 * j, 0.012)
      }
    } else {
      const base = id === 'muro'
      if (base) {
        box(0, y, -D * 0.43, 0.17, 0.31, 0.04, 'metal')
        rod(0, y, -D * 0.43, 0, y, 0, 0.032)
      } else {
        lathe(0, 0, 0, W * 0.75, 0.05, D * 0.91, 0, 'metal')
        rod(0, 0.025, 0, 0, y, 0, 0.026)
      }
      lathe(0, base ? y - W * 0.32 : 0.036, 0, W * 0.29, base ? W * 0.32 : y * 0.61, W * 0.29, d, 'wood')
      for (const j of sides) ring(0, y, j * 0.035, r, 0.008, 'metal', 1)
      repeat(18, (u) => rod(0, y, 0.035, r * cos(u * pi * 2), y + r * sin(u * pi * 2), 0.035, 0.0028))
      rod(0, y, -0.04, 0, y, 0.05, W * [0.091, 0.121, 0.15, 0.18][c], 'metal')
      if (c > 0) ring(0, y, 0.054, W * 0.087, 0.008, 'brass', 1)
      if (c > 1) ring(0, y, 0.056, W * 0.051, 0.005, 'dark', 1)
      if (c > 2) ring(0, y, 0.06, W * 0.13, 0.004, 'dark', 1)
    }
    repeat(3 + a, (u) => out.push(['blade', 'wood', 0, y, 0, r * 0.955, u * pi * 2, b, ceiling ? 1 : 0]))
  }
  return out
}
