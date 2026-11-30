export const cityNames = {
  salekhard: 'Салехард', labytnangi: 'Лабытнанги', noyabrsk: 'Ноябрьск', urengoy: 'Новый Уренгой',
} as const
export type CityId = keyof typeof cityNames

export const moduleNames = {
  city: 'Город, адрес и вход',
  shops: 'Товары и магазины',
  pickup: 'Доставка из ПВЗ',
  taxi: 'Такси',
  services: 'Эвакуатор, СТО и бытовые услуги',
  support: 'Уведомления, профиль и поддержка',
  courier: 'Курьер',
  provider: 'Исполнитель',
  business: 'Бизнес',
  dispatch: 'Диспетчерская',
  admin: 'Админка, модерация и финансы',
  news: 'Новости и городские сервисы',
  growth: 'Реклама, подписки и лояльность',
} as const
export type ModuleId = keyof typeof moduleNames
export type ModuleStatus = 'start' | 'later' | 'skip' | 'discuss'
export const statuses: Record<ModuleStatus, string> = { start: 'На старте', later: 'Позже', skip: 'Не нужно', discuss: 'Обсудить' }

export const channelNames = {
  'telegram-mini': 'Telegram', 'telegram-bot': 'Уведомления в Telegram',
} as const
export type LaunchChannel = keyof typeof channelNames
export const syncModeNames = { automatic: 'Автоматически', manual: 'Вручную', off: 'Выключено' } as const
export const syncScopeNames = { orders: 'Статусы заказов', catalog: 'Каталог', availability: 'Доступность услуг' } as const
export type SyncScope = keyof typeof syncScopeNames
const notificationNames = { telegram: 'Бот Telegram' } as const

export const roleNames = {
  client: 'Клиент', courier: 'Курьер', provider: 'Исполнитель', business: 'Бизнес', dispatcher: 'Диспетчер',
  support: 'Поддержка', moderator: 'Модератор', admin: 'Администратор',
} as const

export const coreNames = { single: 'Один город надолго', ready: 'Пилот с готовностью к новым городам', multi: 'Несколько городов со старта' } as const
export const themeNames = { city: 'Городская', service: 'Сервисная', retail: 'Торговая' } as const
export const homeNames = { services: 'Витрина услуг', shops: 'Каталог магазинов', quick: 'Быстрые действия', map: 'Карта', modular: 'Модульная главная' } as const
export const deliveryNames = { platform: 'Курьеры платформы', store: 'Курьеры магазина', mixed: 'Смешанная доставка' } as const
export const taxiNames = { dispatcher: 'Заявка диспетчеру', partners: 'Предложение партнёрам', automatic: 'Автопоиск с ETA и трекингом' } as const
export const pricingNames = { fixed: 'Фиксированный', zone: 'По зонам', distance: 'База и расстояние', estimate: 'По смете' } as const
export const dispatchNames = { manual: 'Ручное назначение', offers: 'Предложения с таймером', auto: 'Автоназначение с ручным резервом' } as const
export const paymentNames = { 'card-sbp': 'Карта и СБП', 'on-delivery': 'При получении', deposit: 'Аванс', full: 'Полная предоплата' } as const
export const monetizationNames = { commission: 'Комиссия с заказа', delivery: 'Плата за доставку', 'service-fee': 'Сервисный сбор', urgency: 'Срочность и дополнительные услуги', subscription: 'Подписка для бизнеса', ads: 'Реклама и продвижение', lead: 'Комиссия за подтверждённую заявку' } as const

export const designSections = {
  address: 'Город и адрес', search: 'Поиск', categories: 'Категории', current: 'Текущий заказ',
  collections: 'Подборки', partners: 'Партнёры', news: 'Новости', help: 'Помощь',
} as const
export type DesignSection = keyof typeof designSections
export type SemanticToken = 'text' | 'surface' | 'accent' | 'error' | 'warning' | 'success' | 'status'
export const semanticNames: Record<SemanticToken, string> = { text: 'Текст', surface: 'Поверхность', accent: 'Акцент', error: 'Ошибка', warning: 'Предупреждение', success: 'Успех', status: 'Статус' }

export const decisionNames = {
  cities: 'Города и зоны', core: 'Масштаб ядра', channels: 'Каналы запуска', roles: 'Операционные роли',
  delivery: 'Модель доставки', taxi: 'Формат такси', home: 'Вариант главной', payments: 'Подход к оплате',
  monetization: 'Приоритет монетизации',
} as const
export type DecisionId = keyof typeof decisionNames

export interface ModuleDecision {
  status: ModuleStatus
  comment: string
  example: string
}

export interface CityOverride {
  zones: string[]
  multiplier: number
  disabledModules: ModuleId[]
  hours: string
  partners: string
  owner: string
}

type PricingNumber = 'base' | 'minimum' | 'perKm' | 'zoneFee' | 'intercity' | 'urgent' | 'night' | 'weather' | 'wait' | 'weight' | 'discount' | 'cancel' | 'rounding' | 'taxiPickup' | 'taxiMinute'
type CapacityNumber = 'citiesAtLaunch' | 'citiesInYear' | 'shopsPerCity' | 'providersPerCity' | 'averageOrders' | 'peakOrders' | 'couriersOnline' | 'peakPerHour' | 'ordersPerSlot' | 'courierLimit' | 'storeLimit'

