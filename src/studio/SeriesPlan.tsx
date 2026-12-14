import type { Piece } from './model'
import { structure } from './structures'
import type { Series } from './series'
import { counters, fabrics, fronts, metals } from './fixtures'
import { outline } from './collectionMesh'
export function SeriesPlan({ o, f, n, stroke }: { o: Piece; f: Series; n: number; stroke: string }) {
  const s = o.furniture!
  const tones = {
    wood: fronts[s.front].color,
    top: counters[s.top].color,
    metal: metals[s.metal].color,
    fabric: fabrics[s.fabric ?? 'boucle-crema'].color,
    linen: '#efe9dc',
    white: '#fff',
    green: '#3d622f',
    lime: '#78923e',
    grey: '#b7bbc0',
    mirror: '#adcbda',
    screen: '#243144',
    light: '#fff7cb',
    brass: '#bd9462',
    glass: '#bccad1',
    dark: '#41454b',
  }
  const parts = structure(f, n)
  const level = ([shape, , , y, , , h]: (typeof parts)[number]) =>
    shape === 'rod' ? Math.max(y, h) : shape === 'box' ? y + h / 2 : shape === 'revolve' || shape === 'slab' ? y + h : y
  return (
    <svg
      width={o.width}
      height={o.depth}
      x={-o.width / 2}
      y={-o.depth / 2}
      viewBox={[-f.w / 2, -f.d / 2, f.w, f.d].join(' ')}
      preserveAspectRatio="none"
    >
      <rect x={-f.w / 2} y={-f.d / 2} width={f.w} height={f.d} fill="transparent" />
      <g transform="scale(1,-1)" stroke={stroke} strokeWidth={Math.min(f.w, f.d) * 0.011}>
        {parts
          .sort((a, b) => level(a) - level(b))
          .map(([shape, m, x, y, z, w, h, d, a, b], i) => {
            const fill = tones[m]
            if (shape === 'box')
              return (
                <rect
                  key={i}
                  x={x - w / 2}
                  y={z - d / 2}
                  width={w}
                  height={d}
                  rx={a}
                  transform={'rotate(' + (-b * 180) / Math.PI + ' ' + x + ' ' + z + ')'}
                  fill={fill}
                />
              )
            if (shape === 'revolve') return <ellipse key={i} cx={x} cy={z} rx={w / 2} ry={d / 2} fill={fill} />
            if (shape === 'slab')
              return (
                <polygon
                  key={i}
                  points={outline(a)
                    .map((p) => [x + (p.x * w) / 2, z - (p.y * d) / 2])
                    .join(' ')}
                  fill={fill}
                />
              )
            if (shape === 'rod')
              return (
                <line key={i} x1={x} x2={w} y1={z} y2={d} stroke={fill} strokeWidth={a * 2} strokeLinecap="round" />
              )
            if (shape === 'ring' && !d) return <circle key={i} cx={x} cy={z} r={w} fill="none" strokeWidth={2 * h} />
            if (shape === 'leaf' || (shape === 'blade' && a)) {
              const length = shape === 'leaf' ? h : w
              return (
                <ellipse
                  key={i}
                  rx={length / 2}
                  ry={shape === 'leaf' ? d : w * 0.087}
                  cx={length / 2}
                  fill={fill}
                  transform={
                    'translate(' + x + ' ' + z + ') rotate(' + ((shape === 'leaf' ? w : h) * 180) / Math.PI + ')'
                  }
                />
              )
            }
            return null
          })}
      </g>
    </svg>
  )
}
