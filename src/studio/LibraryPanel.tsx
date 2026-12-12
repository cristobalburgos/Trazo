import { useState, type ReactNode } from 'react'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import { type Tool, type Project, rooms } from './model'
import { presets } from '../catalog'

export const tools: [string, [Tool, string][]][] = [
  [
    'Dibujo',
    [
      ['wall', 'Muro recto'],
      ['room', 'Habitación'],
      ['floor', 'Piso'],
      ['opening', 'Abertura'],
    ],
  ],
  [
    'Puertas y ventanas',
    [
      ['door', 'Puerta'],
      ['window', 'Ventana'],
    ],
  ],
  [
    'Estructura',
    [
      ['column', 'Columna'],
      ['beam', 'Viga'],
      ['stair', 'Escalera'],
    ],
  ],
  [
    'Techos y revestimientos',
    [
      ['ceiling', 'Techo o cielo'],
      ['slats', 'Celosía'],
      ['panel', 'Panel acanalado'],
    ],
  ],
  ['Mobiliario', ['Mobiliario', 'Banco', 'Mesa'].map((k) => [('new:' + k) as Tool, presets[k].name])],
  ['Exteriores', ['Maceta', 'Luz', 'Separador'].map((k) => [('new:' + k) as Tool, presets[k].name])],
]
export function Thumb({ t }: { t: Tool }) {
  const cuboid = (
    x: number,
    y: number,
    w: number,
    h: number,
    d: number,
    light = '#d8e0e9',
    side = '#a2afc3',
    top = '#fafcff',
  ) => (
    <g stroke="#526179" strokeWidth="1" strokeLinejoin="round">
      <path d={`M${x} ${y}l${w} ${-w * 0.4}v${h}l${-w} ${w * 0.4}Z`} fill={light} />
      <path d={`M${x} ${y}l${-d} ${-d * 0.49}v${h}l${d} ${d * 0.49}Z`} fill={side} />
      <path d={`M${x} ${y}l${-d} ${-d * 0.49}l${w} ${-w * 0.4}l${d} ${d * 0.49}Z`} fill={top} />
    </g>
  )
  return (
    <svg viewBox="0 0 88 70" width="82" height="64" aria-hidden="true">
      {t === 'wall' ? (
        cuboid(22, 30, 50, 30, 9)
      ) : t === 'room' ? (
        <>
          {cuboid(41, 57, 37, 4, 31, '#b3c2d6', '#8b9ab3', '#dfeaff')}
          {cuboid(15, 27, 33, 18, 5)}
          {cuboid(78, 23, 0, 19, 30)}
          {cuboid(41, 41, 5, 16, 26)}
          {cuboid(41, 41, 37, 16, 5)}
        </>
      ) : t === 'floor' ? (
        <>
          {cuboid(41, 53, 38, 5, 32, '#bda580', '#a3876a', '#e8d2b1')}
          <path stroke="#b99a73" d="M33 49l38 -15M25 45l38 -15M17 41l38 -15M52 45l-8 -4M34 44l-8 -4M51 34l-8 -4" />
        </>
      ) : t === 'opening' ? (
        <>
          {cuboid(21, 29, 49, 32, 7)}
          <path d="M34 56V31L57 22V47L51 54L37 59Z" fill="#f5f7fa" />
          <path d="M34 56V31L57 22V47M51 49V25" stroke="#57667c" fill="none" />
        </>
      ) : t === 'door' ? (
        <>
          {cuboid(32, 20, 29, 44, 6, '#cc9e70', '#8e6648', '#ebc39d')}
          <path d="M35 63V23L58 14V54" stroke="#845733" fill="none" />
          <circle cx="52" cy="38" r="1.75" fill="#3f4851" />
        </>
      ) : t === 'window' ? (
        <>
          {cuboid(23, 29, 45, 31, 5, '#b5dbf3', '#738397')}
          <path d="M25 30L66 14V41L25 57Z M45 22V49" fill="none" stroke="#526780" strokeWidth="2" />
          <path d="M29 46L39 29M52 37L62 20" stroke="#e8f5ff" strokeWidth="2" />
        </>
      ) : t === 'beam' ? (
        cuboid(18, 39, 59, 10, 9)
      ) : t === 'stair' ? (
        <>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i}>{cuboid(18 + i * 8, 66 - i * 3.2, 22, -(6 + i * 6), 8, '#e3ddd2', '#b3aa9b', '#f6f2ea')}</g>
          ))}
        </>
      ) : t === 'ceiling' ? (
        <>
          {cuboid(41, 30, 38, 5, 32, '#a85d36', '#7d4226', '#43464b')}
          <path stroke="#6e3a20" d="M13 36l38 -15M20 39l38 -15M27 43l38 -15M34 46l38 -15" />
          {cuboid(14, 34, 3, 30, 3, '#3a3d42', '#2c2e33')}
          {cuboid(73, 34, 3, 30, 3, '#3a3d42', '#2c2e33')}
          <circle cx="42" cy="38" r="2" fill="#ffe3a3" />
        </>
      ) : t === 'slats' || t === 'panel' ? (
        <>
          {t === 'panel' && cuboid(22, 60, 48, -44, 2, '#5a3d28', '#4a3020', '#7a5236')}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <g key={i}>
              {cuboid(
                24 + i * 6,
                60 - i * 2.4,
                3,
                -44,
                3,
                t === 'panel' ? '#c99560' : '#34373c',
                t === 'panel' ? '#9c6c40' : '#1f2124',
                t === 'panel' ? '#e0b583' : '#4a4e55',
              )}
            </g>
          ))}
        </>
      ) : t === 'column' ? (
        cuboid(44, 18, 12, 45, 13)
      ) : t === 'new:Maceta' ? (
        <>
          {cuboid(42, 48, 16, 13, 15)}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((n) => (
            <ellipse
              key={n}
              transform={'rotate(' + n + ' 43 29)'}
              cx="44"
              cy="18"
              rx="7"
              ry="13"
              fill={n % 90 ? '#53854b' : '#81a65c'}
            />
          ))}
        </>
      ) : t === 'new:Luz' ? (
        <>
          {cuboid(44, 26, 12, 33, 12, '#485367', '#293145')}
          {cuboid(44, 20, 12, 7, 12, '#ffdfa0')}
        </>
      ) : t === 'new:Separador' ? (
        cuboid(21, 44, 54, 8, 9)
      ) : t === 'new:Mesa' ? (
        <>
          <ellipse cx="45" cy="54" rx="15" ry="5" fill="#485061" />
          {cuboid(45, 26, 4, 28, 5)}
          <ellipse cx="45" cy="23" rx="26" ry="10" fill="#ba8656" stroke="#865732" strokeWidth="3" />
        </>
      ) : (
        <>
          {cuboid(26, 38, 6, 17, 6)}
          {cuboid(48, 40, 6, 19, 6)}
          {cuboid(65, 32, 5, 16, 6)}
          {cuboid(44, 43, 29, 5, 27, '#aa7a4c', '#845730', '#e0bc92')}
          {t === 'new:Mobiliario' && cuboid(20, 16, 28, 14, 4, '#ceac87')}
        </>
      )}
    </svg>
  )
}
type Props = {
  p: Project
  panel: number
  tool: Tool
  activate: (t: Tool) => void
  select: (s: string) => void
  id: string
  close: () => void
  extra?: ReactNode
}
export function LibraryPanel({ p, panel, tool, activate, select, id, close, extra }: Props) {
  const [query, search] = useState('')
  const normalize = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
  const matches = (s: string) => normalize(s).includes(normalize(query))
  const groups = tools
    .slice(panel === 1 ? 4 : 0, panel === 1 ? 6 : 4)
    .map(([name, arr]) => ({ name, arr: arr.filter(([, l]) => matches(l + ' ' + name)) }))
    .filter((g) => g.arr.length)
  return (
    <>
      <div className="panel-heading">
        <h2>{['Construcción', 'Objetos', 'Elementos'][panel]}</h2>
        <button title="Ocultar biblioteca" onClick={close}>
          <X />
        </button>
      </div>
      <label className="search">
        <Search />
        <input placeholder="Buscar en la biblioteca" value={query} onChange={(e) => search(e.target.value)} />
      </label>
      <div className="scroll">
        {extra}
        {panel === 2 ? (
          [...rooms(p), ...p.pieces]
            .filter((a) => matches(a.label))
            .map((a) => (
              <button key={a.id} className={'layer ' + (a.id === id ? 'on' : '')} onClick={() => select(a.id)}>
                {a.label}
                {'hidden' in a && a.hidden ? ' · oculto' : ''}
                {'locked' in a && a.locked ? ' · fijo' : ''}
                {a.id === id && <Check />}
              </button>
            ))
        ) : groups.length ? (
          groups.map(({ name, arr }) => (
            <details key={name} open>
              <summary>
                {name}
                <ChevronDown />
              </summary>
              <div className="tiles">
                {arr.map(([t, l]) => (
                  <button
                    key={t}
                    className={t === tool ? 'on' : ''}
                    title={l}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData('trazo', t)}
                    onClick={() => activate(t)}
                  >
                    <Thumb t={t} />
                    <span>{l}</span>
                  </button>
                ))}
              </div>
            </details>
          ))
        ) : (
          <p className="note">Sin coincidencias en esta categoría.</p>
        )}
      </div>
    </>
  )
}
