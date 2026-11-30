import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ChevronRight, ClipboardList, LayoutGrid, Map, MapPin, Navigation, Sparkles, SlidersVertical } from 'lucide-react'
import { APPEARANCE_STORAGE, appearanceStyle, defaultAppearance, restoreAppearance, type MenuAppearance } from './appearance'
import CityMenu, { type MenuDestination } from './CityMenu'
import Checkout, { type PaymentMethod } from './Checkout'
import ServiceFlow, { type ServiceReceipt, type ServiceScreen, type UtilityTopic } from './ServiceFlow'
import { OrderDetails, OrderHistory } from './OrderHistory'
import { exampleOrders, orderNumber, restoreOrders, saveOrders, type Order } from './orders'
import { decodeFitup, defaultFitup, encodeFitup, FITUP_STORAGE, imageOptions, restoreFitup, variantAppearance, type FitupSelection } from './fitup/fitup-model'
import { defaultConfig, parseLaunchConfig, serializeLaunchConfig } from './launch/config'
import type { LaunchTab } from './launch/LaunchStudio'
import './north-max.css'

const FitupWizard = lazy(() => import('./fitup/FitupWizard'))
const CityMap = lazy(() => import('./CityMap'))
const FitupResult = lazy(() => import('./fitup/FitupResult'))
const LaunchStudio = lazy(() => import('./launch/LaunchStudio'))
const LaunchDesign = lazy(() => import('./launch/LaunchDesign'))
const northMaxPublic = 'https://north-max-city-demo.affablemidge2.chatgpt.site/'
const launchStorage = 'north-max.launch.configuration.v1'
const appliedImageStorage = 'north-max.applied-image'

type Screen = ServiceScreen | 'home' | 'map' | 'orders' | 'roadmap' | 'fitup' | 'proposal' | 'launch'
type RouteSelection = { from: string; to: string }
type Destination = Screen | MenuDestination | `proposal/${string}` | `launch/${LaunchTab}` | `orders/${string}`

interface View {
  screen: Screen
  utility?: UtilityTopic
  proposal?: FitupSelection
  launchTab?: LaunchTab
  fineTune?: boolean
  orderId?: string
}

const services = {
  taxi: { name: 'Такси', intro: 'Введите адреса, выберите тариф и перейдите к оформлению.' },
  shops: { name: 'Магазины', intro: 'Найдите товары, положите их в корзину и выберите способ получения.' },
  food: { name: 'Еда и меню', intro: 'Выберите блюда на доставку или самовывоз.' },
  salon: { name: 'Парикмахерская', intro: 'Выберите услугу, мастера и свободное время.' },
  sewer: { name: 'Ассенизаторская машина', intro: 'Укажите адрес, объём и время выезда.' },
  utilities: { name: 'Городские услуги', intro: 'Выберите службу и заполните обращение.' },
} satisfies Record<ServiceScreen, { name: string; intro: string }>

const nav = [
  { view: 'home', name: 'Меню', icon: LayoutGrid },
  { view: 'map', name: 'Карта', icon: Map },
  { view: 'orders', name: 'Заказы', icon: ClipboardList },
  { view: 'fitup', name: 'Дизайн', icon: Sparkles },
  { view: 'launch', name: 'Запуск', icon: SlidersVertical },
] as const

const pages = {
  map: { title: 'Карта и маршруты', intro: 'Введите адреса или перетащите точки на карте.' },
  orders: { title: 'История заказов', intro: 'Откройте заказ или заявку, чтобы посмотреть детали.' },
  roadmap: { title: 'План развития', intro: 'Этапы от демонстрации до подключения городских служб.' },
}

const phases = [
  { title: 'Кликабельное демо', status: 'Доступно', text: 'Интерактивная карта, городские заказы, заявки, оформление с оплатой картой и через СБП в демонстрационном режиме.' },
  { title: 'Подготовка пилота', status: 'Предложение', text: 'Выбрать район и партнёров, подключить реальные справочники, проверить расписания и время реакции служб.' },
  { title: 'Запуск городских сервисов', status: 'Предложение', text: 'Согласовать обработку данных и ответственность участников, подключить диспетчеризацию, уведомления и оплату там, где она нужна.' },
]

function isService(screen: string): screen is ServiceScreen {
  return Object.hasOwn(services, screen)
}

