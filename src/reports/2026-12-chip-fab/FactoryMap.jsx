import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Expand, Minus, Move, Plus } from 'lucide-react'
import './factory-map.css'

const desktopSites = [
  ['quartzite', 'silicon', 'polysilicon', 'crystal'],
  [null, 'porto', 'fab', 'soi'],
  ['vermont', 'memc', 'malta', 'arizona', 'new-mexico'],
]

const mobileSites = [
  ['quartzite', 'silicon', 'polysilicon'],
  ['soi', 'fab', 'crystal'],
  ['porto', 'arizona', 'new-mexico'],
  ['vermont', 'memc', 'malta'],
]

const colors = {
  stone: ['#a4a18c', '#655f54', '#817769', '#e1c295'],
  brass: ['#c4885e', '#644b41', '#8e5e4b', '#ffc092'],
  purple: ['#a89ad7', '#474064', '#675884', '#d6c7ff'],
  blue: ['#7eafd3', '#374d6a', '#4d6d8b', '#bae6fd'],
  teal: ['#6bab9e', '#304f58', '#46726e', '#a9e6cc'],
  steel: ['#a6b6c2', '#4b596b', '#65798c', '#e3eef4'],
}

const stationColors = {
  quartzite: 'stone', silicon: 'brass', polysilicon: 'purple', crystal: 'purple',
  fab: 'blue', porto: 'brass', soi: 'blue', memc: 'teal', malta: 'teal',
  vermont: 'teal', arizona: 'blue', 'new-mexico': 'purple',
}

const edgeColors = { site: '#81e8bd', company: '#f5c780', process: '#92b3c8' }

function iso(x, y, z = 0) {
  return [(x - y) * 0.92, (x + y) * 0.43 - z]
}

function poly(...points) {
  return points.map((point) => iso(...point).join(',')).join(' ')
}

function Box({ x, y, w, d, h, z = 0, color = 'blue', windows = false, roof = false }) {
  const [top, side, front, light] = colors[color]
  const high = z + h
  return (
    <g strokeLinejoin="round">
      <polygon points={poly([x, y + d, high], [x + w, y + d, high], [x + w, y + d, z], [x, y + d, z])} fill={side} stroke="#192a35" strokeWidth=".65" />
      <polygon points={poly([x + w, y, high], [x + w, y, z], [x + w, y + d, z], [x + w, y + d, high])} fill={front} stroke="#192a35" strokeWidth=".65" />
      <polygon points={poly([x, y, high], [x + w, y, high], [x + w, y + d, high], [x, y + d, high])} fill={top} stroke={light} strokeOpacity=".5" strokeWidth=".7" />
      {windows && Array.from({ length: Math.floor(w / 10) }, (_, i) => {
        const left = x + 4 + i * 10
        return <polygon key={i} points={poly([left, y + d, high - 6], [left + 5, y + d, high - 6], [left + 5, y + d, high - 12], [left, y + d, high - 12])} fill={light} opacity=".7" />
      })}
      {windows && Array.from({ length: Math.floor(d / 11) }, (_, i) => {
        const left = y + 4 + i * 11
        return <polygon key={i} points={poly([x + w, left, high - 6], [x + w, left + 6, high - 6], [x + w, left + 6, high - 12], [x + w, left, high - 12])} fill={light} opacity=".55" />
      })}
      {roof && Array.from({ length: Math.max(0, Math.floor((w - 4) / 12)) }, (_, i) => {
        const left = x + 5 + i * 12
        return <polygon key={i} points={poly([left, y + 6, high], [left + 1, y + 6, high], [left + 1, y + d - 6, high], [left, y + d - 6, high])} fill={light} opacity=".75" />
      })}
    </g>
  )
}

