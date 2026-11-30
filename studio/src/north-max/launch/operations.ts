import type { CityId, LaunchConfiguration, ModuleId } from './config'

export const roleOptions = [
  { id: 'client', label: 'Клиент' },
  { id: 'business', label: 'Бизнес' },
  { id: 'dispatcher', label: 'Диспетчер' },
  { id: 'courier', label: 'Курьер' },
  { id: 'provider', label: 'Исполнитель' },
  { id: 'support', label: 'Поддержка' },
  { id: 'moderator', label: 'Модератор' },
  { id: 'admin', label: 'Администратор' },
] as const

export type LaunchRole = (typeof roleOptions)[number]['id']

export const scenarioOptions = [
  { id: 'shop', label: 'Магазин и доставка' },
  { id: 'pickup', label: 'Доставка из ПВЗ' },
  { id: 'taxi', label: 'Такси' },
  { id: 'tow', label: 'Эвакуатор' },
  { id: 'repair', label: 'СТО' },
  { id: 'household', label: 'Бытовые услуги' },
] as const

export type LaunchScenario = (typeof scenarioOptions)[number]['id']

interface CityFixture {
  factor: number
  distance: number
  shop: string
  pickup: string
  clientAddress: string
  zones: string[]
  scenarios: LaunchScenario[]
  hours: string
}

const cityFixtures: Record<CityId, CityFixture> = {
  salekhard: {
    factor: 1, distance: 4, shop: 'Полярная лавка', pickup: 'ПВЗ «Маяк»',
    clientAddress: 'ул. Учебная, 12', zones: ['Центр', 'Северный район'],
    scenarios: ['shop', 'pickup', 'taxi', 'tow', 'repair', 'household'], hours: '09:00–21:00',
  },
  labytnangi: {
    factor: 1.15, distance: 6, shop: 'Магазин у причала', pickup: 'ПВЗ «Берег»',
    clientAddress: 'ул. Сценарная, 4', zones: ['Центр', 'Речной район'],
    scenarios: ['shop', 'pickup', 'taxi', 'household'], hours: '10:00–20:00',
  },
  noyabrsk: {
    factor: .9, distance: 5, shop: 'Тайга Маркет', pickup: 'ПВЗ «Тайга»',
    clientAddress: 'ул. Примерная, 8', zones: ['Центр', 'Западный район'],
    scenarios: ['shop', 'taxi', 'tow', 'repair'], hours: '08:00–22:00',
  },
  urengoy: {
    factor: 1.25, distance: 8, shop: 'Северный ряд', pickup: 'ПВЗ «Север»',
    clientAddress: 'ул. Модельная, 19', zones: ['Северная часть', 'Южная часть'],
    scenarios: ['shop', 'pickup', 'taxi', 'tow', 'household'], hours: '09:00–22:00',
  },
}

export const scenarioModule: Record<LaunchScenario, ModuleId> = {
  shop: 'shops', pickup: 'pickup', taxi: 'taxi', tow: 'services', repair: 'services', household: 'services',
}

export function cityFixture(config: LaunchConfiguration, city: CityId) {
  const base = cityFixtures[city]
  const override = config.cities.overrides[city]
  const zones = city === config.cities.first && config.cities.zones.length ? config.cities.zones : override?.zones
  return {
    ...base,
    factor: override?.multiplier ?? base.factor,
    zones: zones?.length ? zones : base.zones,
    hours: override?.hours || base.hours,
    scenarios: base.scenarios.filter(scenario => !override?.disabledModules.includes(scenarioModule[scenario])),
  }
}

export const catalog = [
  { id: 'bread', name: 'Хлеб северный', detail: '450 г', price: 110, color: 'peach' },
  { id: 'milk', name: 'Молоко фермерское', detail: '900 мл', price: 155, color: 'blue' },
  { id: 'berries', name: 'Морошка', detail: '200 г', price: 280, color: 'mint' },
] as const

export type ProductId = (typeof catalog)[number]['id']
export type Stage =
  | 'draft' | 'cart' | 'checkout' | 'submitted' | 'accepted' | 'packed'
  | 'quoted' | 'confirmed' | 'offered' | 'assigned' | 'collected' | 'arrived'
  | 'working' | 'completed' | 'unavailable' | 'cancelled'
