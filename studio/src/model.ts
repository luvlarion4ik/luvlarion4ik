export const BLOCK_TYPES = ['Header', 'Hero', 'Navigation', 'ProductCard', 'Catalog', 'Cart', 'Form', 'Text', 'Image', 'Gallery', 'Footer', 'CityApp'] as const
export type BlockType = typeof BLOCK_TYPES[number]
export type Device = 'desktop' | 'tablet' | 'mobile'
export type SiteTheme = 'studio' | 'city' | 'restaurant'

export interface BlockProps {
  title: string
  text: string
  variant: string
  background: string
  color: string
  hideOnMobile: boolean
  sticky: boolean
  transparent: boolean
  image: string
  video: string
  buttonLabel: string
  showBuyButton: boolean
  items: string
  price: number
  columns: number
  targetPage: string
}

export interface Block { id: string; type: BlockType; props: BlockProps }
export interface Page { id: string; title: string; path: string; theme?: SiteTheme; blocks: Block[] }
export interface Project { schemaVersion: 1; id: string; name: string; theme?: SiteTheme; pages: Page[] }

type Variant = [id: string, label: string]
interface Definition {
  label: string
  description: string
  variants: Variant[]
  defaults: Partial<BlockProps>
}

const common: BlockProps = {
  title: '', text: '', variant: '', background: '#fbf8f2', color: '#251d19', hideOnMobile: false,
  sticky: false, transparent: false, image: '', video: '', buttonLabel: '', showBuyButton: true,
  items: '', price: 0, columns: 3, targetPage: '',
}

export const catalogItems = [
  'Том-ям с креветками|690|/media/tomyam.webp|Кокосовый бульон, лайм и красный чили',
  'Бао с курицей|490|/media/bao.webp|Паровая булочка, огурец и маринованные овощи',
  'Салат с эдамаме|420|/media/salad.webp|Хрустящая зелень и кунжутная заправка',
].join('\n')

export const library: Record<BlockType, Definition> = {
  Header: { label: 'Шапка', description: 'Логотип и меню сайта', variants: [['classic', 'Логотип слева'], ['centered', 'По центру']], defaults: { title: 'Название проекта', items: 'Главная|/', background: '#fffdf8' } },
  Hero: { label: 'Первый экран', description: 'Заголовок, обложка и кнопка', variants: [['split', 'Текст и медиа'], ['cover', 'Обложка']], defaults: { title: 'Добро пожаловать', text: 'Расскажите о своём проекте', buttonLabel: 'Подробнее', image: '/media/studio.webp' } },
  Navigation: { label: 'Навигация', description: 'Ссылки и переходы', variants: [['links', 'Ссылки'], ['pills', 'Вкладки']], defaults: { title: 'Разделы', items: 'Главная|/' } },
  ProductCard: { label: 'Карточка', description: 'Товар или услуга', variants: [['vertical', 'Вертикальная'], ['horizontal', 'Горизонтальная'], ['minimal', 'Компактная']], defaults: { title: 'Том-ям с креветками', text: 'Кокосовый бульон, лайм и чили', image: '/media/tomyam.webp', buttonLabel: 'В корзину', price: 690 } },
  Catalog: { label: 'Каталог', description: 'Сетка товаров или услуг', variants: [['grid', 'Сетка'], ['list', 'Список']], defaults: { title: 'Каталог', buttonLabel: 'В корзину', items: catalogItems } },
  Cart: { label: 'Корзина', description: 'Корзина и оформление', variants: [['summary', 'С оформлением'], ['compact', 'Компактная']], defaults: { title: 'Ваш заказ', text: 'Проверьте состав заказа и укажите контакты.', buttonLabel: 'Оформить заказ' } },
  Form: { label: 'Форма', description: 'Заявка или подписка', variants: [['contact', 'Заявка'], ['subscribe', 'Подписка']], defaults: { title: 'Оставить заявку', text: 'Заполните поля формы.', items: 'Имя\nЭлектронная почта\nКомментарий', buttonLabel: 'Отправить' } },
  Text: { label: 'Текст', description: 'Заголовок и описание', variants: [['article', 'Статья'], ['centered', 'По центру']], defaults: { title: 'О проекте', text: 'Добавьте текст раздела.' } },
  Image: { label: 'Изображение', description: 'Фото с подписью', variants: [['wide', 'На всю ширину'], ['framed', 'В рамке']], defaults: { title: 'Иллюстрация', image: '/media/city.webp' } },
  Gallery: { label: 'Галерея', description: 'Подборка изображений', variants: [['grid', 'Сетка'], ['strip', 'Лента']], defaults: { title: 'Галерея', items: '/media/studio.webp|Студия\n/media/city.webp|Город\n/media/hero.webp|Ресторан' } },
  CityApp: { label: 'Городское приложение', description: 'Карта, маршруты и городские сервисы', variants: [['dashboard', 'Главный экран'], ['services', 'Каталог сервисов'], ['map', 'Карта и маршруты']], defaults: { title: 'North Max', text: 'Что нужно сделать?', background: '#f4f7f3', color: '#132d32' } },
  Footer: { label: 'Подвал', description: 'Контакты и ссылки', variants: [['classic', 'С навигацией'], ['compact', 'Компактный']], defaults: { title: 'Название проекта', text: 'Контакты', items: 'Главная|/', background: '#25201c', color: '#fbf8f2' } },
}

export const devices: Record<Device, { label: string; width: number }> = {
  desktop: { label: 'Компьютер', width: 1200 },
  tablet: { label: 'Планшет', width: 768 },
  mobile: { label: 'Телефон', width: 390 },
}

export function makeBlock(type: BlockType, id: string = crypto.randomUUID(), props: Partial<BlockProps> = {}): Block {
  const entry = library[type]
  return { id, type, props: { ...common, variant: entry.variants[0][0], ...entry.defaults, ...props } }
}

export function encodeProject(project: Project) {
  return JSON.stringify(project, null, 2) + '\n'
}
