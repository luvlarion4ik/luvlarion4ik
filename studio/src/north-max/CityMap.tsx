import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { ArrowDownUp, ArrowRight, CarFront, Footprints, LocateFixed, MapPin, Minus, Plus, ShoppingBasket, Trees, Waves } from 'lucide-react'
import AddressField, { isAddress, normalizeAddress } from './AddressField'
import { carRoute, formatDistance, origin, routes } from './city-routes'
import './map.css'

type Point = readonly [x: number, y: number]
type TravelMode = 'car' | 'walk'

const bounds = { width: 720, height: 450 }
const start = { name: origin, point: [316, 225] as Point }

const stops = {
  quay: {
    name: routes.quay.name, label: 'Набережная', icon: Waves, point: [538, 174] as Point,
    hint: 'Прогулочный маршрут вдоль реки.',
    car: { ...routes.quay.car, path: [[495, 207], [538, 174]] },
    walk: { ...routes.quay.walk, path: [[389, 197], [462, 182], [538, 174]] },
  },
  market: {
    name: routes.market.name, label: 'Рынок', icon: ShoppingBasket, point: [174, 288] as Point,
    hint: 'Магазины и местные продукты.',
    car: { ...routes.market.car, path: [[165, 213], [174, 288]] },
    walk: { ...routes.market.walk, path: [[261, 243], [214, 267], [174, 288]] },
  },
  park: {
    name: routes.park.name, label: 'Парк', icon: Trees, point: [545, 294] as Point,
    hint: 'Парк с велодорожками и детской площадкой.',
    car: { ...routes.park.car, path: [[495, 207], [503, 286], [545, 294]] },
    walk: { ...routes.park.walk, path: [[410, 241], [503, 286], [545, 294]] },
  },
} satisfies Record<string, {
  name: string
  label: string
  icon: typeof Trees
  point: Point
  hint: string
  car: { km: number; minutes: number; path: Point[] }
  walk: { km: number; minutes: number; path: Point[] }
}>

type StopId = keyof typeof stops
const stopIds = Object.keys(stops) as StopId[]

const parks: Point[][] = [
  [[35, 233], [135, 237], [143, 268], [52, 271]],
  [[182, 314], [285, 324], [280, 351], [191, 352]],
  [[524, 233], [692, 245], [697, 286], [530, 270]],
  [[530, 321], [694, 342], [683, 377], [532, 365]],
  [[224, 13], [354, 13], [370, 48], [273, 59]],
]
const blocks: [x: number, y: number, width: number, height: number][] = [
  [35, 27, 40, 23], [85, 25, 31, 27], [128, 24, 41, 26],
  [411, 22, 35, 31], [467, 20, 52, 33], [529, 22, 32, 30], [593, 35, 55, 23],
  [49, 159, 34, 28], [90, 167, 55, 21], [190, 164, 25, 21], [229, 158, 38, 22],
  [189, 245, 17, 18], [221, 242, 35, 23], [263, 241, 26, 27], [29, 306, 35, 35],
  [73, 306, 28, 34], [111, 307, 33, 32], [343, 254, 48, 25], [413, 261, 35, 19],
  [350, 327, 29, 24], [390, 322, 28, 32], [428, 325, 42, 29],
  [54, 403, 59, 35], [126, 403, 29, 29], [201, 400, 42, 31], [253, 401, 40, 35],
  [350, 411, 53, 27], [413, 417, 54, 20], [526, 411, 53, 21], [593, 415, 71, 27],
]
const roads: Point[][] = [
  [[-15, 58], [132, 64], [212, 73], [346, 65], [500, 75], [740, 84]],
  [[-15, 207], [165, 213], [316, 225], [495, 207], [740, 225]],
  [[-15, 293], [174, 288], [316, 300], [503, 286], [740, 319]],
  [[-15, 378], [172, 367], [315, 390], [482, 386], [740, 397]],
  [[141, -15], [148, 65], [165, 213], [174, 288], [172, 367], [191, 460]],
  [[296, -15], [298, 68], [316, 225], [316, 300], [315, 390], [313, 460]],
  [[540, -15], [539, 77], [538, 174], [495, 207], [503, 286], [482, 386], [495, 460]],
  [[659, -15], [655, 87], [601, 212], [610, 302], [598, 390], [605, 460]],
]
const river: Point[] = [[-25, 106], [61, 112], [145, 128], [212, 127], [283, 107], [349, 102], [426, 114], [501, 142], [576, 154], [651, 152], [748, 169]]