export interface LaunchConfiguration {
  schemaVersion: 1
  project: string
  preset: 'pilot' | 'phased' | 'platform'
  cities: { first: CityId; next: CityId[]; zones: string[]; core: keyof typeof coreNames; overrides: Partial<Record<CityId, CityOverride>> }
  channels: LaunchChannel[]
  roles: string[]
  modules: Record<ModuleId, ModuleDecision>
  design: {
    theme: keyof typeof themeNames
    home: keyof typeof homeNames
    brandMark: 'text' | 'logo'
    media: 'photo' | 'graphics' | 'icons'
    regional: 'discuss' | 'later'
    secondary: string
    appearance: 'light' | 'dark' | 'device'
    typography: 'Inter' | 'Manrope'
    headingSize: number
    textSize: number
    spacing: number
    radius: number
    shadow: boolean
    borders: boolean
    clientDensity: 'regular' | 'compact'
    opsDensity: 'regular' | 'compact'
    navigation: 'bottom' | 'quick'
    navCount: number
    webNavigation: 'roles' | 'tables'
    catalog: 'grid' | 'list'
    cards: 'large' | 'compact'
    mapAndList: boolean
    checkout: 'steps' | 'screen'
    tracking: 'timeline' | 'map'
    sections: DesignSection[]
    hiddenSections: DesignSection[]
    tokens?: Partial<Record<SemanticToken, string>>
    themeNotes?: Partial<Record<keyof typeof themeNames, string>>
    comment: string
  }
  workflows: {
    delivery: keyof typeof deliveryNames
    taxi: keyof typeof taxiNames
    cityChoice: 'manual' | 'location'
    login: 'telegram'
    catalogBeforeLogin: boolean
    catalogModel: 'stores' | 'products' | 'both'
    fulfillment: 'delivery' | 'pickup' | 'both'
    sellers: 'single' | 'multi'
    pickupAddress: 'directory' | 'manual' | 'both'
    deliveryProof: 'code' | 'photo' | 'both'
    servicesPricing: 'fixed' | 'estimate'
    servicesAssignment: 'client' | 'dispatcher'
    notifications: (keyof typeof notificationNames)[]
    supportHours: string
    comment: string
  }
  synchronization: { mode: keyof typeof syncModeNames; scopes: SyncScope[]; retryOnReconnect: boolean }
  pricingRules: Record<PricingNumber, number> & { kind: keyof typeof pricingNames; lock: 'checkout' | 'acceptance'; windows: string; comment: string }
  dispatch: { mode: keyof typeof dispatchNames; timeout: number; radius: number; weatherPause: boolean; fallback: 'dispatcher' | 'cancel'; owner: string; comment: string }
  payments: { mode: keyof typeof paymentNames; twoStage: boolean; receiver: string; receipts: string; payouts: string; commissionParty: string; refund: 'full' | 'partial' | 'both'; split: boolean; depositPercent: number; comment: string }
  monetization: { priority: keyof typeof monetizationNames; options: Record<keyof typeof monetizationNames, { status: Exclude<ModuleStatus, 'skip'>; amount: number; payer: string; at: string; comment: string }> }
  capacityAssumptions: Record<CapacityNumber, number | null> & { holidays: string; comment: string }
  decisionNotes?: Partial<Record<DecisionId, string>>
  dependencies: { id: string; needs: string; related: string[] }[]
  openQuestions: { id: string; question: string; related: string[]; example?: string }[]
}

export const modulePrompts: Record<ModuleId, string> = {
  city: 'Вход, каталог до авторизации, доступность по зонам и часам.',
  shops: 'Кто ведёт остатки и каталог. Сколько продавцов может быть в заказе.',
  pickup: 'Справочник ПВЗ, ограничения посылок, доплаты и подтверждение вручения.',
  taxi: 'Кто принимает заявку и откуда берутся доступные машины.',
  services: 'Категории на старте, поля заявки, смета и выбор исполнителя.',
  support: 'Канал статусов, события уведомлений, дежурства и обработка жалоб.',
  courier: 'Смены, видимость геопозиции и отложенные отметки при слабой связи.',
  provider: 'Проверка исполнителя, согласование сметы и правила отмены.',
  business: 'Кто принимает заказы и кому нужен доступ к рабочему кабинету.',
  dispatch: 'Очередь, погодная пауза, владелец ручного назначения.',
  admin: 'Границы доступа, возвраты, сверка и отчёты.',
  news: 'Редакция, рекламные места, внешние ссылки на официальные сервисы.',
  growth: 'Какие гипотезы проверяем отдельно и что переносим на следующий релиз.',
}

const monetizationDetails: Record<keyof typeof monetizationNames, [number, string, string]> = {
  commission: [10, 'Партнёр', 'При расчёте за выполненный заказ'],
  delivery: [149, 'Клиент', 'При оплате заказа'],
  'service-fee': [29, 'Клиент', 'При оформлении заказа'],
  urgency: [90, 'Клиент', 'При выборе срочного окна'],
  subscription: [990, 'Бизнес', 'В начале расчётного периода'],
  ads: [250, 'Рекламодатель', 'Перед публикацией'],
  lead: [35, 'Исполнитель', 'После подтверждения заявки'],
}

