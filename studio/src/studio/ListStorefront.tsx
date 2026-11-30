import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowDown, ArrowRight, Flower2 } from 'lucide-react'
import { rubles } from './pricing'
import { exampleImage, studioExamples } from './project'
import './list-storefront.css'

const template = studioExamples.find(example => example.id === 'list')!

type ShopState =
  | { status: 'loading' }
  | { status: 'ready'; price: number }
  | { status: 'missing' | 'error' }

function makeRequestId() {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}

function normalizeContact(value: string) {
  const input = value.trim()
  if (/^@[a-z0-9_]{5,32}$/i.test(input)) return input.toLowerCase()
  if (!/^\+?[0-9()\s-]+$/.test(input)) return null
  const digits = input.replace(/\D/g, '')
  return digits.length >= 10 && digits.length <= 15 ? (input.startsWith('+') ? '+' : '') + digits : null
}

async function loadShop(endpoint: string, signal?: AbortSignal): Promise<ShopState> {
  const response = await fetch(endpoint, { signal, cache: 'no-store' })
  if (response.status === 404) return { status: 'missing' }
  if (!response.ok) return { status: 'error' }
  const { price } = await response.json()
  if (!Number.isSafeInteger(price) || price <= 0) return { status: 'error' }
  return { status: 'ready', price }
}

function Storefront({ id }: { id: string }) {
  const endpoint = '/api/studio/list-shop/' + encodeURIComponent(id)
  const [shop, setShop] = useState<ShopState>({ status: 'loading' })
  const [reload, setReload] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [contact, setContact] = useState('')
  const [contactError, setContactError] = useState(false)
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const [confirmPrice, setConfirmPrice] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const sending = useRef(false)
  const requests = useRef(new Map<string, string>())
  const contactInput = useRef<HTMLInputElement>(null)
  const priceNotice = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    document.title = 'Лист · Цветочная мастерская'
    const controller = new AbortController()
    loadShop(endpoint, controller.signal)
      .then(result => {
        if (!controller.signal.aborted) setShop(result)
      })
      .catch(() => {
        if (!controller.signal.aborted) setShop({ status: 'error' })
      })
    return () => controller.abort()
  }, [endpoint, reload])

  useEffect(() => {
    if (shop.status === 'ready' && confirmPrice) priceNotice.current?.focus()
  }, [shop.status, confirmPrice])

  const items = template.items.map((item, index) => (
    index === 0 && shop.status === 'ready' ? { ...item, price: shop.price } : item
  ))
  const item = selected === null ? null : items[selected]

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending.current || submitted || !item || selected === null || shop.status !== 'ready') return
    const normalized = normalizeContact(contact)
    if (!normalized) {
      setContactError(true)
      contactInput.current?.focus()
      return
    }
    sending.current = true
    setPending(true)
    setMessage('')
    try {
      const data = { itemIndex: selected, price: item.price, contact: normalized }
      const key = JSON.stringify(data)
      const requestId = requests.current.get(key) ?? makeRequestId()
      requests.current.set(key, requestId)
      const response = await fetch(endpoint + '/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, requestId }),
      })
      if (response.status === 409) {
        requests.current.delete(key)
        setConfirmPrice(true)
        setShop({ status: 'loading' })
        setReload(current => current + 1)
        return
      }
      if (response.status === 404) {
        setShop({ status: 'missing' })
        return
      }
      if (!response.ok) {
        const failure = await response.json().catch(() => null)
        setMessage(typeof failure?.error === 'string' ? failure.error : 'Не удалось отправить заявку. Попробуйте ещё раз.')
        return
      }
      const result = await response.json()
      if (!result?.id) throw new Error()
      setConfirmPrice(false)
      setSubmitted(true)
    } catch {
      setMessage('Не удалось подтвердить отправку. Попробуйте ещё раз.')
    } finally {
      sending.current = false
      setPending(false)
    }
  }

  function choose(index: number) {
    setSelected(index)
    setMessage('')
  }

  return (
    <main className="list-shop">
      <header className="list-shop-header">
        <a href="#list-shop-top"><Flower2 aria-hidden="true" size={23} />{template.name}</a>
        <span>{template.kind}</span>
      </header>
      <div className="list-shop-hero" id="list-shop-top">
        <div>
          <h1>{template.headline}</h1>
          <p>{template.description}</p>
          {shop.status === 'ready' && <a href="#list-shop-catalog">{template.actionLabel} <ArrowDown aria-hidden="true" size={17} /></a>}
        </div>
        <img src={exampleImage(template.id)} alt={template.imageAlt} />
      </div>
      {shop.status !== 'ready' && (
        <section className="list-shop-panel list-shop-state" aria-live="polite">
          {shop.status === 'loading' && <p>{confirmPrice ? 'Проверяем актуальную цену…' : 'Загружаем каталог…'}</p>}
          {shop.status === 'missing' && <p>Эта витрина недоступна.</p>}
          {shop.status === 'error' && <>
            <p>Не удалось загрузить каталог.</p>
            <button type="button" onClick={() => { setShop({ status: 'loading' }); setReload(current => current + 1) }}>Повторить</button>
          </>}
        </section>
      )}
      {shop.status === 'ready' && (
        <form id="list-shop-catalog" className="list-shop-order" onSubmit={submit} noValidate>
          <fieldset className="list-shop-panel list-shop-catalog" disabled={pending || submitted}>
            <legend>Букеты</legend>
            {items.map((bouquet, index) => (
              <label className="list-shop-item" key={bouquet.name}>
                <input type="radio" name="bouquet" checked={selected === index} onChange={() => choose(index)} />
                <span><strong>{bouquet.name}</strong><small>{bouquet.detail}</small></span>
                <b>{rubles(bouquet.price)}</b>
              </label>
            ))}
          </fieldset>
          <section className="list-shop-panel list-shop-contact" aria-labelledby="list-shop-order-heading">
            <h2 id="list-shop-order-heading">Заявка на букет</h2>
            {submitted ? <p role="status">Заявка принята. Мастерская свяжется с вами по указанному контакту.</p> : <>
              <p>{item ? <><strong>{item.name}</strong> · {rubles(item.price)}</> : 'Выберите букет из каталога.'}</p>
              {confirmPrice && <p ref={priceNotice} tabIndex={-1} role="status" className="list-shop-notice">Цена обновилась. Проверьте стоимость выбранного букета и подтвердите отправку заявки.</p>}
              <label htmlFor="list-shop-contact">Телефон или имя пользователя в Telegram</label>
              <input id="list-shop-contact" ref={contactInput} name="contact" type="text" placeholder="+7 900 123-45-67 или @username" aria-describedby={contactError ? 'list-shop-contact-error' : undefined} aria-invalid={contactError || undefined} value={contact} disabled={pending} onChange={event => { setContact(event.target.value); setContactError(false); setMessage('') }} required />
              {contactError && <p className="list-shop-notice" id="list-shop-contact-error" role="alert">Укажите номер телефона или имя пользователя Telegram в формате @username.</p>}
              {message && <p className="list-shop-notice" role="alert">{message}</p>}
              <button type="submit" disabled={pending || !item}>
                {pending ? 'Отправляем…' : confirmPrice ? 'Подтвердить цену и отправить' : 'Отправить заявку'} <ArrowRight aria-hidden="true" size={17} />
              </button>
            </>}
          </section>
        </form>
      )}
    </main>
  )
}

export default function ListStorefront({ id }: { id: string }) {
  return <Storefront key={id} id={id} />
}