export type Payment = 'none' | 'atDoor' | 'held' | 'deposit' | 'paid' | 'released' | 'refund' | 'partial' | 'refunded'
export type Fault = 'none' | 'stock' | 'slot' | 'outside'
export type Action =
  | 'cart' | 'checkout' | 'submit' | 'accept' | 'pack' | 'quote' | 'confirm' | 'offer'
  | 'assign' | 'claim' | 'collect' | 'arrive' | 'start' | 'finish' | 'unavailable'
  | 'retry' | 'cancel' | 'refund' | 'partial' | 'resolve'

export interface MoneyPart {
  label: string
  amount: number
}

export interface Price {
  total: number
  parts: MoneyPart[]
  partner: number
  operator: number
  platform: number
}

export interface Order {
  id: string
  stage: Stage
  payment: Payment
  payChannel: 'card' | 'sbp'
  settledMode?: LaunchConfiguration['payments']['mode']
  basket: Partial<Record<ProductId, number>>
  from: string
  to: string
  packageCode: string
  serviceNote: string
  zone: string
  urgent: boolean
  slot: string
  price?: Price
  assignee?: string
  offerUntil?: number
  notice?: string
  log: { stage: Stage; message: string }[]
}

const cityCodes: Record<CityId, string> = {
  salekhard: 'СХ', labytnangi: 'ЛБ', noyabrsk: 'НЯ', urengoy: 'НУ',
}

const scenarioCodes: Record<LaunchScenario, number> = {
  shop: 101, pickup: 102, taxi: 103, tow: 104, repair: 105, household: 106,
}

export function initialOrder(config: LaunchConfiguration, city: CityId, scenario: LaunchScenario): Order {
  const fixture = cityFixture(config, city)
  return {
    id: cityCodes[city] + '-' + scenarioCodes[scenario], stage: 'draft', payment: 'none', payChannel: 'card',
    basket: {}, from: scenario === 'pickup' ? fixture.pickup : 'ул. Учебная, 3',
    to: fixture.clientAddress, packageCode: 'ДЕМО-42', serviceNote: '',
    zone: fixture.zones[0], urgent: false, slot: '14:00–16:00', log: [],
  }
}

export const stageLabels: Record<Stage, string> = {
  draft: 'Новый', cart: 'Корзина', checkout: 'Оформление', submitted: 'Оформлен',
  accepted: 'Принят магазином', packed: 'Собран', quoted: 'Смета готова',
  confirmed: 'Смета согласована', offered: 'Поиск исполнителя', assigned: 'Назначен',
  collected: 'Забран', arrived: 'Машина на месте', working: 'Выполняется',
  completed: 'Завершён', unavailable: 'Нет исполнителя', cancelled: 'Отменён',
}

export function stageLabel(stage: Stage, scenario: LaunchScenario) {
  if (stage === 'submitted' && scenario !== 'shop') return 'Заявка оформлена'
  if (stage === 'assigned' && scenario === 'taxi') return 'Машина назначена'
  if (stage === 'assigned' && (scenario === 'shop' || scenario === 'pickup')) return 'Курьер назначен'
  if (stage === 'working' && scenario === 'taxi') return 'Поездка'
  if (stage === 'completed' && (scenario === 'shop' || scenario === 'pickup')) return 'Доставлен'
  return stageLabels[stage]
}

export const paymentLabels: Record<Payment, string> = {
  none: 'Оплата не начата', atDoor: 'Оплата при получении',
  held: 'Сумма зарезервирована', deposit: 'Аванс внесён', paid: 'Оплачено', released: 'Резерв освобождён',
  refund: 'Возврат в обработке', partial: 'Частичный возврат выполнен',
  refunded: 'Возврат выполнен',
}

export function orderPath(scenario: LaunchScenario): Stage[] {
  switch (scenario) {
    case 'shop': return ['submitted', 'accepted', 'packed', 'assigned', 'collected', 'completed']
    case 'pickup': return ['submitted', 'assigned', 'collected', 'completed']
    case 'taxi': return ['submitted', 'offered', 'assigned', 'arrived', 'working', 'completed']
    default: return ['submitted', 'quoted', 'confirmed', 'assigned', 'working', 'completed']
  }
}

