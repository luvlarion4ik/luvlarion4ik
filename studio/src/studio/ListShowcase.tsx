import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, Check, Flower2, LoaderCircle, Smartphone } from 'lucide-react'
import { isLocalOnlyOrigin, readListShop, saveListPrice, storefrontUrl, type ListLead, type ListShop } from './listShop'
import { rubles } from './pricing'
import { listCatalog } from '../../studio-server/list-catalog.mjs'
import './list-showcase.css'

const initialPrice = listCatalog[0].price

function leadLabel(lead: ListLead) {
  const date = new Date(lead.createdAt)
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(date) : 'Только что'
}

export default function ListShowcase({ focusSignal = 0, onHasShop }: { focusSignal?: number; onHasShop?: (hasShop: boolean) => void }) {
  const [shop, setShop] = useState<ListShop | null>(null)
  const [price, setPrice] = useState(String(initialPrice))
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [opened, setOpened] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)
  const dirty = useRef(false)
  const baselineLeadIds = useRef<Set<string>>(new Set())
  const hasLoaded = useRef(false)
  const requestVersion = useRef(0)
  const activeRequest = useRef<AbortController | null>(null)
  const storefrontField = useRef<HTMLInputElement>(null)

  const refresh = useCallback(async () => {
    activeRequest.current?.abort()
    const controller = new AbortController()
    activeRequest.current = controller
    const version = ++requestVersion.current
    try {
      const current = await readListShop(controller.signal)
      if (controller.signal.aborted || version !== requestVersion.current) return
      setShop(current)
      onHasShop?.(Boolean(current))
      if (current && !dirty.current) setPrice(String(current.price))
      hasLoaded.current = true
      setLoadFailed(false)
      setError('')
    } catch (cause) {
      if (controller.signal.aborted || version !== requestVersion.current) return
      if (!hasLoaded.current) setLoadFailed(true)
      setError(cause instanceof Error ? cause.message : 'Не удалось загрузить витрину. Попробуйте ещё раз.')
    } finally {
      if (version === requestVersion.current) setLoading(false)
    }
  }, [onHasShop])

  useEffect(() => { void refresh() }, [refresh])

  useEffect(() => () => activeRequest.current?.abort(), [])

  useEffect(() => {
    if (!shop || saving) return
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refresh()
    }, 4000)
    const onFocus = () => { if (document.visibilityState === 'visible') void refresh() }
    const onVisibility = () => { if (document.visibilityState === 'visible') void refresh() }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisibility)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', onFocus); document.removeEventListener('visibilitychange', onVisibility) }
  }, [shop?.id, refresh, saving])

  useEffect(() => {
    if (!focusSignal) return
    document.getElementById('list-studio')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    document.getElementById('list-price')?.focus({ preventScroll: true })
    setNotice('Основа «Лист» выбрана. Укажите цену и создайте личную витрину.')
  }, [focusSignal])

  async function save() {
    const amount = Number(price)
    if (!Number.isSafeInteger(amount) || amount < 1 || amount > 10_000_000) {
      setError('Укажите цену от 1 до 10 000 000 ₽.')
      return
    }
    setSaving(true)
    setError('')
    setNotice('')
    activeRequest.current?.abort()
    activeRequest.current = null
    const version = ++requestVersion.current
    try {
      const updated = await saveListPrice(amount)
      if (version !== requestVersion.current) return
      setShop(updated)
      onHasShop?.(true)
      setPrice(String(updated.price))
      dirty.current = false
      hasLoaded.current = true
      setLoadFailed(false)
      setNotice('Личная витрина готова. Она сохраняется за вами.')
    } catch (cause) {
      if (version !== requestVersion.current) return
      setError(cause instanceof Error ? cause.message : 'Не удалось сохранить витрину. Попробуйте ещё раз.')
    } finally {
      if (version === requestVersion.current) setSaving(false)
    }
  }

  function visitStorefront() {
    if (!shop) return
    setOpened(true)
    baselineLeadIds.current = new Set(shop.leads.map(lead => lead.id))
    window.open(storefrontUrl(shop.id), '_blank', 'noopener,noreferrer')
    setNotice('Новые заявки появятся здесь автоматически.')
  }

  async function copyStorefrontUrl() {
    if (!shop) return
    setOpened(true)
    baselineLeadIds.current = new Set(shop.leads.map(lead => lead.id))
    const url = storefrontUrl(shop.id)
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(url)
      setNotice('Ссылка скопирована. Откройте её на телефоне.')
    } catch {
      storefrontField.current?.focus()
      storefrontField.current?.select()
      setNotice('Скопируйте выделенную ссылку и откройте её на телефоне.')
    }
  }

  const newLead = opened ? shop?.leads.find(lead => !baselineLeadIds.current.has(lead.id)) : undefined
  const isActive = Boolean(shop)
  const numericPrice = Number(price) || initialPrice

  return <section className="list-showcase" id="list-studio" aria-labelledby="list-showcase-title">
    <div className="list-showcase-photo">
      <img src="/media/showcase/list.webp" alt="Букет белых тюльпанов в мастерской «Лист»" width="1440" height="960" />
      <div className="list-photo-stamp"><Flower2 size={17} /> Цветочная мастерская</div>
      <div className="list-photo-title"><span>Лист</span><p>Цветы по поводу<br />и без</p></div>
    </div>
    <div className="list-showcase-panel">
      <div className="list-panel-kicker">Личная витрина</div>
      <h2 id="list-showcase-title">Посмотрите,<br />как приходят заявки</h2>
      <p className="list-panel-copy">Настройте цену букета, откройте реальную витрину на телефоне и вернитесь за новыми обращениями.</p>
      <div className="list-product-card">
        <img src="/media/showcase/list.webp" alt="Букет «Белый сад»" />
        <div><span>Сезонная композиция</span><strong>Белый сад</strong><small>Тюльпаны и весенняя зелень</small></div>
        <b>{rubles(numericPrice)}</b>
      </div>
      <label className="list-price-field" htmlFor="list-price"><span>Ваша цена за «Белый сад»</span>
        <div><input id="list-price" type="number" inputMode="numeric" min="1" max="10000000" step="1" value={price} onChange={event => { dirty.current = true; setPrice(event.target.value) }} aria-describedby="list-price-note" disabled={loading || saving} /><span>₽</span></div>
        <small id="list-price-note">Покупатель увидит эту цену после сохранения.</small>
      </label>
      {error && <p className="list-message list-error" role="alert">{error}</p>}
      {notice && <p className="list-message" role="status">{notice}</p>}
      <div className="list-actions">
        <button className="list-primary" type="button" onClick={() => void save()} disabled={saving || loading || loadFailed}>{saving ? <><LoaderCircle size={17} /> Сохраняем…</> : isActive ? 'Сохранить цену' : 'Создать свою витрину'} <ArrowRight size={17} /></button>
        {isActive && <><button className="list-secondary" type="button" onClick={() => void visitStorefront()}><Smartphone size={17} /> Открыть витрину <ArrowUpRight size={17} /></button>
          <div className="list-url-field"><label htmlFor="list-storefront-url">Ссылка для телефона</label><div><input ref={storefrontField} id="list-storefront-url" readOnly value={shop ? storefrontUrl(shop.id) : ''} /><button type="button" onClick={() => void copyStorefrontUrl()}>Копировать</button></div>
            {isLocalOnlyOrigin() && <small className="list-local-note">Для телефона откройте студию по сетевому адресу компьютера или на рабочем домене.</small>}
          </div></>}
      </div>
      {loading && <p className="list-loading" role="status"><LoaderCircle size={15} /> Проверяем сохранённую витрину…</p>}
      {loadFailed && <button className="list-retry" type="button" onClick={() => { setLoading(true); setError(''); void refresh() }}>Повторить загрузку</button>}
      {isActive && <div className="list-lead-status" aria-live="polite">
        {newLead ? <><span className="list-lead-check"><Check size={16} /></span><div><strong>Получена новая заявка</strong><p>{newLead.itemName} · {rubles(newLead.price)} · {leadLabel(newLead)}</p></div></> : <><span className="list-lead-pulse" /><div><strong>{opened ? 'Ждём новую заявку' : `Заявок в кабинете: ${shop?.leads.length ?? 0}`}</strong><p>Проверяем новые заявки автоматически</p></div></>}
      </div>}
      <a className="list-cabinet-link" href="/?view=list-cabinet">К реальным заявкам в кабинете <ArrowUpRight size={15} /></a>
    </div>
  </section>
}
