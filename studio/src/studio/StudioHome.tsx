import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, Asterisk, Check, ChevronDown, Clock3, CreditCard, Globe2, Palette, Plus, TicketPercent, X } from 'lucide-react'
import StudioBrief from './StudioBrief'
import StudioComparison from './StudioComparison'
import StudioGuide from './StudioGuide'
import ListShowcase from './ListShowcase'
import StudioSiteStarter from './StudioSiteStarter'
import StudioService from './StudioService'
import { developerContactUrl, useStudioAccount } from './cabinet'
import { extras, paymentIntegration, plans, rubles, type PlanId } from './pricing'
import { exampleImage, makeExampleProject, startStudioProject, studioExamples, type StudioCategory, type StudioExample, type StudioProject } from './project'
import { startGeneratedSite } from './generatedSite'
import { botPlatforms, type BotPlatform, type GeneratedBot } from './botPlatforms'
import type { SiteDesignStyle } from './siteDesign'
import { clearSession, newSiteSession, saveSession, type StudioProduct, type StudioSession } from './workflow'
import './studio.css'

const filters: ('Все примеры' | StudioCategory)[] = ['Все примеры', 'Еда и напитки', 'Магазины', 'Услуги и запись', 'Гостеприимство', 'Образование']
const addOns = [
  { ...extras.domain, icon: Globe2, detail: 'Подбор свободного адреса, регистрация на клиента, подключение и продление.' },
  { ...extras.brandbook, icon: Palette, detail: 'Ваши цвета, шрифты, логотип и правила оформления в проекте.' },
]

const steps = [
  { title: 'Выберите, что создать', detail: 'Сайт, Telegram Mini App и один бот в Telegram, VK или MAX. Опишите бизнес и выберите несколько форматов, если они нужны вместе.' },
  { title: 'Проверьте как клиент', detail: 'Откройте страницу на телефоне или пройдите диалог бота. Тексты, цены, фото и ответы можно менять в редакторе.' },
  { title: 'Подготовьте запуск', detail: 'Поделитесь пробной ссылкой на сайт. Для бота откройте шаги подключения выбранной площадки и при необходимости обратитесь к разработчику.' },
]

function Wordmark() {
  return <a className="ds-wordmark" href="/" aria-label="DevLarion Studio, главная">
    <span className="ds-logo"><Asterisk size={24} strokeWidth={2.4} /></span><span>DevLarion <span>Studio</span></span>
  </a>
}