export function estimate(config: LaunchConfiguration, city: CityId, scenario: LaunchScenario, order: Order): Price {
  const cityData = cityFixture(config, city)
  const rule = config.pricingRules
  const itemCost = scenario === 'shop' ? catalog.reduce((total, product) => total + product.price * (order.basket[product.id] ?? 0), 0) : 0
  const base = Math.max(0, rule.base)
  const distance = cityData.distance + (scenario === 'tow' ? 3 : 0)
  const perKm = Math.max(0, rule.perKm)
  const zoneCost = order.zone === cityData.zones[0] ? 0 : rule.zoneFee
  const trip = rule.kind === 'estimate' ? base + 300
    : rule.kind === 'distance' ? base + distance * perKm : rule.kind === 'zone' ? base + zoneCost : base
  const taxiPickup = scenario === 'taxi' ? Math.round(rule.taxiPickup * cityData.factor) : 0
  const taxiTime = scenario === 'taxi' && rule.kind === 'distance' ? Math.round(12 * rule.taxiMinute * cityData.factor) : 0
  const night = order.slot === '20:00–22:00' ? rule.night : 0
  const transport = Math.round(Math.max(rule.minimum, trip) * cityData.factor)
  const urgent = order.urgent ? Math.max(0, config.monetization.priority === 'urgency' ? config.monetization.options.urgency.amount : rule.urgent) : 0
  const serviceFee = config.monetization.priority === 'service-fee' ? config.monetization.options['service-fee'].amount : 0
  const title = scenario === 'shop' || scenario === 'pickup' ? 'Доставка'
    : scenario === 'taxi' ? 'База и маршрут' : 'Оценка услуги'
  const parts: MoneyPart[] = [{ label: title, amount: transport }]
  if (itemCost) parts.unshift({ label: 'Товары', amount: itemCost })
  if (taxiPickup) parts.push({ label: 'Подача машины', amount: taxiPickup })
  if (taxiTime) parts.push({ label: 'Время в пути · 12 мин', amount: taxiTime })
  if (night) parts.push({ label: 'Позднее окно', amount: night })
  if (rule.weather) parts.push({ label: 'Погодная надбавка', amount: rule.weather })
  if (rule.wait) parts.push({ label: 'Ожидание', amount: rule.wait })
  if (rule.weight && scenario === 'pickup') parts.push({ label: 'Вес посылки', amount: rule.weight })
  if (urgent) parts.push({ label: 'Ближайшее окно', amount: urgent })
  if (serviceFee) parts.push({ label: 'Сервисный сбор', amount: serviceFee })
  const subtotal = parts.reduce((amount, entry) => amount + entry.amount, 0)
  const discount = Math.min(subtotal, rule.discount)
  if (discount) parts.push({ label: 'Скидка', amount: -discount })
  const precision = Math.max(1, rule.rounding)
  const total = Math.round((subtotal - discount) / precision) * precision
  if (total !== subtotal - discount) parts.push({ label: 'Округление', amount: total - subtotal + discount })
  const beforeCommission = config.monetization.priority === 'commission'
    ? Math.round((itemCost || transport) * Math.min(100, config.monetization.options.commission.amount) / 100)
    : config.monetization.priority === 'lead' && scenario !== 'shop' && scenario !== 'pickup'
      ? config.monetization.options.lead.amount : 0
  const platform = Math.min(total, serviceFee + beforeCommission)
  const partner = Math.min(total - platform, Math.max(0, itemCost - (itemCost ? beforeCommission : 0)))
  return { total, parts, operator: total - platform - partner, partner, platform }
}

interface EventContext {
  config: LaunchConfiguration
  scenario: LaunchScenario
  currentPrice: Price
  now: number
}

function change(order: Order, stage: Stage, message: string, patch: Partial<Order> = {}): Order {
  return { ...order, notice: undefined, ...patch, stage, log: [...order.log, { stage, message }] }
}