function Tube({ x, y, radius = 7, h = 20, z = 0, color = 'steel', bands = false }) {
  const [top, side, front, light] = colors[color]
  const [cx, cy] = iso(x, y, z)
  const r = radius
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <path d={`M${-r},${-h} L${-r},0 A${r},${r * .46} 0 0 0 ${r},0 L${r},${-h}Z`} fill={front} stroke="#253443" strokeWidth=".7" />
      <path d={`M${-r + 1},${-h}V0 Q${-r / 2},${r * .49} 0,${r * .43}V${-h}Z`} fill={side} />
      {bands && [0.28, 0.62].map((fraction) => <path key={fraction} d={`M${-r},${-h * fraction} Q0,${r - h * fraction} ${r},${-h * fraction}`} fill="none" stroke={light} strokeWidth="1" opacity=".55" />)}
      <ellipse cy={-h} rx={r} ry={r * .46} fill={top} stroke={light} strokeWidth=".8" />
    </g>
  )
}

function Ground({ x = -56, y = -40, w = 110, d = 81, tone, height = 5 }) {
  return (
    <g strokeLinejoin="round">
      <polygon points={poly([x, y + d], [x + w, y + d], [x + w, y + d, -height], [x, y + d, -height])} fill="#182d36" stroke="#2f4b53" />
      <polygon points={poly([x + w, y], [x + w, y + d], [x + w, y + d, -height], [x + w, y, -height])} fill="#223c46" stroke="#35515a" />
      <polygon points={poly([x, y], [x + w, y], [x + w, y + d], [x, y + d])} fill={tone} stroke="#547374" strokeWidth="1.15" />
      <polygon points={poly([x + 4, y + 3], [x + w - 4, y + 3], [x + w - 4, y + d - 3], [x + 4, y + d - 3])} fill="none" stroke="#98ac9e" strokeWidth=".65" opacity=".28" />
    </g>
  )
}

function Tree({ x, y, size = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <ellipse cx="3" cy="1.7" rx="6.5" ry="2.4" fill="#0b1c24" opacity=".6" />
      <path d="M0 1V-6" stroke="#737064" strokeWidth="1.1" />
      <path d="M-5-4 0-16 5-4 0-2Z" fill="#406b63" />
      <path d="M0-16 5-4 0-2Z" fill="#2b5150" />
      <path d="M-4-7 0-17 4-7 0-5Z" fill="#6a8e70" />
      <path d="M0-17 4-7 0-5Z" fill="#477064" />
    </g>
  )
}

function Ridge({ x, y, size = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M-42 7-24-13-11-18 1-43 10-34 17-24 28-16 44 7 15 16-11 17Z" fill="#42534d" stroke="#556e5f" strokeWidth=".6" />
      <path d="M1-43 10-34 17-24 28-16 44 7 15 16 14 1 9-9 7-21Z" fill="#2b4140" />
      <path d="M-42 7-24-13-11-18 1-43-1-26-9-12-22 2-11 17Z" fill="#647365" />
      <path d="M-11-18 1-43 10-34 17-24 10-26 8-21 3-29-1-26-6-15Z" fill="#a5aaa0" />
      <path d="M-34 8-19 2-10-9M15-3 26 5 34 7" fill="none" stroke="#819083" strokeWidth=".6" opacity=".62" />
    </g>
  )
}

function Quarry() {
  return (
    <>
      <Ridge x={-34} y={-10} size={1.08} />
      <Ridge x={13} y={-18} size={1.14} />
      <path d="M-63 9-29-11 29-8 65 12 33 31-17 35Z" fill="#786f54" stroke="#a39a74" />
      <path d="M-46 10-21-7 24-5 53 12 29 26-14 29ZM-31 12-12 0 21 1 39 12 21 21-7 23ZM-14 13 2 5 18 7 28 13 13 19 0 17Z" fill="none" stroke="#d6bd88" strokeWidth="1.5" opacity=".8" />
      <path d="M-52 12-28 0 13 0 39 12 15 23" fill="none" stroke="#d9a068" strokeWidth="2" strokeDasharray="2 2" />
      <polygon points="-13,25 -3,14 4,18 10,10 20,24 10,29 -3,29" fill="#aeb6b8" />
      <path d="M-13 25-3 14 1 23 4 18 10 10 15 22 10 29-3 29Z" fill="#dbe3dc" />
      <Box x={36} y={-38} w={15} d={15} h={9} color="brass" />
      <Truck x={44} y={11} color="#ffc681" />
    </>
  )
}

