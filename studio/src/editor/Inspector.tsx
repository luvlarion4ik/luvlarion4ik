import { useState, type ChangeEvent } from 'react'
import { ArrowDown, ArrowUp, Copy, MousePointer2, SlidersHorizontal, Trash2, Upload } from 'lucide-react'
import { library, type Block, type BlockProps, type Page } from '../model'
import { blockIcons } from './icons'

type TextKey = 'title' | 'text' | 'buttonLabel' | 'targetPage' | 'items' | 'image' | 'video'
type SwitchKey = 'hideOnMobile' | 'sticky' | 'transparent' | 'showBuyButton'
const MAX_UPLOAD = 2 * 1024 * 1024

interface Props {
  block?: Block
  index: number
  count: number
  pages: Page[]
  onChange: <K extends keyof BlockProps>(key: K, value: BlockProps[K]) => void
  onBlur: () => void
  onMove: (offset: number) => void
  onDuplicate: () => void
  onRemove: () => void
}

const itemHints = {
  Header: 'Одна ссылка на строку. Формат: название|ID страницы, путь, #ID блока или полный URL.',
  Navigation: 'Одна ссылка на строку. Формат: название|ID страницы, путь, #ID блока или полный URL.',
  Footer: 'Одна ссылка на строку. Формат: название|ID страницы, путь, #ID блока или полный URL.',
  Catalog: 'Одна позиция на строку. Формат: название|цена|URL фото|описание. Укажите 0, чтобы скрыть цену.',
  Gallery: 'Одно фото на строку. Формат: URL фото|подпись.',
  Form: 'Одно название поля на строку.',
} as const