export const cityTemplate: CityOverride = { zones: ['Центр'], multiplier: 1, disabledModules: [], hours: '09:00–21:00', partners: '', owner: '' }
const cityOverrides: Record<CityId, CityOverride> = {
  salekhard: { ...cityTemplate, zones: ['Центр', 'Северная зона'] },
  labytnangi: { ...cityTemplate, zones: ['Центр'], multiplier: 1.12, disabledModules: ['pickup'] },
  noyabrsk: { ...cityTemplate, zones: ['Центр', 'Южная зона'], multiplier: 1.25, disabledModules: ['taxi'] },
  urengoy: { ...cityTemplate, zones: ['Северная зона', 'Южная зона'], multiplier: 1.38, disabledModules: ['services'] },
}

const defaultModules = (active: ModuleId[]) => Object.fromEntries(Object.keys(moduleNames).map(key => [
  key, { status: active.includes(key as ModuleId) ? 'start' : 'later', comment: '', example: '' },
])) as LaunchConfiguration['modules']

const makeConfiguration = (): LaunchConfiguration => ({
  schemaVersion: 1, project: 'Технологии города', preset: 'pilot',
  cities: { first: 'salekhard', next: [], zones: ['Центр', 'Северная зона'], core: 'ready', overrides: structuredClone(cityOverrides) },
  channels: ['telegram-mini', 'telegram-bot'],
  roles: ['client', 'courier', 'business', 'dispatcher', 'admin'],
  modules: defaultModules(['city', 'shops', 'taxi', 'courier', 'business', 'dispatch']),
  design: {
    theme: 'city', home: 'services', brandMark: 'text', media: 'icons', regional: 'discuss', secondary: '#19a886',
    appearance: 'light', typography: 'Inter', headingSize: 32, textSize: 15, spacing: 16, radius: 14, shadow: true, borders: true,
    clientDensity: 'regular', opsDensity: 'compact', navigation: 'bottom', navCount: 4, webNavigation: 'roles', catalog: 'grid',
    cards: 'large', mapAndList: true, checkout: 'steps', tracking: 'timeline',
    sections: Object.keys(designSections) as DesignSection[], hiddenSections: ['news'], tokens: {}, themeNotes: {}, comment: '',
  },
  workflows: {
    delivery: 'mixed', taxi: 'dispatcher', cityChoice: 'manual', login: 'telegram', catalogBeforeLogin: true, catalogModel: 'both',
    fulfillment: 'both', sellers: 'single', pickupAddress: 'both', deliveryProof: 'code', servicesPricing: 'estimate',
    servicesAssignment: 'dispatcher', notifications: ['telegram'], supportHours: '09:00–21:00', comment: '',
  },
  synchronization: { mode: 'automatic', scopes: ['orders', 'catalog', 'availability'], retryOnReconnect: true },
  pricingRules: {
    kind: 'distance', base: 95, minimum: 140, perKm: 25, zoneFee: 40, intercity: 500, urgent: 50, night: 30, weather: 0,
    wait: 0, weight: 0, discount: 0, cancel: 0, rounding: 1, taxiPickup: 80, taxiMinute: 6,
    lock: 'checkout', windows: '09:00–21:00', comment: '',
  },
  dispatch: { mode: 'manual', timeout: 5, radius: 4, weatherPause: true, fallback: 'dispatcher', owner: '', comment: '' },
  payments: { mode: 'card-sbp', twoStage: true, receiver: '', receipts: '', payouts: '', commissionParty: 'Партнёр', refund: 'both', split: false, depositPercent: 20, comment: '' },
  monetization: { priority: 'commission', options: Object.fromEntries(Object.entries(monetizationDetails).map(([id, [amount, payer, at]]) => [
    id, { status: id === 'commission' || id === 'delivery' ? 'start' : 'later', amount, payer, at, comment: '' },
  ])) as LaunchConfiguration['monetization']['options'] },
  capacityAssumptions: {
    citiesAtLaunch: 1, citiesInYear: null, shopsPerCity: null, providersPerCity: null, averageOrders: null, peakOrders: null,
    couriersOnline: null, peakPerHour: null, ordersPerSlot: null, courierLimit: null, storeLimit: null, holidays: '', comment: '',
  },
  decisionNotes: {}, dependencies: [], openQuestions: [],
})

function createPreset(id: LaunchConfiguration['preset']): LaunchConfiguration {
  const base = makeConfiguration()
  base.preset = id
  if (id === 'phased') {
    base.channels = ['telegram-mini']
    base.workflows.notifications = []
    base.cities.next = ['labytnangi']
    base.roles.push('provider', 'support')
    base.modules.services.status = 'start'
    base.modules.support.status = 'start'
    base.design.theme = 'service'
    base.design.home = 'quick'
  }
  if (id === 'platform') {
    base.cities.core = 'multi'
    base.cities.next = ['labytnangi', 'noyabrsk', 'urengoy']
    base.roles = Object.keys(roleNames)
    base.modules = defaultModules(['city', 'shops', 'pickup', 'taxi', 'services', 'support', 'courier', 'provider', 'business', 'dispatch', 'admin'])
    base.design.theme = 'retail'
    base.design.home = 'modular'
    base.dispatch.mode = 'offers'
    base.capacityAssumptions.citiesAtLaunch = 4
  }
  return resolveLaunchDecisions(base)
}