function Truck({ x = 0, y = 0, color = '#bad6e0' }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="2" rx="11" ry="4" fill="#10212b" opacity=".65" />
      <circle cx="-4" cy="3" r="2" fill="#101e26" />
      <circle cx="5" cy="4" r="2" fill="#101e26" />
      <path d="M-10-3-3-7 6-3 0 1-10 0Z" fill={color} />
      <path d="M-10-1 0 2 0 6-10 2Z" fill="#4f7279" />
      <path d="M0 1 6-3 10-1 10 2 4 6 0 6Z" fill="#d5e5d8" />
      <path d="M6-2 9-1 9 1 6 3Z" fill="#3d606c" />
    </g>
  )
}

function Factory({ id }) {
  switch (id) {
    case 'quartzite':
      return <Quarry />
    case 'silicon':
      return (
        <>
          <Box x={-44} y={-32} w={61} d={43} h={30} color="brass" windows roof />
          <Box x={-29} y={-23} w={37} d={19} h={7} z={30} color="steel" />
          <Tube x={-36} y={-18} h={48} z={11} radius={5} color="brass" bands />
          <Tube x={-23} y={-26} h={42} z={14} radius={5} color="brass" bands />
          <Box x={8} y={2} w={37} d={29} h={19} color="brass" roof />
          <path d="M-27 12 3 27 17 19M-14 7 17 22" fill="none" stroke="#f1b279" strokeWidth="1.7" />
          <Box x={25} y={25} w={12} d={12} h={5} color="stone" />
        </>
      )
    case 'polysilicon':
      return (
        <>
          <Box x={-39} y={-32} w={69} d={45} h={20} color="purple" windows roof />
          <Box x={-34} y={-27} w={60} d={32} h={6} z={20} color="steel" />
          <Tube x={-30} y={16} h={30} color="purple" bands />
          <Tube x={-12} y={16} h={34} color="purple" bands />
          <Tube x={6} y={16} h={25} color="purple" bands />
          <Tube x={29} y={16} h={23} color="steel" bands />
          <path d="M-47-7-46-14-21-2 16 15M-32 2-32 12-12 22" fill="none" stroke="#cfbaf3" strokeWidth="1.5" />
        </>
      )
    case 'crystal':
      return (
        <>
          <Box x={-43} y={-33} w={70} d={49} h={21} color="purple" windows roof />
          <Box x={-30} y={-26} w={47} d={30} h={20} z={21} color="purple" windows />
          <Tube x={-19} y={-15} h={18} z={41} radius={5} color="steel" />
          <Tube x={-5} y={-15} h={18} z={41} radius={5} color="steel" />
          <Tube x={9} y={-15} h={18} z={41} radius={5} color="steel" />
          <Box x={23} y={5} w={21} d={24} h={11} color="steel" roof />
          <path d="M-38 16-23 23M-31 12-16 19M-25 10-10 17" stroke="#bdb5ed" strokeWidth="2" />
        </>
      )
    case 'soi':
      return (
        <>
          <Box x={-44} y={-29} w={73} d={47} h={21} color="blue" windows />
          <Box x={-39} y={-24} w={63} d={35} h={3} z={21} color="steel" roof />
          <Box x={-29} y={-19} w={33} d={16} h={8} z={24} color="blue" roof />
          <Box x={16} y={4} w={30} d={24} h={12} color="blue" windows roof />
          <ellipse cx="-18" cy="20" rx="15" ry="6.5" fill="#72b8b3" stroke="#b2e3ce" />
          <ellipse cx="-18" cy="19" rx="11" ry="4.3" fill="none" stroke="#d8ecdd" strokeWidth=".6" />
          <path d="M-29 19h22m-18-3 15 6m-15 0 15-6" stroke="#d8ecdd" strokeWidth=".6" />
        </>
      )
    case 'fab':
      return (
        <>
          <Box x={-50} y={-33} w={91} d={52} h={29} color="blue" windows />
          <Box x={-44} y={-28} w={80} d={39} h={4} z={29} color="steel" roof />
          <Box x={-42} y={-24} w={62} d={12} h={6} z={33} color="blue" roof />
          <Box x={-23} y={-4} w={53} d={12} h={7} z={33} color="blue" roof />
          <Box x={-31} y={16} w={51} d={13} h={14} color="teal" windows />
          <Tube x={43} y={-18} h={23} radius={4.5} color="teal" bands />
          <Tube x={43} y={-5} h={23} radius={4.5} color="teal" bands />
          <path d="M-15 23-3 28m-5-29 27 12 15-7" fill="none" stroke="#c3efe8" strokeWidth="1.2" />
        </>
      )
    case 'malta':
      return (
        <>
          <Box x={-37} y={-28} w={70} d={45} h={24} color="teal" windows roof />
          <Box x={-29} y={-23} w={27} d={33} h={7} z={24} color="blue" roof />
          <Box x={6} y={-23} w={22} d={32} h={4} z={24} color="steel" />
          <Box x={11} y={14} w={34} d={14} h={14} color="teal" windows />
          <path d="M-34 14-21 20-8 14m19-44 8 4 12-6" fill="none" stroke="#afebcd" strokeWidth="1.2" />
        </>
      )
    case 'memc':
      return (
        <>
          <Box x={-45} y={-31} w={66} d={45} h={15} color="teal" windows roof />
          <Box x={-38} y={-23} w={53} d={29} h={7} z={15} color="steel" roof />
          <Box x={5} y={-19} w={36} d={34} h={17} color="teal" windows />
          <Tube x={-16} y={-11} h={7} z={22} radius={7} color="blue" />
          <path d="M-35 15-17 24 6 15M35 17 49 12" fill="none" stroke="#c7ecda" strokeWidth="1" />
          <Box x={27} y={15} w={13} d={10} h={5} color="steel" />
        </>
      )
    case 'arizona':
      return (
        <>
          <Box x={-41} y={-34} w={72} d={50} h={24} color="purple" windows roof />
          <Box x={-28} y={-29} w={44} d={25} h={6} z={24} color="purple" />
          <Box x={-18} y={-24} w={26} d={14} h={3} z={30} color="steel" roof />
          <Box x={12} y={5} w={32} d={25} h={13} color="teal" windows />
          <path d="M-29 19-17 24-9 20M-20 16-8 21 0 17" fill="none" stroke="#d6c7ff" strokeWidth="1.2" />
        </>
      )
    case 'porto':
      return (
        <>
          <Box x={-43} y={-31} w={73} d={47} h={18} color="brass" windows roof />
          <Box x={-42} y={-27} w={71} d={17} h={5} z={18} color="brass" />
          <Box x={-42} y={-6} w={71} d={16} h={5} z={18} color="brass" />
          <Box x={26} y={-11} w={20} d={39} h={10} color="steel" />
          <Box x={-17} y={20} w={15} d={9} h={6} color="brass" />
          <Box x={1} y={20} w={15} d={9} h={6} color="brass" />
          <Truck x={18} y={29} />
        </>
      )
    case 'vermont':
      return (
        <>
          <Box x={-41} y={-28} w={73} d={47} h={19} color="teal" windows roof />
          <Box x={-33} y={-23} w={32} d={34} h={9} z={19} color="blue" roof />
          <Box x={7} y={-24} w={19} d={15} h={5} z={19} color="steel" roof />
          <Box x={14} y={8} w={29} d={19} h={12} color="teal" windows />
          <path d="M-14-33v-14m-4 6h8M-3-27v-13m-4 6h8" fill="none" stroke="#c5e6e6" strokeWidth="1.3" />
        </>
      )
    case 'new-mexico':
      return (
        <>
          <Box x={-42} y={-32} w={70} d={45} h={20} color="purple" windows roof />
          <Box x={-34} y={-23} w={54} d={26} h={5} z={20} color="steel" roof />
          <Box x={-5} y={8} w={50} d={19} h={13} color="purple" windows />
          <Box x={36} y={-24} w={10} d={16} h={6} color="brass" />
          <Truck x={-24} y={22} color="#dbb487" />
        </>
      )
    default:
      return null
  }
}