export default function Inspector({ block, index, count, pages, onChange, onBlur, onMove, onDuplicate, onRemove }: Props) {
  const [advanced, setAdvanced] = useState(false)
  const [upload, setUpload] = useState<{ blockId: string; message: string }>()
  if (!block) return <aside className="inspector" aria-label="Инспектор">
    <div className="section-heading inspector-heading"><h2>Настройки блока</h2><SlidersHorizontal size={16} /></div>
    <div className="inspector-empty"><MousePointer2 size={24} /><p>Выберите блок на холсте, чтобы изменить его настройки.</p></div>
  </aside>

  const entry = library[block.type]
  const Icon = blockIcons[block.type]
  const { props, type } = block
  const hasItems = type in itemHints
  const hasImage = type === 'Hero' || type === 'Image' || type === 'ProductCard'
  const hasButton = ['Header', 'Hero', 'Catalog', 'ProductCard', 'Cart', 'Form'].includes(type)
  const hasTarget = ['Header', 'Hero', 'Catalog'].includes(type)

  function textField(label: string, key: TextKey, multiline = false, hint?: string) {
    return <label className="field">
      <span>{label}</span>
      {multiline ? <textarea rows={key === 'items' ? 4 : 3} value={props[key]} onChange={event => onChange(key, event.target.value)} onBlur={onBlur} />
        : <input value={props[key]} onChange={event => onChange(key, event.target.value)} onBlur={onBlur} placeholder={key === 'targetPage' ? 'ID страницы, путь или URL' : undefined} />}
      {hint && <small>{hint}</small>}
    </label>
  }

  function toggle(label: string, key: SwitchKey) {
    return <label className="switch-row">
      <span>{label}</span>
      <input type="checkbox" role="switch" checked={props[key]} onChange={event => onChange(key, event.target.checked)} />
      <i aria-hidden="true" />
    </label>
  }

  function uploadMedia(event: ChangeEvent<HTMLInputElement>, key: 'image' | 'video') {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !block) return
    const blockId = block.id
    const supported = key === 'image' ? /^image\/(png|jpeg|gif|webp|avif)$/ : /^video\/(mp4|webm|ogg)$/
    if (!supported.test(file.type) || file.size > MAX_UPLOAD) {
      setUpload({ blockId, message: 'Выберите поддерживаемый файл до 2 МБ или укажите ссылку.' })
      return
    }
    setUpload({ blockId, message: '' })
    const reader = new FileReader()
    reader.onload = () => { if (typeof reader.result === 'string') onChange(key, reader.result) }
    reader.onerror = () => setUpload({ blockId, message: 'Файл не удалось прочитать.' })
    reader.readAsDataURL(file)
  }

  function mediaField(key: 'image' | 'video', label: string, accept: string) {
    const embedded = props[key].startsWith('data:')
    return <div className="media-control">
      <label className="field"><span>{label}</span><input placeholder={embedded ? 'Загруженный файл' : 'https://…'} value={embedded ? '' : props[key]} onChange={event => onChange(key, event.target.value)} onBlur={onBlur} /></label>
      <div className="media-actions">
        <label className="upload-button"><Upload size={13} /> Загрузить файл <input type="file" aria-label={`Загрузить файл: ${label}`} accept={accept} onChange={event => uploadMedia(event, key)} /></label>
        {props[key] && <button type="button" className="text-btn" onClick={() => onChange(key, '')}>Очистить</button>}
      </div>
    </div>
  }

  const itemHint = hasItems ? itemHints[type as keyof typeof itemHints] : undefined

  return <aside className="inspector" aria-label="Инспектор" key="inspector">
    <div className="section-heading inspector-heading"><h2>Настройки блока</h2><SlidersHorizontal size={16} /></div>
    <div className="inspector-scroll">
      <div className="selected-card">
        <span className="selected-icon"><Icon size={19} /></span>
        <div><strong>{entry.label}</strong><small>{entry.description}</small></div>
      </div>
      <div className="edit-tabs" role="group" aria-label="Режим настроек">
        <button type="button" aria-pressed={!advanced} onClick={() => setAdvanced(false)}>Основное</button>
        <button type="button" aria-pressed={advanced} onClick={() => setAdvanced(true)}>Расширенное</button>
      </div>
      <div className="inspector-fields">
        {advanced ? <>
          <h3>Оформление</h3>
          <div className="color-fields">
            {(['background', 'color'] as const).map((key, position) => <label className="field" key={key}>
              <span>{position === 0 ? 'Фон' : 'Цвет текста'}</span>
              <span className="color-control"><input type="color" value={props[key]} onChange={event => onChange(key, event.target.value)} onBlur={onBlur} /><code>{props[key].toUpperCase()}</code></span>
            </label>)}
          </div>
          <h3>Поведение</h3>
          {toggle('Скрыть на телефонах', 'hideOnMobile')}
          {type === 'Header' && <>{toggle('Закрепить при прокрутке', 'sticky')}{toggle('Прозрачный фон', 'transparent')}</>}
          {(type === 'ProductCard' || type === 'Catalog') && toggle('Кнопка покупки', 'showBuyButton')}
          {(type === 'Catalog' || type === 'Gallery') && <label className="field"><span>Колонки</span>
            <select value={props.columns} onChange={event => onChange('columns', Number(event.target.value))}>
              {[1, 2, 3, 4].map(value => <option value={value} key={value}>{value}</option>)}
            </select>
          </label>}
          {type === 'Hero' && mediaField('video', 'Фоновое видео', 'video/mp4,video/webm,video/ogg')}
          {hasTarget && <>
            {textField('Назначение кнопки', 'targetPage', false, 'ID страницы, путь, #ID блока или полный URL.')}
            <label className="field"><span>Выбрать страницу</span>
              <select value={pages.some(page => page.id === props.targetPage) ? props.targetPage : ''} onChange={event => onChange('targetPage', event.target.value)}>
                <option value="">Выберите страницу…</option>
                {pages.map(page => <option key={page.id} value={page.id}>{page.title}</option>)}
              </select>
            </label>
          </>}
          {hasItems && textField(type === 'Form' ? 'Поля формы' : 'Элементы', 'items', true, itemHint)}
        </> : <>
          <h3>Содержимое</h3>
          {textField('Заголовок', 'title', type === 'Hero')}
          {!['Header', 'Navigation'].includes(type) && textField(type === 'CityApp' ? 'Заголовок приложения' : 'Описание', 'text', true, type === 'Hero' ? 'Первая строка над заголовком, если есть вторая строка.' : undefined)}
          {hasButton && textField('Текст кнопки', 'buttonLabel')}
          {type === 'ProductCard' && <label className="field"><span>Цена, ₽</span><input type="number" min="0" step="1" value={props.price} onChange={event => onChange('price', Math.max(0, Number(event.target.value) || 0))} onBlur={onBlur} /></label>}
          <label className="field"><span>Шаблон блока</span>
            <select value={props.variant} onChange={event => onChange('variant', event.target.value)} onBlur={onBlur}>
              {entry.variants.map(([id, label]) => <option value={id} key={id}>{label}</option>)}
            </select>
          </label>
          {hasImage && mediaField('image', 'Изображение', 'image/png,image/jpeg,image/gif,image/webp,image/avif')}
        </>}
        {upload?.blockId === block.id && upload.message && <p className="field-error" role="alert">{upload.message}</p>}
      </div>
    </div>
    <div className="inspector-actions" aria-label="Действия с блоком">
      <button type="button" className="icon-btn" aria-label="Переместить выше" title="Переместить выше" disabled={index === 0} onClick={() => onMove(-1)}><ArrowUp size={17} /></button>
      <button type="button" className="icon-btn" aria-label="Переместить ниже" title="Переместить ниже" disabled={index >= count - 1} onClick={() => onMove(1)}><ArrowDown size={17} /></button>
      <button type="button" className="icon-btn" aria-label="Дублировать блок" title="Дублировать блок" onClick={onDuplicate}><Copy size={16} /></button>
      <button type="button" className="icon-btn delete-btn" aria-label="Удалить блок" title="Удалить блок" onClick={onRemove}><Trash2 size={16} /></button>
    </div>
  </aside>
}
