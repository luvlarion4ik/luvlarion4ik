import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowRight, ChevronDown, CircleAlert, Clock3, CreditCard, MapPin,
  PackageCheck, ReceiptText, ShoppingBag, ShoppingBasket, Wifi, WifiOff,
} from 'lucide-react'
import {
  cityNames, deliveryNames, dispatchNames, monetizationNames, paymentNames, pricingNames, statuses, taxiNames,
  defaultConfig, type CityId, type LaunchConfiguration,
} from './config'
import {
  advance, catalog, cityFixture, estimate, initialOrder, orderPath, paymentLabels, roleOptions, scenarioModule,
  scenarioOptions, stageLabel, type Action, type Fault, type LaunchRole, type LaunchScenario, type Order, type Price,
} from './operations'
import './operations.css'
import type { SyncUpdate } from './TelegramSync'

export { roleOptions, scenarioOptions } from './operations'
export type { LaunchRole, LaunchScenario } from './operations'

interface Props {
  config: LaunchConfiguration
  city: CityId
  role: LaunchRole
  scenario: LaunchScenario
  onRoleChange?: (role: LaunchRole) => void
  onScenarioChange?: (scenario: LaunchScenario) => void
  onSyncUpdate?: (update: SyncUpdate) => void
}

type OperationButton = readonly [Action, string]
const editable = ['draft', 'cart', 'checkout']
const terminal = ['completed', 'cancelled']
const slots = ['14:00–16:00', '17:00–19:00', '20:00–22:00']
const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 })
const amount = (value: number) => money.format(value)
const roleTitle = (id: LaunchRole) => roleOptions.find(role => role.id === id)?.label ?? id

const faultLabels: Record<Fault, string> = {
  none: 'Обычные условия', stock: 'Нет товара', slot: 'Нет свободного окна', outside: 'Адрес вне зоны',
}
const faultMessages: Record<Exclude<Fault, 'none'>, string> = {
  stock: 'Выбранный товар закончился. Проверьте корзину с актуальным наличием.',
  slot: 'Это окно уже занято. Выберите другое время.',
  outside: 'Точка находится за пределами выбранной зоны. Уточните адрес.',
}
const roleDescriptions: Record<LaunchRole, string> = {
  client: 'Каталог, заявка и история статусов.',
  business: 'Входящие заказы, сборка и выплаты.',
  dispatcher: 'Очередь, назначения и резервные действия.',
  courier: 'Смена, адреса, получение и вручение.',
  provider: 'Входящие заявки, смета и выполнение.',
  support: 'История обращения, отмены и возвраты.',
  moderator: 'Обращения и проверка материалов.',
  admin: 'Доступность зоны, деньги и журнал.',
}

function isDelivery(scenario: LaunchScenario) {
  return scenario === 'shop' || scenario === 'pickup'
}

function nextRole(order: Order, scenario: LaunchScenario, config: LaunchConfiguration, waiting: number): LaunchRole | undefined {
  if (editable.includes(order.stage) || order.stage === 'completed' || order.stage === 'quoted' || order.stage === 'cancelled') return 'client'
  if (order.stage === 'submitted') return scenario === 'shop' ? 'business' : isDelivery(scenario) || scenario === 'taxi' ? 'dispatcher' : 'provider'
  if (order.stage === 'accepted') return 'business'
  if (order.stage === 'confirmed') return config.workflows.servicesAssignment === 'client' ? 'client' : 'dispatcher'
  if (order.stage === 'packed' || order.stage === 'unavailable' || (order.stage === 'offered' && !waiting)) return 'dispatcher'
  if (['offered', 'assigned', 'collected', 'arrived', 'working'].includes(order.stage)) return isDelivery(scenario) ? 'courier' : 'provider'
  return undefined
}