function ExamplePreview({ example, onClose, onUse }: { example: StudioExample; onClose: () => void; onUse: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [selection, setSelection] = useState<string[]>([])
  const total = example.items.reduce((sum, item) => selection.includes(item.name) ? sum + item.price : sum, 0)

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  function toggle(name: string) {
    setSelection(current => current.includes(name) ? current.filter(item => item !== name) : example.goal === 'catalog' ? [...current, name] : [name])
  }

  return <dialog className="ds-case-dialog" ref={dialog} aria-labelledby="studio-case-title" onCancel={event => { event.preventDefault(); onClose() }}>
    <div className="ds-case-dialog-head"><span>{example.kind} · Пример</span><button type="button" className="ds-icon-button" aria-label="Закрыть пример" onClick={onClose}><X size={20} /></button></div>
    <div className="ds-case-cover">
      <img src={exampleImage(example.id)} alt={example.imageAlt} width="1440" height="960" />
      <div><p>{example.name}</p><h2 id="studio-case-title">{example.headline}</h2></div>
    </div>
    <div className="ds-case-dialog-body">
      <p className="ds-case-desc">{example.description}</p>
      <h3>{example.goal === 'catalog' ? 'Каталог' : 'Предложения'}</h3>
      {example.items.map(item => <button type="button" key={item.name} className="ds-sample-item" onClick={() => toggle(item.name)} aria-pressed={selection.includes(item.name)}>
        <span><b>{item.name}</b><small>{item.detail}</small></span><b>{rubles(item.price)}</b>
        <span className="ds-sample-icon">{selection.includes(item.name) ? <Check size={16} /> : <Plus size={16} />}</span>
      </button>)}
      <div className="ds-case-dialog-foot">
        <span aria-live="polite">{selection.length ? `Выбрано: ${selection.length} · ${rubles(total)}` : 'Выберите позицию, чтобы попробовать интерфейс'}</span>
        <button type="button" className="ds-button ds-button-dark" onClick={onUse}>Взять за основу <ArrowRight size={17} /></button>
      </div>
    </div>
  </dialog>
}

export default function StudioHome() {
  const account = useStudioAccount()
  const [filter, setFilter] = useState<(typeof filters)[number]>('Все примеры')
  const [brief, setBrief] = useState<{ example?: string; plan?: PlanId } | null>(null)
  const [guide, setGuide] = useState<{ example?: StudioExample; product?: StudioProduct; products?: StudioProduct[]; botPlatform?: BotPlatform; siteStyle?: SiteDesignStyle; idea?: string } | null>(() => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('guide') === '1' ? {} : null)
  const [example, setExample] = useState<StudioExample | null>(null)
  const [showPromo, setShowPromo] = useState(true)
  const [listFocusSignal, setListFocusSignal] = useState(0)
  const [hasListShop, setHasListShop] = useState(false)
  const visibleExamples = filter === 'Все примеры' ? studioExamples : studioExamples.filter(item => item.category === filter)

  function openEditor(project: StudioProject) {
    if (!startStudioProject(project)) return false
    clearSession()
    window.location.assign(account.authenticated ? '/?view=editor&save=new' : '/?view=editor')
    return true
  }

  function openGuidedEditor(project: StudioProject, session: StudioSession) {
    if (!startStudioProject(project) || !saveSession(session)) return false
    window.location.assign(account.authenticated ? '/?view=editor&save=new' : '/?view=editor')
    return true
  }

  function openGeneratedSite(project: StudioProject, idea: string, style: SiteDesignStyle) {
    if (!startGeneratedSite(project, idea, style)) return false
    window.location.assign(account.authenticated ? '/?view=editor&save=new' : '/?view=editor')
    return true
  }

  function openBot(project: StudioProject, platform: BotPlatform, generated?: { bot: GeneratedBot; idea: string }) {
    const channel = botPlatforms[platform].channel
    const session = newSiteSession(project)
    session.products = ['bot']
    session.hasDraft = true
    session.bot.channel = channel
    session.answers.name = project.name
    if (generated) {
      session.answers.idea = generated.idea
      session.source = 'codex'
      session.bot.welcome = generated.bot.greeting
      session.bot.actions = generated.bot.steps.map(({ label, reply }) => ({ label, reply }))
      session.bot.handoff = `Обратитесь напрямую в «${generated.bot.name}», чтобы обсудить детали.`
    }
    return openGuidedEditor(project, session)
  }

  function openBotTemplate(platform: BotPlatform) {
    const preset = studioExamples.find(item => item.channels.includes(platform))
    return Boolean(preset && openBot(makeExampleProject(preset), platform))
  }

  function openGeneratedBot(bot: GeneratedBot, idea: string, platform: BotPlatform) {
    const project: StudioProject = {
      name: bot.name, headline: bot.name, description: idea, image: '', theme: 'ink',
      actionLabel: 'Открыть диалог', channelLabels: [botPlatforms[platform].label],
      items: [], sections: { offer: false, contact: false },
      promo: { enabled: false, title: '', description: '', code: '' },
    }
    return openBot(project, platform, { bot, idea })
  }

  function openStarterGuide(products: StudioProduct[], idea: string, botPlatform?: BotPlatform, siteStyle?: SiteDesignStyle) {
    setGuide({ products, idea, botPlatform, siteStyle })
  }

  function closeGuide() {
    setGuide(null)
    const url = new URL(window.location.href)
    if (url.searchParams.has('guide')) {
      url.searchParams.delete('guide')
      window.history.replaceState(null, '', url)
    }
  }

  return <div className="ds">
    <a href="#studio-main" className="ds-skip">К содержанию</a>
    <header className="ds-header">
      <div className="ds-wrap ds-header-inner">
        <Wordmark />
        <nav aria-label="Разделы студии" className="ds-nav"><a href="#examples">Примеры</a><a href="#process">Как работает</a><a href="#support">За что платите</a><a href="#pricing">Тарифы</a><a className="ds-nav-compare" href="#comparison">Сравнение</a><a href="/?view=apps">Приложения</a></nav>
        <a className="ds-button ds-outline ds-header-editor" href={hasListShop ? '/?view=list-cabinet' : account.href}>{hasListShop ? 'Заявки Листа' : 'Кабинет'} <ArrowUpRight size={17} /></a>
      </div>
    </header>

    <main id="studio-main">
      <section className="ds-wrap ds-hero">
        <div className="ds-hero-intro">
          <div className="ds-hero-copy">
            <p className="ds-label"><i /> Для малого бизнеса · с поддержкой разработчика</p>
            <h1>Сайт, бот<br /> и Mini App<br className="ds-hero-break" /> для продаж<span>.</span></h1>
            <p className="ds-hero-lede">Начните с идеи. Соберите сайт, Telegram Mini App или бота для Telegram, VK либо MAX. Можно выбрать несколько форматов для одного проекта.</p>
            <a className="ds-text-link" href="#list-studio">Попробовать «Лист» — от букета до заявки <ArrowDown size={15} /></a>
            <a className="ds-text-link" href="/?view=apps">Собрать приложение по описанию, версиями и правками <ArrowRight size={15} /></a>
          </div>
          <StudioSiteStarter loginHref={account.loginHref} onReady={openGeneratedSite} onBotReady={openGeneratedBot} onBotTemplate={openBotTemplate} onGuide={openStarterGuide} />
        </div>
        <div className="ds-hero-grid">
          <ListShowcase focusSignal={listFocusSignal} onHasShop={setHasListShop} />
          <aside className="ds-try">
            <Clock3 size={26} strokeWidth={1.7} />
            <div><span>Проверьте до оплаты</span><strong>3 или 7 дней</strong><p>Получите пробную ссылку на сайт или Mini App. Откройте её на телефоне и покажите команде.</p></div>
            <a href="#process" className="ds-text-link">Как проходит запуск <ArrowRight size={17} /></a>
          </aside>
        </div>
      </section>

      <section id="examples" className="ds-wrap ds-section">
        <div className="ds-section-head"><h2>Примеры для бизнеса</h2><p>Откройте витрину, попробуйте выбрать товар или услугу и используйте пример в качестве черновика.</p></div>
        <div className="ds-filters" role="group" aria-label="Отрасли">
          {filters.map(item => <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>)}
        </div>
        <div className="ds-examples">
          {visibleExamples.map(item => <button key={item.id} className="ds-example" type="button" onClick={() => setExample(item)} aria-haspopup="dialog">
            <span className="ds-example-media"><img src={exampleImage(item.id)} alt="" width="1440" height="960" loading="lazy" /><span className="ds-media-arrow" aria-hidden="true"><ArrowUpRight size={19} /></span></span>
            <span className="ds-example-copy"><span className="ds-example-title">{item.name}</span><span className="ds-example-kind">{item.kind}</span></span>
            <span className="ds-example-formats">{item.formats}</span>
          </button>)}
        </div>
      </section>

      <section id="process" className="ds-process">
        <div className="ds-wrap ds-process-inner">
          <div className="ds-section-head"><h2>От идеи до запуска</h2><p>Сначала посмотрите результат на своих товарах и услугах. После запуска сможете править его сами или написать разработчику.</p></div>
          <ol className="ds-steps">
            {steps.map(({ title, detail }, index) => <li className="ds-step" key={title}><span>{index + 1}</span><div><h3>{title}</h3><p>{detail}</p></div></li>)}
          </ol>
          <a className="ds-button ds-button-lime" href="#start-project">Начать проект <ArrowUpRight size={18} /></a>
        </div>
      </section>

      <section className="ds-wrap ds-section ds-promo" id="promo">
        <div className="ds-promo-copy"><TicketPercent size={29} strokeWidth={1.7} /><h2>Запустите промо-акцию</h2><p>Подготовьте предложение к открытию, первому заказу или сезону. В редакторе можно задать название, условия и промокод, затем обновить пробную ссылку.</p>
          <div className="ds-promo-price"><b>{rubles(extras.promo.price)}</b><span>разово за настройку акции</span></div>
          <a href="/?view=editor&panel=promo" className="ds-button ds-button-dark">Собрать акцию <ArrowUpRight size={17} /></a>
        </div>
        <div className="ds-promo-sample">
          <div className="ds-promo-sample-bar"><span>Кофейня «Среда»</span><button type="button" role="switch" aria-checked={showPromo} onClick={() => setShowPromo(!showPromo)}>Показать акцию <i /></button></div>
          <div className="ds-promo-image"><img src={exampleImage('sreda')} alt="Интерьер кофейни «Среда»" width="1440" height="960" loading="lazy" /></div>
          {showPromo && <div className="ds-promo-ticket"><div><strong>−15% на первый заказ</strong><span>До воскресенья включительно</span></div><span className="ds-promo-code">ПЕРВЫЙ15</span></div>}
        </div>
      </section>

      <StudioService />

      <section id="pricing" className="ds-wrap ds-section">
        <div className="ds-section-head"><h2>Стоимость запуска</h2><p>Черновик и пробная ссылка бесплатны. Тариф зависит от форматов и функций проекта.</p></div>
        <div className="ds-payment-included"><CreditCard size={25} strokeWidth={1.7} /><div><h3>{paymentIntegration.title}</h3><p>{paymentIntegration.description}</p></div><a href={developerContactUrl} className="ds-text-link">Обсудить оплату <ArrowUpRight size={16} /></a></div>
        <div className="ds-plans">
          {plans.map(plan => <article key={plan.id} className={`ds-plan ds-plan-${plan.id}`}>
            <h3>{plan.name}</h3><p className="ds-plan-price">{rubles(plan.price)} <small>/ мес.</small></p><p className="ds-plan-desc">{plan.description}</p>
            <ul>{plan.features.map(feature => <li key={feature}><Check size={16} />{feature}</li>)}</ul>
            <button className={`ds-button ${plan.id === 'growth' ? 'ds-button-dark' : 'ds-outline'}`} type="button" onClick={() => setBrief({ plan: plan.id })}>Выбрать «{plan.name}» <ArrowRight size={17} /></button>
          </article>)}
        </div>
        <div className="ds-addons">
          <h3>Дополнения к проекту</h3>
          {addOns.map(({ icon: Icon, name, price, period, detail }) => <div key={name} className="ds-addon"><Icon size={23} /><div><h4>{name}</h4><p>{detail}</p></div><strong>{rubles(price)} <small>{period}</small></strong></div>)}
          <a href="#promo" className="ds-addon ds-addon-link"><TicketPercent size={23} /><div><h4>{extras.promo.name}</h4><p>Настройка предложения, условий и промокода.</p></div><strong>{rubles(extras.promo.price)} <small>{extras.promo.period}</small></strong></a>
        </div>
        <a className="ds-text-link ds-pricing-compare" href="#comparison">Сравнить с другими конструкторами <ArrowRight size={17} /></a>
      </section>

      <StudioComparison />

      <section className="ds-wrap ds-section ds-faq">
        <h2>Перед запуском</h2>
        <div>
          <details><summary>Кто подключит оплату в ЮKassa? <ChevronDown size={20} /></summary><p>Интеграцию вручную настроит специалист DevLarion. Он подключит ваш магазин, проверит тестовую оплату и обсудит с вами запуск. Эта работа входит в подписку.</p></details>
          <details><summary>Что происходит после окончания пробного срока? <ChevronDown size={20} /></summary><p>Пробная ссылка перестаёт открываться. Черновик остаётся в браузере и доступен для правок.</p></details>
          <details><summary>Можно прийти со своим дизайном или доменом? <ChevronDown size={20} /></summary><p>Укажите брендбук в брифе и расскажите о действующем домене в кабинете. Стоимость подключения и подготовки дизайна можно согласовать до запуска.</p></details>
          <details><summary>Что делать, если черновик не подошёл? <ChevronDown size={20} /></summary><p>Отметьте блок и опишите, что хотите поменять. Если правка не сработала или вы не знаете, как её объяснить, откройте «Помощь» в редакторе и напишите разработчику. Нестандартные доработки оценим до начала работ.</p></details>
        </div>
      </section>

      <section className="ds-wrap ds-closeout" aria-labelledby="ds-closeout-title">
        <div><h2 id="ds-closeout-title">Готовы начать?</h2><p>Выберите сайт, Telegram, VK или MAX и опишите идею своими словами.</p></div>
        <div className="ds-closeout-actions"><a className="ds-button ds-button-dark" href="#start-project">Выбрать формат <ArrowUpRight size={18} /></a><a className="ds-text-link" href={developerContactUrl}>Обсудить с разработчиком <ArrowUpRight size={15} /></a></div>
      </section>
    </main>

    <footer className="ds-footer"><div className="ds-wrap ds-footer-inner"><Wordmark /><div><a href="/?view=editor">Открыть редактор <ArrowUpRight size={15} /></a><a href="/?view=legacy-editor">Сборка и проекты <ArrowUpRight size={15} /></a><a href={account.href}>{account.label} <ArrowUpRight size={15} /></a></div></div></footer>
    {example && <ExamplePreview key={example.id} example={example} onClose={() => setExample(null)} onUse={() => {
      setExample(null)
      if (example.id === 'list') setListFocusSignal(value => value + 1)
      else setGuide({ example })
    }} />}
    {guide && <StudioGuide example={guide.example} initialProduct={guide.product} initialProducts={guide.products} initialBotPlatform={guide.botPlatform} initialSiteStyle={guide.siteStyle} initialIdea={guide.idea} onClose={closeGuide} onReady={openGuidedEditor} />}
    {brief && <StudioBrief initialExample={brief.example} initialPlan={brief.plan} onClose={() => setBrief(null)} onEdit={openEditor} />}
  </div>
}
