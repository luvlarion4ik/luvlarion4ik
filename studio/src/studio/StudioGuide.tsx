import { ArrowLeft, ArrowRight, Asterisk, Check, CircleHelp, LayoutPanelTop, LoaderCircle, MessageSquare, Smartphone, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { botPlatforms, type BotPlatform } from './botPlatforms'
import type { SiteDesignStyle } from './siteDesign'
import { exampleImage, type StudioExample, type StudioProject } from './project'
import { StudioCaptchaError, useStudioCaptchaFetch } from './StudioCaptcha'
import { compositionStages, createSession, emptyAnswers, productLabels, type StudioAnswers, type StudioProduct, type StudioSession, type StudioStage, type StudioStageStatus } from './workflow'
import './guide.css'

const products = [
  { id: 'site', icon: LayoutPanelTop, label: 'Сайт', detail: 'Страница, каталог и заявки' },
  { id: 'telegram', icon: MessageSquare, label: 'Бот Telegram', detail: 'Диалог в Telegram' },
  { id: 'vk', icon: MessageSquare, label: 'Бот VK', detail: 'Сообщения сообщества' },
  { id: 'max', icon: MessageSquare, label: 'Бот MAX', detail: 'Диалог в MAX' },
  { id: 'mini', icon: Smartphone, label: 'Mini App', detail: 'Приложение внутри Telegram' },
] as const

const questions = [
  { key: 'name', title: 'Что вы хотите собрать?', label: 'Как называется бизнес?', hint: 'Можно выбрать один формат или сразу несколько.', placeholder: 'Например, кофейня «Среда»', max: 80, short: 'Формат и название' },
  { key: 'idea', title: 'Чем занимается бизнес?', label: 'Опишите своими словами', hint: 'Пары предложений достаточно. Представьте, что рассказываете о деле новому клиенту.', placeholder: 'Печём хлеб на закваске. Жители района заказывают его на следующий день и забирают утром.', max: 1200, short: 'Идея' },
  { key: 'audience', title: 'Кому вы хотите помочь?', label: 'Кто обычно к вам обращается?', hint: 'Можно назвать клиентов или описать, зачем они к вам приходят.', placeholder: 'Жители района, которым нужен свежий хлеб по утрам', max: 450, short: 'Клиенты' },
  { key: 'action', title: 'Что должен сделать клиент?', label: 'Главное действие', hint: 'Например, выбрать товар, записаться или задать вопрос.', placeholder: 'Оставить предзаказ на утро', max: 240, short: 'Цель проекта', options: ['Оставить заявку', 'Выбрать и заказать', 'Записаться', 'Задать вопрос'] },
  { key: 'offerings', title: 'Что показать в проекте?', label: 'Товары или услуги', hint: 'По одной позиции на строку. Если знаете цену, добавьте её через тире.', placeholder: 'Хлеб на закваске — 420 ₽\nКруассан — 230 ₽', max: 1400, short: 'Предложения' },
  { key: 'tone', title: 'Как должен выглядеть проект?', label: 'Стиль и тон', hint: 'Выберите направление или опишите свое. Оформление можно поменять после сборки.', placeholder: 'Тёплый и спокойный, с большими фотографиями', max: 400, short: 'Оформление', options: ['Спокойный минимализм', 'Тёплый и дружелюбный', 'Яркий и современный'] },
] satisfies { key: keyof StudioAnswers; title: string; label: string; hint: string; placeholder: string; max: number; short: string; options?: string[] }[]

type GuideProps = {
  example?: StudioExample
  initialProduct?: StudioProduct
  initialProducts?: StudioProduct[]
  initialBotPlatform?: BotPlatform
  initialSiteStyle?: SiteDesignStyle
  initialIdea?: string
  onClose: () => void
  onReady: (project: StudioProject, session: StudioSession) => boolean
}

const stageContent: Record<StudioStage, { title: string; detail: string; fallback: string }> = {
  brief: { title: 'Задача и аудитория', detail: 'Объединяем ответы в бриф для каждого формата.', fallback: 'По ответам' },
  site: { title: 'Черновик сайта', detail: 'Подбираем заголовок, описание и основное действие.', fallback: 'По шаблону' },
  bot: { title: 'Сценарий бота', detail: 'Готовим приветствие и ответы для первых сообщений.', fallback: 'По шаблону' },
  mini: { title: 'Черновик Mini App', detail: 'Подбираем тексты и действия для компактного экрана.', fallback: 'По шаблону' },
  review: { title: 'Проверка черновика', detail: 'Сверяем материалы с ответами и целью проекта.', fallback: 'Нужен просмотр' },
}

function CompositionProgress({ selected, progress }: { selected: StudioProduct[]; progress: Partial<Record<StudioStage, StudioStageStatus>> }) {
  const stages = compositionStages(selected)
  const finished = stages.filter(stage => progress[stage] === 'complete' || progress[stage] === 'fallback').length

  return <div className="sg-composition">
    <p className="sg-composition-count" role="status">Завершено {finished} из {stages.length} этапов</p>
    <ol aria-label="Этапы подготовки черновика">
      {stages.map((stage, index) => {
        const status = progress[stage]
        const content = stageContent[stage]
        return <li key={stage} data-status={status}>
          <span className="sg-stage-icon" aria-hidden="true">
            {status === 'complete' ? <Check size={16} /> : status === 'running' ? <LoaderCircle size={16} /> : status === 'fallback' ? <CircleHelp size={16} /> : index + 1}
          </span>
          <div><strong>{content.title}</strong><small>{content.detail}</small></div>
          <span className="sg-stage-state">{status === 'complete' ? 'Готово' : status === 'running' ? 'В работе' : status === 'fallback' ? content.fallback : 'Ожидает'}</span>
        </li>
      })}
    </ol>
  </div>
}

function exampleProducts(example?: StudioExample): StudioProduct[] {
  if (!example) return ['site']
  const bot = example.channels.some(channel => channel === 'telegram' || channel === 'vk' || channel === 'max')
  return ['site', ...(bot ? ['bot' as const] : []), ...(example.channels.includes('mini') ? ['mini' as const] : [])]
}

export default function StudioGuide({ example, initialProduct, initialProducts, initialBotPlatform, initialSiteStyle, initialIdea, onClose, onReady }: GuideProps) {
  const studioFetch = useStudioCaptchaFetch()
  const [answers, setAnswers] = useState<StudioAnswers>(() => example ? {
    name: example.name, idea: example.idea, audience: example.audience, action: example.actionLabel,
    offerings: example.items.map(item => `${item.name} — ${item.price} ₽`).join('\n'), tone: example.theme === 'sand' ? 'Тёплый и дружелюбный' : 'Спокойный минимализм',
  } : { ...emptyAnswers, idea: initialIdea?.trim().slice(0, 1200) ?? '' })
  const [activeProducts, setProducts] = useState<StudioProduct[]>(() => initialProducts?.length ? initialProducts : initialProduct ? [initialProduct] : exampleProducts(example))
  const [botPlatform, setBotPlatform] = useState<BotPlatform>(() => initialBotPlatform ?? (example?.channels.includes('vk') ? 'vk' : example?.channels.includes('max') ? 'max' : 'telegram'))
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<Partial<Record<StudioStage, StudioStageStatus>>>({})
  const [error, setError] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const composition = useRef<AbortController | null>(null)
  const question = questions[step]
  const last = step === questions.length - 1

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => {
      composition.current?.abort()
      composition.current = null
      element?.close()
    }
  }, [])

  useEffect(() => { title.current?.focus({ preventScroll: true }) }, [step, busy])

  function answer(value: string) {
    setAnswers(current => ({ ...current, [question.key]: value }))
    setError('')
  }

  async function next(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (composition.current) return
    if ((step === 0 && (!answers.name.trim() || !activeProducts.length)) || (step === 1 && !answers.idea.trim()) || (step === 3 && !answers.action.trim())) {
      setError(step === 0 ? 'Выберите хотя бы один формат и укажите название.' : 'Оставьте короткий ответ, чтобы продолжить.')
      return
    }
    setError('')
    if (!last) { setStep(step + 1); return }
    const controller = new AbortController()
    composition.current = controller
    setProgress({})
    setBusy(true)
    try {
      const result = await createSession(answers, activeProducts, example, {
        studioFetch,
        signal: controller.signal,
        onStage: (stage, status) => {
          if (composition.current === controller) setProgress(current => ({ ...current, [stage]: status }))
        },
      })
      if (initialSiteStyle) {
        result.site.designStyle = initialSiteStyle
        if (activeProducts.includes('mini')) result.session.mini.designStyle = initialSiteStyle
      }
      if (activeProducts.includes('bot')) {
        result.session.bot.channel = botPlatforms[botPlatform].channel
        result.site.channelLabels = activeProducts.map(product => product === 'bot' ? botPlatforms[botPlatform].label : productLabels[product])
      }
      if (composition.current === controller && !onReady(result.site, result.session)) setError('Не удалось сохранить черновик в браузере. Проверьте настройки хранилища и попробуйте снова.')
    } catch (cause) {
      if (composition.current === controller) setError(cause instanceof StudioCaptchaError ? cause.message : 'Черновик не собрался. Ответы сохранены, попробуйте ещё раз.')
    } finally {
      if (composition.current === controller) {
        composition.current = null
        setBusy(false)
      }
    }
  }

  function stopComposition() {
    composition.current?.abort()
    composition.current = null
    setBusy(false)
  }

  function close() {
    stopComposition()
    onClose()
  }

  return <dialog className="sg" ref={dialog} aria-labelledby="sg-title" onCancel={event => { event.preventDefault(); close() }}>
    <header className="sg-header"><span><Asterisk size={22} /> DevLarion Studio</span><button type="button" aria-label="Закрыть мастер" onClick={close}><X size={21} /></button></header>
    <div className="sg-body">
      <aside className="sg-aside" aria-label="Путь создания проекта">
        <p className="sg-aside-label">Создание проекта</p>
        <ol>{questions.map((item, index) => <li key={item.key} aria-current={!busy && index === step ? 'step' : undefined} data-done={busy || index < step}>
          <span>{busy || index < step ? <Check size={13} /> : index + 1}</span>{item.short}
        </li>)}</ol>
        {example && <div className="sg-example"><img src={exampleImage(example.id)} alt={example.imageAlt} /><p>Основа · {example.name}</p></div>}
      </aside>
      {busy ? <section className="sg-form sg-work">
        <p className="sg-counter">{answers.name.trim()}</p>
        <h2 id="sg-title" ref={title} tabIndex={-1}>Собираем черновик</h2>
        <p className="sg-hint">В редакторе вы сможете изменить материалы и оставить комментарии по каждому формату.</p>
        <CompositionProgress selected={activeProducts} progress={progress} />
      </section> : <form className="sg-form" id="sg-form" onSubmit={event => void next(event)}>
        <p className="sg-counter">Шаг {step + 1} из {questions.length}</p>
        <progress value={step + 1} max={questions.length} aria-label="Шаг мастера" />
        <h2 id="sg-title" ref={title} tabIndex={-1}>{question.title}</h2>
        <p className="sg-hint">{question.hint}</p>
        <fieldset>
          {step === 0 && <div className="sg-products" role="group" aria-label="Что собрать">
            {products.map(({ id, icon: Icon, label, detail }) => {
              const isBot = id !== 'site' && id !== 'mini'
              const product = isBot ? 'bot' : id
              const selected = activeProducts.includes(product) && (!isBot || botPlatform === id)
              return <button key={id} type="button" aria-pressed={selected} onClick={() => {
                if (isBot) setBotPlatform(id)
                setProducts(current => selected ? current.filter(value => value !== product) : current.includes(product) ? current : [...current, product])
                setError('')
              }}><Icon size={22} /><strong>{label}</strong><small>{detail}</small>{selected && <Check className="sg-product-check" size={15} aria-hidden="true" />}</button>
            })}
          </div>}
          {question.options && <div className="sg-options" role="group" aria-label="Варианты ответа">
            {question.options.map(option => <button key={option} type="button" aria-pressed={answers[question.key] === option} onClick={() => answer(option)}>{option}</button>)}
          </div>}
          <label className="sg-field"><span>{question.label}</span>
            {step === 0 ? <input value={answers.name} maxLength={question.max} placeholder={question.placeholder} onChange={event => answer(event.target.value)} /> :
              <textarea rows={step === 4 ? 4 : 3} value={answers[question.key]} maxLength={question.max} placeholder={question.placeholder} onChange={event => answer(event.target.value)} />}
          </label>
        </fieldset>
        {error && <p className="sg-error" role="alert">{error}</p>}
      </form>}
    </div>
    <footer className="sg-footer">
      {busy ? <><span>Бриф заполнен</span><button className="sg-back" type="button" onClick={event => { event.preventDefault(); stopComposition() }}>Остановить сборку</button></> : <>
        {step > 0 ? <button className="sg-back" type="button" onClick={() => { setStep(step - 1); setError('') }}><ArrowLeft size={16} /> Назад</button> : <span>Первый черновик бесплатно</span>}
        <button className="sg-next" type="submit" form="sg-form">{last ? 'Собрать черновик' : 'Продолжить'} <ArrowRight size={17} /></button>
      </>}
    </footer>
  </dialog>
}