function actionsFor(order: Order, scenario: LaunchScenario, role: LaunchRole, config: LaunchConfiguration, waiting: number): OperationButton[] {
  const { stage, payment } = order
  const paidActions: OperationButton[] = []
  if (role === 'support' || role === 'admin') {
    if (payment === 'paid' && config.payments.refund !== 'partial') paidActions.push(['refund','Начать полный возврат'])
    if (payment === 'paid' && config.payments.refund !== 'full') paidActions.push(['partial','Частичный возврат'])
    if (payment === 'refund') paidActions.push(['resolve','Подтвердить возврат'])
    if (!editable.includes(stage) && !terminal.includes(stage)) paidActions.push(['cancel','Отменить заказ'])
    return paidActions
  }
  if (role === 'business' && scenario === 'shop') {
    if (stage === 'submitted') return [['accept','Принять заказ'],['cancel','Отклонить заказ']]
    if (stage === 'accepted') return [['pack','Отметить «Собран»']]
  }
  if (role === 'dispatcher') {
    if (stage === 'unavailable') return [['retry','Вернуть в очередь'],['cancel','Отменить заказ']]
    const waitingForDispatch = ['packed','offered'].includes(stage) || (stage === 'confirmed' && config.workflows.servicesAssignment === 'dispatcher')
      || (stage === 'submitted' && (scenario === 'pickup' || scenario === 'taxi'))
    if (waitingForDispatch) {
      const fallback: OperationButton = ['unavailable','Нет свободного исполнителя']
      const target = scenario === 'taxi' ? 'машину' : isDelivery(scenario) ? 'курьера' : 'исполнителя'
      if (stage === 'offered') return waiting > 0
        ? [['assign','Назначить вручную'],fallback]
        : [['offer','Повторить предложение'],['assign','Назначить вручную'],fallback]
      const mode = scenario === 'taxi' && config.workflows.taxi === 'partners' ? 'offers'
        : scenario === 'taxi' && config.workflows.taxi === 'automatic' ? 'auto' : config.dispatch.mode
      if (mode === 'offers') return [['offer','Разослать предложение'],['assign','Назначить вручную'],fallback]
      if (mode === 'auto') return [['assign','Имитировать автоназначение'],fallback]
      return [['assign','Назначить ' + target],fallback]
    }
  }
  if (role === 'courier' && isDelivery(scenario)) {
    if (stage === 'offered' && waiting > 0) return [['claim','Принять предложение']]
    if (stage === 'assigned') return [['collect','Забрал']]
    if (stage === 'collected') return [['finish','Доставил']]
  }
  if (role === 'provider' && !isDelivery(scenario)) {
    if (stage === 'submitted' && scenario !== 'taxi') return [['quote','Отправить смету']]
    if (stage === 'offered' && waiting > 0) return [['claim','Принять предложение']]
    if (stage === 'assigned' && scenario === 'taxi') return [['arrive','Машина на месте']]
    if (stage === 'assigned' || stage === 'arrived') return [['start',scenario === 'taxi' ? 'Начать поездку' : 'Начать работу']]
    if (stage === 'working') return [['finish',scenario === 'taxi' ? 'Завершить поездку' : 'Завершить работу']]
  }
  if (role === 'client') {
    if (stage === 'quoted') return [['confirm','Подтвердить смету'],['cancel','Отменить заявку']]
    if (stage === 'confirmed' && config.workflows.servicesAssignment === 'client') return [['assign','Назначить демо-исполнителя'],['cancel','Отменить заявку']]
    if (stage === 'unavailable') return [['retry','Запросить повторно'],['cancel','Отменить заявку']]
    if (!terminal.includes(stage) && !editable.includes(stage)) return [['cancel','Отменить заявку']]
  }
  return []
}