function makeLayout(compact) {
  const rows = compact ? mobileSites : desktopSites
  const width = compact ? 670 : 1100
  const height = compact ? 736 : 594
  const xCoordinates = compact ? [115, 335, 555] : [165, 421, 677, 933]
  const yCoordinates = compact ? [103, 275, 450, 626] : [107, 285, 489]
  const branchXCoordinates = [107, 305, 503, 766, 984]
  const locations = {}
  rows.forEach((sitesInRow, row) => sitesInRow.forEach((id, column) => {
    if (!id) return
    const x = !compact && row === 2 ? branchXCoordinates[column] : xCoordinates[column]
    locations[id] = { x, y: yCoordinates[row] + (column % 2) * 7, row, column }
  }))
  const blocks = compact
    ? [{ x: 18, width: 634, y: 105 }, { x: 18, width: 634, y: 277 },
      { x: 15, width: 205, y: 452 }, { x: 236, width: 419, y: 452 },
      { x: 18, width: 634, y: 628 }]
    : [{ x: 32, width: 1036, y: 109 }, { x: 306, width: 748, y: 287 },
      { x: 11, width: 586, y: 491 }, { x: 660, width: 433, y: 491 }]
  const captions = compact
    ? [{ text: '美国 · Intel 制造与封装', x: 344, y: 405 }, { text: '美国 · SOI 供货', x: 335, y: 574 }]
    : [{ text: '欧洲工序示例', x: 178, y: 300 }, { text: '美国 · SOI 供货', x: 305, y: 411 },
      { text: '美国 · Intel 制造与封装', x: 875, y: 411 }]
  return { width, height, locations, blocks, captions }
}