export const presets = [
  { id: 'pilot', label: 'Пилот в одном городе', description: 'Салехард и ограниченные зоны для проверки спроса.', config: createPreset('pilot') },
  { id: 'phased', label: 'Приложение по этапам', description: 'Запуск в одном городе с последующим подключением уведомлений и второго города.', config: createPreset('phased') },
  { id: 'platform', label: 'Платформа для нескольких городов', description: 'Отдельные зоны, очереди и отчёты по городам.', config: createPreset('platform') },
] as const
export const defaultConfig = presets[0].config

export function resolveLaunchDecisions(config: LaunchConfiguration): LaunchConfiguration {
  const dependencies: LaunchConfiguration['dependencies'] = []
  const openQuestions: LaunchConfiguration['openQuestions'] = []
  const needs = (id: string, text: string, related: string[], question?: string) => {
    dependencies.push({ id, needs: text, related })
    if (question) openQuestions.push({ id, question, related })
  }

  if (config.cities.core !== 'single' || config.cities.next.length) needs('city-settings',
    'Для нового города нужны зоны, партнёры, тарифы, расписание, владелец и уведомления.', ['cities', 'modules.admin', 'modules.dispatch'],
    'Кто заводит и проверяет настройки следующего города?')
  if (config.cities.core === 'single' && config.cities.next.length) needs('city-core-mismatch',
    'Выбрано ядро для одного города и есть следующие города. Расширение ядра нужно оценить отдельно.', ['cities.core', 'cities.next'],
    'Заложить готовность ядра к новым городам в первый релиз или оценить расширение позже?')
  if (config.cities.core === 'multi') needs('city-isolation',
    'Параллельная работа городов требует разграничения данных, переключения очередей и отчётности.', ['cities.core', 'roles', 'modules.admin'])
  if (config.synchronization.mode !== 'off' && config.synchronization.scopes.length) needs('telegram-sync',
    'Для синхронизации в рабочем релизе нужны подключение Telegram, источники данных и доступ к событиям.', ['channels', 'synchronization'],
    'Кто отвечает за данные и подключение Telegram в рабочем релизе?')
  if (config.workflows.notifications.includes('telegram') && !config.channels.includes('telegram-bot')) needs('telegram-notifications',
    'Для уведомлений о заказах потребуется подключить бот Telegram в каналах запуска.', ['channels', 'workflows.notifications'])
  if (config.workflows.taxi === 'automatic') needs('available-vehicles',
    'Автопоиск такси требует источника доступных машин, геопозиции, маршрутизации, ETA и правил назначения. Динамический тариф оценивается отдельно.', ['workflows.taxi', 'dispatch', 'pricingRules'],
    'Подтверждены ли доступ к данным машин и ручной резерв диспетчера?')
  if (config.workflows.sellers === 'multi') needs('multiple-sellers',
    'Несколько продавцов требуют разбиения заказа, доставки и возвратов по получателям.', ['workflows.sellers', 'payments.split'])
  if (config.dispatch.mode !== 'manual') needs('assignment',
    'Назначение по предложениям или автоматически требует расписания, радиуса, таймера ответа и резервного диспетчера.', ['dispatch', 'modules.courier', 'modules.provider'],
    config.dispatch.owner.trim() ? undefined : 'Кто дежурит и что происходит, если никто не принял задание?')
  if (config.payments.mode !== 'on-delivery') needs('payment-check',
    'Для онлайн-оплаты нужно подтвердить получателя денег, выдачу чека, момент захвата и возвраты.', ['payments', 'modules.admin'],
    config.payments.receipts.trim() && config.payments.receiver.trim() && config.payments.payouts.trim() ? undefined : 'Кто принимает деньги, выдаёт чек и получает выплату?')
  if (config.payments.split || config.workflows.sellers === 'multi') needs('split-provider',
    'При нескольких получателях нужны сплит, правила возврата и сверка с провайдером.', ['payments.split', 'monetization', 'workflows.sellers'],
    'Поддерживает ли провайдер согласованный сплит и частичный возврат?')
  const missingRoles: string[] = []
  if (config.modules.shops.status === 'start' && !config.roles.includes('business')) missingRoles.push('бизнес')
  if ((config.modules.shops.status === 'start' || config.modules.pickup.status === 'start') && config.workflows.delivery !== 'store' && !config.roles.includes('courier')) missingRoles.push('курьер')
  if (config.modules.taxi.status === 'start' && config.workflows.taxi === 'dispatcher' && !config.roles.includes('dispatcher')) missingRoles.push('диспетчер')
  if (config.modules.services.status === 'start' && !config.roles.includes('provider')) missingRoles.push('исполнитель')
  if (missingRoles.length) needs('ops-roles',
    'В сценариях первого релиза нужны роли: ' + missingRoles.join(', ') + '.', ['roles', 'workflows', 'modules'],
    'Кто выполняет эти шаги первого релиза?')
  if (config.capacityAssumptions.peakOrders === null) needs('peak-load',
    'Для оценки нагрузки нужны дневной пик, одновременные курьеры и вместимость слота.', ['capacityAssumptions'],
    'Какие пиковые объёмы стоит заложить в оценку?')
  if (config.design.regional === 'discuss') openQuestions.push({ id: 'regional-identity', question: 'Какая региональная символика допустима?', related: ['design.regional'] })
  for (const [id, decision] of Object.entries(config.modules)) {
    if (decision.status === 'discuss') openQuestions.push({
      id: 'module-' + id, question: decision.comment.trim() || 'Уточнить объём модуля «' + moduleNames[id as ModuleId] + '».',
      related: ['modules.' + id], ...(decision.example.trim() ? { example: decision.example } : {}),
    })
  }
  for (const [id, decision] of Object.entries(config.monetization.options)) {
    if (decision.status === 'discuss') openQuestions.push({
      id: 'monetization-' + id,
      question: decision.comment.trim() || 'Уточнить модель «' + monetizationNames[id as keyof typeof monetizationNames] + '».',
      related: ['monetization.options.' + id],
    })
  }
  return { ...config, dependencies, openQuestions }
}