function drawMap(canvas: HTMLCanvasElement, route: Point[], mode: TravelMode) {
  const { clientWidth: width, clientHeight: height } = canvas
  if (!width || !height) return
  const ratio = window.devicePixelRatio || 1
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  const drawing = canvas.getContext('2d')
  if (!drawing) return
  const context = drawing

  context.scale(canvas.width / bounds.width, canvas.height / bounds.height)
  context.fillStyle = '#edf0e7'
  context.fillRect(0, 0, bounds.width, bounds.height)
  context.lineCap = 'round'
  context.lineJoin = 'round'

  function trace(points: Point[]) {
    if (!points.length) return
    context.beginPath()
    context.moveTo(...points[0])
    for (const point of points.slice(1)) context.lineTo(...point)
  }

  function stroke(points: Point[], color: string, strokeWidth: number) {
    if (!points.length) return
    trace(points)
    context.strokeStyle = color
    context.lineWidth = strokeWidth
    context.stroke()
  }

  for (const park of parks) {
    trace(park)
    context.closePath()
    context.fillStyle = '#cfe2c9'
    context.fill()
  }
  context.fillStyle = '#e0e6dc'
  for (const block of blocks) context.fillRect(...block)
  stroke(river, '#b8d3da', 53)
  stroke(river, '#c9dfe2', 40)
  for (const road of roads) stroke(road, '#dbe3d9', 12)
  for (const road of roads) stroke(road, '#fafcf8', 8)
  stroke(route, '#fcfdfb', 12)
  if (mode === 'walk') context.setLineDash([8, 6])
  stroke(route, '#0c6b59', 6)
}

type Endpoint = 'from' | 'to'
type Location = { address: string; point: Point }
type Viewport = { zoom: number; offset: Point }
type Gesture = { id: number; kind: Endpoint | 'pan'; start: Point; offset: Point; moved: boolean }

const zoomLevels = [1, 1.25, 1.6, 2, 2.5]
const defaultViewport: Viewport = { zoom: 1, offset: [0, 0] }
const endpointLabels = { from: 'Точка отправления', to: 'Точка назначения' }
const knownLocations = [start, ...Object.values(stops)].map(({ name, point }) => ({ address: name, point }))
const normalize = (address: string) => normalizeAddress(address).toLocaleLowerCase('ru-RU')
const clamp = (value: number, lower: number, upper: number) => Math.max(lower, Math.min(value, upper))
const samePoint = (a: Point, b: Point) => a[0] === b[0] && a[1] === b[1]

function findStop(address: string) {
  return Object.values(stops).find(stop => normalize(stop.name) === normalize(address))
}

function pointForAddress(address: string, fallback: Point): Location {
  const normalized = normalize(address)
  const known = knownLocations.find(location => normalize(location.address) === normalized)
  if (known) return { address, point: known.point }
  if (!isAddress(address)) return { address, point: fallback }

  // Assign custom demo addresses a stable position inside the illustrative map.
  let hash = 0
  for (const character of normalized) hash = (Math.imul(hash, 31) + character.charCodeAt(0)) >>> 0
  return { address, point: [88 + hash % 542, 172 + (hash >>> 11) % 204] }
}

