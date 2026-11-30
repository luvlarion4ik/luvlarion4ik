import { ArrowLeft, ArrowRight, ArrowUpRight, Check, CircleHelp, Download, Globe2, LayoutTemplate, MessageCircle, X } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { extras, paymentIntegration, plans, rubles, type PlanId } from './pricing'
import { exampleImage, makeExampleProject, studioExamples, type StudioChannel as ChannelId, type StudioGoal as GoalId, type StudioProject } from './project'
import './brief.css'

type StyleId = 'minimal' | 'warm' | 'brand'
type ExtraId = 'promo' | 'brandbook' | 'domain'
type Step = 0 | 1 | 2 | 3

type StudioBriefProps = {
  onClose: () => void
  initialExample?: string
  onEdit: (project: StudioProject) => boolean
  initialPlan?: PlanId
}

const channels = [
  { id: 'site', label: 'Сайт', description: 'Самостоятельная страница в браузере' },
  { id: 'telegram', label: 'Telegram-бот', description: 'Кнопки, ответы и заявки в чате' },
  { id: 'vk', label: 'Бот ВКонтакте', description: 'Диалог в сообщениях сообщества' },
  { id: 'max', label: 'Бот в MAX', description: 'Сценарий общения в мессенджере' },
  { id: 'mini', label: 'Telegram Mini App', description: 'Интерфейс внутри Telegram' },
] as const

const goals = [
  { id: 'leads', label: 'Собирать заявки', action: 'Оставить заявку', response: 'В рабочей версии здесь появится форма с именем и способом связи.' },
  { id: 'catalog', label: 'Показать ассортимент', action: 'Смотреть ассортимент', response: 'В рабочей версии здесь будет каталог с фотографиями, карточками и ценами.' },
  { id: 'booking', label: 'Принимать запросы на запись', action: 'Выбрать занятие', response: 'В рабочей версии здесь можно будет выбрать услугу и оставить запрос на удобное время.' },
] as const

const extraIds: ExtraId[] = ['promo', 'brandbook', 'domain']
const stepTitles = ['Что хотите собрать?', 'Как будет работать проект?', 'Как он должен выглядеть?', 'Предпросмотр проекта']
const stepLabels = ['Идея', 'Каналы', 'Оформление']
const presentationStyles = [
  { id: 'minimal', label: 'Минимализм', description: 'Чистая сетка и спокойные акценты' },
  { id: 'warm', label: 'Тёплый', description: 'Мягкие цвета и живые фотографии' },
  { id: 'brand', label: 'По брендбуку', description: 'Цвета и подача вашей компании' },
] as const

const addonDescriptions: Record<ExtraId, string> = {
  promo: 'Страница или блок со спецпредложением',
  brandbook: 'Адаптация проекта к вашей айдентике',
  domain: 'Подбор и подключение собственного адреса .ru',
}

const planOrder: PlanId[] = ['launch', 'growth', 'studio']
const prepayment = [
  { months: 1, label: '1 месяц' },
  { months: 3, label: '3 месяца' },
  { months: 4, label: '4 месяца' },
] as const
const defaultOffer: Record<GoalId, string[]> = {
  leads: ['О проекте', 'Что мы предлагаем', 'Как связаться'],
  catalog: ['Ассортимент', 'Новинки', 'Как заказать'],
  booking: ['Услуги', 'Расписание', 'Как записаться'],
}

function isRuDomain(value: string) {
  return /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.ru$/.test(value.trim().toLowerCase())
}