function readView(destination: string): View {
  const [screen, topic] = destination.split('/', 2)
  if (screen === 'utilities') return {
    screen,
    utility: topic === 'housing' || topic === 'gas' || topic === 'transport' ? topic : undefined,
  }
  if (isService(screen)) return { screen }
  if (screen === 'launch' && topic === 'design') return { screen: 'fitup', fineTune: true }
  if (screen === 'launch') return { screen, launchTab: topic === 'setup' || topic === 'sync' || topic === 'export' ? topic : 'preview' }
  if (screen === 'fitup') return { screen, fineTune: topic === 'menu' }
  if (screen === 'proposal') return { screen, proposal: decodeFitup(topic) }
  if (screen === 'orders') return { screen, orderId: topic }
  if (screen === 'map' || screen === 'roadmap') return { screen }
  return { screen: 'home' }
}

function viewPath({ screen, utility, proposal, launchTab, fineTune, orderId }: View) {
  if (screen === 'home') return ''
  if (screen === 'launch' && launchTab && launchTab !== 'preview') return `launch/${launchTab}`
  if (screen === 'fitup' && fineTune) return 'fitup/menu'
  if (screen === 'orders' && orderId) return `orders/${orderId}`
  if (screen === 'proposal' && proposal) return `proposal/${encodeFitup(proposal)}`
  return utility ? `${screen}/${utility}` : screen
}

function taxiHistoryRoute(): RouteSelection | undefined {
  const route = window.history.state?.taxiRoute
  if (typeof route?.from === 'string' && typeof route?.to === 'string') return route
}