function locationAt(point: Point): Location {
  const known = knownLocations.find(place => Math.hypot(place.point[0] - point[0], place.point[1] - point[1]) < 20)
  if (known) return known

  const street = point[1] < 170 ? 'Северный проспект' : point[1] < 270 ? 'Речная улица' : 'Маячная улица'
  return { point, address: `${street}, ${Math.round(point[0] / 15) + 1}` }
}

function viewportOffset(offset: Point, viewport: Viewport, width: number, height: number): Point {
  const horizontal = width * (viewport.zoom - 1) / 2
  const vertical = height * (viewport.zoom - 1) / 2
  return [clamp(offset[0], -horizontal, horizontal), clamp(offset[1], -vertical, vertical)]
}

function measureRoute(from: Location, to: Location, mode: TravelMode, previewing: boolean) {
  if (!previewing) {
    const startAddress = normalize(from.address)
    const endAddress = normalize(to.address)
    const forward = startAddress === normalize(origin) ? findStop(to.address) : undefined
    const reverse = endAddress === normalize(origin) ? findStop(from.address) : undefined
    if (forward) return { ...forward[mode], path: [start.point, ...forward[mode].path] }
    if (reverse) return { ...reverse[mode], path: [start.point, ...reverse[mode].path].reverse() }
  }

  const car = carRoute(normalizeAddress(from.address), normalizeAddress(to.address))
  const halfY = (from.point[1] + to.point[1]) / 2
  const path: Point[] = [from.point, [from.point[0], halfY], [to.point[0], halfY], to.point]
  if (mode === 'car') return { ...car, path }
  const km = Math.round(car.km * 7.8) / 10
  return { km, minutes: Math.round(km * 12), path }
}

interface Props {
  onTaxi: (route: { from: string; to: string }) => void
}