function edgePath(from, to) {
  if (from.row === to.row) {
    const direction = Math.sign(to.x - from.x)
    const x1 = from.x + direction * 89
    const x2 = to.x - direction * 93
    const mid = (x1 + x2) / 2
    if (Math.abs(from.column - to.column) === 1) {
      return `M${x1},${from.y + 16} C${mid},${from.y + 16} ${mid},${to.y + 16} ${x2},${to.y + 16}`
    }
    const y = Math.min(from.y, to.y) - 62
    return `M${x1},${from.y + 16} Q${mid},${y - 49} ${x2},${to.y + 16}`
  }
  const direction = Math.sign(to.y - from.y)
  const sameColumn = from.column === to.column
  if (sameColumn) {
    const outward = from.column === 0 ? -1 : 1
    const extra = outward * 112
    const endX = to.x + outward * 101
    return `M${from.x + outward * 100},${from.y + 22} C${from.x + extra},${from.y + 49 * direction} ${to.x + extra},${to.y - 58 * direction} ${endX},${to.y - 12 * direction}`
  }
  const originY = from.y + (direction > 0 ? 78 : -49)
  const destinationY = to.y + (direction > 0 ? -59 : 71)
  const mid = (originY + destinationY) / 2
  return `M${from.x},${originY} C${from.x},${mid} ${to.x},${mid} ${to.x},${destinationY}`
}

function Terrain({ layout, uid, edges }) {
  const { width, height, locations, blocks, captions } = layout
  return (
    <g aria-hidden="true">
      <rect x={-width} y={-height} width={width * 3} height={height * 3} fill={`url(#${uid}-grid)`} />
      {blocks.map(({ x, y, width: span }) => (
        <g key={`${x}-${y}`} transform={`translate(${x},${y})`}>
          <path d={`M0 9L47-35Q${span * .28}-63 ${span * .51}-38T${span - 52}-34L${span} 9L${span - 54} 62Q${span * .65} 78 ${span * .42} 60T48 59Z`} fill={`url(#${uid}-land)`} stroke="#39555a" strokeWidth="1" opacity=".85" />
          <path d={`M26 46Q${span * .23} 35 ${span * .42} 59T${span - 48} 54`} fill="none" stroke="#77a79b" strokeWidth="1" strokeOpacity=".2" />
          <path d={`M20 103Q${span * .18} 77 ${span * .36} 103T${span * .67} 105T${span - 20} 101`} fill="none" stroke="#284c57" strokeWidth="2" strokeOpacity=".44" />
          <path d={`M21 113Q${span * .16} 91 ${span * .31} 113T${span * .67} 116T${span - 29} 111`} fill="none" stroke="#1e3b48" strokeWidth="1" />
        </g>
      ))}
      {captions.map(({ text, x, y }) => (
        <text key={text} className="factory-map-caption" x={x} y={y} textAnchor="middle">{text}</text>
      ))}
      {edges.map(({ from, to }) => {
        const d = edgePath(locations[from], locations[to])
        return <g key={`${from}-${to}`}><path d={d} className="factory-map-road" /><path d={d} className="factory-map-road-line" /></g>
      })}
      {Object.entries(locations).map(([id, { x, y }], index) => (
        <g key={id}>
          <Tree x={x - 75} y={y - 9} size={.84} />
          <Tree x={x - 82} y={y + 4} size={.74} />
          <Tree x={x + 79} y={y - 6} size={.82} />
          <Tree x={x + 90} y={y - 9} size={.63} />
          {index % 2 === 0 && <Tree x={x + 50} y={y + 44} size={.69} />}
          {index % 3 === 1 && <Tree x={x - 74} y={y + 34} size={.66} />}
        </g>
      ))}
    </g>
  )
}