export default function NorthMaxApp({
  standalone = false,
  title = 'Технологии города',
  tagline = 'Что нужно сделать?',
  start,
  surface,
  ink,
}: {
  standalone?: boolean
  title?: string
  tagline?: string
  start?: string
  surface?: string
  ink?: string
}) {
  const [view, setView] = useState(() => readView(standalone ? window.location.hash.slice(1) : start ?? ''))
  const { screen, utility, proposal, launchTab, fineTune, orderId } = view
  const appearanceDefaults = useMemo(() => defaultAppearance(tagline, surface, ink), [tagline, surface, ink])
  const [customAppearance, setCustomAppearance] = useState<MenuAppearance | undefined>(() =>
    standalone ? restoreAppearance(appearanceDefaults) : undefined)
  const [fitup, setFitup] = useState(() => {
    if (!standalone) return defaultFitup
    const edited = customAppearance && JSON.stringify(customAppearance) !== JSON.stringify(appearanceDefaults)
    return restoreFitup(edited ? customAppearance : undefined)
  })
  const appearance = customAppearance ?? appearanceDefaults
  const [appliedImage, setAppliedImage] = useState<FitupSelection['image'] | undefined>(() => {
    if (!standalone) return undefined
    try {
      const saved = localStorage.getItem(appliedImageStorage)
      return imageOptions.find(option => option.id === saved)?.id
    } catch {
      return undefined
    }
  })
  const [launchConfig, setLaunchConfig] = useState(() => {
    if (standalone) {
      try {
        const saved = localStorage.getItem(launchStorage)
        if (saved) return parseLaunchConfig(JSON.parse(saved)) ?? structuredClone(defaultConfig)
      } catch {
        // The demo works without browser storage.
      }
    }
    return structuredClone(defaultConfig)
  })
  const [incomingRoute, setIncomingRoute] = useState<RouteSelection | undefined>(() => standalone && screen === 'taxi' ? taxiHistoryRoute() : undefined)
  const [orders, setOrders] = useState<Order[]>(() => standalone ? restoreOrders() : [])
  const [confirmedId, setConfirmedId] = useState<string>()
  const [checkout, setCheckout] = useState<ServiceReceipt & { price: number }>()
  const [mapVisited, setMapVisited] = useState(screen === 'map')
  const [launchVisited, setLaunchVisited] = useState(screen === 'launch')
  const [workScreensOpen, setWorkScreensOpen] = useState(false)
  const receiptSequence = useRef(Math.max(1000, ...orders.map(item => orderNumber(item.id))) + 1)
  const top = useRef<HTMLDivElement>(null)
  const firstRender = useRef(true)
  const order = orderId ? orders.find(item => item.id === orderId) ?? exampleOrders.find(item => item.id === orderId) : undefined
  const activeNav = screen === 'orders' || screen === 'map' || screen === 'launch' ? screen : screen === 'fitup' || screen === 'proposal' ? 'fitup' : 'home'

  useEffect(() => {
    if (standalone) saveOrders(orders)
  }, [orders, standalone])

  useEffect(() => {
    if (screen === 'map') setMapVisited(true)
    if (screen === 'launch') setLaunchVisited(true)
    if (screen !== 'fitup') setWorkScreensOpen(false)
  }, [screen])

  useEffect(() => {
    if (!standalone || !customAppearance) return
    try {
      localStorage.setItem(APPEARANCE_STORAGE, JSON.stringify(customAppearance))
      if (appliedImage) localStorage.setItem(appliedImageStorage, appliedImage)
    } catch {
      // The preview remains usable when the browser blocks storage.
    }
  }, [customAppearance, appliedImage, standalone])

  useEffect(() => {
    if (!standalone) return
    try { localStorage.setItem(launchStorage, serializeLaunchConfig(launchConfig)) } catch {
      // Downloads remain available without browser storage.
    }
  }, [launchConfig, standalone])

  useEffect(() => {
    if (!standalone) return
    try {
      localStorage.setItem(FITUP_STORAGE, JSON.stringify(fitup))
    } catch {
      // Shared results do not depend on draft storage.
    }
  }, [fitup, standalone])

  useEffect(() => {
    if (!standalone) return
    function readHash() {
      const next = readView(window.location.hash.slice(1))
      setView(next)
      setConfirmedId(undefined)
      setCheckout(undefined)
      setIncomingRoute(next.screen === 'taxi' ? taxiHistoryRoute() : undefined)
    }
    window.addEventListener('hashchange', readHash)
    window.addEventListener('popstate', readHash)
    return () => {
      window.removeEventListener('hashchange', readHash)
      window.removeEventListener('popstate', readHash)
    }
  }, [standalone])

  useLayoutEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    top.current?.scrollIntoView({ block: 'start' })
  }, [screen, utility, launchTab, fineTune, orderId, checkout])

  function navigate(destination: Destination, route?: RouteSelection) {
    const next = readView(destination)
    setConfirmedId(undefined)
    setCheckout(undefined)
    setIncomingRoute(route)
    setView(next)
    if (!standalone) return
    const path = viewPath(next)
    if (path !== window.location.hash.slice(1)) {
      const url = new URL(window.location.href)
      url.hash = path
      window.history.pushState(route ? { taxiRoute: route } : null, '', url)
    } else if (route) {
      window.history.replaceState({ taxiRoute: route }, '')
    }
  }

  function finishFitup() {
    const token = encodeFitup(fitup)
    if (token) navigate(`proposal/${token}`)
  }

  function resultUrl(selection: FitupSelection) {
    const url = new URL(standalone ? window.location.href : northMaxPublic)
    url.hash = `proposal/${encodeFitup(selection)}`
    return url.href
  }

  function applyDesign(selection: FitupSelection) {
    const next = variantAppearance(selection)
    setCustomAppearance(next)
    setAppliedImage(selection.image)
    setFitup(selection)
    setLaunchConfig(config => ({ ...config, design: {
      ...config.design,
      radius: next.radius,
      spacing: Math.round(next.spacing * 16 / 100),
      textSize: Math.round(next.scale * 15 / 100),
      tokens: { ...config.design.tokens, accent: next.palette.accent, surface: next.palette.surface, text: next.palette.ink },
    } }))
    navigate('home')
  }

  function record(receipt: ServiceReceipt, method?: PaymentMethod) {
    if (!isService(screen)) return
    const next: Order = { ...receipt, id: `NM-${receiptSequence.current++}`, service: services[screen].name, method, createdAt: Date.now() }
    setOrders(current => [next, ...current])
    navigate(`orders/${next.id}`)
    setConfirmedId(next.id)
  }

  function review(receipt: ServiceReceipt) {
    if (receipt.price !== undefined && receipt.price > 0) setCheckout({ ...receipt, price: receipt.price })
    else record(receipt)
  }

  function navigation(className: string) {
    return <nav className={className} aria-label="Основные разделы">
      {nav.map(({ view: target, name, icon: Icon }) => <button type="button" key={target} onClick={() => navigate(target)}
        aria-label={target === 'launch' ? 'Конфигурация запуска' : undefined} aria-current={activeNav === target ? 'page' : undefined}><Icon size={19} strokeWidth={1.9} aria-hidden="true" /><span>{name}</span></button>)}
    </nav>
  }

  function pageHeading(heading: string, intro: string) {
    return <header className="nm-page-heading">
      <button className="nm-back" type="button" onClick={() => navigate('home')}><ArrowLeft size={17} aria-hidden="true" /> К меню</button>
      <h1>{heading}</h1>
      <p>{intro}</p>
    </header>
  }

  const service = isService(screen) ? services[screen] : undefined

  return (
    <div className={`nm-app ${standalone ? 'nm-standalone' : ''}`} data-menu-layout={appearance.layout} ref={top} style={appearanceStyle(appearance)}>
      <header className="nm-header">
        <div className="nm-width nm-header-inner">
          <button className="nm-brand" type="button" onClick={() => navigate('home')} aria-label={`${title} — меню`}>
            <span className="nm-mark"><Navigation size={20} strokeWidth={2.3} aria-hidden="true" /></span>
            <strong>{title}</strong>
          </button>
          {navigation('nm-desktop-nav')}
          <div className="nm-header-actions">
            <span className="nm-location"><MapPin size={15} aria-hidden="true" /> Северный</span>
          </div>
        </div>
      </header>
      <div className="nm-width nm-content" role={standalone ? 'main' : undefined}>
        <div hidden={screen !== 'home'}>
          <div className="nm-menu-preview"><CityMenu appearance={appearance} imagePosition={appliedImage} standalone={standalone} onOpen={navigate} /></div>
        </div>
        {service && isService(screen) && <div hidden={Boolean(order || checkout)}>
          {pageHeading(service.name, service.intro)}
          {screen === 'taxi' && incomingRoute && <button className="nm-button nm-button-ghost nm-return-map" type="button" onClick={() => navigate('map')}><Map size={16} /> Вернуться к карте</button>}
          <ServiceFlow key={`${screen}/${utility ?? ''}`} screen={screen} initialRoute={incomingRoute} initialUtility={utility} onComplete={review} />
        </div>}
        {order ? <OrderDetails order={order} confirmed={order.id === confirmedId} onBack={() => navigate('orders')} onStart={() => navigate('home')} />
        : checkout && service ? <Checkout service={service.name} draft={checkout} onEdit={() => setCheckout(undefined)} onPaid={method => record(checkout, method)} /> :
        screen === 'fitup' ? <Suspense fallback={<p className="nm-fitup-loading" role="status">Открываем подбор дизайна…</p>}>
          <FitupWizard key={String(fineTune)} selection={fitup} onChange={setFitup} onFinish={finishFitup} onExit={() => navigate('home')} initialEditorOpen={fineTune} />
          <details className="nm-design-work-screens" onToggle={event => setWorkScreensOpen(event.currentTarget.open)}>
            <summary>Дополнительно · рабочие экраны</summary>
            {workScreensOpen && <Suspense fallback={<p className="nm-fitup-loading" role="status">Открываем рабочие экраны…</p>}>
              <LaunchDesign config={launchConfig} onChange={setLaunchConfig} sharedAppearance={variantAppearance(fitup)} />
            </Suspense>}
          </details>
        </Suspense> : screen === 'proposal' ? proposal
          ? <Suspense fallback={<p className="nm-fitup-loading" role="status">Открываем варианты…</p>}>
              <FitupResult key={encodeFitup(proposal)} selection={proposal} shareUrl={resultUrl(proposal)} onExit={() => navigate('home')}
                onEdit={() => { setFitup(proposal); navigate('fitup') }} onApply={applyDesign} />
            </Suspense>
          : <section className="nm-empty">
              <h1>Подборка недоступна</h1><p>Откройте полную ссылку или соберите новую подборку.</p>
              <button className="nm-button" type="button" onClick={() => navigate('fitup')}>Начать подбор дизайна</button>
            </section>
        : screen !== 'home' && screen !== 'launch' && !isService(screen) ? <>
          {pageHeading(pages[screen].title, pages[screen].intro)}
          {screen === 'orders' && <>
            {orderId && <p className="nm-order-missing" role="status">Этот заказ недоступен в текущем браузере.</p>}
            <OrderHistory orders={orders} onOpen={id => navigate(`orders/${id}`)} onStart={() => navigate('home')} onTaxi={() => navigate('taxi')} />
          </>}
          {screen === 'roadmap' && <div className="nm-roadmap">
            {phases.map((phase, index) => <details key={phase.title} open={index === 0 ? true : undefined}>
              <summary><span className="nm-phase-num">{index + 1}</span><strong>{phase.title}</strong><small>{phase.status}</small><ChevronRight size={17} aria-hidden="true" /></summary>
              <p>{phase.text}</p>
            </details>)}
          </div>}
        </> : null}
        {(screen === 'map' || mapVisited) && <div hidden={screen !== 'map'}>
          <Suspense fallback={<p className="nm-fitup-loading" role="status">Открываем карту…</p>}>
            <CityMap onTaxi={route => navigate('taxi', route)} />
          </Suspense>
        </div>}
        {(screen === 'launch' || launchVisited) && <div hidden={screen !== 'launch'}>
          <Suspense fallback={<p className="nm-fitup-loading" role="status">Открываем конфигурацию…</p>}>
            <LaunchStudio tab={launchTab ?? 'preview'} standalone={standalone} config={launchConfig} onConfigChange={setLaunchConfig} onTab={tab => navigate(`launch/${tab}`)} onExit={() => navigate('home')} />
          </Suspense>
        </div>}
        <footer className="nm-footer"><span>{title}</span><p>Демо · адреса, тарифы и заказы учебные</p></footer>
      </div>
      {navigation('nm-mobile-nav')}
    </div>
  )
}