function Panel({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return <section className="nm-launch-ops-panel">
    <header><h3>{title}</h3>{description && <p>{description}</p>}</header>
    {children}
  </section>
}

function PriceLines({ price, title = 'Состав суммы' }: { price: Price; title?: string }) {
  return <div className="nm-launch-ops-money">
    <strong>{title}</strong>
    <dl>{price.parts.map(part => <div key={part.label}><dt>{part.label}</dt><dd>{amount(part.amount)}</dd></div>)}
      <div className="nm-launch-ops-total"><dt>Итого</dt><dd>{amount(price.total)}</dd></div>
    </dl>
  </div>
}

function Timeline({ order, scenario }: { order: Order; scenario: LaunchScenario }) {
  const path = orderPath(scenario)
  const visited = new Set(order.log.map(entry => entry.stage))
  return <ol className="nm-launch-ops-timeline" aria-label="Этапы заказа">
    {path.map(stage => <li key={stage} data-done={visited.has(stage) || order.stage === 'completed' || undefined}
      aria-current={stage === order.stage ? 'step' : undefined}>
      <span aria-hidden="true" /><span>{stageLabel(stage, scenario)}</span>
    </li>)}
  </ol>
}

function DispatchMap({ zones, zone }: { zones: string[]; zone: string }) {
  return <div className="nm-launch-ops-map" aria-label="Демонстрационная схема зон">
    {zones.slice(0, 6).map((name, index) => <div key={name} data-current={name === zone || undefined}>
      <MapPin size={18} aria-hidden="true" /><span>{name}</span><small>{index + 1}</small>
    </div>)}
  </div>
}

type Pending = {
  key: string;
  action: Action;
  context: Parameters<typeof advance>[2];
}

export default function LaunchOperations({ config, city, role, scenario, onRoleChange, onScenarioChange, onSyncUpdate }: Props) {
  const stateKey = city + ':' + scenario
  const [orders, setOrders] = useState<Record<string, Order>>({})
  const [faults, setFaults] = useState<Record<string, Fault>>({})
  const [offline, setOffline] = useState(false)
  const [pending, setPending] = useState<Pending>()
  const [clock, setClock] = useState(Date.now)
  const [openReceipt, setOpenReceipt] = useState<string>()
  const [weather, setWeather] = useState<Partial<Record<CityId, boolean>>>({})
  const [support, setSupport] = useState<Record<string, string>>({})
  const [courierOnline, setCourierOnline] = useState<boolean>()
  const [panel, setPanel] = useState<'list' | 'map'>('list')
  const [filter, setFilter] = useState('')
  const [notice, setNotice] = useState<{ key: string; text: string }>()
  const previousOrders = useRef(orders)
  const work = useRef<HTMLDivElement>(null)

  const fixture = cityFixture(config, city)
  const paused = Boolean(weather[city])
  const fault = faults[stateKey] ?? 'none'
  const order = orders[stateKey] ?? initialOrder(config, city, scenario)
  const stage = stageLabel(order.stage, scenario)
  const price = estimate(config, city, scenario, order)
  const previous = estimate(defaultConfig, city, scenario, order)
  const locked = order.price && (order.payment !== 'atDoor' || config.pricingRules.lock !== 'acceptance' || order.stage !== 'submitted')
  const total = locked ? order.price ?? price : price
  const waiting = order.offerUntil ? Math.max(0, Math.ceil((order.offerUntil - clock) / 1000)) : 0
  const quantity = Object.values(order.basket).reduce((sum, item) => sum + item, 0)
  const enabled = fixture.scenarios.includes(scenario)
  const next = nextRole(order, scenario, config, waiting)
  const actions = actionsFor(order, scenario, role, config, waiting)
  const notification = notice?.key === stateKey ? notice.text : undefined
  const editableOrder = editable.includes(order.stage)
  const selectedTopic = scenarioOptions.find(item => item.id === scenario)?.label
  const mode = order.settledMode ?? config.payments.mode
  const delivery = isDelivery(scenario)
  const isOps = role !== 'client'
  const showSchematic = role === 'dispatcher' || role === 'admin' || (config.design.tracking === 'map' && !editableOrder)

  useEffect(() => {
    const previous = previousOrders.current
    previousOrders.current = orders
    for (const [key, updated] of Object.entries(orders)) {
      if (updated === previous[key]) continue
      const [changedCity, changedScenario] = key.split(':') as [CityId, LaunchScenario]
      for (const entry of updated.log.slice(previous[key]?.log.length ?? 0)) {
        if (!editable.includes(entry.stage)) {
          onSyncUpdate?.({ scope: 'orders', city: changedCity, label: `${updated.id} · ${stageLabel(entry.stage, changedScenario)}` })
        }
      }
    }
  }, [orders, onSyncUpdate])

  useEffect(() => {
    const end = order.offerUntil
    if (!end) return
    const start = Date.now()
    setClock(start)
    if (start >= end) return
    const tick = window.setInterval(() => {
      const now = Date.now()
      setClock(now)
      if (now >= end) window.clearInterval(tick)
    }, 1000)
    return () => window.clearInterval(tick)
  }, [order.offerUntil])

  function write(patch: Partial<Order>) {
    setOrders(current => ({
      ...current, [stateKey]: { ...initialOrder(config, city, scenario), ...current[stateKey], ...patch },
    }))
    setNotice(undefined)
  }

  function adjust(id: (typeof catalog)[number]['id'], delta: number) {
    setOrders(current => {
      const existing = current[stateKey] ?? initialOrder(config, city, scenario)
      return {
        ...current, [stateKey]: { ...existing, basket: {
          ...existing.basket, [id]: Math.max(0, Math.min(20, (existing.basket[id] ?? 0) + delta)),
        } },
      }
    })
  }

  function update(action: Action) {
    if (pending || (order.stage === 'cancelled' && !['refund','resolve'].includes(action))) return
    if (action === 'submit' && (fault !== 'none' || paused || !enabled)) {
      setNotice({ key: stateKey, text: paused ? 'Зона на погодной паузе. Диспетчер может возобновить приём заказов.'
        : !enabled ? 'Сценарий недоступен в этом городе.' : faultMessages[fault as Exclude<Fault, 'none'>] })
      return
    }
    if ((action === 'submit' || action === 'checkout') && (!order.to.trim() || (scenario !== 'shop' && !order.from.trim()) || (scenario === 'pickup' && !order.packageCode.trim()))) {
      setNotice({ key: stateKey, text: 'Укажите учебные адреса и заполните поля заявки.' })
      return
    }
    setNotice(undefined)
    const now = Date.now()
    const context = { config, scenario, currentPrice: price, now }
    setClock(now)
    if (offline && !['cart','checkout'].includes(action)) setPending({ key: stateKey, action, context })
    else setOrders(current => ({ ...current, [stateKey]: advance(current[stateKey] ?? order, action, context) }))
  }

  function changeNetwork() {
    if (offline && pending) {
      setOrders(current => {
        const saved = current[pending.key]
        return saved ? { ...current, [pending.key]: advance(saved, pending.action, { ...pending.context, now: Date.now() }) } : current
      })
      setPending(undefined)
    }
    setOffline(!offline)
  }

  function reset() {
    setOrders(current => ({ ...current, [stateKey]: initialOrder(config, city, scenario) }))
    setFaults(current => ({ ...current, [stateKey]: 'none' }))
    setOpenReceipt(undefined)
    setNotice(undefined)
    if (pending?.key === stateKey) setPending(undefined)
  }

  function continueAs(next: LaunchRole) {
    onRoleChange?.(next)
    requestAnimationFrame(() => {
      work.current?.focus({ preventScroll: true })
      work.current?.scrollIntoView({ block: 'start' })
    })
  }

  const showCatalog = role === 'client' && scenario === 'shop' && order.stage === 'draft'
  const showRouteForm = role === 'client' && !showCatalog && editableOrder
  const readyToSubmit = enabled && !paused && pending === undefined
  const submitText = mode === 'on-delivery' ? 'Подтвердить заказ с оплатой при получении'
    : scenario === 'taxi' ? 'Отправить заявку на такси' : mode === 'deposit' ? 'Внести демо-аванс'
      : delivery ? 'Оплатить демо-заказ' : 'Отправить заявку на услугу'

  return <section className="nm-launch-operation" data-density={isOps ? config.design.opsDensity : config.design.clientDensity} aria-label="Симуляция заказа">
    <div className="nm-launch-ops-head">
      <div>
        <div className="nm-launch-ops-city"><MapPin size={14} aria-hidden="true" /> {cityNames[city]} · {fixture.hours}</div>
        <h2>{selectedTopic}</h2>
        <p>{roleDescriptions[role]}</p>
      </div>
    </div>

    <div className="nm-launch-ops-statusbar" aria-live="polite">
      <span>Демо № {order.id}</span>
      <strong data-status={terminal.includes(order.stage) ? order.stage : 'progress'}>{stage}</strong>
      <span><CreditCard size={15} aria-hidden="true" /> {paymentLabels[order.payment]}</span>
    </div>
    {offline && <div className="nm-launch-ops-alert">
      <WifiOff size={16} aria-hidden="true" />
      <span role="status">{pending ? 'Действие в очереди. Восстановите связь, чтобы продолжить.' : 'Слабая связь. Следующее действие попадёт в очередь.'}</span>
      <button className="nm-launch-ops-button subtle" type="button" onClick={changeNetwork}>Восстановить связь</button>
    </div>}
    {notification && <p className="nm-launch-ops-alert error" role="alert"><CircleAlert size={16} aria-hidden="true" /> {notification}</p>}
    {paused && <p className="nm-launch-ops-alert" role="status"><Clock3 size={16} aria-hidden="true" /> Приём новых заказов в городе на погодной паузе.</p>}

    <div className="nm-launch-ops-columns">
      <div className="nm-launch-ops-main" ref={work} tabIndex={-1}>
        {!enabled ? <Panel title="Здесь сценарий недоступен"
          description={fixture.scenarios.length ? 'Выберите доступный сценарий в этом городе.' : 'В настройках города отключены все сценарии. Выберите другой город.'}>
          {fixture.scenarios.length > 0 && <div className="nm-launch-ops-chips">
            {scenarioOptions.filter(item => fixture.scenarios.includes(item.id)).map(item => <button key={item.id}
              type="button" className="nm-launch-ops-button subtle" onClick={() => onScenarioChange?.(item.id)}>{item.label}</button>)}
          </div>}
        </Panel> : <>
          {showCatalog && <Panel title={fixture.shop} description="Демонстрационная витрина местного магазина">
            <details className="nm-launch-ops-search">
              <summary>{filter.trim() ? 'Поиск: ' + filter : 'Найти товар'} <ChevronDown size={15} aria-hidden="true" /></summary>
              <label className="nm-launch-ops-field"><span>Поиск товаров</span>
                <input value={filter} onChange={event => setFilter(event.target.value)} placeholder="Например, хлеб" />
              </label>
            </details>
            <div className="nm-launch-ops-catalog" data-kind={config.design.catalog} data-density={config.design.cards}>
              {catalog.filter(product => product.name.toLowerCase().includes(filter.trim().toLowerCase())).map((product, index) => {
                const Icon = [ShoppingBag, PackageCheck, ShoppingBasket][index]
                const count = order.basket[product.id] ?? 0
                return <article key={product.id} className="nm-launch-ops-product">
                  <span className={'nm-launch-ops-product-icon nm-tone-' + product.color}><Icon size={22} aria-hidden="true" /></span>
                  <div><h4>{product.name}</h4><p>{product.detail}</p><strong>{amount(product.price)}</strong></div>
                  <button className="nm-launch-ops-button subtle" type="button" onClick={() => adjust(product.id, 1)} aria-label={'В корзину: ' + product.name}>
                    {count ? '+1 · ' + count : 'В корзину'}
                  </button>
                </article>
              })}
              {!catalog.some(product => product.name.toLowerCase().includes(filter.trim().toLowerCase())) && <p>Товаров по запросу нет.</p>}
            </div>
            <button className="nm-launch-ops-button" type="button" disabled={!quantity} onClick={() => update('cart')}>
              Корзина · {quantity}<ArrowRight size={16} aria-hidden="true" />
            </button>
          </Panel>}

          {showRouteForm && <Panel title={order.stage === 'cart' ? 'Корзина' : order.stage === 'checkout' ? 'Оформление' : 'Параметры заявки'}>
            {scenario === 'shop' && <ul className="nm-launch-ops-basket">
              {catalog.filter(product => order.basket[product.id]).map(product => <li key={product.id}>
                <span>{product.name}</span><b>{order.basket[product.id]} × {amount(product.price)}</b>
                {order.stage === 'cart' && <button className="nm-launch-ops-button subtle" type="button"
                  aria-label={'Убрать: ' + product.name} onClick={() => adjust(product.id, -1)}>−</button>}
              </li>)}
            </ul>}
            {scenario === 'shop' && order.stage === 'cart' && <button className="nm-launch-ops-button subtle" type="button" onClick={() => write({ stage: 'draft' })}>
              Добавить товары
            </button>}
            <div className="nm-launch-ops-form">
              {scenario !== 'shop' && <label className="nm-launch-ops-field"><span>{scenario === 'pickup' ? 'Откуда забрать · ПВЗ' : 'Откуда'}</span>
                <input value={order.from} onChange={event => write({ from: event.target.value })} required />
              </label>}
              <label className="nm-launch-ops-field"><span>{scenario === 'taxi' || scenario === 'pickup' ? 'Куда' : 'Адрес'}</span>
                <input value={order.to} onChange={event => write({ to: event.target.value })} required />
              </label>
              {scenario === 'pickup' && <label className="nm-launch-ops-field"><span>Условный номер выдачи</span>
                <input value={order.packageCode} onChange={event => write({ packageCode: event.target.value })} />
              </label>}
              {!delivery && scenario !== 'taxi' && <label className="nm-launch-ops-field"><span>Что нужно сделать</span>
                <input value={order.serviceNote} onChange={event => write({ serviceNote: event.target.value })} placeholder="Учебное описание задачи" />
              </label>}
              <label className="nm-launch-ops-field"><span>Зона</span>
                <select value={fixture.zones.includes(order.zone) ? order.zone : fixture.zones[0]} onChange={event => write({ zone: event.target.value })}>
                  {fixture.zones.map(zone => <option key={zone}>{zone}</option>)}
                </select>
              </label>
              <label className="nm-launch-ops-field"><span>Окно</span>
                <select value={order.slot} onChange={event => write({ slot: event.target.value })}>
                  {slots.map(slot => <option key={slot}>{slot}</option>)}
                </select>
              </label>
              <label className="nm-launch-ops-check"><input checked={order.urgent} type="checkbox" onChange={event => write({ urgent: event.target.checked })} /> Ближайшее время</label>
            </div>
            {order.stage === 'checkout' && <>
              <div className="nm-launch-ops-inset">
                <CreditCard size={18} aria-hidden="true" />
                <span>{paymentNames[mode]} · {mode === 'deposit' ? 'аванс ' + config.payments.depositPercent + '%' : 'учебная операция'}</span>
              </div>
              {mode === 'card-sbp' && <div className="nm-launch-ops-chips" role="group" aria-label="Демонстрационный способ оплаты">
                <button className="nm-launch-ops-button subtle" type="button" aria-pressed={order.payChannel === 'card'}
                  onClick={() => write({ payChannel: 'card' })}>Демо-карта</button>
                <button className="nm-launch-ops-button subtle" type="button" aria-pressed={order.payChannel === 'sbp'}
                  onClick={() => write({ payChannel: 'sbp' })}>СБП</button>
              </div>}
            </>}
            <button className="nm-launch-ops-button" type="button"
              disabled={!readyToSubmit || (scenario === 'shop' && quantity === 0)}
              onClick={() => update(order.stage === 'checkout' ? 'submit' : 'checkout')}>
              {order.stage === 'checkout' ? submitText : 'Перейти к оформлению'} <ArrowRight size={16} aria-hidden="true" />
            </button>
          </Panel>}

          {(isOps || (!showCatalog && !showRouteForm)) && <Panel title={isOps ? roleTitle(role) + ' · заказ ' + order.id : 'Заказ ' + order.id}
            description={editableOrder && isOps ? 'Ожидается оформление на клиентской стороне.' : roleDescriptions[role]}>
            {role === 'courier' && <button className="nm-launch-ops-button subtle" type="button" aria-pressed={Boolean(courierOnline)}
              onClick={() => {
                setCourierOnline(!courierOnline)
                onSyncUpdate?.({ scope: 'availability', city, label: courierOnline ? 'Курьер завершил смену' : 'Курьер вышел на смену' })
              }}>{courierOnline ? 'Завершить смену' : 'Начать смену'}</button>}
            {showSchematic && <div className="nm-launch-ops-chips">
              <button className="nm-launch-ops-button subtle" type="button" aria-pressed={panel === 'list'} onClick={() => setPanel('list')}>Список</button>
              <button className="nm-launch-ops-button subtle" type="button" aria-pressed={panel === 'map'} onClick={() => setPanel('map')}>Карта зон</button>
              {(role === 'dispatcher' || role === 'admin') && config.dispatch.weatherPause && <button
                className="nm-launch-ops-button subtle" type="button" aria-pressed={paused}
                onClick={() => setWeather(current => ({ ...current, [city]: !paused }))}>{paused ? 'Возобновить приём' : 'Пауза по погоде'}</button>}
            </div>}
            {showSchematic && panel === 'map' ? <DispatchMap zones={fixture.zones} zone={order.zone} /> : <dl className="nm-launch-ops-facts">
              <div><dt>Маршрут</dt><dd>{scenario === 'shop' ? fixture.shop : order.from} → {order.to}</dd></div>
              <div><dt>Окно</dt><dd>{order.slot}{order.urgent ? ' · ближайшее' : ''}</dd></div>
              <div><dt>Исполнитель</dt><dd>{order.assignee ?? 'Ожидает назначения'}</dd></div>
              {scenario === 'pickup' && <div><dt>Выдача</dt><dd>{order.packageCode}</dd></div>}
              {order.serviceNote && <div><dt>Заявка</dt><dd>{order.serviceNote}</dd></div>}
            </dl>}
            {order.stage === 'offered' && <p className="nm-launch-ops-inset">
              <Clock3 size={17} aria-hidden="true" />
              {waiting ? 'Окно ответа · ' + Math.floor(waiting / 60) + ':' + String(waiting % 60).padStart(2, '0') : 'Окно ответа истекло. Диспетчер выбирает следующее действие.'}
            </p>}
            {!!actions.length && <div className="nm-launch-ops-actions">
              {actions.map(([action, label], index) => <button key={action} className={'nm-launch-ops-button' + (index ? ' subtle' : '')} type="button"
                disabled={Boolean(pending)} onClick={() => update(action)}>{label}</button>)}
            </div>}
            {role === 'client' && order.stage === 'completed' && <>
              <button className="nm-launch-ops-button" type="button" aria-expanded={openReceipt === stateKey}
                onClick={() => setOpenReceipt(openReceipt === stateKey ? undefined : stateKey)}>
                <ReceiptText size={18} aria-hidden="true" /> {openReceipt === stateKey ? 'Скрыть чек' : 'Открыть чек'}
              </button>
              {openReceipt === stateKey && <div className="nm-launch-ops-receipt" role="region" aria-label="Демо-чек">
                <h4>Демо-чек · {order.id}</h4>
                <p>{paymentLabels[order.payment]} · {mode === 'card-sbp' ? order.payChannel === 'sbp' ? 'СБП' : 'Демо-карта' : paymentNames[mode]}</p>
                <p>Получатель · {config.payments.receiver || 'Согласовать с командой'}</p>
                <PriceLines price={total} />
              </div>}
            </>}
            {['support','moderator'].includes(role) && <>
              <label className="nm-launch-ops-field"><span>Служебное обращение</span>
                <input value={support[stateKey] ?? ''} placeholder="Краткая учебная заметка"
                  onChange={event => setSupport(current => ({ ...current, [stateKey]: event.target.value }))} />
              </label>
              {support[stateKey] && <p className="nm-launch-ops-inset">В журнале обращения · {support[stateKey]}</p>}
            </>}
          </Panel>}

          {next && next !== role && onRoleChange && <button className="nm-launch-ops-next" type="button" onClick={() => continueAs(next)}>
            <span><small>Следующее действие</small><strong>Перейти в роль «{roleTitle(next)}»</strong></span>
            <ArrowRight size={18} aria-hidden="true" />
          </button>}
        </>}
      </div>

      <aside className="nm-launch-ops-side">
        <Panel title="Учебный расчёт" description={pricingNames[config.pricingRules.kind] + ' · коэффициент города ×' + fixture.factor.toLocaleString('ru-RU')}>
          {locked ? <p className="nm-launch-ops-price-note">Сумма зафиксирована. Новые настройки видны в новом заказе.</p> :
            previous.total !== price.total && <p className="nm-launch-ops-price-note">Шаблон {amount(previous.total)} → сейчас {amount(price.total)}</p>}
          <PriceLines price={total} />
          {mode === 'deposit' && <p className="nm-launch-ops-price-note">Аванс {amount(Math.round(total.total * config.payments.depositPercent / 100))} · остаток при завершении.</p>}
          <details className="nm-launch-ops-details">
            <summary>Денежные потоки <ChevronDown size={15} aria-hidden="true" /></summary>
            <p>{monetizationNames[config.monetization.priority]} · {config.monetization.options[config.monetization.priority].payer}</p>
            <dl>
              <div><dt>Партнёр</dt><dd>{amount(total.partner)}</dd></div>
              <div><dt>Доставка / исполнитель</dt><dd>{amount(total.operator)}</dd></div>
              <div><dt>Платформа</dt><dd>{amount(total.platform)}</dd></div>
            </dl>
            <p>{config.monetization.options[config.monetization.priority].at}. Чек: {config.payments.receipts || 'согласовать'}. Выплата: {config.payments.payouts || 'согласовать'}.</p>
          </details>
        </Panel>

        <Panel title="Ход заказа" description={scenario === 'taxi' ? taxiNames[config.workflows.taxi] : delivery ? deliveryNames[config.workflows.delivery] : dispatchNames[config.dispatch.mode]}>
          <Timeline order={order} scenario={scenario} />
          {order.log.length > 0 && <details className="nm-launch-ops-details">
            <summary>Журнал <ChevronDown size={15} aria-hidden="true" /></summary>
            <ul>{order.log.map((entry, index) => <li key={index}>{entry.message}</li>)}</ul>
          </details>}
          <p className="nm-launch-ops-price-note">Модуль первого релиза · {statuses[config.modules[scenarioModule[scenario]].status]}</p>
        </Panel>
        <details className="nm-launch-ops-panel nm-launch-ops-conditions">
          <summary>Условия симуляции <ChevronDown size={16} aria-hidden="true" /></summary>
          <label className="nm-launch-ops-field"><span>Состояние при оформлении</span><select value={fault}
            onChange={event => { setFaults(current => ({ ...current, [stateKey]: event.target.value as Fault })); setNotice(undefined) }}>
            {(Object.keys(faultLabels) as Fault[]).filter(value => value !== 'stock' || scenario === 'shop').map(key => <option value={key} key={key}>{faultLabels[key]}</option>)}
          </select></label>
          {!offline && <button className="nm-launch-ops-button subtle" type="button" onClick={changeNetwork}>
            <Wifi size={15} aria-hidden="true" /> Имитировать слабую связь
          </button>}
          <button className="nm-launch-ops-button subtle" type="button" onClick={reset}>Начать этот пример заново</button>
        </details>
      </aside>
    </div>
  </section>
}
