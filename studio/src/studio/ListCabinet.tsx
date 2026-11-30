import { ArrowLeft, ArrowUpRight, Check, Copy, Flower2, Inbox, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { isLocalOnlyOrigin, readListShop, saveListPrice, storefrontUrl, type ListShop } from './listShop'
import { rubles } from './pricing'
import { useStudioAccount } from './cabinet'
import { exampleImage } from './project'
import './list-cabinet.css'

const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

function PriceEditor({ shop, onSaved }: { shop: ListShop; onSaved: (next: ListShop) => void }) {
  const [price, setPrice] = useState(String(shop.price))
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [failed, setFailed] = useState(false)
  async function save(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    try {
      onSaved(await saveListPrice(Number(price)))
      setFailed(false)
      setMessage('Цена обновлена на витрине.')
    } catch (error) {
      setFailed(true)
      setMessage(error instanceof Error ? error.message : 'Не удалось сохранить цену.')
    } finally { setBusy(false) }
  }
  useEffect(() => { setPrice(String(shop.price)) }, [shop.price])
  return <form onSubmit={save} className="lc-price">
    <label htmlFor="lc-price">Цена букета «Белый сад», ₽</label>
    <div><input id="lc-price" type="number" min="1" max="10000000" step="1" required value={price} disabled={busy}
      onChange={event => { setPrice(event.target.value); setMessage('') }} />
      <button type="submit" disabled={busy || Number(price) === shop.price}>{busy ? 'Сохраняем…' : 'Сохранить'}</button></div>
    {message && <small role={failed ? 'alert' : 'status'}>{message}</small>}
  </form>
}

function StoreLink({ id }: { id: string }) {
  const url = storefrontUrl(id)
  const field = useRef<HTMLInputElement>(null)
  const [hint, setHint] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setHint('Ссылка скопирована.')
    } catch {
      field.current?.focus()
      field.current?.select()
      setHint('Ссылка выделена. Скопируйте её и отправьте на телефон.')
    }
  }
  return <div className="lc-share">
    <label htmlFor="lc-address">Ссылка для покупателя</label>
    <div><input ref={field} id="lc-address" value={url} readOnly onFocus={event => event.target.select()} />
      <button type="button" onClick={copy} aria-label="Скопировать ссылку для покупателя"><Copy size={17} /></button></div>
    <small role="status">{hint || (isLocalOnlyOrigin() ? 'Для проверки с телефона откройте студию по сетевому адресу компьютера.' : 'Этот адрес можно открыть с телефона.')}</small>
    <a className="lc-store-link" href={url} target="_blank" rel="noreferrer">Открыть витрину <ArrowUpRight size={15} /></a>
  </div>
}

export default function ListCabinet() {
  const account = useStudioAccount()
  const [shop, setShop] = useState<ListShop | null | undefined>(undefined)
  const [error, setError] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const request = useRef<AbortController | null>(null)

  const refresh = useCallback(async () => {
    if (request.current) return
    const controller = new AbortController()
    request.current = controller
    setRefreshing(true)
    try {
      const next = await readListShop(controller.signal)
      if (!controller.signal.aborted) { setShop(next); setError('') }
    } catch (reason) {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Не удалось загрузить заявки.')
    } finally {
      if (request.current === controller) { request.current = null; setRefreshing(false) }
    }
  }, [])
  useEffect(() => {
    document.title = 'Заявки мастерской «Лист» · DevLarion Studio'
    void refresh()
    function onVisible() { if (!document.hidden) void refresh() }
    const timer = window.setInterval(onVisible, 5000)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
      request.current?.abort()
      request.current = null
    }
  }, [refresh])

  function saved(next: ListShop) {
    request.current?.abort()
    request.current = null
    setRefreshing(false)
    setShop(next)
    setError('')
  }
  return <main className="lc">
    <header className="lc-top"><div><a href="/"><Flower2 size={22} /> DevLarion Studio</a><a className="lc-account" href={account.href}>Аккаунт DevLarion <ArrowUpRight size={15} /></a></div></header>
    <div className="lc-wrap">
      <a className="lc-back" href="/#list-studio"><ArrowLeft size={16} /> В студию</a>
      <div className="lc-heading"><p>Цветочная мастерская</p><h1>Кабинет «Листа»</h1></div>
      {error && <div className="lc-notice" role="alert">{error} <button type="button" onClick={() => void refresh()}>Повторить</button></div>}
      {shop === undefined && !error && <p role="status">Открываем кабинет…</p>}
      {shop === null && <section className="lc-empty-start"><Flower2 size={30} /><h2>Создайте свою витрину «Лист»</h2><p>Выберите цену первого букета и откройте витрину. Здесь появятся заявки её покупателей.</p>
        <a className="lc-store-link" href="/#list-studio">Взять шаблон <ArrowUpRight size={16} /></a></section>}
      {shop && <div className="lc-layout">
        <aside className="lc-shop">
          <div className="lc-photo"><img src={exampleImage('list')} alt="Белые тюльпаны из каталога мастерской" /></div>
          <div className="lc-shop-body"><p className="lc-online"><Check size={15} /> Витрина открыта</p>
            <PriceEditor shop={shop} onSaved={saved} /><StoreLink id={shop.id} />
          </div>
        </aside>
        <section className="lc-inbox" aria-labelledby="lc-inbox-title">
          <header><h2 id="lc-inbox-title">Входящие заявки <span>{shop.leads.length}</span></h2>
            <button type="button" aria-label="Обновить заявки" title="Обновить заявки" disabled={refreshing} onClick={() => void refresh()}><RefreshCw size={17} /></button></header>
          {shop.leads.length === 0 ? <div className="lc-zero"><Inbox size={32} /><h3>Заявок пока нет</h3>
            <p>Откройте ссылку покупателя, выберите букет и оставьте контакт. Первая заявка появится здесь автоматически.</p></div>
          : <ul>{shop.leads.map(lead => <li key={lead.id}>
            <div><h3>{lead.itemName}</h3><strong>{rubles(lead.price)}</strong></div>
            <div><span className="lc-contact">{lead.contact}</span><time dateTime={lead.createdAt}>{dateFormat.format(new Date(lead.createdAt))}</time></div>
          </li>)}</ul>}
          <p className="lc-privacy">Кабинет открывается в браузере, где вы создали витрину. По ссылке покупателя доступен только каталог и форма заказа.</p>
        </section>
      </div>}
    </div>
  </main>
}