export function advance(order: Order, action: Action, { config, scenario, currentPrice, now }: EventContext): Order {
  const { stage, payment } = order
  const readyToDispatch = stage === 'packed' || stage === 'confirmed' || stage === 'offered'
    || (stage === 'submitted' && (scenario === 'pickup' || scenario === 'taxi'))
  switch (action) {
    case 'cart':
      return stage === 'draft' ? { ...order, stage: 'cart' } : order
    case 'checkout':
      return stage === 'draft' || stage === 'cart' ? { ...order, stage: 'checkout' } : order
    case 'submit': {
      if (stage !== 'checkout') return order
      const method = config.payments.mode
      const nextPayment = method === 'on-delivery' ? 'atDoor'
        : method === 'deposit' ? 'deposit'
          : method === 'card-sbp' && config.payments.twoStage ? 'held' : 'paid'
      const message = nextPayment === 'atDoor' && config.pricingRules.lock === 'acceptance'
        ? 'Заявка получена. Стоимость зафиксируют при подтверждении.' : 'Заявка получена. Стоимость зафиксирована.'
      return change(order, 'submitted', message, { payment: nextPayment, price: currentPrice, settledMode: method })
    }
    case 'accept':
      return stage === 'submitted' ? change(order, 'accepted', 'Магазин подтвердил заказ.', {
        payment: payment === 'held' ? 'paid' : payment,
        price: payment === 'atDoor' && config.pricingRules.lock === 'acceptance' ? currentPrice : order.price,
      }) : order
    case 'pack':
      return stage === 'accepted' ? change(order, 'packed', 'Магазин собрал товары.') : order
    case 'quote':
      return stage === 'submitted' ? change(order, 'quoted', 'Исполнитель предложил смету.', { price: order.price ?? currentPrice }) : order
    case 'confirm':
      return stage === 'quoted' ? change(order, 'confirmed', 'Клиент подтвердил смету.') : order
    case 'offer':
      if (!readyToDispatch || (stage === 'offered' && (order.offerUntil ?? 0) > now)) return order
      const minutes = Math.max(1, config.dispatch.timeout)
      return change(order, 'offered', 'Предложение отправлено исполнителям на ' + minutes + ' мин.', { offerUntil: now + minutes * 60_000, assignee: undefined })
    case 'assign':
    case 'claim': {
      if (action === 'claim' && (stage !== 'offered' || (order.offerUntil ?? 0) <= now)) return order
      if (!readyToDispatch) return order
      const actor = scenario === 'taxi' ? 'Демо-водитель · Илья' : scenario === 'shop' || scenario === 'pickup'
        ? 'Демо-курьер · Анна' : 'Демо-исполнитель · Мария'
      return change(order, 'assigned', 'Исполнитель назначен.', { assignee: actor, offerUntil: undefined })
    }
    case 'collect':
      return stage === 'assigned' ? change(order, 'collected', 'Курьер забрал товары или посылку.') : order
    case 'arrive':
      return stage === 'assigned' ? change(order, 'arrived', 'Демо-машина на месте.') : order
    case 'start':
      return stage === 'assigned' || stage === 'arrived' ? change(order, 'working', 'Исполнение началось.') : order
    case 'finish':
      return ((scenario === 'shop' || scenario === 'pickup') ? stage === 'collected' : stage === 'working')
        ? change(order, 'completed', 'Заказ завершён. Клиенту доступен демо-чек.', { payment: payment === 'held' || payment === 'atDoor' || payment === 'deposit' ? 'paid' : payment }) : order
    case 'unavailable':
      return readyToDispatch ? change(order, 'unavailable', 'Свободного исполнителя пока нет.', { offerUntil: undefined, assignee: undefined }) : order
    case 'retry':
      return stage === 'unavailable'
        ? change(order, scenario === 'shop' ? 'packed' : scenario === 'taxi' || scenario === 'pickup' ? 'submitted' : 'confirmed', 'Диспетчер принял повторный запрос.') : order
    case 'cancel':
      return stage === 'cancelled' || stage === 'completed' ? order : change(order, 'cancelled', 'Заказ отменён.', { payment: payment === 'held' ? 'released' : (payment === 'paid' || payment === 'deposit') ? 'refund' : payment, offerUntil: undefined })
    case 'refund':
      return payment === 'paid' ? change(order, stage, 'Запущен полный возврат.', { payment: 'refund' }) : order
    case 'partial':
      return payment === 'paid' ? change(order, stage, 'Проведён частичный демо-возврат.', { payment: 'partial' }) : order
    case 'resolve':
      return payment === 'refund' ? change(order, stage, 'Полный возврат завершён.', { payment: 'refunded' }) : order
  }
}