function Station({ site, location, selected, uid, onSelect, onFocus }) {
  const { x, y } = location
  const name = site.short || site.name
  const [, , , accent] = colors[stationColors[site.id]]
  const tone = site.id === 'quartzite' ? '#4c5547' : '#345157'
  const textWidth = Math.max(89, [...name].reduce((width, char) => width + (char.charCodeAt(0) > 255 ? 21 : 11), 22))
  return (
    <g
      className={`factory-map-station${selected ? ' is-selected' : ''}`}
      transform={`translate(${x} ${y})`}
      role="button"
      tabIndex={0}
      aria-label={`${name}，${site.city || site.name}`}
      aria-pressed={selected}
      onClick={() => onSelect(site.id)}
      onFocus={(event) => onFocus(event, site.id)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          event.stopPropagation()
          onSelect(site.id)
        }
      }}
      style={{ '--map-accent': accent }}
    >
      <rect x="-102" y="-68" width="204" height="142" fill="transparent" />
      <ellipse cx="0" cy="10" rx="108" ry="61" fill={`url(#${uid}-glow)`} className="factory-map-station-glow" />
      <Ground tone={tone} />
      <polygon points={poly([-57, -41], [55, -41], [55, 42], [-57, 42])} fill="none" className="factory-map-station-ring" />
      <path d="M-87 1-16 35 64-1M-3 43 86 2" fill="none" stroke="#a0b1a4" strokeWidth=".65" opacity=".35" />
      <Factory id={site.id} />
      {['silicon', 'porto', 'memc', 'new-mexico'].includes(site.id) && (
        <g aria-hidden="true">
          <path d="M-56 18-15 37 13 24" className="factory-map-driveway" />
          <g className="factory-map-truck">
            <g transform="scale(.62)"><Truck color="#d1ae80" /></g>
            <animateMotion dur="8s" begin="-3s" repeatCount="indefinite" path="M-56,18 -15,37 13,24 -15,37 -56,18" />
          </g>
        </g>
      )}
      <path d="M0 49v6" stroke={accent} strokeOpacity=".42" />
      <rect x={-textWidth / 2} y="54" width={textWidth} height="24" rx="6" fill="#122631" className="factory-map-station-tag" />
      <text y="70" textAnchor="middle" className="factory-map-station-name">{name}</text>
    </g>
  )
}

const initialView = { x: 0, y: 0, scale: 1 }
const desktopLayout = makeLayout(false)
const mobileLayout = makeLayout(true)

function limitView(view, layout) {
  const limitX = layout.width * (view.scale - 1) / 2 + 30
  const limitY = layout.height * (view.scale - 1) / 2 + 30
  return {
    x: Math.max(-limitX, Math.min(limitX, view.x)),
    y: Math.max(-limitY, Math.min(limitY, view.y)),
    scale: view.scale,
  }
}