export default function StudioBrief({ onClose, onEdit, initialExample, initialPlan = 'launch' }: StudioBriefProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const domainField = useRef<HTMLInputElement>(null)
  const initial = studioExamples.find(item => item.id === initialExample)
  const [step, setStep] = useState<Step>(0)
  const [exampleId, setExampleId] = useState(initial?.id)
  const [name, setName] = useState(initial?.name ?? '')
  const [idea, setIdea] = useState(initial?.idea ?? '')
  const [audience, setAudience] = useState(initial?.audience ?? '')
  const [selectedChannels, setSelectedChannels] = useState<ChannelId[]>(initial?.channels ?? ['site'])
  const [goalId, setGoalId] = useState<GoalId>(initial?.goal ?? 'leads')
  const [style, setStyle] = useState<StyleId>('minimal')
  const [planId, setPlanId] = useState<PlanId>(initialPlan)
  const [months, setMonths] = useState(1)
  const [addons, setAddons] = useState<ExtraId[]>([])
  const [domainName, setDomainName] = useState('')
  const [promoNotes, setPromoNotes] = useState('')
  const [brandNotes, setBrandNotes] = useState('')
  const [brandColor, setBrandColor] = useState('#6f5348')
  const [previewChannel, setPreviewChannel] = useState<ChannelId>('site')
  const [previewMessage, setPreviewMessage] = useState('')
  const [error, setError] = useState('')

  const needsGrowth = selectedChannels.length > 1 || selectedChannels.includes('mini') || goalId !== 'leads'
  const minPlanIndex = selectedChannels.length > 3 ? 2 : needsGrowth ? 1 : 0
  const activePlanId = planOrder[Math.max(planOrder.indexOf(planId), minPlanIndex)]
  const plan = plans.find(value => value.id === activePlanId) ?? plans[0]
  const planMinimumReason = minPlanIndex === 2 ? 'Четыре канала и больше входят в тариф «Студия».' : 'Для каталога, записи, Mini App или нескольких каналов нужен тариф от «Бизнеса».'
  const goal = goals.find(value => value.id === goalId) ?? goals[0]
  const example = studioExamples.find(item => item.id === exampleId)
  const oneTime = addons.reduce((sum, id) => id === 'domain' ? sum : sum + extras[id].price, 0)
  const annual = addons.includes('domain') ? extras.domain.price : 0
  const firstPayment = plan.price * months + annual + oneTime
  const wantedChannels = channels.filter(channel => selectedChannels.includes(channel.id))
  const activeChannel = wantedChannels.find(channel => channel.id === previewChannel) ?? wantedChannels[0]
  const offer = example?.items.map(item => item.name) ?? defaultOffer[goalId]

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => { element?.close() }
  }, [])

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    dialog.current?.querySelector('.studio-brief-main')?.scrollTo({ top: 0 })
    dialog.current?.querySelector('.studio-brief-body')?.scrollTo({ top: 0 })
  }, [step])

  function chooseExample(id: string) {
    const chosen = studioExamples.find(item => item.id === id)
    if (!chosen) {
      setExampleId(undefined)
      return
    }
    setExampleId(id)
    setName(chosen.name)
    setIdea(chosen.idea)
    setAudience(chosen.audience)
    setSelectedChannels(chosen.channels)
    setGoalId(chosen.goal)
    setError('')
  }

  function toggleChannel(id: ChannelId) {
    setSelectedChannels(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id])
    setError('')
  }

  function toggleAddon(id: ExtraId) {
    const selected = addons.includes(id)
    if (id === 'brandbook' && selected && style === 'brand') setStyle('minimal')
    setAddons(current => selected ? current.filter(item => item !== id) : [...current, id])
    setError('')
  }

  function chooseStyle(id: StyleId) {
    setStyle(id)
    if (id === 'brand') setAddons(current => current.includes('brandbook') ? current : [...current, 'brandbook'])
  }

  function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (step === 0) {
      if (!name.trim() || !idea.trim()) {
        setError('Укажите название и в двух словах опишите задачу.')
        return
      }
      setStep(1)
    }
    if (step === 1) {
      if (!selectedChannels.length) {
        setError('Выберите хотя бы один канал для проекта.')
        dialog.current?.querySelector<HTMLInputElement>('.studio-brief-options input')?.focus()
        return
      }
      setStep(2)
    }
    if (step === 2) {
      if (addons.includes('domain') && !isRuDomain(domainName)) {
        setError('Введите желаемый адрес в зоне .ru, например moy-proekt.ru.')
        domainField.current?.focus()
        return
      }
      setPreviewChannel(wantedChannels[0].id)
      setPreviewMessage('')
      setStep(3)
    }
    setError('')
  }

  function goBack() {
    if (step === 0) return
    setStep(step === 3 ? 2 : step === 2 ? 1 : 0)
    setError('')
  }

  function editProject() {
    const preset = example && makeExampleProject(example)
    const usePresetCopy = example?.idea === idea.trim()
    const customProject: StudioProject = {
      name: name.trim(),
      headline: preset?.headline ?? name.trim(),
      description: usePresetCopy && preset ? preset.description : idea.trim(),
      image: preset?.image ?? '',
      theme: style === 'warm' ? 'sand' : style === 'brand' ? 'blue' : preset?.theme ?? 'ink',
      actionLabel: preset?.actionLabel ?? goal.action,
      channelLabels: wantedChannels.map(channel => channel.label),
      sections: { offer: Boolean(preset?.items.length), contact: true },
      items: preset?.items ?? [],
      promo: { enabled: addons.includes('promo'), title: addons.includes('promo') ? 'Спецпредложение' : '', description: promoNotes.trim(), code: '' },
    }
    if (!onEdit(customProject)) setError('Браузер не сохранил черновик. Бриф можно скачать.')
  }

  function exportBrief() {
    const projectBrief = {
      name: name.trim(),
      idea: idea.trim(),
      audience: audience.trim() || undefined,
      goal: goal.label,
      channels: wantedChannels.map(channel => channel.label),
      style: presentationStyles.find(value => value.id === style)?.label,
      plan: plan.name,
      extras: addons.map(id => extras[id]),
      promoNotes: addons.includes('promo') ? promoNotes.trim() : undefined,
      brandNotes: addons.includes('brandbook') ? brandNotes.trim() : undefined,
      brandColor: addons.includes('brandbook') ? brandColor : undefined,
      preferredDomain: addons.includes('domain') ? domainName.trim().toLowerCase() : undefined,
      quote: { monthly: plan.price, annually: annual, oneTime, prepaidMonths: months, firstPayment, currency: 'RUB' },
    }
    const blob = new Blob([JSON.stringify(projectBrief, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'devlarion-studio-brief.json'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <dialog
      ref={dialog}
      className="studio-brief"
      aria-labelledby="studio-brief-title"
      onCancel={event => { event.preventDefault(); onClose() }}
    >
      <div className="studio-brief-frame">
        <header className="studio-brief-header">
          <div className="studio-brief-wordmark"><LayoutTemplate size={19} aria-hidden="true" /> DevLarion Studio</div>
          <button className="studio-brief-close" type="button" onClick={onClose} aria-label="Закрыть мастер проекта"><X size={21} /></button>
        </header>
        <div className="studio-brief-body">
          <div className="studio-brief-main">
            <ol className="studio-brief-steps" aria-label="Шаги мастера">
              {stepLabels.map((label, index) => (
                <li key={label} aria-current={index === step ? 'step' : undefined} data-complete={index < step}>
                  <span>{index < step ? <Check size={13} aria-label="Готово" /> : index + 1}</span>{label}
                </li>
              ))}
            </ol>
            <h2 id="studio-brief-title" ref={heading} tabIndex={-1}>{stepTitles[step]}</h2>
            {step < 3 && (
              <form onSubmit={advance} className="studio-brief-form" id="studio-brief-form">
                {step === 0 && (
                  <>
                    <label className="studio-brief-field">
                      <span>Основа проекта</span>
                      <select value={exampleId ?? ''} onChange={event => chooseExample(event.target.value)}>
                        <option value="">Своя идея</option>
                        {studioExamples.map(item => <option key={item.id} value={item.id}>{item.name} · {item.kind}</option>)}
                      </select>
                    </label>
                    <label className="studio-brief-field">
                      <span>Название бизнеса или проекта</span>
                      <input required value={name} maxLength={80} placeholder="Например, кофейня «Среда»" onChange={event => { setName(event.target.value); setError('') }} />
                    </label>
                    <label className="studio-brief-field">
                      <span>Что вы хотите сделать?</span>
                      <textarea required rows={4} value={idea} maxLength={1200} placeholder="Расскажите, что предлагает бизнес и что должен сделать клиент" onChange={event => { setIdea(event.target.value); setError('') }} />
                    </label>
                    <label className="studio-brief-field">
                      <span>Кто ваш клиент? <small>По желанию</small></span>
                      <input value={audience} maxLength={240} placeholder="Например, жители района и любители спешелти-кофе" onChange={event => setAudience(event.target.value)} />
                    </label>
                  </>
                )}
                {step === 1 && (
                  <>
                    <fieldset className="studio-brief-options">
                      <legend>Что собрать?</legend>
                      {channels.map(channel => (
                        <label className="studio-brief-choice" key={channel.id}>
                          <input type="checkbox" checked={selectedChannels.includes(channel.id)} onChange={() => toggleChannel(channel.id)} />
                          <span><strong>{channel.label}</strong><small>{channel.description}</small></span>
                        </label>
                      ))}
                    </fieldset>
                    <label className="studio-brief-field">
                      <span>Главная цель проекта</span>
                      <select value={goalId} onChange={event => setGoalId(event.target.value as GoalId)}>
                        {goals.map(value => <option key={value.id} value={value.id}>{value.label}</option>)}
                      </select>
                    </label>
                  </>
                )}
                {step === 2 && (
                  <>
                    <fieldset className="studio-brief-styles">
                      <legend>Стиль</legend>
                      <div>
                        {presentationStyles.map(value => (
                          <label className="studio-brief-choice studio-brief-style" key={value.id}>
                            <input type="radio" name="studio-brief-style" checked={style === value.id} onChange={() => chooseStyle(value.id)} />
                            <span><strong>{value.label}</strong><small>{value.description}</small></span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <label className="studio-brief-field">
                      <span>Тариф для расчёта</span>
                      <select value={activePlanId} onChange={event => setPlanId(event.target.value as PlanId)}>
                        {plans.map(value => <option key={value.id} value={value.id} disabled={planOrder.indexOf(value.id) < minPlanIndex}>{value.name} · {rubles(value.price)} / мес</option>)}
                      </select>
                      {minPlanIndex > 0 && <small>{planMinimumReason}</small>}
                    </label>
                    <label className="studio-brief-field">
                      <span>Первый период подписки</span>
                      <select value={months} onChange={event => setMonths(Number(event.target.value))}>
                        {prepayment.map(period => <option key={period.months} value={period.months}>{period.label}</option>)}
                      </select>
                    </label>
                    <fieldset className="studio-brief-options">
                      <legend>Дополнения</legend>
                      {extraIds.map(id => (
                        <label className="studio-brief-choice studio-brief-extra" key={id}>
                          <input type="checkbox" checked={addons.includes(id)} onChange={() => toggleAddon(id)} />
                          <span><strong>{extras[id].name}</strong><small>{addonDescriptions[id]}</small></span>
                          <b>{rubles(extras[id].price)} <small>{extras[id].period}</small></b>
                        </label>
                      ))}
                    </fieldset>
                    {addons.includes('promo') && <label className="studio-brief-field"><span>Что хотите предложить в акции?</span><input value={promoNotes} maxLength={180} placeholder="Например, 15% на первый заказ до конца месяца" onChange={event => setPromoNotes(event.target.value)} /></label>}
                    {addons.includes('brandbook') && (
                      <>
                        <label className="studio-brief-field studio-brief-color">
                          <input type="color" value={brandColor} onChange={event => setBrandColor(event.target.value)} />
                          <span>Основной цвет бренда</span>
                        </label>
                        <label className="studio-brief-field"><span>Какие правила оформления учесть?</span><textarea rows={2} value={brandNotes} maxLength={400} placeholder="Шрифты, тон текстов, ссылка на материалы" onChange={event => setBrandNotes(event.target.value)} /></label>
                      </>
                    )}
                    {addons.includes('domain') && (
                      <label className="studio-brief-field">
                        <span>Желаемый адрес .ru</span>
                        <input ref={domainField} required aria-invalid={error ? true : undefined} aria-describedby={error ? 'studio-brief-error studio-domain-note' : 'studio-domain-note'} value={domainName} maxLength={66} autoCapitalize="none" spellCheck={false} placeholder="moy-proekt.ru" onChange={event => { setDomainName(event.target.value); setError('') }} />
                        <small id="studio-domain-note">Доступность адреса проверяется при подключении.</small>
                      </label>
                    )}
                  </>
                )}
                {error && <p className="studio-brief-error" id="studio-brief-error" role="alert">{error}</p>}
              </form>
            )}
            {step === 3 && activeChannel && (
              <div className="studio-brief-result">
                {error && <p className="studio-brief-error" role="alert">{error}</p>}
                <p className="studio-brief-explanation">Посмотрите, как идея может выглядеть в выбранных каналах. Черновик собран по вашим ответам внутри демо.</p>
                {audience.trim() && <p className="studio-brief-audience"><strong>Для кого проект</strong> {audience.trim()}</p>}
                {wantedChannels.length > 1 && (
                  <div className="studio-brief-examples" role="group" aria-label="Канал предпросмотра">
                    {wantedChannels.map(channel => (
                      <button key={channel.id} type="button" aria-pressed={activeChannel.id === channel.id} onClick={() => { setPreviewChannel(channel.id); setPreviewMessage('') }}>{channel.label}</button>
                    ))}
                  </div>
                )}
                <div className="studio-brief-preview" data-style={style} style={addons.includes('brandbook') ? { '--brief-brand': brandColor } as CSSProperties : undefined}>
                  <div className="studio-brief-preview-bar">
                    {activeChannel.id === 'site' ? <Globe2 size={15} /> : <MessageCircle size={15} />}
                    <span>{activeChannel.id === 'site' ? domainName.trim().toLowerCase() && annual ? domainName.trim().toLowerCase() : 'Предпросмотр сайта' : activeChannel.label}</span>
                  </div>
                  {activeChannel.id === 'site' || activeChannel.id === 'mini' ? (
                    <>
                      <div className="studio-brief-preview-hero" data-image={Boolean(exampleId)}>
                        {exampleId && <img src={exampleImage(exampleId)} alt={example?.imageAlt} />}
                        <div>
                          <h3>{name.trim()}</h3>
                          <p>{idea.trim()}</p>
                          <button className="studio-brief-preview-action" type="button" onClick={() => setPreviewMessage(goal.response)}>{goal.action} <ArrowUpRight size={15} /></button>
                        </div>
                      </div>
                      <div className="studio-brief-preview-offer">{offer.map(item => <span key={item}>{item}</span>)}</div>
                    </>
                  ) : (
                    <div className="studio-brief-chat">
                      <h3>{name.trim()}</h3>
                      <p>Здравствуйте! {idea.trim()}</p>
                      <button className="studio-brief-preview-action" type="button" onClick={() => setPreviewMessage(goal.response)}>{goal.action} <ArrowRight size={15} /></button>
                    </div>
                  )}
                  {previewMessage && <p className="studio-brief-preview-reply" role="status">{previewMessage}</p>}
                  {addons.includes('promo') && <p className="studio-brief-preview-promo"><strong>Спецпредложение</strong><span>{promoNotes.trim() || 'Здесь будет ваше специальное предложение.'}</span></p>}
                </div>
              </div>
            )}
          </div>
          <aside className="studio-brief-summary" aria-label="Предварительный расчёт">
            <div className="studio-brief-summary-main">
              <p className="studio-brief-overline">Предварительный расчёт</p>
              <p className="studio-brief-current-plan">{plan.name}</p>
              <p className="studio-brief-amount">{rubles(plan.price)} <span>/ мес</span></p>
              <p className="studio-brief-plan-detail">{plan.description}</p>
              <p className="studio-brief-plan-detail">{paymentIntegration.title}.</p>
              <ul className="studio-brief-lines" aria-live="polite">
                {addons.map(id => <li key={id}><span>{extras[id].name}</span><strong>{rubles(extras[id].price)} <small>{extras[id].period}</small></strong></li>)}
                {oneTime > 0 && addons.filter(id => id !== 'domain').length > 1 && <li><span>Всего разово</span><strong>{rubles(oneTime)}</strong></li>}
                {step >= 2 && <li><span>Первый платёж <small>За {prepayment.find(period => period.months === months)?.label}{addons.length > 0 && ' и дополнения'}</small></span><strong>{rubles(firstPayment)}</strong></li>}
              </ul>
            </div>
            <p className="studio-brief-note"><CircleHelp size={17} aria-hidden="true" /> Предпросмотр бесплатный. Пробная ссылка доступна в редакторе. Оплата и регистрация домена в демо не выполняются.</p>
          </aside>
        </div>
        <footer className="studio-brief-footer">
          {step > 0 ? <button className="studio-brief-secondary" type="button" onClick={goBack}><ArrowLeft size={16} /> {step === 3 ? 'Изменить ответы' : 'Назад'}</button> : <span />}
          {step === 3 ? (
            <div className="studio-brief-result-actions">
              <button className="studio-brief-secondary" type="button" onClick={exportBrief}><Download size={17} /> Скачать бриф</button>
              <button className="studio-brief-primary" type="button" onClick={editProject}>Открыть в редакторе <ArrowRight size={17} /></button>
            </div>
          ) : (
            <button className="studio-brief-primary" type="submit" form="studio-brief-form">{step === 2 ? 'Собрать предпросмотр' : 'Продолжить'} <ArrowRight size={17} /></button>
          )}
        </footer>
      </div>
    </dialog>
  )
}
