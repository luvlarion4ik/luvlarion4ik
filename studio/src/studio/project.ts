import type { SiteDesignStyle } from './siteDesign'
import { listCatalog } from '../../studio-server/list-catalog.mjs'

export type StudioTheme = 'ink' | 'sage' | 'sand' | 'blue'
export type StudioGoal = 'leads' | 'catalog' | 'booking'
export type StudioChannel = 'site' | 'telegram' | 'vk' | 'max' | 'mini'
export type StudioItem = { name: string; detail: string; price: number }
export type StudioModifierGroup = {
  id: string; title: string; min: number; max: number
  options: { id: string; label: string; priceDelta: number }[]
}
export type StudioCatalogItem = {
  id: string; name: string; detail: string; price: number; modifierGroupIds: string[]
}
export type StudioPage = {
  slug: string; label: string; title: string; description: string
  sections: ('hero' | 'catalog' | 'promo' | 'contact')[]
}

export type StudioProject = {
  name: string
  headline: string
  description: string
  image: string
  theme: StudioTheme
  designStyle?: SiteDesignStyle
  actionLabel: string
  channelLabels: string[]
  sections: { offer: boolean; contact: boolean }
  items: StudioItem[]
  promo: { enabled: boolean; title: string; description: string; code: string }
  pages?: StudioPage[]
  catalog?: {
    categories: { id: string; title: string; items: StudioCatalogItem[] }[]
    modifierGroups: StudioModifierGroup[]
  }
}

export type StudioCategory = 'Еда и напитки' | 'Магазины' | 'Услуги и запись' | 'Гостеприимство' | 'Образование'

export type StudioExample = {
  id: string
  name: string
  kind: string
  category: StudioCategory
  headline: string
  description: string
  idea: string
  audience: string
  imageAlt: string
  formats: string
  channels: StudioChannel[]
  goal: StudioGoal
  theme: StudioTheme
  actionLabel: string
  items: StudioItem[]
}

export const trialDurations = [3, 7] as const
export const exampleImage = (id: string) => `/media/showcase/${id}.webp`

