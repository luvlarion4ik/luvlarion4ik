import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import {
  ArrowDown, ArrowUp, Check, ChevronDown, GripVertical, LayoutGrid, List, Rows3, SlidersHorizontal, X,
} from 'lucide-react'
import { appearancePresets, type MenuAppearance, type MenuSectionId } from './appearance'
import ColorWheel from './launch/ColorWheel'
import './appearance-panel.css'

type PanelTab = 'view' | 'order' | 'text'
type PaletteKey = keyof MenuAppearance['palette']

export interface AppearanceSection {
  id: MenuSectionId
  label: string
  tasks: { id: string; label: string }[]
}

interface Props {
  value: MenuAppearance
  sections: AppearanceSection[]
  onChange: (value: MenuAppearance) => void
  onClose: () => void
  onReset: () => void
}

const tabs: { id: PanelTab; label: string }[] = [
  { id: 'view', label: 'Вид' },
  { id: 'order', label: 'Порядок' },
  { id: 'text', label: 'Тексты' },
]

const layouts = [
  { id: 'sections', name: 'Разделы', icon: ChevronDown },
  { id: 'tiles', name: 'Плитки', icon: LayoutGrid },
  { id: 'list', name: 'Список', icon: List },
  { id: 'compact', name: 'Компактный', icon: Rows3 },
] as const

const colorLabels: Record<PaletteKey, string> = {
  accent: 'Акцент',
  surface: 'Фон',
  ink: 'Текст',
}

const sliders = [
  { key: 'radius', label: 'Скругление', min: 0, max: 28, unit: ' px' },
  { key: 'scale', label: 'Размер текста', min: 85, max: 125, unit: '%' },
  { key: 'spacing', label: 'Отступы', min: 70, max: 135, unit: '%' },
] as const