const enumFields: Record<string, readonly string[]> = {
  preset: ['pilot', 'phased', 'platform'],
  'cities.first': Object.keys(cityNames),
  'cities.core': Object.keys(coreNames),
  'design.theme': Object.keys(themeNames),
  'design.home': Object.keys(homeNames),
  'design.brandMark': ['text', 'logo'],
  'design.media': ['photo', 'graphics', 'icons'],
  'design.regional': ['discuss', 'later'],
  'design.appearance': ['light', 'dark', 'device'],
  'design.typography': ['Inter', 'Manrope'],
  'design.clientDensity': ['regular', 'compact'],
  'design.opsDensity': ['regular', 'compact'],
  'design.navigation': ['bottom', 'quick'],
  'design.webNavigation': ['roles', 'tables'],
  'design.catalog': ['grid', 'list'],
  'design.cards': ['large', 'compact'],
  'design.checkout': ['steps', 'screen'],
  'design.tracking': ['timeline', 'map'],
  'workflows.delivery': Object.keys(deliveryNames),
  'workflows.taxi': Object.keys(taxiNames),
  'workflows.cityChoice': ['manual', 'location'],
  'workflows.login': ['telegram'],
  'workflows.catalogModel': ['stores', 'products', 'both'],
  'workflows.fulfillment': ['delivery', 'pickup', 'both'],
  'workflows.sellers': ['single', 'multi'],
  'workflows.pickupAddress': ['directory', 'manual', 'both'],
  'workflows.deliveryProof': ['code', 'photo', 'both'],
  'workflows.servicesPricing': ['fixed', 'estimate'],
  'workflows.servicesAssignment': ['client', 'dispatcher'],
  'synchronization.mode': Object.keys(syncModeNames),
  'pricingRules.kind': Object.keys(pricingNames),
  'pricingRules.lock': ['checkout', 'acceptance'],
  'dispatch.mode': Object.keys(dispatchNames),
  'dispatch.fallback': ['dispatcher', 'cancel'],
  'payments.mode': Object.keys(paymentNames),
  'payments.refund': ['full', 'partial', 'both'],
  'monetization.priority': Object.keys(monetizationNames),
}
for (const id of Object.keys(moduleNames)) enumFields['modules.' + id + '.status'] = Object.keys(statuses)
for (const id of Object.keys(monetizationNames)) enumFields['monetization.options.' + id + '.status'] = ['start', 'later', 'discuss']

const arrayEnums: Record<string, readonly string[]> = {
  'cities.next': Object.keys(cityNames),
  channels: Object.keys(channelNames),
  roles: Object.keys(roleNames),
  'design.sections': Object.keys(designSections),
  'design.hiddenSections': Object.keys(designSections),
  'workflows.notifications': Object.keys(notificationNames),
  'synchronization.scopes': Object.keys(syncScopeNames),
}
for (const id of Object.keys(cityNames)) arrayEnums['cities.overrides.' + id + '.disabledModules'] = Object.keys(moduleNames)

const numberRanges: Record<string, [number, number]> = {
  'design.headingSize': [18, 52], 'design.textSize': [12, 26], 'design.spacing': [4, 36], 'design.radius': [0, 40],
  'monetization.options.commission.amount': [0, 100], 'design.navCount': [3, 5], 'dispatch.timeout': [1, 90], 'dispatch.radius': [1, 150], 'payments.depositPercent': [1, 100],
}
for (const id of Object.keys(cityNames)) numberRanges['cities.overrides.' + id + '.multiplier'] = [0.1, 10]

const color = /^#[0-9a-fA-F]{6}$/
const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)
const legacyChannels = {
  'max-mini': 'telegram-mini', 'max-bot': 'telegram-bot', 'service-max': 'telegram-mini',
  ios: null, android: null, 'web-client': null, 'web-business': null, 'web-dispatch': null, 'service-app': null, 'web-admin': null,
} as const

function migrateTelegramConfig(value: Record<string, unknown>, template: LaunchConfiguration) {
  let { channels, workflows } = value
  if (Array.isArray(channels) && channels.length && new Set(channels).size === channels.length
    && channels.every(id => typeof id === 'string' && (Object.hasOwn(channelNames, id) || Object.hasOwn(legacyChannels, id)))) {
    const telegramChannels = Array.from(new Set(channels
      .map(id => Object.hasOwn(legacyChannels, id) ? legacyChannels[id as keyof typeof legacyChannels] : id)
      .filter(id => id !== null)))
    channels = telegramChannels.length ? telegramChannels : ['telegram-mini']
  }
  if (record(workflows)) {
    const { login, notifications } = workflows
    workflows = {
      ...workflows,
      login: login === 'max' || login === 'code' ? 'telegram' : login,
      notifications: Array.isArray(notifications) && notifications.length && new Set(notifications).size === notifications.length
        && notifications.every(id => id === 'telegram' || id === 'max' || id === 'push' || id === 'sms')
        ? ['telegram'] : notifications,
    }
  }
  const { synchronization = template.synchronization } = value
  return { ...value, channels, workflows, synchronization }
}