export default function FactoryMap({ sites, edges, selected, onSelect, verifiedOnly }) {
  const uid = useId().replace(/:/g, '')
  const surface = useRef(null)
  const pointers = useRef(new Map())
  const moved = useRef(false)
  const [compact, setCompact] = useState(false)
  const [view, setView] = useState(initialView)
  const [dragging, setDragging] = useState(false)
  const layout = compact ? mobileLayout : desktopLayout
  const svg = useRef(null)

  useEffect(() => {
    const element = surface.current
    const observer = new ResizeObserver(([entry]) => setCompact(entry.contentRect.width < 740))
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const applyMotion = () => {
      if (motion.matches) svg.current?.pauseAnimations?.()
      else svg.current?.unpauseAnimations?.()
    }
    observer.observe(element)
    applyMotion()
    motion.addEventListener('change', applyMotion)
    return () => {
      observer.disconnect()
      motion.removeEventListener('change', applyMotion)
    }
  }, [])

  useEffect(() => {
    setView(initialView)
  }, [compact])

  const centerStation = useCallback((id) => {
    const location = layout.locations[id]
    if (!location) return
    setView((old) => {
      if (old.scale === 1) return old
      return limitView({
        scale: old.scale,
        x: (layout.width / 2 - location.x) * old.scale,
        y: (layout.height / 2 - location.y - 10) * old.scale,
      }, layout)
    })
  }, [layout])

  useEffect(() => {
    centerStation(selected)
  }, [centerStation, selected])

  const focusStation = (event, id) => {
    if (!event.currentTarget.matches(':focus-visible')) return
    const station = event.currentTarget.getBoundingClientRect()
    const map = svg.current.getBoundingClientRect()
    if (station.left < map.left || station.right > map.right || station.top < map.top || station.bottom > map.bottom) {
      centerStation(id)
    }
  }

  const zoom = useCallback((ratio, x = layout.width / 2, y = layout.height / 2) => {
    setView((old) => {
      const scale = Math.max(1, Math.min(3.4, old.scale * ratio))
      if (scale === 1) return initialView
      const delta = scale / old.scale
      return limitView({
        scale,
        x: (old.x - x + layout.width / 2) * delta + x - layout.width / 2,
        y: (old.y - y + layout.height / 2) * delta + y - layout.height / 2,
      }, layout)
    })
  }, [layout])

  useEffect(() => {
    const element = surface.current
    const handleWheel = (event) => {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      const point = svg.current.createSVGPoint()
      point.x = event.clientX
      point.y = event.clientY
      const local = point.matrixTransform(svg.current.getScreenCTM().inverse())
      zoom(event.deltaY < 0 ? 1.1 : 1 / 1.1, local.x, local.y)
    }
    element.addEventListener('wheel', handleWheel, { passive: false })
    return () => element.removeEventListener('wheel', handleWheel)
  }, [zoom])

  const pointerDown = (event) => {
    if (event.button !== 0) return
    if (pointers.current.size === 0) moved.current = false
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY })
  }

  const pointerMove = (event) => {
    const previous = pointers.current.get(event.pointerId)
    if (!previous) return
    const { clientX, clientY } = event
    const dx = clientX - previous.x
    const dy = clientY - previous.y
    if (!moved.current && pointers.current.size < 2 && Math.hypot(clientX - previous.startX, clientY - previous.startY) < 5) return
    moved.current = true
    setDragging(true)
    svg.current.setPointerCapture(event.pointerId)
    const transform = svg.current.getScreenCTM()
    if (pointers.current.size === 2) {
      const other = [...pointers.current.entries()].find(([id]) => id !== event.pointerId)?.[1]
      const before = Math.hypot(previous.x - other.x, previous.y - other.y)
      const after = Math.hypot(clientX - other.x, clientY - other.y)
      if (before > 4 && after > 4) {
        const point = svg.current.createSVGPoint()
        point.x = (clientX + other.x) / 2
        point.y = (clientY + other.y) / 2
        const local = point.matrixTransform(transform.inverse())
        zoom(after / before, local.x, local.y)
      }
    } else {
      setView((old) => limitView({ ...old, x: old.x + dx / transform.a, y: old.y + dy / transform.d }, layout))
    }
    pointers.current.set(event.pointerId, { ...previous, x: clientX, y: clientY })
  }

  const pointerEnd = (event) => {
    pointers.current.delete(event.pointerId)
    if (pointers.current.size === 0) setDragging(false)
  }

  const keyDown = (event) => {
    if (event.target !== event.currentTarget) return
    const pan = { ArrowLeft: [42, 0], ArrowRight: [-42, 0], ArrowUp: [0, 42], ArrowDown: [0, -42] }[event.key]
    if (pan) setView((old) => limitView({ ...old, x: old.x + pan[0], y: old.y + pan[1] }, layout))
    else if (event.key === '+' || event.key === '=') zoom(1.25)
    else if (event.key === '-') zoom(.8)
    else if (event.key === '0' || event.key === 'Home') setView(initialView)
    else return
    event.preventDefault()
  }

  const mappedSites = sites.filter((site) => layout.locations[site.id])
  const displayedEdges = edges.filter(({ from, to, level }) => layout.locations[from] && layout.locations[to] && (!verifiedOnly || level !== 'process'))

  return (
    <div className={`factory-map${dragging ? ' is-dragging' : ''}${compact ? ' is-compact' : ''}`} ref={surface}>
      <svg
        ref={svg}
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        className="factory-map-svg"
        role="group"
        tabIndex={0}
        aria-label="模拟制造产业园"
        aria-describedby={`${uid}-help`}
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={pointerEnd}
        onPointerCancel={pointerEnd}
        onLostPointerCapture={pointerEnd}
        onPointerLeave={(event) => {
          if (!svg.current.hasPointerCapture(event.pointerId)) pointerEnd(event)
        }}
        onClickCapture={(event) => {
          if (moved.current && event.detail) {
            moved.current = false
            event.stopPropagation()
          }
        }}
        onKeyDown={keyDown}
      >
        <defs>
          <pattern id={`${uid}-grid`} width="40" height="24" patternUnits="userSpaceOnUse">
            <path d="M-20 12 0 0 40 24m-40 0L40 0l20 12" fill="none" stroke="#426272" strokeOpacity=".15" strokeWidth=".8" />
          </pattern>
          <linearGradient id={`${uid}-land`} x1="0" x2="0" y2="100%">
            <stop stopColor="#2d474b" />
            <stop offset="1" stopColor="#22373d" />
          </linearGradient>
          <radialGradient id={`${uid}-glow`}>
            <stop stopColor="#7deddb" stopOpacity=".43" />
            <stop offset="1" stopColor="#7deddb" stopOpacity="0" />
          </radialGradient>
          {Object.entries(edgeColors).map(([level, color]) => (
            <marker key={level} id={`${uid}-arrow-${level}`} viewBox="0 0 8 8" markerWidth="5" markerHeight="5" refX="6" refY="4" orient="auto">
              <path d="M1 1 7 4 1 7Z" fill={color} />
            </marker>
          ))}
        </defs>
        <g transform={`translate(${layout.width / 2 + view.x} ${layout.height / 2 + view.y}) scale(${view.scale}) translate(${-layout.width / 2} ${-layout.height / 2})`}>
          <Terrain layout={layout} uid={uid} edges={displayedEdges} />
          <g fill="none" aria-hidden="true">
            {displayedEdges.map(({ from, to, level }) => (
              <path
                key={`${from}-${to}-${level}`}
                d={edgePath(layout.locations[from], layout.locations[to])}
                className={`factory-map-edge factory-map-edge-${level}`}
                stroke={edgeColors[level]}
                markerEnd={`url(#${uid}-arrow-${level})`}
              />
            ))}
          </g>
          {mappedSites.map((site) => <Station key={site.id} site={site} location={layout.locations[site.id]} selected={selected === site.id} uid={uid} onSelect={onSelect} onFocus={focusStation} />)}
        </g>
      </svg>
      <div className="factory-map-hint" id={`${uid}-help`}>
        <Move size={13} aria-hidden="true" />
        <span>拖动地图 · 双指缩放</span>
        <span className="factory-map-screen-reader">方向键平移，加减键缩放，零键还原。Tab 键浏览厂址，回车选择。</span>
      </div>
      <div className="factory-map-tools" role="group" aria-label="地图控制">
        <button type="button" onClick={() => zoom(1.25)} aria-label="放大地图" title="放大" disabled={view.scale >= 3.4}><Plus size={17} /></button>
        <button type="button" onClick={() => zoom(.8)} aria-label="缩小地图" title="缩小" disabled={view.scale <= 1}><Minus size={17} /></button>
        <button type="button" onClick={() => setView(initialView)} aria-label="还原地图视图" title="还原视图"><Expand size={15} /></button>
      </div>
    </div>
  )
}