export const studioExamples: StudioExample[] = [
  { id: 'sever', name: 'Север', kind: 'Загородный отель', category: 'Гостеприимство',
    headline: 'Поближе к тишине', description: 'Деревянные дома у озера. Выберите, где провести выходные.',
    idea: 'Витрина загородного отеля с домами, допуслугами и запросом на бронирование.', audience: 'Пары и небольшие компании, которые ищут отдых на природе.',
    imageAlt: 'Тёмный деревянный дом с тёплым светом на берегу лесного озера', formats: 'Сайт · Запрос на бронь', channels: ['site', 'telegram'], goal: 'booking', theme: 'sage', actionLabel: 'Выбрать дом',
    items: [{ name: 'Дом у воды', detail: 'Два гостя · панорамное окно', price: 9500 }, { name: 'Дом в лесу', detail: 'Четыре гостя · терраса', price: 12000 }, { name: 'Баня у озера', detail: 'Два часа', price: 3500 }] },
  { id: 'sreda', name: 'Среда', kind: 'Кофейня', category: 'Еда и напитки',
    headline: 'Хороший день начинается с кофе', description: 'Авторский кофе, свежая выпечка и предзаказ на самовывоз.',
    idea: 'Сезонное меню кофейни с авторскими напитками, свежей выпечкой и выбором позиций для самовывоза.', audience: 'Жители района и гости, которые ищут кофе с собой или место для встречи.',
    imageAlt: 'Кофейня с терракотовой стойкой', formats: 'Сайт · Telegram Mini App', channels: ['site', 'mini'], goal: 'catalog', theme: 'sand', actionLabel: 'Открыть меню',
    items: [{ name: 'Флэт уайт', detail: 'Двойной эспрессо · 200 мл', price: 290 }, { name: 'Булочка с корицей', detail: 'Печём каждое утро', price: 240 }, { name: 'Фильтр дня', detail: 'Лёгкая обжарка · 250 мл', price: 250 }] },
  { id: 'list', name: 'Лист', kind: 'Цветочная мастерская', category: 'Магазины',
    headline: 'Цветы по поводу и без', description: 'Авторские букеты, сезонные композиции и доставка по городу.',
    idea: 'Каталог букетов с карточками, ценами и заявками на доставку.', audience: 'Те, кто выбирает цветы в подарок или для дома.',
    imageAlt: 'Авторский букет с белыми тюльпанами в зелёной вазе', formats: 'Каталог · Telegram-бот', channels: ['site', 'telegram'], goal: 'catalog', theme: 'sage', actionLabel: 'Выбрать букет',
    items: listCatalog.map(item => ({ ...item })) },
  { id: 'kontur', name: 'Контур', kind: 'Веломастерская', category: 'Услуги и запись',
    headline: 'Велосипед снова в строю', description: 'Сезонное обслуживание и ремонт с понятным прайсом.',
    idea: 'Прайс мастерской, выбор услуги и запрос на ближайшее время ремонта.', audience: 'Городские велосипедисты и владельцы шоссейных велосипедов.',
    imageAlt: 'Синий шоссейный велосипед в мастерской', formats: 'Сайт · Бот ВКонтакте', channels: ['site', 'vk'], goal: 'booking', theme: 'blue', actionLabel: 'Выбрать обслуживание',
    items: [{ name: 'Диагностика', detail: 'Оценка состояния и список работ', price: 800 }, { name: 'Настройка передач', detail: 'Точная регулировка переключателей', price: 1400 }, { name: 'Сезонное ТО', detail: 'Комплексное обслуживание', price: 3700 }] },
  { id: 'forma', name: 'Форма', kind: 'Магазин керамики', category: 'Магазины',
    headline: 'Вещи, к которым приятно прикасаться', description: 'Небольшие коллекции авторской посуды и предметов для дома.',
    idea: 'Каталог мастерской с коллекциями керамики и запросом на заказ.', audience: 'Люди, которые выбирают посуду для дома и подарки ручной работы.',
    imageAlt: 'Предметы ручной работы из керамики на светлом камне', formats: 'Каталог · Telegram-бот', channels: ['site', 'telegram'], goal: 'catalog', theme: 'blue', actionLabel: 'Смотреть коллекцию',
    items: [{ name: 'Ваза «Линия»', detail: 'Кобальтовая глазурь · 24 см', price: 4600 }, { name: 'Пиала «Песок»', detail: 'Шамотная глина · 16 см', price: 1850 }, { name: 'Блюдо «Контур»', detail: 'Молочная глазурь · 28 см', price: 3100 }] },
  { id: 'takt', name: 'Такт', kind: 'Студия пилатеса', category: 'Услуги и запись',
    headline: 'Двигайтесь в своём ритме', description: 'Пилатес на реформере в малых группах и индивидуально.',
    idea: 'Страница студии с форматами занятий и запросом на первое занятие.', audience: 'Новички, которые хотят попробовать пилатес в небольшой группе.',
    imageAlt: 'Светлый зал пилатеса с деревянными реформерами', formats: 'Сайт · Запись', channels: ['site', 'telegram'], goal: 'booking', theme: 'sand', actionLabel: 'Выбрать занятие',
    items: [{ name: 'Первое занятие', detail: 'Знакомство со студией · 50 мин', price: 1500 }, { name: 'Реформер в группе', detail: 'До 4 человек · 55 мин', price: 2200 }, { name: 'Индивидуальное занятие', detail: 'С тренером · 60 мин', price: 3900 }] },
  { id: 'khleb', name: 'Хлебный цех', kind: 'Пекарня', category: 'Еда и напитки',
    headline: 'Тёплый хлеб к вашему столу', description: 'Выпечка на закваске и предзаказ к утру следующего дня.',
    idea: 'Меню пекарни с предзаказом хлеба и выпечки к заданному дню.', audience: 'Жители района и постоянные покупатели пекарни.',
    imageAlt: 'Ремесленный хлеб, багеты и круассаны', formats: 'Меню · Telegram Mini App', channels: ['site', 'mini'], goal: 'catalog', theme: 'sand', actionLabel: 'Выбрать выпечку',
    items: [{ name: 'Деревенский хлеб', detail: 'Закваска · 650 г', price: 420 }, { name: 'Багет', detail: 'На длинной ферментации', price: 210 }, { name: 'Сливочный круассан', detail: 'Слоёное тесто', price: 230 }] },
  { id: 'method', name: 'Метод', kind: 'Школа дизайна', category: 'Образование',
    headline: 'Дизайн начинается с практики', description: 'Небольшие группы, реальные задачи и совместный разбор работ.',
    idea: 'Страница школы с программами, стоимостью и заявкой на мастер-класс.', audience: 'Начинающие дизайнеры и люди, которые хотят попробовать новую профессию.',
    imageAlt: 'Учебная мастерская с листами геометрических композиций', formats: 'Сайт · Бот в MAX', channels: ['site', 'max'], goal: 'leads', theme: 'blue', actionLabel: 'Выбрать программу',
    items: [{ name: 'Основы композиции', detail: 'Четыре практических занятия', price: 6900 }, { name: 'Плакат за выходные', detail: 'Двухдневная мастерская', price: 4800 }, { name: 'Разбор портфолио', detail: 'Личная встреча с наставником', price: 3900 }] },
  { id: 'liniya', name: 'Линия', kind: 'Студия интерьеров', category: 'Услуги и запись',
    headline: 'Пространство для вашей жизни', description: 'Интерьеры, которые учитывают ритм, привычки и планы семьи.',
    idea: 'Портфолио интерьерной студии с пакетами услуг и запросом на консультацию.', audience: 'Владельцы квартир и домов, которые планируют ремонт.',
    imageAlt: 'Светлая гостиная с креслом цвета терракоты', formats: 'Портфолио · Заявки', channels: ['site'], goal: 'leads', theme: 'ink', actionLabel: 'Обсудить проект',
    items: [{ name: 'Консультация', detail: '90 минут с дизайнером', price: 6500 }, { name: 'Планировочное решение', detail: 'Два варианта планировки', price: 18000 }, { name: 'Концепция комнаты', detail: 'Материалы, свет и мебель', price: 32000 }] },
]