function readBranch(value: unknown, template: unknown, path = ''): unknown {
  const range = numberRanges[path] ?? [0, 1_000_000]
  if (template === null || typeof template === 'number') {
    if (value === null && (template === null || path.startsWith('capacityAssumptions.'))) return null
    if (typeof value !== 'number' || !Number.isFinite(value) || value < range[0] || value > range[1]) throw Error(path)
    return value
  }
  if (typeof template === 'boolean') {
    if (typeof value !== 'boolean') throw Error(path)
    return value
  }
  if (typeof template === 'string') {
    if (typeof value !== 'string' || value.length > 1200 || enumFields[path] && !enumFields[path].includes(value)) throw Error(path)
    if (path === 'design.secondary' && !color.test(value)) throw Error(path)
    return value
  }
  if (Array.isArray(template)) {
    if (!Array.isArray(value) || value.length > 50 || value.some(item => typeof item !== 'string' || item.length > 100 || arrayEnums[path] && !arrayEnums[path].includes(item))) throw Error(path)
    if (new Set(value).size !== value.length) throw Error(path)
    return value.slice()
  }
  if (path === 'design.tokens' || path === 'design.themeNotes' || path === 'decisionNotes') {
    if (value === undefined) return {}
    if (!record(value)) throw Error(path)
    const keys = Object.keys(path === 'design.tokens' ? semanticNames : path === 'decisionNotes' ? decisionNames : themeNames)
    const parsed: Record<string, string> = {}
    for (const key of keys) if (Object.hasOwn(value, key)) {
      const entry = value[key]
      if (typeof entry !== 'string' || (path === 'design.tokens' ? !color.test(entry) : entry.length > 1200)) throw Error(path)
      parsed[key] = entry
    }
    return parsed
  }
  if (!record(value) || !record(template)) throw Error(path)
  return Object.fromEntries(Object.entries(template).flatMap(([key, child]) => {
    if (!path && (key === 'dependencies' || key === 'openQuestions')) return []
    if (path === 'cities.overrides' && !Object.hasOwn(value, key)) return []
    return [[key, readBranch(value[key], child, path ? path + '.' + key : key)]]
  }))
}

export function parseLaunchConfig(value: unknown): LaunchConfiguration | undefined {
  if (!record(value) || value.schemaVersion !== 1) return
  try {
    const template = makeConfiguration()
    const parsed = readBranch(migrateTelegramConfig(value, template), template) as LaunchConfiguration
    if (!parsed.channels.length || !parsed.roles.includes('client') || parsed.cities.next.includes(parsed.cities.first)) return
    parsed.design.sections = [...parsed.design.sections, ...(Object.keys(designSections) as DesignSection[]).filter(id => !parsed.design.sections.includes(id))]
    return resolveLaunchDecisions(parsed)
  } catch {
    return undefined
  }
}

export function serializeLaunchConfig(config: LaunchConfiguration): string {
  return JSON.stringify(resolveLaunchDecisions(config), null, 2) + '\n'
}

const markdownCell = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\|/g, '\\|').replace(/\r?\n/g, ' · ')
const display = (value: string) => markdownCell(value.trim() || 'Не согласовано')
const flags = (value: boolean) => value ? 'Да' : 'Нет'
const listLabels = (values: string[], labels: Record<string, string>) => values.map(id => labels[id] || id).join(', ') || 'Не выбрано'
const table = (header: string[], rows: string[][]) => [header, header.map(() => '---'), ...rows].map(row => '| ' + row.map(markdownCell).join(' | ') + ' |').join('\n')
export const pricingLabels: Record<PricingNumber, string> = {
  base: 'Базовая сумма, ₽', minimum: 'Минимальная сумма, ₽', perKm: 'Ставка за км, ₽', zoneFee: 'Доплата за зону, ₽',
  intercity: 'Межгород, ₽', urgent: 'Срочность, ₽', night: 'Ночь, ₽', weather: 'Погода, ₽', wait: 'Ожидание, ₽',
  weight: 'Вес или габариты, ₽', discount: 'Скидка, ₽', cancel: 'Платная отмена, ₽', rounding: 'Шаг округления, ₽',
  taxiPickup: 'Подача такси, ₽', taxiMinute: 'Минута поездки, ₽',
}
export const capacityLabels: Record<CapacityNumber, string> = {
  citiesAtLaunch: 'Города на старте', citiesInYear: 'Города через год', shopsPerCity: 'Магазины в городе', providersPerCity: 'Исполнители в городе',
  averageOrders: 'Средние заказы в день', peakOrders: 'Пиковые заказы в день', couriersOnline: 'Одновременные курьеры',
  peakPerHour: 'Заказы в час на пике', ordersPerSlot: 'Заказы на слот', courierLimit: 'Лимит курьера', storeLimit: 'Лимит магазина',
}

