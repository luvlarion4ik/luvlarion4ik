import { ArrowRight, Asterisk, Check, Image as ImageIcon, Menu, ShoppingBag, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { CSSProperties, FormEvent, ReactNode } from 'react'
import type { Block, BlockProps, Device } from '../model'
import NorthMaxApp from '../north-max/NorthMaxApp'
import './blocks.css'

interface MenuItem {
  name: string
  price: number
  image?: string
  description?: string
}

interface CartItem extends MenuItem {
  quantity: number
}

interface BlockContentProps {
  block: Block
  device: Device
  interactive: boolean
  onNavigate: (id: string, topic?: string) => void
  initialTopic: string
  onAdd: (item: MenuItem) => void
  cart: CartItem[]
  onRemove: (name: string) => void
  onOrder: () => void
  ordered: boolean
}

const rubles = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB', maximumFractionDigits: 2, minimumFractionDigits: 0,
})

function lines(value: string) {
  return value.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
}

function columns(value: string) {
  return lines(value).map(line => line.split('|').map(field => field.trim()))
}

function mediaSource(value: string, kind: 'image' | 'video') {
  const url = value.trim()
  if (/^https?:\/\//i.test(url) || /^\/(?!\/)[^\\\s]+$/.test(url)) return url
  if (kind === 'image' && /^data:image\/(?:avif|gif|jpeg|png|webp);base64,/i.test(url)) return url
  if (kind === 'video' && /^data:video\/(?:mp4|webm|ogg|quicktime);base64,/i.test(url)) return url
  return undefined
}

function Picture({ url, alt, className }: { url: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  const source = mediaSource(url, 'image')
  if (!source || failed) {
    return <div className={`site-picture site-picture--empty ${className ?? ''}`} role={alt ? 'img' : undefined} aria-label={alt || undefined}><ImageIcon size={28} aria-hidden="true" /></div>
  }
  return <img className={`site-picture ${className ?? ''}`} src={source} alt={alt} onError={() => setFailed(true)} />
}

interface LinkListProps {
  entries: string
  interactive: boolean
  onNavigate: (id: string) => void
}

function LinkList({ entries, interactive, onNavigate }: LinkListProps) {
  return columns(entries).map(([label, target], index) => {
    if (!label) return null
    const external = /^https?:\/\//i.test(target ?? '')
    if (external && interactive) {
      return <a key={index} href={target} target="_blank" rel="noreferrer">{label}</a>
    }
    if (!target) return <span key={index}>{label}</span>
    return <button type="button" key={index} tabIndex={interactive ? 0 : -1} onClick={interactive ? () => onNavigate(target) : undefined}>{label}</button>
  })
}

function SiteForm({ props, interactive, initialTopic }: { props: BlockProps; interactive: boolean; initialTopic: string }) {
  const [submitted, setSubmitted] = useState(false)
  const emailsOnly = props.variant === 'subscribe'
  const labels = emailsOnly ? ['Электронная почта'] : lines(props.items)
  const fields = labels.length ? labels : ['Имя', 'Электронная почта', 'Сообщение']

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (interactive) setSubmitted(true)
  }

  return (
    <section className={`site-form site-form--${props.variant} site-section`}>
      <h2>{props.title}</h2>
      {props.text && <p>{props.text}</p>}
      {interactive && submitted ? (
        <p className="site-form-feedback" role="status"><Check size={18} aria-hidden="true" /> {emailsOnly ? 'Демо-подписка оформлена' : 'Демо-заявка принята'}</p>
      ) : (
        <form onSubmit={submit}>
          {fields.map((label, index) => (
            <label key={`${label}-${index}`}>
              <span>{label}</span>
              {/комментарий|сообщение|описание|message/i.test(label) ? (
                <textarea tabIndex={interactive ? undefined : -1} readOnly={!interactive} required />
              ) : (
                <input defaultValue={/тема/i.test(label) ? initialTopic : undefined} type={/почта|e-?mail/i.test(label) ? 'email' : /телефон/i.test(label) ? 'tel' : 'text'} tabIndex={interactive ? undefined : -1} readOnly={!interactive} required />
              )}
            </label>
          ))}
          <button className="site-action" type="submit" tabIndex={interactive ? 0 : -1}>{props.buttonLabel || (emailsOnly ? 'Подписаться' : 'Отправить')}</button>
        </form>
      )}
    </section>
  )
}

function BuyCard({ item, variant, interactive, label, action }: {
  item: MenuItem
  variant: string
  interactive: boolean
  label?: string
  action?: () => void
}) {
  return (
    <article className={`site-product site-product--${variant}`}>
      {variant !== 'minimal' && item.image && <Picture key={item.image} url={item.image} alt={item.name} />}
      <div className="site-product-copy">
        <h3>{item.name}</h3>
        {item.description && <p>{item.description}</p>}
        {(item.price > 0 || label) && (
          <div className="site-product-actions">
            {item.price > 0 && <strong>{rubles.format(item.price)}</strong>}
            {label && <button type="button" className="site-action site-action--outline" tabIndex={interactive && action ? 0 : -1} onClick={interactive ? action : undefined}>{label}</button>}
          </div>
        )}
      </div>
    </article>
  )
}

export default function BlockContent({ block, device, interactive, initialTopic, onNavigate, onAdd, cart, onRemove, onOrder, ordered }: BlockContentProps) {
  const { type, props } = block
  if (type === 'CityApp') {
    return <div inert={!interactive}>
      <NorthMaxApp key={props.variant} title={props.title} tagline={props.text} surface={props.background} ink={props.color} start={props.variant} />
    </div>
  }
  const navigation = { entries: props.items, interactive, onNavigate }
  const showButton = props.showBuyButton ? props.buttonLabel || 'В корзину' : undefined
  const sectionStyle = {
    backgroundColor: type === 'Header' && props.transparent ? 'transparent' : props.background || undefined,
    color: props.color || undefined,
    '--site-columns': Math.min(device === 'tablet' ? 2 : 6, Math.max(1, props.columns || 3)),
  } as CSSProperties
  const inactiveTab = interactive ? 0 : -1
  let content: ReactNode

  switch (type) {
    case 'Header': {
      const homeTarget = columns(props.items).find(([, target]) => target && !target.startsWith('#') && !/^https?:\/\//i.test(target))?.[1]
      const brandIcon = <span className="site-brand-mark"><Asterisk size={20} strokeWidth={2.2} aria-hidden="true" /></span>
      content = (
        <header className={`site-header site-header--${props.variant}`}>
          {homeTarget ? (
            <button type="button" className="site-brand" tabIndex={inactiveTab} onClick={interactive ? () => onNavigate(homeTarget) : undefined}>{brandIcon}{props.title}</button>
          ) : <span className="site-brand">{brandIcon}{props.title}</span>}
          {device === 'mobile' ? (
            <details className="site-mobile-menu">
              <summary tabIndex={inactiveTab} aria-label="Навигация"><Menu size={20} aria-hidden="true" /></summary>
              <nav aria-label="Меню сайта"><LinkList {...navigation} /></nav>
            </details>
          ) : (
            <nav className="site-header-links" aria-label="Меню сайта"><LinkList {...navigation} /></nav>
          )}
          {props.buttonLabel && (
            <button type="button" className="site-bag" tabIndex={inactiveTab} disabled={interactive && !props.targetPage} onClick={interactive && props.targetPage ? () => onNavigate(props.targetPage) : undefined}>
              {props.targetPage === 'checkout' && <ShoppingBag size={15} aria-hidden="true" />}
              {props.buttonLabel}
              {props.targetPage === 'checkout' && cart.length > 0 && <span className="site-cart-count">{cart.reduce((total, item) => total + item.quantity, 0)}</span>}
            </button>
          )}
        </header>
      )
      break
    }

    case 'Hero': {
      const contentLines = lines(props.text)
      const eyebrow = contentLines.length > 1 ? contentLines[0] : ''
      const description = eyebrow ? contentLines.slice(1).join('\n') : props.text
      const video = mediaSource(props.video, 'video')
      content = (
        <section className={`site-hero site-hero--${props.variant}`}>
          <div className="site-hero-copy">
            {eyebrow && <p className="site-eyebrow"><span aria-hidden="true" />{eyebrow}</p>}
            <h1>{props.title}</h1>
            {description && <p className="site-hero-description">{description}</p>}
            {props.buttonLabel && (
              <button type="button" className="site-action" tabIndex={inactiveTab} disabled={interactive && !props.targetPage} onClick={interactive && props.targetPage ? () => onNavigate(props.targetPage) : undefined}>
                {props.buttonLabel}<ArrowRight size={16} aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="site-hero-media">
            {video
              ? <video className="site-picture" src={video} poster={mediaSource(props.image, 'image')} autoPlay muted loop playsInline aria-hidden="true" />
              : <Picture key={props.image} url={props.image} alt="" />}
          </div>
        </section>
      )
      break
    }

    case 'Navigation':
      content = <nav className={`site-navigation site-navigation--${props.variant}`} aria-label={props.title || 'Навигация'}><LinkList {...navigation} /></nav>
      break

    case 'ProductCard':
      content = (
        <section className="site-section site-product-section">
          <BuyCard
            item={{ name: props.title, price: props.price, image: props.image, description: props.text }}
            variant={props.variant}
            label={showButton}
            interactive={interactive}
            action={() => onAdd({ name: props.title, price: props.price })}
          />
        </section>
      )
      break

    case 'Catalog': {
      const items = columns(props.items).filter(([name]) => name).map(([name, amount, image, description]) => {
        const price = Number(amount?.replace(/\s/g, '').replace(',', '.'))
        return { name, price: Number.isFinite(price) ? Math.max(0, price) : 0, image, description }
      })
      const navigateTarget = !props.showBuyButton && props.targetPage
      const label = showButton || (navigateTarget ? props.buttonLabel : undefined)
      content = (
        <section className="site-section site-catalog">
          <div className="site-catalog-heading">
            <h2>{props.title}</h2>
            {props.text && <p>{props.text}</p>}
          </div>
          <div className={`site-product-grid site-product-grid--${props.variant}`}>
            {items.map((item, index) => (
              <BuyCard
                key={`${item.name}-${index}`}
                item={item}
                variant={!item.image ? 'minimal' : props.variant === 'list' ? 'horizontal' : 'vertical'}
                interactive={interactive}
                label={label}
                action={navigateTarget ? () => onNavigate(navigateTarget, item.name) : () => onAdd(item)}
              />
            ))}
          </div>
        </section>
      )
      break
    }

    case 'Cart': {
      const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
      function placeOrder(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (interactive) onOrder()
      }

      content = (
        <section className={`site-section site-cart site-cart--${props.variant}`}>
          <h2>{props.title}</h2>
          {props.text && <p>{props.text}</p>}
          {ordered ? (
            <p className="site-form-feedback" role="status"><Check size={18} aria-hidden="true" /> Демо-заказ оформлен</p>
          ) : cart.length ? (
            <>
              <ul className="site-cart-items">
                {cart.map(item => (
                  <li key={item.name}>
                    <span>{item.name} <small>× {item.quantity}</small></span>
                    <strong>{rubles.format(item.quantity * item.price)}</strong>
                    <button type="button" tabIndex={inactiveTab} aria-label={`Убрать ${item.name}`} onClick={interactive ? () => onRemove(item.name) : undefined}><Trash2 size={16} aria-hidden="true" /></button>
                  </li>
                ))}
              </ul>
              <form onSubmit={placeOrder}>
                {props.variant === 'summary' && (
                  <div className="site-checkout-fields">
                    <label>Имя <input type="text" autoComplete="name" tabIndex={inactiveTab} readOnly={!interactive} required /></label>
                    <label>Телефон <input type="tel" autoComplete="tel" tabIndex={inactiveTab} readOnly={!interactive} required /></label>
                  </div>
                )}
                <div className="site-cart-total">
                  <span>Итого <strong>{rubles.format(total)}</strong></span>
                  <button type="submit" className="site-action" tabIndex={inactiveTab}>{props.buttonLabel || 'Оформить заказ'}</button>
                </div>
              </form>
            </>
          ) : (
            <div className="site-cart-empty">
              <ShoppingBag size={24} aria-hidden="true" />
              <p>Корзина пуста</p>
              <button type="button" className="site-action site-action--outline" tabIndex={inactiveTab} onClick={interactive ? () => onNavigate(props.targetPage || 'menu') : undefined}>Продолжить покупки</button>
            </div>
          )}
        </section>
      )
      break
    }

    case 'Form':
      content = <SiteForm key={`${block.id}-${props.variant}-${interactive}`} props={props} interactive={interactive} initialTopic={initialTopic} />
      break

    case 'Text':
      content = (
        <section className={`site-section site-text site-text--${props.variant}`}>
          <h2>{props.title}</h2>
          {props.text && <p>{props.text}</p>}
        </section>
      )
      break

    case 'Image':
      content = (
        <figure className={`site-image site-image--${props.variant}`}>
          <Picture key={props.image} url={props.image} alt={props.title} />
          {props.text && <figcaption>{props.text}</figcaption>}
        </figure>
      )
      break

    case 'Gallery':
      content = (
        <section className="site-section site-gallery">
          {props.title && <h2>{props.title}</h2>}
          {props.text && <p>{props.text}</p>}
          <div className={`site-gallery-list site-gallery-list--${props.variant}`}>
            {columns(props.items).map(([url, caption], index) => (
              <figure key={`${url}-${index}`}>
                <Picture key={url} url={url} alt={caption ?? ''} />
                {caption && <figcaption>{caption}</figcaption>}
              </figure>
            ))}
          </div>
        </section>
      )
      break

    case 'Footer':
      content = (
        <footer className={`site-footer site-footer--${props.variant} site-section`}>
          <div>
            <p className="site-brand"><span className="site-brand-mark"><Asterisk size={20} aria-hidden="true" /></span>{props.title}</p>
            {props.text && <p className="site-footer-description">{props.text}</p>}
          </div>
          <nav aria-label="Ссылки в подвале"><LinkList {...navigation} /></nav>
        </footer>
      )
      break
  }

  return <div className={`site-block site-block--${device}${interactive ? '' : ' site-block--editing'}`} style={sectionStyle}>{content}</div>
}
