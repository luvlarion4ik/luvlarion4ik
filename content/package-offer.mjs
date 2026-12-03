import { startingPrice } from './pricing.mjs';
import { site } from './site.mjs';

export { packageBasePrice } from './studio-offers.mjs';

function option(id, price, group, labels, details, extra = {}) {
  const [ru, en] = labels;
  return { id, price, group, ru, en, label: { ru, en }, description: { ru: details[0], en: details[1] },
    plans: ['start', 'business'], ...extra };
}

export const builderAddons = [
  option('max', 4990, 'channels', ['Бот в MAX', 'MAX bot'],
    ['Повторим сценарий Telegram-бота в MAX.', 'The same workflow as the Telegram bot, available in MAX.'], { plans: ['start'] }),
  option('vk', null, 'channels', ['Бот во ВКонтакте', 'VK bot'],
    ['Подключим сообщество и согласуем сценарий сообщений.', 'We connect your community and agree the messaging flow with you.']),
  option('seo', startingPrice('seo', 'small', site.pricing), 'growth', ['SEO-старт', 'SEO starter'],
    ['Техническая настройка одного сайта, метатеги и подача на индексацию.', 'Technical set-up for one site, metadata and submission for indexing.']),
  option('geo', startingPrice('geo', 'small', site.pricing), 'growth', ['GEO-старт', 'GEO starter'],
    ['Аудит упоминаний в ответах ИИ и базовая разметка услуг.', 'Audit of mentions in AI answers and basic structured data for your services.']),
  option('indexing', null, 'growth', ['Подача на индексацию', 'Indexing submission'],
    ['Проверка доступности страниц и отправка Sitemap после подтверждения доступа к сайту.', 'We check that pages are accessible and submit a sitemap after access is verified.'], { includedWith: 'seo' }),
  option('smm', null, 'growth', ['SMM', 'Social media (SMM)'],
    ['Контент-план, запуск канала или регулярное ведение по смете.', 'Content planning, a channel launch or ongoing management, quoted to your brief.']),
];

export const marketingChannels = [
  { id: 'telegram', ru: 'Telegram', en: 'Telegram' },
  { id: 'vk', ru: 'ВКонтакте', en: 'VK' },
  { id: 'max', ru: 'MAX', en: 'MAX' },
  { id: 'other', ru: 'Другая площадка', en: 'Another platform' },
];

export const marketingServices = [
  { id: 'plan', ru: ['Контент-план', 'Аудит площадок, темы и календарь публикаций на четыре недели.'],
    en: ['Content plan', 'A channel audit, content ideas and a four-week publishing calendar.'] },
  { id: 'launch', ru: ['Запуск канала', 'Оформление профиля, материалы для первых публикаций и ссылки на сайт или бота.'],
    en: ['Channel launch', 'Profile set-up, assets for your first posts and links to your site or bot.'] },
  { id: 'monthly', ru: ['Ведение и отчётность', 'Согласуем число публикаций, подготовку материалов и отчёт по заявкам.'],
    en: ['Ongoing management', 'We agree the publishing schedule, production and enquiry reporting.'] },
];

export function normalizeMarketing(input) {
  const channels = Array.isArray(input?.channels) ? input.channels : [];
  return {
    channels: marketingChannels.filter(channel => channels.includes(channel.id)).map(channel => channel.id),
    service: marketingServices.find(service => service.id === input?.service)?.id ?? marketingServices[0].id,
  };
}
