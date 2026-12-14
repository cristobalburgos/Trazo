import type { Piece } from './model'
import { lounge, playColors, type PlayId } from './play'
import { fronts } from './fixtures'

// Symbolic view from above. The viewBox scales with the same footprint as the 3D model.
export function PlayPlan({ o, id, stroke }: { o: Piece; id: PlayId; stroke: string }) {
  const s = o.furniture!,
    color = playColors[s.accent ?? 'azul'].color,
    wood = fronts[s.front].color
  const count = id === 'pair' ? 2 : id === 'triple' ? 3 : 1
  const deck = (left: number, top: number, width: number, depth: number, fill: string) => (
    <rect x={left} y={top} width={width} height={depth} rx="2" fill={fill} />
  )
  const path = (route: string, width: number) => (
    <g strokeLinecap="round" fill="none">
      <path d={route} strokeWidth={width + 2} />
      <path d={route} strokeWidth={width} stroke={color} />
    </g>
  )
  return (
    <svg
      x={-o.width / 2}
      y={-o.depth / 2}
      width={o.width}
      height={o.depth}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      {deck(0, 0, 100, 100, 'transparent')}
      <g stroke={stroke} strokeWidth="1.1" fill={color}>
        {id === 'hoop' || id === 'junior' ? (
          <g transform={id === 'hoop' ? 'translate(0,10) scale(1,.9)' : ''}>
            <circle cx="50" cy="50" r="49" />
            <circle cx="50" cy="50" r="43" fill="#303848" />
            <circle cx="50" cy="50" r="31" fill="none" stroke="#ccd4e1" />
            {id === 'hoop' && (
              <>
                {deck(40, -10, 20, 12, '#bdc6ca')}
                <circle cx="50" cy="8" r="6" fill="none" stroke="#fc7f3f" strokeWidth="2" />
              </>
            )}
          </g>
        ) : id === 'tube' ? (
          <>
            {deck(21, 67, 58, 24, '#dfaf70')}
            {path('M 30 69 Q 23 32 6 9', 10)}
            {path('M 70 69 Q 77 32 94 9', 10)}
            {deck(17, 62, 24, 37, '#424c54')}
            {deck(59, 62, 24, 37, '#424c54')}
          </>
        ) : id === 'spiral' ? (
          <>
            {deck(26, 54, 36, 45, '#2182dc')}
            {path('M 58 69 L 92 69', 14)}
            {path('M 44 60 C 52 -4 8 -4 8 22 Q 8 42 31 38', 14)}
          </>
        ) : id === 'double' ? (
          <>
            {path('M 28 68 V 9', 32)}
            {path('M 72 68 V 9', 32)}
            {deck(1, 55, 98, 44, color)}
          </>
        ) : id === 'mini' ? (
          <>
            {deck(1, 51, 6, 48, '#ea3541')}
            {deck(41, 51, 6, 48, '#ea3541')}
            {deck(5, 73, 39, 5, '#f8c63a')}
            {deck(15, 66, 20, 17, '#78b448')}
            {path('M 64 81 V 13', 25)}
            <circle cx="89" cy="72" r="8" fill="none" stroke="#ef7033" strokeWidth="3" />
          </>
        ) : lounge(id) ? (
          <>
            {deck(1, 1, 6, 98, wood)}
            {deck(93, 1, 6, 98, wood)}
            {deck(12, 29, 76, 42, '#e9ddc2')}
            {deck(15, 43, 14, 19, color)}
            {deck(71, 43, 14, 19, color)}
            {id === 'pergola' && Array.from({ length: 9 }, (_, i) => <g key={i}>{deck(3 + i * 11, 2, 4, 96, wood)}</g>)}
            {id === 'shade' && deck(1, 1, 98, 98, color)}
          </>
        ) : (
          <>
            {deck(1, 1, 5, 98, wood)}
            {deck(94, 1, 5, 98, wood)}
            {deck(3, 48, 94, 4, wood)}
            {id === 'nest' ? (
              <circle cx="50" cy="50" r="23" />
            ) : (
              Array.from({ length: count }, (_, i) => (
                <g key={i}>{deck(50 + ((i + 0.5) / count - 0.5) * 76 - 19 / count, 44, 38 / count, 12, color)}</g>
              ))
            )}
          </>
        )}
      </g>
    </svg>
  )
}