export default function CityMap({ onTaxi }: Props) {
  const [from, setFrom] = useState<Location>({ address: start.name, point: start.point })
  const [to, setTo] = useState<Location>({ address: stops.quay.name, point: stops.quay.point })
  const [mode, setMode] = useState<TravelMode>('car')
  const [viewport, setViewport] = useState(defaultViewport)
  const [target, setTarget] = useState<Endpoint>()
  const [draft, setDraft] = useState<{ kind: Endpoint; point: Point }>()
  const board = useRef<HTMLDivElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const gesture = useRef<Gesture | undefined>(undefined)

  const validRoute = isAddress(from.address) && isAddress(to.address) &&
    normalize(from.address) !== normalize(to.address)
  const startPoint = draft?.kind === 'from' ? draft.point : from.point
  const endPoint = draft?.kind === 'to' ? draft.point : to.point
  const route = useMemo(() => measureRoute({ ...from, point: startPoint }, { ...to, point: endPoint }, mode, Boolean(draft)),
    [from, to, startPoint, endPoint, mode, draft])

  useLayoutEffect(() => {
    const element = canvas.current
    if (!element) return
    const redraw = () => drawMap(element, validRoute ? route.path : [], mode)
    redraw()
    const observer = new ResizeObserver(() => {
      redraw()
      const frame = board.current
      if (!frame?.clientWidth || !frame.clientHeight) return
      setViewport(current => {
        const offset = viewportOffset(current.offset, current, frame.clientWidth, frame.clientHeight)
        return samePoint(offset, current.offset) ? current : { ...current, offset }
      })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [mode, route, validRoute])

  function setLocation(kind: Endpoint, location: Location) {
    if (kind === 'from') setFrom(location)
    else setTo(location)
  }

  function selectPlace(id: StopId) {
    const stop = stops[id]
    setLocation(target ?? 'to', { address: stop.name, point: stop.point })
    setTarget(undefined)
    const frame = board.current?.getBoundingClientRect()
    const world = layer.current?.getBoundingClientRect()
    if (!frame || !world) return
    const x = world.left + world.width * stop.point[0] / bounds.width
    const y = world.top + world.height * stop.point[1] / bounds.height
    if (x < frame.left + 16 || x > frame.right - 16 || y < frame.top + 16 || y > frame.bottom - 16) {
      setViewport(defaultViewport)
    }
  }

  function choosePoint(kind: Endpoint) {
    if (target === kind) {
      setTarget(undefined)
      return
    }
    setTarget(kind)
    board.current?.scrollIntoView({ block: 'center', inline: 'nearest' })
    board.current?.focus({ preventScroll: true })
  }

  function zoom(step: number) {
    const frame = board.current
    if (!frame) return
    setViewport(current => {
      const zoomIndex = zoomLevels.indexOf(current.zoom)
      const nextZoom = zoomLevels[clamp(zoomIndex + step, 0, zoomLevels.length - 1)]
      const ratio = nextZoom / current.zoom
      const next: Viewport = { zoom: nextZoom, offset: [current.offset[0] * ratio, current.offset[1] * ratio] }
      return { ...next, offset: viewportOffset(next.offset, next, frame.clientWidth, frame.clientHeight) }
    })
  }

  function pan(offset: Point) {
    const size = board.current
    if (!size) return
    setViewport(current => ({
      ...current,
      offset: viewportOffset(offset, current, size.clientWidth, size.clientHeight),
    }))
  }

  function mapPoint(x: number, y: number): Point | undefined {
    const box = layer.current?.getBoundingClientRect()
    if (!box || !box.width || !box.height) return
    return [
      clamp((x - box.left) * bounds.width / box.width, 18, bounds.width - 18),
      clamp((y - box.top) * bounds.height / box.height, 18, bounds.height - 18),
    ]
  }

  function startGesture(event: PointerEvent<HTMLDivElement>) {
    if (gesture.current || event.button !== 0 || !(event.target instanceof Element)) return
    const pin = event.target.closest<HTMLElement>('[data-map-pin]')?.dataset.mapPin
    if (!pin && event.target.closest('button')) return
    const kind = pin === 'from' || pin === 'to' ? pin : 'pan'
    const pinElement = kind === 'pan' ? null : event.target.closest('button')
    const pinBox = pinElement?.getBoundingClientRect()
    const offset: Point = pinBox
      ? [pinBox.left + pinBox.width / 2 - event.clientX, pinBox.top + pinBox.height / 2 - event.clientY]
      : viewport.offset
    gesture.current = {
      id: event.pointerId,
      kind,
      start: [event.clientX, event.clientY],
      offset,
      moved: false,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function moveGesture(event: PointerEvent<HTMLDivElement>) {
    const tracking = gesture.current
    if (!tracking || tracking.id !== event.pointerId) return
    const dx = event.clientX - tracking.start[0]
    const dy = event.clientY - tracking.start[1]
    if (!tracking.moved && Math.hypot(dx, dy) < 5) return
    tracking.moved = true
    if (tracking.kind === 'pan') {
      pan([tracking.offset[0] + dx, tracking.offset[1] + dy])
    } else {
      const point = mapPoint(event.clientX + tracking.offset[0], event.clientY + tracking.offset[1])
      if (point) setDraft({ kind: tracking.kind, point })
    }
  }

  function finishGesture(event: PointerEvent<HTMLDivElement>) {
    const tracking = gesture.current
    if (!tracking || tracking.id !== event.pointerId) return
    gesture.current = undefined
    setDraft(undefined)
    if (event.type !== 'pointerup') return
    if (tracking.kind === 'pan' && tracking.moved) return
    const pin = tracking.kind
    if (pin !== 'pan' && !tracking.moved) {
      setTarget(current => current === pin ? undefined : pin)
      return
    }
    const endpoint = tracking.kind === 'pan' ? target : tracking.kind
    const point = tracking.kind === 'pan'
      ? mapPoint(event.clientX, event.clientY)
      : mapPoint(event.clientX + tracking.offset[0], event.clientY + tracking.offset[1])
    if (endpoint && point) {
      setLocation(endpoint, locationAt(point))
      setTarget(undefined)
    }
  }

  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (!(event.target instanceof HTMLElement)) return
    const pin = event.target.dataset.mapPin
    if (event.target !== event.currentTarget && pin !== 'from' && pin !== 'to') return

    const shifts: Partial<Record<string, Point>> = { ArrowLeft: [-28, 0], ArrowRight: [28, 0], ArrowUp: [0, -28], ArrowDown: [0, 28] }
    const shift = shifts[event.key]
    if (shift) {
      event.preventDefault()
      if (pin === 'from' || pin === 'to') {
        const point = pin === 'from' ? from.point : to.point
        setLocation(pin, locationAt([
          clamp(point[0] + shift[0], 18, bounds.width - 18),
          clamp(point[1] + shift[1], 18, bounds.height - 18),
        ]))
      } else {
        pan([viewport.offset[0] + shift[0], viewport.offset[1] + shift[1]])
      }
    } else if (event.key === '+' || event.key === '=' || event.key === '-') {
      event.preventDefault()
      zoom(event.key === '-' ? -1 : 1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      setViewport(defaultViewport)
    } else if (event.key === 'Escape') {
      setTarget(undefined)
    }
  }

  function switchEndpoints() {
    setFrom(to)
    setTo(from)
    setTarget(undefined)
  }

  function pinStyle(point: Point) {
    return { left: `${point[0] / bounds.width * 100}%`, top: `${point[1] / bounds.height * 100}%` }
  }

  function locationHandle(kind: Endpoint, point: Point) {
    const description = kind === 'from' ? 'Откуда' : 'Куда'
    return (
      <button type="button" className={`nm-map-endpoint nm-map-endpoint--${kind}`} data-map-pin={kind}
        aria-label={endpointLabels[kind]} aria-pressed={target === kind} style={pinStyle(point)}
        onClick={event => { if (event.detail === 0) setTarget(current => current === kind ? undefined : kind) }}>
        {kind === 'from' ? 'A' : 'B'}
        <span>{description}</span>
      </button>
    )
  }

  return (
    <section className="nm-map" aria-label="Карта и маршруты">
      <div className="nm-map-overview">
        <div className="nm-map-board" tabIndex={0} role="region" ref={board} aria-label="Интерактивная карта"
          data-placing={target || undefined} data-zoomed={viewport.zoom > 1 || undefined} onKeyDown={handleKeys}
          onPointerDown={startGesture} onPointerMove={moveGesture} onPointerUp={finishGesture}
          onPointerCancel={finishGesture} onLostPointerCapture={finishGesture}>
          <div className="nm-map-world" ref={layer} style={{
            transform: `translate(${viewport.offset[0]}px, ${viewport.offset[1]}px) scale(${viewport.zoom})`,
            '--nm-map-scale-inverse': 1 / viewport.zoom,
          } as CSSProperties}>
            <canvas ref={canvas} aria-hidden="true" />
            <span className="nm-map-river">Река Северная</span>
            {stopIds.map(id => {
              const place = stops[id]
              const Icon = place.icon
              if (samePoint(place.point, startPoint) || samePoint(place.point, endPoint)) return null
              return (
                <button key={id} type="button" className="nm-map-marker" aria-label={`На карте: ${place.name}`}
                  style={pinStyle(place.point)} onClick={() => selectPlace(id)}>
                  <Icon size={15} aria-hidden="true" />
                  <span>{place.label}</span>
                </button>
              )
            })}
            {locationHandle('from', startPoint)}
            {locationHandle('to', endPoint)}
          </div>
          <span className="nm-map-tag"><MapPin size={14} aria-hidden="true" /> Демо-карта</span>
          <div className="nm-map-tools" role="group" aria-label="Управление картой">
            <button type="button" onClick={() => zoom(1)} disabled={viewport.zoom === zoomLevels[zoomLevels.length - 1]} aria-label="Приблизить карту"><Plus size={19} aria-hidden="true" /></button>
            <button type="button" onClick={() => zoom(-1)} disabled={viewport.zoom === zoomLevels[0]} aria-label="Отдалить карту"><Minus size={19} aria-hidden="true" /></button>
            <button type="button" onClick={() => setViewport(defaultViewport)} aria-label="Вернуть карту к исходному виду"><LocateFixed size={18} aria-hidden="true" /></button>
          </div>
          <p className="nm-map-hint" aria-live="polite">
            {target
              ? `Коснитесь карты, чтобы поставить точку ${target === 'from' ? 'A' : 'B'}`
              : viewport.zoom > 1 ? 'Перетащите карту или точки' : 'Перетащите A или B'}
          </p>
        </div>
        <div className="nm-map-itinerary">
          <div className="nm-map-route-summary">
            <div className="nm-map-panel-head">
              <h2>Ваш маршрут</h2>
              <div className="nm-map-route" aria-live="polite">
                {validRoute && <p className="nm-map-metrics"><strong>{route.minutes} мин</strong><span>{formatDistance(route.km)}</span></p>}
              </div>
            </div>
            <div className="nm-map-route" aria-live="polite">
              {validRoute
                ? <p className="nm-map-destination"><span>{from.address.trim()}</span><ArrowRight size={14} aria-hidden="true" /><strong>{to.address.trim()}</strong></p>
                : <p className="nm-map-destination">Укажите два разных адреса маршрута.</p>}
            </div>
            <div className="nm-map-modes" role="group" aria-label="Способ передвижения">
              <button type="button" aria-pressed={mode === 'car'} onClick={() => setMode('car')}><CarFront size={16} aria-hidden="true" /> На машине</button>
              <button type="button" aria-pressed={mode === 'walk'} onClick={() => setMode('walk')}><Footprints size={16} aria-hidden="true" /> Пешком</button>
            </div>
            <button className="nm-map-taxi" type="button" disabled={!validRoute} onClick={() => onTaxi({ from: normalizeAddress(from.address), to: normalizeAddress(to.address) })}>
              <CarFront size={18} aria-hidden="true" /> Вызвать такси <ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>
          <div className="nm-map-addresses">
            <div className="nm-map-panel-head">
              <h2>Адреса</h2>
              <button type="button" className="nm-map-icon-btn" onClick={switchEndpoints} aria-label="Поменять адреса местами"><ArrowDownUp size={19} aria-hidden="true" /></button>
            </div>
            <div className="nm-map-fields">
              <div className="nm-map-field-row">
                <AddressField label="Откуда" value={from.address} required onChange={address => setFrom(pointForAddress(address, from.point))} />
                <button type="button" aria-pressed={target === 'from'} className="nm-map-icon-btn" onClick={() => choosePoint('from')} aria-label="Указать отправление на карте"><MapPin size={18} aria-hidden="true" /></button>
              </div>
              <div className="nm-map-field-row">
                <AddressField label="Куда" value={to.address} required onChange={address => setTo(pointForAddress(address, to.point))} />
                <button type="button" aria-pressed={target === 'to'} className="nm-map-icon-btn" onClick={() => choosePoint('to')} aria-label="Указать назначение на карте"><MapPin size={18} aria-hidden="true" /></button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <h2 className="nm-map-places-title">Места рядом</h2>
      <div className="nm-map-places" role="group" aria-label="Места района">
        {stopIds.map(id => {
          const place = stops[id]
          const Icon = place.icon
          return (
            <button key={id} type="button" className="nm-map-place" aria-pressed={normalize(to.address) === normalize(place.name)} aria-label={place.name} onClick={() => selectPlace(id)}>
              <span className="nm-map-place-icon"><Icon size={19} aria-hidden="true" /></span>
              <span className="nm-map-place-copy"><strong>{place.name}</strong><span>{place.hint}</span></span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          )
        })}
      </div>
    </section>
  )
}