export function makeExampleProject(example: StudioExample): StudioProject {
  return {
    name: example.name, headline: example.headline, description: example.description, image: exampleImage(example.id),
    theme: example.theme, actionLabel: example.actionLabel, channelLabels: example.formats.split(' · '),
    sections: { offer: true, contact: true }, items: example.items.map(item => ({ ...item })),
    promo: { enabled: false, title: '', description: '', code: '' },
  }
}

const draftKey = 'devlarion-studio.business-draft.v1'
export const studioTrialStorageKey = 'devlarion-studio.latest-trial.v1'

export function readStudioProject(): StudioProject {
  try {
    const saved = window.localStorage.getItem(draftKey)
    if (saved) {
      const draft = JSON.parse(saved) as StudioProject | null
      if (draft && typeof draft.name === 'string' && Array.isArray(draft.items) && draft.sections && draft.promo) return draft
    }
  } catch { /* The default draft remains available if storage is disabled. */ }
  return makeExampleProject(studioExamples[0])
}

export function saveStudioProject(project: StudioProject) {
  try {
    window.localStorage.setItem(draftKey, JSON.stringify(project))
    return true
  } catch {
    return false
  }
}

export function startStudioProject(project: StudioProject) {
  if (!saveStudioProject(project)) return false
  try {
    window.localStorage.removeItem(studioTrialStorageKey)
  } catch { /* An unavailable link history does not prevent a new draft. */ }
  return true
}
