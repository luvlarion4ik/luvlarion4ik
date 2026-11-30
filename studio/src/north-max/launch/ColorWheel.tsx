import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import './launch-design.css'

export interface HsvColor { hue: number; saturation: number; brightness: number }
const fullCircle = 360

function hueWithinCircle(hue: number) {
  return (hue + fullCircle) % fullCircle
}

export function colorToHsv(hex: string): HsvColor {
  const sane = /^#[0-9a-f]{6}$/i.test(hex) ? hex : '#1f6dc2'
  const [r, g, b] = [1, 3, 5].map(offset => parseInt(sane.slice(offset, offset + 2), 16) / 255)
  const largest = Math.max(r, g, b)
  const smallest = Math.min(r, g, b)
  const delta = largest - smallest
  const saturation = largest === 0 ? 0 : delta / largest
  let sector = 0
  if (delta) {
    if (largest === r) sector = (g - b) / delta
    else if (largest === g) sector = (b - r) / delta + 2
    else sector = (r - g) / delta + 4
  }
  return { hue: hueWithinCircle(sector * 60), saturation, brightness: largest }
}

function hsvToHex({ hue, saturation, brightness }: HsvColor) {
  const position = hue / 60
  const chroma = saturation * brightness
  const second = chroma * (1 - Math.abs((position % 2) - 1))
  const match = brightness - chroma
  const sectors = [[chroma, second, 0], [second, chroma, 0], [0, chroma, second], [0, second, chroma], [second, 0, chroma], [chroma, 0, second]]
  return '#' + sectors[Math.floor(position) % 6].map(channel => Math.round((channel + match) * 255).toString(16).padStart(2, '0')).join('')
}

export function colorContrast(first: string, second: string) {
  function luminance(hex: string) {
    const values = [1, 3, 5].map(offset => parseInt(hex.slice(offset, offset + 2), 16) / 255)
      .map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4)
    return values[0] * .2126 + values[1] * .7152 + values[2] * .0722
  }
  const left = luminance(first)
  const right = luminance(second)
  return (Math.max(left, right) + .05) / (Math.min(left, right) + .05)
}

export default function ColorWheel({ label, value, onChange }: { label: string; value: string; onChange: (hex: string) => void }) {
  const converted = colorToHsv(value)
  const external = useRef(value)
  const previousHue = useRef(converted.hue)
  const [draft, setDraft] = useState<{ text: string; value: string }>()
  const [gesture, setGesture] = useState<{ value: string; hsv: HsvColor }>()
  const hsv = gesture?.value === value ? gesture.hsv : converted
  const hue = hsv.saturation === 0 && external.current === value ? previousHue.current : hsv.hue
  const angle = hue * Math.PI / 180
  const offset = hsv.saturation * 49

  function change(next: HsvColor) {
    const hex = hsvToHex(next)
    external.current = hex
    previousHue.current = next.hue
    setDraft(undefined)
    setGesture({ value: hex, hsv: next })
    onChange(hex)
  }

  function pick(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - bounds.left - bounds.width / 2
    const y = event.clientY - bounds.top - bounds.height / 2
    const saturation = Math.min(1, Math.hypot(x, y) / (bounds.width / 2))
    change({
      hue: saturation < .01 ? hue : hueWithinCircle(Math.atan2(x, -y) * 180 / Math.PI),
      saturation,
      brightness: hsv.brightness,
    })
  }

  function steer(event: KeyboardEvent<HTMLDivElement>) {
    const directions: Record<string, [number, number]> = {
      ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, .05], ArrowDown: [0, -.05],
    }
    const direction = directions[event.key]
    if (!direction) return
    event.preventDefault()
    const multiplier = event.shiftKey ? 4 : 1
    change({
      hue: hueWithinCircle(hue + direction[0] * multiplier),
      saturation: Math.max(0, Math.min(1, hsv.saturation + direction[1] * multiplier)),
      brightness: hsv.brightness,
    })
  }

  const hex = draft?.value === value ? draft.text : value.toUpperCase()

  return <div className="nm-color-wheel">
    <div className="nm-color-wheel-target" role="slider" tabIndex={0} aria-label={`Цветовое колесо: ${label}`}
      aria-valuemin={0} aria-valuemax={359} aria-valuenow={Math.min(359, Math.round(hue))}
      aria-valuetext={`Тон ${Math.round(hue)}°, насыщенность ${Math.round(hsv.saturation * 100)} %`}
      onKeyDown={steer}
      onPointerDown={event => {
        if (event.button !== 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        event.currentTarget.focus({ preventScroll: true })
        pick(event)
      }}
      onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) pick(event) }}
    >
      <span className="nm-color-wheel-shade" style={{ opacity: 1 - hsv.brightness }} />
      <span className="nm-color-wheel-cursor" style={{ left: `${50 + Math.sin(angle) * offset}%`, top: `${50 - Math.cos(angle) * offset}%`, background: value }} />
    </div>
    <p className="nm-color-wheel-hint">Перетащите точку. Стрелки ← → меняют тон, ↑ ↓ — насыщенность.</p>
    <label className="nm-color-wheel-range"><span>Яркость <small>{Math.round(hsv.brightness * 100)} %</small></span>
      <input type="range" min={0} max={100} value={Math.round(hsv.brightness * 100)} aria-label={`Яркость: ${label}`}
        onChange={event => change({ ...hsv, hue, brightness: Number(event.currentTarget.value) / 100 })} />
    </label>
    <label className="nm-color-wheel-code"><span className="nm-color-wheel-chip" style={{ background: value }} /><span>HEX</span>
      <input value={hex} maxLength={7} aria-label={`HEX: ${label}`} spellCheck={false}
        onChange={event => {
          const text = event.currentTarget.value
          if (/^#[0-9a-f]{6}$/i.test(text)) {
            setDraft(undefined)
            setGesture(undefined)
            onChange(text.toLowerCase())
          } else setDraft({ text, value })
        }} onBlur={() => setDraft(undefined)} />
    </label>
  </div>
}
