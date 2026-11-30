export type PlanId = 'launch' | 'growth' | 'studio'

export const plans: { id: PlanId; name: string; price: number; description: string; features: string[] }[] = [
  {
    id: 'launch', name: 'Старт', price: 3990,
    description: 'Для первого запуска в одном канале.',
    features: ['Сайт-визитка или один бот', 'Формы и единый список заявок', 'Адрес студии, хостинг и редактор'],
  },
  {
    id: 'growth', name: 'Бизнес', price: 6990,
    description: 'Для каталога, записи и нескольких точек входа.',
    features: ['До трёх форматов, включая Telegram Mini App', 'Каталог, запись и сценарии бота', 'Единые данные и заявки из всех каналов'],
  },
  {
    id: 'studio', name: 'Студия', price: 11990,
    description: 'Для бизнеса, который работает сразу в нескольких каналах.',
    features: ['Сайт, Telegram Mini App и боты в Telegram, VK и MAX', 'Рассылки по сегментам аудитории', 'Помощь с подключением и запуском'],
  },
]

export const extras = {
  promo: { name: 'Промо-акция', price: 4990, period: 'разово' },
  brandbook: { name: 'Дизайн по брендбуку', price: 7900, period: 'разово' },
  domain: { name: 'Домен .ru под ключ', price: 6000, period: 'в год' },
}

export const paymentIntegration = {
  title: 'Подключение ЮKassa включено в подписку',
  description: 'Специалист вручную настроит приём платежей в вашем магазине ЮKassa и проверит оплату в тестовом режиме. Вы сможете обсудить детали напрямую с разработчиком.',
}

const numberFormat = new Intl.NumberFormat('ru-RU')

export function rubles(amount: number) {
  return `${numberFormat.format(amount)} ₽`
}