export function launchMarkdown(config: LaunchConfiguration): string {
  const model = resolveLaunchDecisions(config)
  const preset = presets.find(item => item.id === model.preset) ?? presets[0]
  const { cities, design, workflows, synchronization, pricingRules, dispatch, payments, monetization, capacityAssumptions } = model
  const chosenCities = [cities.first, ...cities.next]
  const active = (Object.keys(moduleNames) as ModuleId[]).filter(id => model.modules[id].status === 'start')
  const date = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow', dateStyle: 'long' }).format(new Date())
  const doc = [
    '# ' + display(model.project) + ' — выбор конфигурации',
    date + ' · варианты для согласования · схема ' + model.schemaVersion,
    '## Первый релиз',
    'Сборка «' + preset.label + '». Первый город — ' + cityNames[cities.first] + '. На старте: ' + listLabels(active, moduleNames) + '. Клиентские и рабочие каналы: ' + listLabels(model.channels, channelNames) + '. Модель доставки — ' + deliveryNames[workflows.delivery] + ', такси — ' + taxiNames[workflows.taxi] + ', оплата — ' + paymentNames[payments.mode] + '. Приоритет монетизации — ' + monetizationNames[monetization.priority] + '.',
    'Роли: ' + listLabels(model.roles, roleNames) + '.',
    '## Города, зоны и участники',
    'Масштаб ядра: ' + coreNames[cities.core] + '. Следующие города: ' + (cities.next.length ? cities.next.map(id => cityNames[id]).join(', ') : 'Пока один город') + '.',
    table(['Город', 'Зоны', 'Коэффициент тарифа', 'Часы', 'Партнёры', 'Ответственный'], chosenCities.map(id => {
      const city = cities.overrides[id] ?? cityTemplate
      return [cityNames[id], (id === cities.first ? cities.zones : city.zones).join(', '), String(city.multiplier), city.hours, city.partners || 'Не согласовано', city.owner || 'Не согласовано']
    })),
    '## Модули по городам и стадиям',
    table(['Модуль', 'Этап', ...chosenCities.map(id => cityNames[id]), 'Комментарий', 'Пример'], (Object.keys(moduleNames) as ModuleId[]).map(id => {
      const item = model.modules[id]
      return [moduleNames[id], statuses[item.status], ...chosenCities.map(city => cities.overrides[city]?.disabledModules.includes(id) ? 'Отключён' : statuses[item.status]), item.comment, item.example]
    })),
    '## Дизайн и порядок экранов',
    'Тема «' + themeNames[design.theme] + '», главная «' + homeNames[design.home] + '», ' + (design.brandMark === 'logo' ? 'логотип' : 'текстовый знак') + ', типографика ' + design.typography + '. Заголовок ' + design.headingSize + ' px, текст ' + design.textSize + ' px, интервал ' + design.spacing + ' px, радиус ' + design.radius + ' px.',
    'Главная: ' + design.sections.map(id => designSections[id] + (design.hiddenSections.includes(id) ? ' (скрыто)' : '')).join(' → ') + '.',
    table(['Решение', 'Выбор'], [
      ['Режим', { light: 'Светлый', dark: 'Тёмный', device: 'По устройству' }[design.appearance]],
      ['Медиа', { photo: 'Фото', graphics: 'Графика', icons: 'Иконки' }[design.media]],
      ['Дополнительная палитра', design.secondary],
      ['Региональная символика', design.regional === 'discuss' ? 'Обсудить' : 'Позже'],
      ['Тени и границы', flags(design.shadow) + ' / ' + flags(design.borders)],
      ['Клиент / кабинет', (design.clientDensity === 'regular' ? 'Обычная' : 'Компактная') + ' / ' + (design.opsDensity === 'regular' ? 'Обычная' : 'Компактная')],
      ['Клиентская навигация', design.navigation === 'bottom' ? 'Нижняя панель, разделов: ' + design.navCount : 'Быстрые входы'],
      ['Навигация рабочего кабинета', design.webNavigation === 'roles' ? 'Боковая навигация по ролям' : 'Таблицы и фильтры'],
      ['Каталог и карточки', (design.catalog === 'grid' ? 'Сетка' : 'Список') + ', ' + (design.cards === 'large' ? 'крупные' : 'компактные')],
      ['Представление зон', design.mapAndList ? 'Карта и список' : 'Список'],
      ['Оформление и отслеживание', (design.checkout === 'steps' ? 'По шагам' : 'Один экран') + ', ' + (design.tracking === 'timeline' ? 'Шкала статусов' : 'Карта')],
      ...Object.entries(semanticNames).map(([id, label]) => [label, design.tokens?.[id as SemanticToken] || 'По выбранной теме']),
    ]),
    ...Object.entries(design.themeNotes ?? {}).filter(([, value]) => value.trim()).map(([id, value]) => 'Комментарий к теме «' + themeNames[id as keyof typeof themeNames] + '»: ' + display(value)),
    ...(design.comment.trim() ? ['Комментарий по дизайну: ' + display(design.comment)] : []),
    '## Сценарии и операционные роли',
    '- Магазин: оформление → принятие → сборка → передача курьеру → вручение → чек.',
    '- Услуга: заявка → смета или подтверждение → назначение → выполнение → завершение.',
    '- Такси: заявка → поиск или подтверждение → машина назначена → на месте → поездка → завершена.',
    table(['Решение', 'Выбор'], [
      ['Доставка', deliveryNames[workflows.delivery]], ['Такси', taxiNames[workflows.taxi]],
      ['Определение города', workflows.cityChoice === 'manual' ? 'Ручной выбор' : 'Запрос геопозиции'],
      ['Вход', 'Через Telegram'], ['Каталог до входа', flags(workflows.catalogBeforeLogin)],
      ['Модель каталога', { stores: 'Партнёры', products: 'Товары', both: 'Оба режима' }[workflows.catalogModel]],
      ['Получение заказа', { delivery: 'Доставка', pickup: 'Самовывоз', both: 'Оба режима' }[workflows.fulfillment]],
      ['Продавцы в заказе', workflows.sellers === 'single' ? 'Один' : 'Несколько'],
      ['Адрес ПВЗ', { directory: 'Справочник', manual: 'Ручной ввод', both: 'Справочник и ручной ввод' }[workflows.pickupAddress]],
      ['Подтверждение вручения', { code: 'Код', photo: 'Фото', both: 'Код или фото' }[workflows.deliveryProof]],
      ['Цена услуги', workflows.servicesPricing === 'fixed' ? 'Фиксированная' : 'Смета'],
      ['Назначение исполнителя', workflows.servicesAssignment === 'client' ? 'Выбирает клиент' : 'Диспетчер'],
      ['Уведомления', listLabels(workflows.notifications, notificationNames)],
      ['Поддержка', workflows.supportHours], ['Комментарий', workflows.comment],
    ]),
    '## Синхронизация с Telegram',
    table(['Параметр', 'Выбор'], [
      ['Режим', syncModeNames[synchronization.mode]], ['Данные', listLabels(synchronization.scopes, syncScopeNames)],
      ['Автоповтор после восстановления связи', flags(synchronization.retryOnReconnect)],
      ['Подключение', 'В демо обмен моделируется локально'],
    ]),
    '## Тариф и нагрузка',
    'Метод — ' + pricingNames[pricingRules.kind] + '. Цена фиксируется ' + (pricingRules.lock === 'checkout' ? 'при оформлении' : 'при подтверждении') + '. Все ставки условные.',
    table(['Параметр', 'Значение'], [...(Object.entries(pricingLabels) as [PricingNumber, string][]).map(([id, label]) => [label, String(pricingRules[id])]),
      ['Окна', pricingRules.windows], ['Комментарий', pricingRules.comment]]),
    table(['Показатель', 'Допущение'], [...(Object.entries(capacityLabels) as [CapacityNumber, string][]).map(([id, label]) => [label, capacityAssumptions[id] === null ? 'Пока неизвестно' : String(capacityAssumptions[id])]),
      ['Праздничные окна', capacityAssumptions.holidays], ['Комментарий', capacityAssumptions.comment]]),
    '## Очередь и назначение',
    table(['Решение', 'Выбор'], [
      ['Режим', dispatchNames[dispatch.mode]], ['Таймер ответа', dispatch.timeout + ' мин'], ['Радиус', dispatch.radius + ' км'],
      ['Погодная пауза', flags(dispatch.weatherPause)],
      ['Резерв', dispatch.fallback === 'dispatcher' ? 'Передать диспетчеру' : 'Отмена при отсутствии исполнителя'],
      ['Кто отвечает', dispatch.owner || 'Не согласовано'], ['Комментарий', dispatch.comment],
    ]),
    '## Оплата и денежные потоки',
    table(['Решение', 'Выбор'], [
      ['Способ оплаты', paymentNames[payments.mode]], ['Двухстадийная оплата', flags(payments.twoStage)],
      ['Аванс', payments.depositPercent + '%'], ['Получатель платежа', payments.receiver || 'Не согласовано'],
      ['Кто выдаёт чек', payments.receipts || 'Не согласовано'], ['Получатель выплаты', payments.payouts || 'Не согласовано'],
      ['Кого касается комиссия', payments.commissionParty || 'Не согласовано'],
      ['Возврат', { full: 'Полный', partial: 'Частичный', both: 'Полный и частичный' }[payments.refund]],
      ['Сплит', flags(payments.split)], ['Комментарий', payments.comment],
    ]),
    'Приоритет: ' + monetizationNames[monetization.priority] + '.',
    table(['Модель', 'Этап', 'Формула или сумма', 'Плательщик', 'Момент', 'Комментарий'], (Object.keys(monetizationNames) as (keyof typeof monetizationNames)[]).map(id => {
      const item = monetization.options[id]
      return [monetizationNames[id], statuses[item.status], id === 'commission' ? item.amount + '% от заказа' : item.amount + ' ₽', item.payer, item.at, item.comment]
    })),
    ...(Object.values(model.decisionNotes ?? {}).some(note => note.trim()) ? [
      '## Комментарии к решениям первого релиза',
      table(['Решение', 'Комментарий'], Object.entries(model.decisionNotes ?? {})
        .filter(([, note]) => note.trim()).map(([id, note]) => [decisionNames[id as DecisionId], note])),
    ] : []),
    '## Зависимости и открытые вопросы',
    ...(model.dependencies.length ? model.dependencies.map(item => '- ' + item.needs + ' Связи: \u0060' + item.related.join('\u0060, \u0060') + '\u0060.') : ['Открытые зависимости не отмечены.']),
    '',
    ...(model.openQuestions.length ? model.openQuestions.map(item => '- ' + display(item.question) + (item.example ? ' Пример: ' + display(item.example) : '') + ' (' + item.related.join(', ') + ').') : ['Вопросы не отмечены.']),
  ]
  return doc.join('\n\n') + '\n'
}