function ColorControl({ label, value, onChange }: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  const [draft, setDraft] = useState<string>()
  return <div className="nm-appearance-color">
    <label>
      <span>{label}</span>
      <input type="color" value={value} onChange={event => {
        setDraft(undefined)
        onChange(event.target.value)
      }} />
    </label>
    <input type="text" className="nm-appearance-hex" aria-label={`Код цвета: ${label}`}
      value={draft ?? value.toUpperCase()} maxLength={7} autoComplete="off" spellCheck={false} onBlur={() => setDraft(undefined)}
      onChange={event => {
        const code = event.target.value.replace(/[^#\da-f]/gi, '')
        const hex = code.startsWith('#') ? code : `#${code}`
        if (/^#[\da-f]{6}$/i.test(hex)) {
          setDraft(undefined)
          onChange(hex.toLowerCase())
        } else {
          setDraft(code)
        }
      }} />
  </div>
}

interface DragGesture {
  id: string
  pointerId: number
  centers: number[]
  startCenter: number
  offset: number
  startY: number
  moved?: boolean
}

export default function AppearancePanel({ value, sections, onChange, onClose, onReset }: Props) {
  const panelId = useId()
  const [tab, setTab] = useState<PanelTab>('view')
  const [wheelField, setWheelField] = useState<PaletteKey>('accent')
  const [selectedSection, setSection] = useState<MenuSectionId>()
  const [selectedTask, setTask] = useState<string>()
  const [orderScope, setOrderScope] = useState<MenuSectionId | 'sections'>('sections')
  const [dragging, setDragging] = useState<string>()
  const [announcement, setAnnouncement] = useState('')
  const list = useRef<HTMLOListElement>(null)
  const gesture = useRef<DragGesture | undefined>(undefined)
  const currentValue = useRef(value)
  currentValue.current = value

  const section = sections.find(item => item.id === selectedSection) ?? sections[0]
  const task = section?.tasks.find(item => item.id === selectedTask) ?? section?.tasks[0]
  const sectionLabel = (id: MenuSectionId) => value.sectionTitles[id] || sections.find(item => item.id === id)?.label || id
  const taskLabel = (item: { id: string; label: string }) => value.taskTitles[item.id] || item.label
  const orderSection = sections.find(item => item.id === orderScope)
  const items = orderSection?.tasks ?? []
  const getTaskOrder = (config: MenuAppearance) => {
    const ids = items.map(item => item.id)
    const saved = orderSection ? config.taskOrder[orderSection.id] : undefined
    const savedIds = saved?.filter(id => ids.includes(id)) ?? []
    return [...new Set([...savedIds, ...ids])]
  }
  const order = orderSection ? getTaskOrder(value) : value.order
  const orderLabel = (id: string) => {
    if (!orderSection) return sectionLabel(id as MenuSectionId)
    const item = items.find(task => task.id === id)
    return item ? taskLabel(item) : id
  }

  function set<K extends keyof MenuAppearance>(key: K, next: MenuAppearance[K]) {
    const nextValue = { ...currentValue.current, [key]: next }
    currentValue.current = nextValue
    onChange(nextValue)
  }

  function reorder<T extends string>(ordered: T[], id: string, to: number) {
    const from = ordered.findIndex(item => item === id)
    if (from === to || to < 0 || to >= ordered.length || from < 0) return
    const next = ordered.slice()
    next.splice(from, 1)
    next.splice(to, 0, ordered[from])
    return next
  }

  function move(id: string, to: number) {
    const config = currentValue.current
    if (orderSection) {
      const next = reorder(getTaskOrder(config), id, to)
      if (!next) return
      set('taskOrder', { ...config.taskOrder, [orderSection.id]: next })
      setAnnouncement(`${orderLabel(id)} — позиция ${to + 1} из ${next.length}`)
    } else {
      const next = reorder(config.order, id, to)
      if (!next) return
      set('order', next)
      setAnnouncement(`${orderLabel(id)} — позиция ${to + 1} из ${next.length}`)
    }
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, id: string) {
    const target = list.current
    if (event.button !== 0 || !target || gesture.current) return
    const offset = target.getBoundingClientRect().top
    const centers = Array.from(target.children, row => {
      const { top, height } = row.getBoundingClientRect()
      return top - offset + height / 2
    })
    const startCenter = centers[order.findIndex(item => item === id)]
    if (startCenter === undefined) return
    gesture.current = { id, pointerId: event.pointerId, centers, startCenter, offset, startY: event.clientY }
    target.setPointerCapture(event.pointerId)
    setDragging(id)
  }

  function drag(event: PointerEvent<HTMLOListElement>) {
    const current = gesture.current
    if (!current || event.pointerId !== current.pointerId) return
    const offset = event.currentTarget.getBoundingClientRect().top
    const delta = event.clientY - current.startY + current.offset - offset
    if (!current.moved && Math.abs(delta) < 5) return
    current.moved = true
    const nextCenter = current.startCenter + delta
    const nextIndex = current.centers.findIndex((center, index) => {
      const after = current.centers[index + 1]
      return after === undefined || nextCenter < (center + after) / 2
    })
    if (nextIndex !== -1) move(current.id, nextIndex)
  }

  function clearDrag() {
    gesture.current = undefined
    setDragging(undefined)
  }

  function endDrag(event: PointerEvent<HTMLOListElement>) {
    if (gesture.current?.pointerId === event.pointerId) clearDrag()
  }

  function handleReorderKey(event: KeyboardEvent<HTMLButtonElement>, id: string, index: number) {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    event.preventDefault()
    const target = event.currentTarget
    move(id, index + (event.key === 'ArrowUp' ? -1 : 1))
    requestAnimationFrame(() => target.focus({ preventScroll: true }))
  }

  return <aside className="nm-appearance-panel" aria-labelledby={`${panelId}-title`}>
    <header className="nm-appearance-header">
      <span className="nm-appearance-heading-icon"><SlidersHorizontal size={19} aria-hidden="true" /></span>
      <h2 id={`${panelId}-title`}>Точная настройка</h2>
      <button type="button" aria-label="Закрыть настройки" className="nm-appearance-icon-button" onClick={onClose}><X size={19} aria-hidden="true" /></button>
    </header>
    <div className="nm-appearance-tabs" role="group" aria-label="Разделы настроек">
      {tabs.map(item => <button type="button" key={item.id} aria-pressed={tab === item.id} onClick={() => { clearDrag(); setTab(item.id) }}>{item.label}</button>)}
    </div>
    <div className="nm-appearance-content">
      {tab === 'view' && <>
        <fieldset className="nm-appearance-fieldset">
          <legend>Формат меню</legend>
          <div className="nm-appearance-layouts">
            {layouts.map(({ id, name, icon: Icon }) => <button type="button" key={id}
              aria-pressed={value.layout === id} onClick={() => set('layout', id)}>
              <Icon size={17} aria-hidden="true" /> {name}
            </button>)}
          </div>
        </fieldset>
        <fieldset className="nm-appearance-fieldset">
          <legend>Цветовая палитра</legend>
          <div className="nm-appearance-presets">
            {appearancePresets.map(preset => {
              const palette = preset.colors
              const selected = (Object.keys(colorLabels) as PaletteKey[]).every(key => palette[key] === value.palette[key])
              return <button key={preset.id} type="button" aria-pressed={selected} onClick={() => set('palette', { ...palette })}>
                <i style={{ background: palette.accent }} aria-hidden="true" />
                {preset.name}
              </button>
            })}
          </div>
          <div className="nm-appearance-colors">
            {(Object.entries(colorLabels) as [PaletteKey, string][]).map(([key, label]) => <ColorControl key={key}
              label={label} value={value.palette[key]} onChange={color => set('palette', { ...currentValue.current.palette, [key]: color })} />)}
          </div>
          <details className="nm-appearance-wheel">
            <summary>Цветовой круг</summary>
            <label>Назначение цвета<select value={wheelField} onChange={event => setWheelField(event.currentTarget.value as PaletteKey)}>
              <option value="accent">Акцент · основные кнопки и действия</option>
              <option value="surface">Фон · поверхности меню</option>
              <option value="ink">Текст · заголовки и подписи</option>
            </select></label>
            <ColorWheel label={colorLabels[wheelField]} value={value.palette[wheelField]} onChange={color => set('palette', { ...currentValue.current.palette, [wheelField]: color })} />
          </details>
        </fieldset>
        <fieldset className="nm-appearance-fieldset">
          <legend>Размеры</legend>
          <div className="nm-appearance-sliders">
            {sliders.map(({ key, label, min, max, unit }) => <div className="nm-appearance-slider" key={key}>
              <label htmlFor={`${panelId}-${key}`}>{label}</label><output htmlFor={`${panelId}-${key}`}>{value[key]}{unit}</output>
              <input id={`${panelId}-${key}`} type="range" min={min} max={max} value={value[key]} onChange={event => set(key, event.target.valueAsNumber)} />
            </div>)}
          </div>
          <label className="nm-appearance-description-toggle">
            <input type="checkbox" checked={value.showDescriptions} onChange={event => set('showDescriptions', event.target.checked)} />
            <span>Показывать описания</span>
          </label>
        </fieldset>
      </>}
      {tab === 'order' && <div className="nm-appearance-order">
        <label className="nm-appearance-order-scope">Что переместить<select value={orderScope} onChange={event => {
          clearDrag()
          setOrderScope(event.target.value as MenuSectionId | 'sections')
        }}>
          <option value="sections">Разделы</option>
          {sections.map(item => <option key={item.id} value={item.id}>{sectionLabel(item.id)}</option>)}
        </select></label>
        <p id={`${panelId}-reorder-hint`}>Перетащите элемент за ручку или используйте стрелки.</p>
        <ol ref={list} onPointerMove={drag} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag} aria-label={orderSection ? 'Порядок пунктов' : 'Порядок разделов'}>
          {order.map((id, index) => <li key={id} data-dragging={dragging === id || undefined}>
            <button type="button" className="nm-appearance-icon-button nm-appearance-grip" aria-label={`Перетащить: ${orderLabel(id)}`}
              aria-describedby={`${panelId}-reorder-hint`} onPointerDown={event => startDrag(event, id)}
              onKeyDown={event => handleReorderKey(event, id, index)}><GripVertical size={19} aria-hidden="true" /></button>
            <strong>{orderLabel(id)}</strong>
            <button type="button" className="nm-appearance-icon-button" aria-label={`Поднять: ${orderLabel(id)}`}
              disabled={index === 0} onClick={() => move(id, index - 1)}><ArrowUp size={15} aria-hidden="true" /></button>
            <button type="button" className="nm-appearance-icon-button" aria-label={`Опустить: ${orderLabel(id)}`}
              disabled={index === order.length - 1} onClick={() => move(id, index + 1)}><ArrowDown size={15} aria-hidden="true" /></button>
          </li>)}
        </ol>
        <span className="nm-appearance-visually-hidden" role="status">{announcement}</span>
      </div>}
      {tab === 'text' && <>
        <fieldset className="nm-appearance-fieldset nm-appearance-text">
          <legend>Главный экран</legend>
          <label>Заголовок меню<input value={value.title} maxLength={72} onChange={event => set('title', event.target.value)} /></label>
          <label>Подзаголовок меню<textarea value={value.subtitle} rows={2} maxLength={120} onChange={event => set('subtitle', event.target.value)} /></label>
        </fieldset>
        {section && <fieldset className="nm-appearance-fieldset nm-appearance-text">
          <legend>Подписи в меню</legend>
          <label>Раздел<select value={section.id} onChange={event => {
            setSection(event.target.value as MenuSectionId)
            setTask(undefined)
          }}>{sections.map(item => <option key={item.id} value={item.id}>{sectionLabel(item.id)}</option>)}</select></label>
          <label>Название раздела<input value={value.sectionTitles[section.id] ?? section.label} maxLength={58}
            onChange={event => set('sectionTitles', { ...currentValue.current.sectionTitles, [section.id]: event.target.value })} /></label>
          {task && <>
            <label>Пункт меню<select value={task.id} onChange={event => setTask(event.target.value)}>
              {section.tasks.map(item => <option key={item.id} value={item.id}>{taskLabel(item)}</option>)}
            </select></label>
            <label>Название пункта<input value={value.taskTitles[task.id] ?? task.label} maxLength={72}
              onChange={event => set('taskTitles', { ...currentValue.current.taskTitles, [task.id]: event.target.value })} /></label>
          </>}
        </fieldset>}
      </>}
    </div>
    <footer className="nm-appearance-footer">
      <button type="button" className="nm-appearance-reset" onClick={onReset}>Сбросить</button>
      <button type="button" className="nm-appearance-done" onClick={onClose}><Check size={17} aria-hidden="true" /> Готово</button>
    </footer>
  </aside>
}
