import { useEffect, useRef, useState, type ClipboardEvent, type DragEvent } from 'react'
import { ImagePlus, Trash2, UploadCloud } from 'lucide-react'
import { api, shrinkImage, type AppState, type Asset } from './appTypes'

type Zone = { kind: 'photo' | 'reference'; title: string; hint: string; limit: number }
const zones: Zone[] = [
  { kind: 'photo', title: 'Ваши фото', hint: 'Логотип, интерьер, товары, команда. Попадут на страницу как есть.', limit: 16 },
  { kind: 'reference', title: 'Сайты, которые нравятся', hint: 'Загрузите скриншоты или вставьте их из буфера (Ctrl+V). Studio возьмёт настроение, цвета и композицию, но не скопирует чужой текст и картинки.', limit: 4 },
]

function Thumb({ appId, asset, onRemove, onCaption }: { appId: string; asset: Asset; onRemove: () => void; onCaption: (caption: string) => void }) {
  const [caption, setCaption] = useState(asset.caption)
  useEffect(() => setCaption(asset.caption), [asset.caption])
  return (
    <li className="am-item">
      <img src={`/api/studio/apps/${appId}/assets/${asset.name}`} alt={asset.caption || 'Загруженное изображение'} loading="lazy" />
      <input type="text" value={caption} maxLength={140} aria-label="Подпись к изображению"
        placeholder={asset.kind === 'photo' ? 'Что на фото' : 'Что здесь нравится'}
        onChange={event => setCaption(event.target.value)} onBlur={() => caption !== asset.caption && onCaption(caption)} />
      <button type="button" className="am-remove" onClick={onRemove} aria-label="Удалить изображение"><Trash2 size={15} aria-hidden="true" /></button>
    </li>
  )
}

export default function AppMaterials({ app, ensureApp, setApp, active }: {
  app: AppState | null; ensureApp: () => Promise<AppState>; setApp: (app: AppState) => void; active: boolean
}) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<string>('')
  const [over, setOver] = useState('')
  const input = useRef<Record<string, HTMLInputElement | null>>({})

  async function add(files: File[], kind: Zone['kind']) {
    setError('')
    const wanted = zones.find(zone => zone.kind === kind)!
    let current = app
    for (const file of files) {
      if (!file.type.startsWith('image/')) { setError('Подойдут только изображения: JPEG, PNG, WebP.'); continue }
      if ((current?.assets ?? []).filter(item => item.kind === kind).length >= wanted.limit) { setError(`Больше ${wanted.limit} файлов в этом разделе не поместится.`); break }
      setBusy(kind)
      try {
        const ready = current ?? await ensureApp()
        const blob = await shrinkImage(file)
        const response = await fetch(`/api/studio/apps/${ready.id}/assets?kind=${kind}&caption=`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/octet-stream' }, body: blob })
        const body = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(typeof body.error === 'string' ? body.error : 'Не удалось загрузить файл.')
        current = body as AppState
        setApp(current)
      } catch (caught) {
        const message = (caught as Error).message
        setError(/createImageBitmap|decode|source image/i.test(message) ? 'Не удалось прочитать файл. Если это HEIC с iPhone, сохраните его как JPEG.' : message)
      } finally { setBusy('') }
    }
  }

  // Screenshots are usually pasted: Ctrl+V while this tab is open adds them as examples.
  useEffect(() => {
    if (!active) return
    const onPaste = (event: Event) => {
      const files = [...((event as unknown as ClipboardEvent).clipboardData?.files ?? [])].filter(file => file.type.startsWith('image/'))
      if (files.length) { event.preventDefault(); void add(files, 'reference') }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  })

  const drop = (kind: Zone['kind']) => (event: DragEvent) => { event.preventDefault(); setOver(''); void add([...event.dataTransfer.files], kind) }

  async function remove(asset: Asset) {
    if (!app) return
    try { setApp(await api(`/api/studio/apps/${app.id}/assets/${asset.name}`, { method: 'DELETE' })) } catch (caught) { setError((caught as Error).message) }
  }
  async function caption(asset: Asset, value: string) {
    if (!app) return
    try { setApp(await api(`/api/studio/apps/${app.id}/assets/${asset.name}`, { method: 'POST', body: JSON.stringify({ caption: value }) })) } catch (caught) { setError((caught as Error).message) }
  }

  return (
    <div className="am-panel">
      {zones.map(zone => {
        const items = (app?.assets ?? []).filter(asset => asset.kind === zone.kind)
        return (
          <section key={zone.kind} className="am-zone" aria-label={zone.title}>
            <h3>{zone.title} <small>{items.length} из {zone.limit}</small></h3>
            <p>{zone.hint}</p>
            <div className="am-drop" data-over={over === zone.kind || undefined}
              onDragOver={event => { event.preventDefault(); setOver(zone.kind) }} onDragLeave={() => setOver('')} onDrop={drop(zone.kind)}>
              <UploadCloud size={22} aria-hidden="true" />
              <span>{busy === zone.kind ? 'Загружаем…' : 'Перетащите сюда или'}</span>
              <button type="button" className="ab-ghost" disabled={busy === zone.kind} onClick={() => input.current[zone.kind]?.click()}><ImagePlus size={16} aria-hidden="true" /> Выбрать файлы</button>
              <input ref={element => { input.current[zone.kind] = element }} type="file" accept="image/jpeg,image/png,image/webp,image/*" multiple hidden
                onChange={event => { void add([...(event.target.files ?? [])], zone.kind); event.target.value = '' }} />
            </div>
            {items.length > 0 && app && (
              <ul className="am-grid">
                {items.map(asset => <Thumb key={asset.name} appId={app.id} asset={asset} onRemove={() => void remove(asset)} onCaption={value => void caption(asset, value)} />)}
              </ul>
            )}
          </section>
        )
      })}
      {error && <p className="ab-error" role="alert">{error}</p>}
      <p className="am-note">Фото сжимаются прямо в браузере, поэтому загрузка быстрая. Чтобы Studio учла новые материалы в уже собранной версии, отправьте правку, например «добавь фото салона в галерею».</p>
    </div>
  )
}
