import { ArrowDownRight, ArrowRight, ArrowUpRight, CircleCheck, LayoutGrid, Plus, Smartphone } from 'lucide-react'
import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { rubles } from './pricing'
import type { StudioProject } from './project'
import type { StudioBlock } from './workflow'
import { studioUuid } from './studioUuid'
import './bot-product.css'
import './project-preview.css'
import './site-design-preview.css'
import './trial-leads.css'

type ProjectPreviewProps = {
  project: StudioProject
  product?: 'site' | 'mini'
  annotations?: (block: StudioBlock) => ReactNode
  mode?: 'preview' | 'demo' | 'live'
  trialId?: string
  coverOnly?: boolean
}

export default function StudioProjectPreview({ project, product = 'site', annotations, mode = 'preview', trialId, coverOnly = false }: ProjectPreviewProps) {
  const offer = useRef<HTMLElement>(null)
  const contact = useRef<HTMLElement>(null)
  const [selection, setSelection] = useState<number[]>([])
  const [modifierSelection, setModifierSelection] = useState<Record<string, Record<string, string[]>>>({})
  const [activeSlug, setActiveSlug] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [leadState, setLeadState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [leadError, setLeadError] = useState('')
  const leadRequestId = useRef(studioUuid())
  const mini = product === 'mini'
  const activePage = project.pages?.find(page => page.slug === activeSlug) ?? project.pages?.[0]
  const activeSections = activePage?.sections
  const visible = (section: 'hero' | 'catalog' | 'promo' | 'contact') => !activeSections || activeSections.includes(section)
  const catalogItems = project.catalog?.categories.flatMap(category => category.items) ?? []
  const previewItems = project.catalog ? catalogItems : project.items
  const eligibleSelection = project.sections.offer && visible('catalog') ? selection.filter(index => previewItems[index]) : []
  const total = eligibleSelection.reduce((sum, index) => {
    const item = catalogItems[index]
    const selectedGroups = modifierSelection[item?.id ?? ''] ?? {}
    const modifierTotal = project.catalog?.modifierGroups.reduce((groupTotal, group) => groupTotal
      + (selectedGroups[group.id] ?? []).reduce((optionTotal, optionId) => optionTotal
        + (group.options.find(option => option.id === optionId)?.priceDelta ?? 0), 0), 0) ?? 0
    return sum + previewItems[index].price + modifierTotal
  }, 0)
  const missingRequired = eligibleSelection.flatMap(index => {
    const item = catalogItems[index]
    if (!item) return []
    const selected = modifierSelection[item.id] ?? {}
    return (project.catalog?.modifierGroups.filter(group => item.modifierGroupIds.includes(group.id) && (selected[group.id]?.length ?? 0) < group.min) ?? [])
      .map(group => group.title)
  })
  const showItems = project.sections.offer && visible('catalog') && previewItems.length > 0
  const showContact = project.sections.contact && visible('contact')
  const showAction = showItems || showContact
  const availableBlocks = [
    { block: 'offer', label: mini ? 'Каталог' : 'Предложения', visible: showItems },
    { block: 'promo', label: 'Промо-акция', visible: project.promo.enabled && visible('promo') },
    { block: 'contact', label: 'Заявка', visible: showContact },
  ] as const
  const missingBlocks = availableBlocks.filter(item => !item.visible)

  function openAction() {
    const target = offer.current ?? contact.current
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }

  function selectOffer(index: number) {
    setSelection(current => current.includes(index) ? current.filter(value => value !== index) : [...current, index])
    setConfirmed(false)
  }

  function toggleModifier(itemId: string, groupId: string, optionId: string, max: number) {
    setModifierSelection(current => {
      const selected = current[itemId]?.[groupId] ?? []
      const next = selected.includes(optionId) ? selected.filter(id => id !== optionId)
        : selected.length < max ? [...selected, optionId] : selected
      return { ...current, [itemId]: { ...current[itemId], [groupId]: next } }
    })
  }

  async function submitLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (mode !== 'live' || !trialId || leadState === 'sending' || leadState === 'sent') return
    if (missingRequired.length) {
      setLeadError('Выберите обязательные добавки: ' + [...new Set(missingRequired)].join(', ') + '.')
      return
    }
    const form = new FormData(event.currentTarget)
    setLeadState('sending')
    setLeadError('')
    try {
      const response = await fetch(`/api/studio/trials/${encodeURIComponent(trialId)}/leads`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.get('name'), contact: form.get('contact'),
          message: form.get('message'),
          ...(project.catalog && { selection: {
            items: eligibleSelection.map(index => {
              const item = catalogItems[index]
              return { itemId: item.id, options: Object.entries(modifierSelection[item.id] ?? {}).flatMap(([groupId, optionIds]) => optionIds.map(optionId => ({ groupId, optionId }))) }
            }),
            total,
          } }),
          requestId: leadRequestId.current,
        }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(typeof result.error === 'string' ? result.error : 'Не удалось отправить заявку.')
      setLeadState('sent')
    } catch (error) {
      setLeadState('error')
      setLeadError(error instanceof Error ? error.message : 'Проверьте соединение и попробуйте ещё раз.')
    }
  }

  return (
    <div className={`sx-preview-container${mini ? ' sx-preview-container-mini' : ''}`}>
      <article className="sx-preview" data-theme={project.theme} data-product={product} data-design={mini ? undefined : project.designStyle} aria-label={mini ? 'Мини-приложение проекта' : 'Сайт проекта'}>
        <header className="sx-preview-nav">
          <span>
            {mini ? <Smartphone size={18} /> : <LayoutGrid size={16} />}
            {mini ? <span className="sx-mini-app-title"><strong>{project.name || 'Ваш проект'}</strong><small>Telegram Mini App</small></span> : project.name || 'Ваш проект'}
          </span>
          {!coverOnly && project.pages && <nav className="sx-preview-pages" aria-label="Страницы проекта">
            {project.pages.map(page => <button type="button" key={page.slug} aria-current={activePage?.slug === page.slug ? 'page' : undefined} onClick={() => { setActiveSlug(page.slug); setSelection([]) }}>{page.label}</button>)}
          </nav>}
          {!coverOnly && showItems && <button type="button" onClick={openAction}>{mini ? 'Каталог' : 'Предложения'} <ArrowDownRight size={14} /></button>}
        </header>
        {!coverOnly && visible('hero') && <section className="sx-preview-hero" data-has-image={Boolean(project.image)} data-review-block="hero">
          {annotations?.('hero')}
          <div>
            {!mini && <p className="sx-preview-category">{project.name || 'Ваш проект'}</p>}
            <h1>{activePage?.title || project.headline || (mini ? 'Заголовок приложения' : 'Заголовок страницы')}</h1>
            <p className="sx-preview-lede">{activePage?.description || project.description}</p>
            {showAction && (coverOnly
              ? <span className="sx-preview-action">{project.actionLabel || 'Узнать больше'} <ArrowUpRight size={17} /></span>
              : <button type="button" className="sx-preview-action" onClick={openAction}>{project.actionLabel || 'Узнать больше'} <ArrowUpRight size={17} /></button>)}
          </div>
          {project.image && <img src={project.image} alt="" />}
        </section>}
        {!coverOnly && project.promo.enabled && visible('promo') && (
          <section className="sx-preview-promo" aria-label="Промо-акция" data-review-block="promo">
            {annotations?.('promo')}
            <div>
              <span>Спецпредложение</span>
              <h2>{project.promo.title || 'Ваша промо-акция'}</h2>
              {project.promo.description && <p>{project.promo.description}</p>}
            </div>
            {project.promo.code && <p className="sx-preview-code"><small>Промокод</small><b>{project.promo.code}</b></p>}
          </section>
        )}
        {!coverOnly && showItems && (
          <section className="sx-preview-offer" ref={offer} tabIndex={-1} data-review-block="offer">
            {annotations?.('offer')}
            <h2>{mini ? 'Каталог' : 'Предложения'}</h2>
            <div className="sx-preview-item-grid">
              {(project.catalog?.categories ?? [{ id: 'default', title: mini ? 'Каталог' : 'Предложения', items: project.items.map((item, index) => ({ ...item, id: 'legacy-' + index, modifierGroupIds: [] })) }]).map(category => <div className="sx-preview-catalog-category" key={category.id}>
                {project.catalog && <h3>{category.title}</h3>}
                {category.items.map(item => {
                  const index = catalogItems.length ? catalogItems.findIndex(value => value.id === item.id) : Number(item.id.slice(7))
                  const selected = eligibleSelection.includes(index)
                  const groups = project.catalog?.modifierGroups.filter(group => item.modifierGroupIds.includes(group.id)) ?? []
                  return <div className="sx-preview-product" key={item.id}>
                    <button type="button" className="sx-preview-item" onClick={() => selectOffer(index)} aria-pressed={selected}>
                      <span><strong>{item.name || 'Позиция'}</strong><small>{item.detail}</small></span>
                      <b>{project.designStyle && item.price === 0 ? 'По запросу' : rubles(item.price)}</b>
                      {selected ? <CircleCheck size={19} /> : <Plus size={19} />}
                    </button>
                    {selected && groups.map(group => <fieldset className="sx-preview-modifiers" key={group.id}>
                      <legend>{group.title}{group.min > 0 ? ' · выберите ' + (group.min === group.max ? group.min : 'от ' + group.min + ' до ' + group.max) : ' · по желанию'}</legend>
                      {group.options.map(option => {
                        const checked = (modifierSelection[item.id]?.[group.id] ?? []).includes(option.id)
                        return <label key={option.id}><input type="checkbox" checked={checked} onChange={() => toggleModifier(item.id, group.id, option.id, group.max)} /><span>{option.label}</span><small>{option.priceDelta > 0 ? '+ ' + rubles(option.priceDelta) : option.priceDelta < 0 ? '− ' + rubles(Math.abs(option.priceDelta)) : 'Без доплаты'}</small></label>
                      })}
                    </fieldset>)}
                  </div>
                })}
              </div>)}
            </div>
            {eligibleSelection.length > 0 && <p className="sx-preview-selection" role="status">Выбрано: {eligibleSelection.length} · {rubles(total)}</p>}
            {missingRequired.length > 0 && <p className="sx-live-lead-error" role="status">Для отправки заявки выберите: {[...new Set(missingRequired)].join(', ')}.</p>}
          </section>
        )}
        {!coverOnly && showContact && (
          <section className="sx-preview-contact" ref={contact} tabIndex={-1} data-review-block="contact">
            {annotations?.('contact')}
            <div><h2>Оставить заявку</h2><p>{mode === 'live' ? 'Оставьте контакты, и владелец сайта получит заявку.' : 'Проверьте, что увидит клиент после нажатия кнопки.'}</p></div>
            {mode === 'live' && trialId ? (
              <form className="sx-live-lead-form" onSubmit={submitLead}>
                <label>Ваше имя<input name="name" autoComplete="name" maxLength={100} required /></label>
                <label>Телефон или Telegram<input name="contact" autoComplete="tel" placeholder="+7… или @username" maxLength={40} required /></label>
                <label>Комментарий<textarea name="message" rows={2} maxLength={1000} /></label>
                <button type="submit" className="sx-preview-action" disabled={leadState === 'sending' || leadState === 'sent'}>{leadState === 'sending' ? 'Отправляем…' : leadState === 'sent' ? 'Заявка отправлена' : 'Отправить заявку'} <ArrowRight size={16} /></button>
                {leadState === 'sent' && <p role="status"><CircleCheck size={18} /> Заявка отправлена владельцу сайта.</p>}
                {leadState === 'error' && <p className="sx-live-lead-error" role="alert">{leadError}</p>}
              </form>
            ) : <>
              <button type="button" className="sx-preview-action" onClick={() => setConfirmed(true)}>Проверить заявку <ArrowRight size={16} /></button>
              {confirmed && <p role="status"><CircleCheck size={18} /> Демо-заявка принята. Сообщения из предпросмотра не отправляются.</p>}
            </>}
          </section>
        )}
        {!coverOnly && annotations && missingBlocks.length > 0 && (
          <aside className="sx-preview-missing" aria-label="Дополнительные блоки">
            <h2>Что ещё добавить?</h2>
            <ul>
              {missingBlocks.map(({ block, label }) => (
                <li key={block} data-review-block={block}>
                  <span>{label}</span>
                  {annotations(block)}
                </li>
              ))}
            </ul>
          </aside>
        )}
      </article>
    </div>
  )
}
