import { makeBlock, catalogItems, type Project } from './model'

const studioTheme = { background: '#f5f4ff', color: '#201a42' }
const studioLinks = 'Студия|home\nРесторанное демо|menu'
const restaurantLinks = 'Студия|home\nМеню|menu#catalog\nЗаказ|checkout'

const studio: Project = {
  schemaVersion: 1,
  id: 'devlarion-studio',
  name: 'DevLarion Studio',
  theme: 'studio',
  pages: [
    { id: 'home', title: 'Главная', path: '/', blocks: [
      makeBlock('Header', 'studio-header', { title: 'DevLarion Studio', items: studioLinks, targetPage: 'menu', buttonLabel: 'Смотреть демо', background: '#ffffff', color: studioTheme.color }),
      makeBlock('Hero', 'studio-hero', { ...studioTheme, title: 'Цифровые продукты с характером', text: 'НЕЗАВИСИМАЯ ПРОДУКТОВАЯ СТУДИЯ\nПроектируем сайты, сервисы и интерфейсы. От первого прототипа до запуска.', image: '/media/studio.webp', buttonLabel: 'Смотреть демо', targetPage: 'menu' }),
      makeBlock('Catalog', 'studio-work', { title: 'Что мы делаем', text: 'Проектирование, разработка и прототипирование', background: '#ffffff', color: studioTheme.color, items: 'Сайты и сервисы|0||Адаптивные сайты и интерфейсы для повседневных задач.\nДизайн продукта|0||Пользовательские сценарии, дизайн-системы и прототипы.\nИнтерактивное демо|0|/media/hero.webp|Ресторанное меню с корзиной и оформлением заказа.', showBuyButton: false, buttonLabel: '', columns: 3 }),
      makeBlock('Footer', 'studio-footer', { title: 'DevLarion Studio', text: 'Дизайн и разработка цифровых продуктов', items: studioLinks, background: '#201a42' }),
    ] },
    { id: 'menu', title: 'Ресторанное меню', path: '/restaurant', theme: 'restaurant', blocks: [
      makeBlock('Header', 'food-header', { title: 'Тёплый стол', items: restaurantLinks, sticky: true, buttonLabel: 'Корзина', targetPage: 'checkout' }),
      makeBlock('Hero', 'food-hero', { title: 'Паназия для тёплых встреч', text: 'ПАНАЗИАТСКАЯ КУХНЯ\nНасыщенный том-ям, пышные бао и блюда, которыми хочется делиться.', image: '/media/hero.webp', buttonLabel: 'Открыть меню', targetPage: '#catalog' }),
      makeBlock('Catalog', 'catalog', { title: 'Меню', text: 'Любимые блюда нашей кухни', items: catalogItems }),
      makeBlock('Footer', 'food-footer', { title: 'Тёплый стол', text: 'Ежедневно с 12:00 до 22:00', items: restaurantLinks }),
    ] },
    { id: 'checkout', title: 'Оформление заказа', path: '/restaurant/order', theme: 'restaurant', blocks: [
      makeBlock('Header', 'order-header', { title: 'Тёплый стол', items: restaurantLinks, buttonLabel: 'К меню', targetPage: 'menu' }),
      makeBlock('Cart', 'cart'),
      makeBlock('Footer', 'order-footer', { title: 'Тёплый стол', text: 'Ежедневно с 12:00 до 22:00', items: restaurantLinks }),
    ] },
  ],
}

const cityTheme = { background: '#edf5f3', color: '#142e30' }
const cityLinks = 'Главная|home\nУслуги|home#services\nЗаявка|application'
const cityHeader = { title: 'North Max', items: cityLinks, buttonLabel: 'Подать заявку', targetPage: 'application', background: '#fbfdfc', color: cityTheme.color }
const cityFooter = { title: 'North Max', text: 'Городские технологии и сервисы', items: cityLinks, background: '#142e30', color: '#f4faf8' }

const northMax: Project = {
  schemaVersion: 1,
  id: 'north-max',
  name: 'North Max',
  theme: 'city',
  pages: [
    { id: 'app', title: 'Мобильное приложение', path: '/app', blocks: [makeBlock('CityApp', 'north-max-app')] },
    { id: 'home', title: 'Главная', path: '/', blocks: [
      makeBlock('Header', 'city-header', cityHeader),
      makeBlock('Hero', 'city-hero', { ...cityTheme, title: 'Городские услуги в одном месте', text: 'ЦИФРОВАЯ ПЛАТФОРМА ГОРОДА\nНайдите нужную службу и отправьте заявку прямо с сайта.', image: '/media/city.webp', buttonLabel: 'К услугам', targetPage: '#services' }),
      makeBlock('Catalog', 'services', { title: 'Городские услуги', text: 'Выберите тему обращения', background: '#fbfdfc', color: cityTheme.color, showBuyButton: false, buttonLabel: 'Подать заявку', targetPage: 'application', items: 'ЖКХ и благоустройство|0||Сообщите о проблеме во дворе, доме или на улице.\nПодключение газа|0||Оставьте заявку на подключение или консультацию.\nТранспорт|0||Передайте вопрос о маршрутах, остановках или расписании.' }),
      makeBlock('Footer', 'city-footer', cityFooter),
    ] },
    { id: 'application', title: 'Городская заявка', path: '/application', blocks: [
      makeBlock('Header', 'application-header', cityHeader),
      makeBlock('Form', 'city-form', { ...cityTheme, title: 'Подать городскую заявку', text: 'Укажите тему обращения и контакт для ответа. Для демо используйте тестовые данные.', items: 'Имя\nЭлектронная почта\nАдрес или район\nТема обращения\nОписание проблемы', buttonLabel: 'Отправить заявку' }),
      makeBlock('Footer', 'application-footer', cityFooter),
    ] },
  ],
}

export const projects = [studio, northMax]
