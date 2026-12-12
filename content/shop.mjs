import { filmControl } from './studio-film.mjs';
// Магазин Devlarion: услуги + железо NVIDIA и Apple, хранение и сеть (покупка под заказ и аренда).
// Цены железа — чуть выше средних по рынку РФ (ноябрь 2026), потому что включают нашу настройку.
import { esc, site } from './site.mjs';
import { siteBase } from './profile.mjs';
import { packageStartingPrice } from './pricing.mjs';
import { parts } from './segments.mjs';
import { shopModelPath, shopProductImage, shopServiceImage } from './shop-visuals.mjs';

const { priceMarkup, pick } = parts;

// ---------- Услуги ----------
const services = [
  ['sites', ['Сайты', 'Websites'], [
    ['landing', ['Сайт для заявок', 'Enquiry website'], ['landing', 'small'], ['До 5 блоков, форма, заявки в Telegram', 'Up to 5 sections, form, enquiries to Telegram'], 'web'],
    ['web', ['Сайт компании с панелью управления', 'Company website with CMS'], ['web', 'small'], ['До 10 страниц, управление контентом', 'Up to 10 pages, content management'], 'web'],
    ['shop', ['Интернет-магазин', 'Online shop'], ['shop', 'small'], ['Каталог, корзина, оплата, уведомления', 'Catalogue, basket, payments, alerts'], 'layers'],
    ['design', ['Дизайн и редизайн', 'Design and redesign'], ['design', 'small'], ['Дизайн интерфейса для одной задачи', 'Interface design for one task'], 'design'],
  ]],
  ['bots', ['Боты и приложения', 'Bots and apps'], [
    ['bot', ['Telegram- или MAX-бот', 'Telegram or MAX bot'], ['automation', 'small'], ['Меню, сценарий записи, уведомления', 'Menu, booking flow, alerts'], 'bot'],
    ['mini', ['Мини-приложение с каталогом', 'Catalogue mini app'], ['mini', 'small'], ['До 10 позиций в каталоге, заявка в один клик', 'Up to 10 items, one-tap enquiry'], 'mini'],
    ['bot-crm', ['Бот + CRM', 'Bot + CRM'], 'bot-crm', ['Заявки сразу в amoCRM или Битрикс24', 'Enquiries straight into amoCRM or Bitrix24'], 'bot'],
    ['platform', ['Личный кабинет или веб-сервис', 'Client portal or web app'], ['platform', 'small'], ['Роли, данные и история операций', 'Roles, records and history'], 'layers'],
  ]],
  ['ai', ['ИИ', 'AI'], [
    ['assistant', ['ИИ-ассистент для заявок', 'AI enquiry assistant'], ['assistant', 'small'], ['Ответы по базе знаний, передача в CRM', 'Knowledge-base answers, CRM hand-off'], 'ai'],
    ['llm-api', ['Настройка локального LLM API', 'Local LLM API set-up'], 30000, ['API, совместимый с OpenAI, на вашем оборудовании', 'OpenAI-compatible API on your hardware'], 'server'],
    ['rag', ['Корпоративный RAG', 'Corporate RAG'], 100000, ['Поиск по документам с источниками', 'Document search with sources'], 'ai'],
    ['finetune', ['Подбор и дообучение модели', 'Model selection and fine-tuning'], ['fine-tuning', 'small'], ['Модель с учётом задачи, языка и оборудования', 'A model for your task, language and hardware'], 'spark'],
    ['agents', ['Пилот мультиагентной системы', 'Multi-agent pilot'], ['agents', 'medium'], ['Тест на одном процессе с заранее согласованными показателями', 'Test one process against agreed measures'], 'layers'],
  ]],
  ['search', ['Поиск и ИИ-поиск', 'Search and AI search'], [
    ['seo', ['SEO-старт', 'SEO starter'], ['seo', 'small'], ['Аудит, Вебмастер, метатеги, карты', 'Audit, webmaster tools, metadata, maps'], 'web'],
    ['geo', ['GEO-старт', 'GEO starter'], ['geo', 'small'], ['Видимость в ответах нейросетей', 'Visibility in AI answers'], 'spark'],
  ]],
  ['security', ['Безопасность', 'Security'], [
    ['audit', ['Аудит данных и 152-ФЗ', 'Data and 152-FZ audit'], ['security', 'small'], ['Карта потоков ПДн и план мер', 'Personal-data flow map and plan'], 'support'],
    ['private', ['Изолированная инфраструктура для ИИ', 'Isolated AI infrastructure'], null, ['Изолированные GPU, сеть и журнал', 'Isolated GPUs, network and log'], 'server'],
  ]],
  ['order', ['Техника под заказ', 'Equipment to order'], [
    ['import-any', ['Оборудование по списку', 'Equipment sourcing'], null, ['Подбор поставщика, проверка и доставка. Укажите модели и количество.', 'Sourcing, testing and delivery. Specify the models and quantities you need.'], 'layers'],
    ['import-datacentre', ['Сеть и ЦОД', 'Networking and data centres'], null, ['Маршрутизаторы, межсетевые экраны, ИБП и стойки по параметрам вашей площадки.', 'Routers, firewalls, UPS units and racks for your site.'], 'server'],
    ['import-workstations', ['Рабочие станции и ноутбуки', 'Workstations and laptops'], null, ['Подбор для проектирования, монтажа, разработки или офиса.', 'Configuration for CAD, video editing, development or office work.'], 'web'],
    ['import-retail', ['Торговое и офисное оборудование', 'Retail and office equipment'], null, ['Кассы, терминалы, принтеры, дисплеи и камеры.', 'Point-of-sale equipment, terminals, printers, displays and cameras.'], 'layers'],
    ['import-industrial', ['Промышленное оборудование', 'Industrial equipment'], null, ['Контроллеры, датчики, 3D-принтеры и станки. Укажите задачу или модель.', 'Controllers, sensors, 3D printers and machines. Specify the application or model.'], 'server'],
    ['import-parts', ['Комплектующие и запчасти', 'Components and spare parts'], null, ['Накопители, память, платы и блоки питания. Сверим совместимость с вашей системой.', 'Storage, memory, boards and power supplies. We check compatibility with your system.'], 'server'],
  ]],
  ['care', ['Сопровождение', 'Support'], [
    ['care-site', ['Сопровождение сайта', 'Website support'], ['support', 'small'], ['Правки, мониторинг, обновления', 'Edits, monitoring, updates'], 'support', 'month'],
    ['care-ai', ['Сопровождение ИИ-сервиса', 'AI service support'], 30000, ['Обновления моделей и мониторинг', 'Model updates and monitoring'], 'support', 'month'],
  ]],
];

// ---------- Железо ----------
// market — диапазон цен российских поставщиков (ноябрь 2026), rub — наша цена с настройкой.
const macBookProOptions = touch => ({
  groups: [
    ['chip', ['Чип', 'Chip'], [...(touch ? [] : [['M6', 'M6', 'M6']]), ['M5 Pro', 'M5 Pro', 'M5 Pro'], ['M5 Max', 'M5 Max', 'M5 Max']]],
    ['size', ['Диагональ', 'Screen size'], [['14', '14,2″', '14.2″'], touch ? ['16', '16,3″', '16.3″'] : ['16', '16,2″', '16.2″']]],
    ['screen', ['Экран', 'Display'], [touch ? ['proled', 'PROLED XDR', 'PROLED XDR'] : ['xdr', 'Liquid Retina XDR', 'Liquid Retina XDR']]],
    ['mem', ['Память', 'Memory'], [['16', '16 ГБ', '16 GB'], ['24', '24 ГБ', '24 GB'], ['32', '32 ГБ', '32 GB'], ['36', '36 ГБ', '36 GB'], ['48', '48 ГБ', '48 GB'], ['64', '64 ГБ', '64 GB'], ['128', '128 ГБ', '128 GB']]],
    ['ssd', ['SSD', 'SSD'], [['1t', '1 ТБ', '1 TB'], ['2t', '2 ТБ', '2 TB'], ['4t', '4 ТБ', '4 TB'], ['8t', '8 ТБ', '8 TB'], ...(touch ? [['16t', '16 ТБ', '16 TB']] : [])]],
  ],
  allow: {
    ...(touch ? {} : { M6: { size: ['14'], mem: ['16', '24', '32'], ssd: ['1t', '2t', '4t'] } }),
    'M5 Pro': { mem: ['24', '48', '64'], ssd: ['1t', '2t', '4t'] },
    'M5 Max': { mem: ['36', '48', '64', '128'], ssd: ['2t', '4t', '8t', ...(touch ? ['16t'] : [])] },
  },
  notes: {
    ...(touch ? {} : { M6: { ru: 'M6 доступен с экраном 14,2″ и памятью до 32 ГБ.', en: 'M6 comes with a 14.2″ display and up to 32 GB of memory.' } }),
    'M5 Pro': { ru: 'До 64 ГБ памяти, Thunderbolt 5 и до трёх внешних мониторов.', en: 'Up to 64 GB of memory, Thunderbolt 5 and up to three external displays.' },
    'M5 Max': { ru: 'До 128 ГБ памяти и четырёх внешних мониторов. Версия с 36 ГБ оснащена 32-ядерным GPU, остальные — 40-ядерным.', en: 'Up to 128 GB of memory and four external displays. The 36 GB configuration has a 32-core GPU. The others have a 40-core GPU.' },
  },
});
const macBookProSpecs = {
  xdr: 'https://www.apple.com/macbook-pro/liquid-retina-xdr-display/specs/',
  touch: 'https://www.apple.com/macbook-pro/proled-xdr-display/specs/',
};

export const hardware = [
  { id: 'dgx-spark', mode: 'buy', art: 'spark', rub: 939000, market: [710000, 950000],
    more: { ru: [['Для кого', 'Разработчик, аналитик или небольшой отдел, которому нужен свой ИИ без облака.'], ['Подходящие модели', 'Llama, Qwen, DeepSeek до ~200 млрд параметров в формате FP4; дообучение моделей до ~70 млрд.'], ['Размер и питание', '150 × 150 × 50,5 мм, 1,2 кг, до 240 Вт — работает от обычной розетки.'], ['Что входит', 'Поставка, настройка DGX OS, развёртывание модели и API, подключение к вашим системам, гарантия на нашу работу.']], en: [['Who it is for', 'A developer, analyst or small team that wants its own AI without the cloud.'], ['Suitable models', 'Llama, Qwen, DeepSeek up to ~200B parameters in FP4; fine-tuning up to ~70B.'], ['Size and power', '150 × 150 × 50.5 mm, 1.2 kg, up to 240 W from a normal socket.'], ['What’s included', 'Supply, DGX OS set-up, model and API deployment, integration, warranty on our work.']] },
    ru: ['NVIDIA DGX Spark', 'Персональный ИИ-суперкомпьютер размером с книгу. Запускает модели до ~200 млрд параметров локально.', ['Grace Blackwell GB10', '128 ГБ единой памяти', 'SSD 4 ТБ', 'До 1 PFLOP FP4']],
    en: ['NVIDIA DGX Spark', 'A personal AI supercomputer the size of a book. Runs models up to ~200B parameters locally.', ['Grace Blackwell GB10', '128 GB unified memory', '4 TB SSD', 'Up to 1 PFLOP FP4']] },
  { id: 'gb10-oem', mode: 'buy', art: 'spark-dark', rub: 715000, market: [660000, 720000],
    ru: ['GB10 от партнёров NVIDIA', 'Станции ASUS, Gigabyte и других производителей на базе GB10. Сравним комплектацию и условия поставки.', ['Grace Blackwell GB10', '128 ГБ единой памяти', 'SSD 1–4 ТБ', 'Совместим с DGX OS']],
    en: ['GB10 from NVIDIA partners', 'GB10 workstations from ASUS, Gigabyte and other manufacturers. Compare configurations and delivery terms.', ['Grace Blackwell GB10', '128 GB unified memory', '1–4 TB SSD', 'DGX OS compatible']] },
  { id: 'spark-cluster', mode: 'buy', art: 'spark-duo', rub: 1955000, market: [1900000, 1960000],
    more: { ru: [['Для кого', 'Отдел, которому мало одного Spark: большие модели или несколько пользователей.'], ['Подходящие модели', 'До ~405 млрд параметров в FP4 при распределённом inference.'], ['Связка', 'Два устройства соединяются напрямую через ConnectX-7 (200 Гбит/с).'], ['Что входит', 'Сборка кластера, распределённый inference, балансировка, мониторинг.']], en: [['Who it is for', 'A team that outgrows one Spark: large models or several users.'], ['Suitable models', 'Up to ~405B parameters in FP4 with distributed inference.'], ['Link', 'The two units connect directly over ConnectX-7 (200 Gb/s).'], ['What’s included', 'Cluster assembly, distributed inference, load balancing, monitoring.']] },
    ru: ['Кластер из двух DGX Spark', 'Два Spark, связанные 200-гигабитной сетью: модели до ~400 млрд параметров.', ['2× GB10', '256 ГБ памяти суммарно', 'Связка ConnectX-7', 'Настроенный распределённый inference']],
    en: ['Two-unit DGX Spark cluster', 'Two Sparks linked over 200 Gb networking: models up to ~400B parameters.', ['2× GB10', '256 GB memory in total', 'ConnectX-7 link', 'Distributed inference set up']] },
  // Apple. Линейка на 22.11.2026: Mac mini на M6 и M5 Pro (анонс 25.08.2026, продажи с 22.09.2026),
  // M4 и M4 Pro сняты с производства 25.08.2026, но M4 ещё продаётся из остатков — по просьбе владельца добавлен как бюджетный вариант.
  // Отдельного Mac mini на «простом» M5 нет.
  // configs[].market — минимум и максимум открытых цен за эту конфигурацию у российских продавцов, rub — наша цена.
  { id: 'mac-mini', mode: 'buy', art: 'spark-dark',
    sources: { date: '2026-11-22', urls: [
      'https://re-store.ru/kompyutery-noutbuki/apple/mac-mini/ — M6 16/256 129 990 ₽, 16/512 154 990 ₽, 24/512 179 990 ₽; M5 Pro 24/512 249 990 ₽',
      'https://www.dns-shop.ru/product/52672b21a61896f9/mini-pk-apple-mac-mini-m5-pro-mhqn4/ — M5 Pro 24/512 245 999 ₽',
      'https://hi-tech.mail.ru/news/154244-raskryty-rossijskie-ceny-novyh-mac-vplot-do-875-tys-rublej/ — DNS/«СДЭК Шоппинг» на старте: M6 141 999 / 170 999 / 199 999 ₽, M5 Pro 24/512 271 999 ₽',
      'https://applegod.ru/shop/nastolnyy-kompyuter-apple-mac-mini-m6-12-yader-tsp-12-yader-gp-16-gb-256-gb-ssd-serebristyy-mhqk4/ — M6 16/256 77 890 ₽',
      'https://store-apple.msk.ru/mac/mac-mini/mac-mini-m6/ — M6 24/512 158 779 ₽',
      'https://apple-store.net.ru/mac/apple-mac-mini/mac-mini-m5-pro/ — M5 Pro 24/512 158 552 ₽, 48/512 254 507–255 739 ₽, 64 ГБ/1 ТБ 340 413–391 551 ₽',
      'https://store-apple.msk.ru/mac/mac-mini/mac-mini-m5-pro/ — M5 Pro 48/512 255 616 ₽, 64 ГБ/1 ТБ 340 249 ₽',
      'https://i-ray.ru/mac_mini — M5 Pro 48/512 254 999 ₽',
      'M4 (поиск 22.11.2026): https://re-store.ru/catalog/MU9D3/ — 16/256 99 990 ₽; https://www.icases.ru/catalog/kompyutery_noutbuki/macmini/sistemnyy_blok_apple_mac_mini_m4_16_256_mu9d3/ — 63 990 ₽; https://applegod.ru/shop/nastolnyy-kompyuter-apple-mac-mini-m4-10c-cpu-10c-gpu-16gb-256gb-ssd-serebristyy-mu9d3/ — 72 590 ₽',
      'M4: https://apple-market.ru/mac/mac-mini/ — 16/512 77 090 ₽; https://i-ray.ru/mac-mini-m4-2024-16-512-gb — 79 999 ₽; https://lab-store40.ru/catalog/mac-mini-m4/mac-mini-m4-16-512-silver-2024/ — 92 990 ₽; https://mac-mini.ru/modeli/mac-mini-m4/m4-24-512/ — 24/512 от 84 990 ₽; https://labburo.ru/catalog/mac-mini/mac-mini-m4/apple-mac-mini-m4-24-512gb/ — 109 990 ₽; lab-store40 — 137 990 ₽',
      'https://www.apple.com/newsroom/2026/09/the-new-mac-mini-and-mac-studio-are-available-today/ — справочно: M6 от $899, M5 Pro от $1 699',
    ] },
    chips: {
      M4: { ru: 'M4: 10 ядер CPU, 10 ядер GPU, до 32 ГБ памяти, 120 ГБ/с. Штатный Ethernet 1 Гбит/с и Wi‑Fi 6E.', en: 'M4: 10-core CPU, 10-core GPU, up to 32 GB, 120 GB/s. Standard Gigabit Ethernet and Wi‑Fi 6E.' },
      M6: { ru: 'M6: 12 ядер CPU, 12 ядер GPU, до 32 ГБ памяти, 170 ГБ/с.', en: 'M6: 12-core CPU, 12-core GPU, up to 32 GB, 170 GB/s.' },
      'M5 Pro': { ru: 'M5 Pro: до 18 ядер CPU и 20 ядер GPU, до 64 ГБ памяти, 307 ГБ/с, Thunderbolt 5.', en: 'M5 Pro: up to 18-core CPU and 20-core GPU, up to 64 GB, 307 GB/s, Thunderbolt 5.' },
    },
    configs: [
      { k: 'm4-16-256', chip: 'M4', ru: '16 ГБ · SSD 256 ГБ', en: '16 GB · 256 GB SSD', rub: 89900, market: [63990, 99990] },
      { k: 'm4-16-512', chip: 'M4', ru: '16 ГБ · SSD 512 ГБ', en: '16 GB · 512 GB SSD', rub: 99900, market: [77090, 92990] },
      { k: 'm4-24-512', chip: 'M4', ru: '24 ГБ · SSD 512 ГБ', en: '24 GB · 512 GB SSD', rub: 124900, market: [84990, 137990] },
      { k: 'm4-24-1t', chip: 'M4', ru: '24 ГБ · SSD 1 ТБ', en: '24 GB · 1 TB SSD', rub: null, market: null },
      { k: 'm4-32-2t', chip: 'M4', ru: '32 ГБ · SSD 2 ТБ', en: '32 GB · 2 TB SSD', rub: null, market: null },
      { k: 'm6-16-256', chip: 'M6', ru: '16 ГБ · SSD 256 ГБ', en: '16 GB · 256 GB SSD', rub: 134900, market: [77890, 141999] },
      { k: 'm6-16-512', chip: 'M6', ru: '16 ГБ · SSD 512 ГБ', en: '16 GB · 512 GB SSD', rub: 164900, market: [154990, 170999] },
      { k: 'm6-24-512', chip: 'M6', ru: '24 ГБ · SSD 512 ГБ', en: '24 GB · 512 GB SSD', rub: 189900, market: [158779, 199999] },
      { k: 'm6-24-1t', chip: 'M6', ru: '24 ГБ · SSD 1 ТБ', en: '24 GB · 1 TB SSD', rub: null, market: null },
      { k: 'm6-32-2t', chip: 'M6', ru: '32 ГБ · SSD 2 ТБ', en: '32 GB · 2 TB SSD', rub: null, market: null },
      { k: 'm5p-24-512', chip: 'M5 Pro', ru: '24 ГБ · SSD 512 ГБ', en: '24 GB · 512 GB SSD', rub: 244900, market: [158552, 249990] },
      { k: 'm5p-48-512', chip: 'M5 Pro', ru: '48 ГБ · SSD 512 ГБ', en: '48 GB · 512 GB SSD', rub: 259900, market: [254507, 255739] },
      { k: 'm5p-64-1t', chip: 'M5 Pro', ru: '64 ГБ · SSD 1 ТБ · 18/20 ядер', en: '64 GB · 1 TB SSD · 18/20 cores', rub: 384900, market: [340249, 391551] },
      { k: 'm5p-48-1t', chip: 'M5 Pro', ru: '48 ГБ · SSD 1 ТБ', en: '48 GB · 1 TB SSD', rub: null, market: null },
      { k: 'm5p-64-2t', chip: 'M5 Pro', ru: '64 ГБ · SSD 2 ТБ', en: '64 GB · 2 TB SSD', rub: null, market: null },
      { k: 'm5p-64-8t', chip: 'M5 Pro', ru: '64 ГБ · SSD 8 ТБ', en: '64 GB · 8 TB SSD', rub: null, market: null },
    ],
    more: { ru: [['Для кого', 'Небольшой офис или отдел: ИИ-помощник по документам, расшифровка встреч, поиск по базе знаний — без облака и без серверной.'], ['Какую версию брать', 'Для расшифровки встреч и поиска по документам нужны разные объёмы памяти. При выборе учтём размер модели, длину документов и число одновременных запросов.'], ['Связка', 'Несколько Mac mini на M5 Pro объединяются через Thunderbolt 5 в кластер; соберём его с 10-гигабитным коммутатором.'], ['Что входит', 'Поставка, настройка macOS, Ollama/LM Studio/MLX, развёртывание модели и OpenAI-совместимого API, подключение к вашим системам, гарантия на нашу работу.']], en: [['Who it is for', 'A small office or team: a document assistant, meeting transcription, knowledge-base search, with no cloud and no server room.'], ['Which version', 'Memory needs differ for transcription and document search. We’ll consider model size, document length and concurrent requests.'], ['Linking', 'Several M5 Pro Mac minis can be clustered over Thunderbolt 5; we set it up with a 10 Gb switch.'], ['What’s included', 'Supply, macOS set-up, Ollama/LM Studio/MLX, model and OpenAI-compatible API deployment, integration, warranty on our work.']] },
    ru: ['Apple Mac mini', 'Компактный и тихий компьютер для локальных ИИ-моделей: помощник по документам и базе знаний прямо в офисе.', ['Чип M4, M6 или M5 Pro', 'Единая память 16–64 ГБ', 'Ethernet и Wi‑Fi по поколению', 'Модель и API настроены']],
    en: ['Apple Mac mini', 'A compact, quiet computer for local AI models: a document and knowledge-base assistant right in the office.', ['M4, M6 or M5 Pro chip', '16–64 GB unified memory', 'Ethernet and Wi‑Fi vary by generation', 'Model and API set up']] },
  { id: 'mac-studio', mode: 'buy', art: 'spark-dark',
    sources: { date: '2026-11-22', urls: [
      'https://re-store.ru/kompyutery-noutbuki/apple/mac-studio/ — M5 Max 36/512 399 990 ₽, M5 Ultra 96 ГБ/1 ТБ 899 990 ₽',
      'https://hi-tech.mail.ru/news/154244-raskryty-rossijskie-ceny-novyh-mac-vplot-do-875-tys-rublej/ — DNS/«СДЭК Шоппинг» на старте: M5 Max 36/512 388 999 ₽, M5 Ultra 96 ГБ/1 ТБ 874 999 ₽',
      'https://apple-store.net.ru/mac/mac-studio/mac-studio-m5-max/ — M5 Max 36/512 261 963 ₽',
      'https://rifastore.ru/categories/mac-studio-m5-max — M5 Max 128 ГБ/1 ТБ 667 000 ₽',
      'https://t-bazar.ru/catalog/mac-apple/apple-mac-studio/mac-studio-m5-max-128gb-1tb-18cpu-40gpu/ — 693 600 ₽; https://www.obstore.ru/catalog/mac-studio/ — 700 000 ₽',
      'https://my-apple-store.ru/macbook/mac-studio-m5-max-2026/ — M5 Max 128 ГБ/1 ТБ 730 000 ₽',
      'https://my-apple-store.ru/macbook/mac-studio-m5-ultra-2026/ — M5 Ultra 96 ГБ/1 ТБ 853 000 ₽; https://apple-market.ru/mac/mac-studio/ — 879 890 ₽',
      'https://www.apple.com/newsroom/2026/08/apple-introduces-new-mac-studio-with-m5-max-and-m5-ultra/ — справочно: M5 Max от $2 499, M5 Ultra от $5 499, до 512 ГБ памяти',
    ] },
    chips: {
      'M5 Max': { ru: 'M5 Max: 18 ядер CPU, до 40 ядер GPU, до 128 ГБ памяти, до 614 ГБ/с. Со 128 ГБ — модели до ~120 млрд параметров в 4 бит.', en: 'M5 Max: 18-core CPU, up to 40-core GPU, up to 128 GB, up to 614 GB/s. With 128 GB: models up to ~120B parameters in 4-bit.' },
      'M5 Ultra': { ru: 'M5 Ultra: до 36 ядер CPU и 80 ядер GPU, 1,2 ТБ/с. Версии с 256–512 ГБ памяти — по запросу.', en: 'M5 Ultra: up to 36-core CPU and 80-core GPU, 1.2 TB/s. 256–512 GB versions on request.' },
    },
    configs: [
      { k: 'max-36-512', chip: 'M5 Max', ru: '36 ГБ · SSD 512 ГБ · 32 ядра GPU', en: '36 GB · 512 GB SSD · 32-core GPU', rub: 389900, market: [261963, 399990] },
      { k: 'max-128-1t', chip: 'M5 Max', ru: '128 ГБ · SSD 1 ТБ · 40 ядер GPU', en: '128 GB · 1 TB SSD · 40-core GPU', rub: 724900, market: [667000, 730000] },
      { k: 'max-48-1t', chip: 'M5 Max', ru: '48 ГБ · SSD 1 ТБ · 40 ядер GPU', en: '48 GB · 1 TB SSD · 40-core GPU', rub: null },
      { k: 'max-64-2t', chip: 'M5 Max', ru: '64 ГБ · SSD 2 ТБ · 40 ядер GPU', en: '64 GB · 2 TB SSD · 40-core GPU', rub: null },
      { k: 'ultra-96-1t', chip: 'M5 Ultra', ru: '96 ГБ · SSD 1 ТБ · 30/64 ядра', en: '96 GB · 1 TB SSD · 30/64 cores', rub: 894900, market: [853000, 899990] },
      { k: 'ultra-256-2t', chip: 'M5 Ultra', ru: '256 ГБ · SSD 2 ТБ · 36/80 ядер', en: '256 GB · 2 TB SSD · 36/80 cores', rub: null },
      { k: 'ultra-512-4t', chip: 'M5 Ultra', ru: '512 ГБ · SSD 4 ТБ · 36/80 ядер', en: '512 GB · 4 TB SSD · 36/80 cores', rub: null },
    ],
    more: { ru: [['Для кого', 'Отдел, которому мало Mac mini: модели на десятки миллиардов параметров, несколько пользователей, генерация изображений.'], ['Подходящие модели', 'M5 Max со 128 ГБ — модели до ~120 млрд параметров в 4 бит; M5 Ultra — крупнее и быстрее, особенно на длинном контексте.'], ['Связка', 'Несколько Mac Studio объединяются в кластер через Thunderbolt 5 с RDMA — так делают для самых больших открытых моделей.'], ['Что входит', 'Поставка, настройка, развёртывание модели и API, подключение к RAG и вашим системам, мониторинг, гарантия на нашу работу.']], en: [['Who it is for', 'A team that outgrows a Mac mini: tens-of-billions-parameter models, several users, image generation.'], ['Suitable models', 'M5 Max with 128 GB: models up to ~120B in 4-bit; M5 Ultra: bigger and faster, especially with long context.'], ['Linking', 'Several Mac Studios can be clustered over Thunderbolt 5 with RDMA for the largest open models.'], ['What’s included', 'Supply, set-up, model and API deployment, RAG and system integration, monitoring, warranty on our work.']] },
    ru: ['Apple Mac Studio', 'Настольная станция с большой единой памятью: крупные открытые модели локально, тихо и без серверной.', ['Чип M5 Max или M5 Ultra', 'До 128 ГБ на M5 Max, до 512 ГБ на M5 Ultra', 'Thunderbolt 5, Wi‑Fi 7', 'Модель и API настроены']],
    en: ['Apple Mac Studio', 'A desktop station with large unified memory: big open models locally, quietly and without a server room.', ['M5 Max or M5 Ultra chip', 'Up to 128 GB on M5 Max, up to 512 GB on M5 Ultra', 'Thunderbolt 5, Wi‑Fi 7', 'Model and API set up']] },
  { id: 'rtx-pro-ws', mode: 'buy', art: 'workstation', rub: 3150000, market: [2500000, 3200000],
    more: { ru: [['Для кого', 'Компания, которой нужна быстрая модель для RAG, генерации и дообучения у себя в офисе.'], ['Подходящие модели', 'До ~70 млрд параметров в 8 бит на одной карте с 96 ГБ; быстрая генерация изображений и видео.'], ['Охлаждение и шум', 'Подбираем корпус и охлаждение под офис, а не под серверную.'], ['Что входит', 'Сборка, тест под нагрузкой, драйверы, vLLM, API, гарантия на сборку и работу.']], en: [['Who it is for', 'A company that needs a fast model for RAG, generation and fine-tuning on site.'], ['Suitable models', 'Up to ~70B parameters in 8-bit on one 96 GB card; fast image and video generation.'], ['Cooling and noise', 'Case and cooling chosen for an office, not a server room.'], ['What’s included', 'Build, load test, drivers, vLLM, API, warranty on the build and our work.']] },
    ru: ['Рабочая станция с RTX PRO 6000 Blackwell', '96 ГБ видеопамяти на одной карте RTX PRO 6000.', ['RTX PRO 6000 96 ГБ GDDR7', 'Процессор и ОЗУ под задачу', 'Тихое охлаждение', 'Для RAG, дообучения и генерации']],
    en: ['RTX PRO 6000 Blackwell workstation', '96 GB of GPU memory on one RTX PRO 6000 card.', ['RTX PRO 6000 96 GB GDDR7', 'CPU and RAM sized to the task', 'Quiet cooling', 'For RAG, fine-tuning and generation']] },
  { id: 'rtx5090-ws', mode: 'buy', art: 'workstation', rub: 1490000, market: [1030000, 1550000],
    ru: ['ИИ-станция на RTX 5090 32 ГБ', 'Запускает локально модели примерно до 30 млрд параметров. Подходит для генерации изображений и экспериментов.', ['GeForce RTX 5090 32 ГБ', 'Ryzen 9 / 64–128 ГБ ОЗУ', 'NVMe 2–4 ТБ', 'Настроенная среда для моделей']],
    en: ['RTX 5090 32 GB AI workstation', 'Runs models of up to about 30B parameters locally. Suitable for image generation and experiments.', ['GeForce RTX 5090 32 GB', 'Ryzen 9 / 64–128 GB RAM', '2–4 TB NVMe', 'Model environment set up']] },
  { id: 'rtx-pro-server', mode: 'buy', art: 'rack4', rub: 12300000, market: [10500000, 12500000],
    more: { ru: [['Для кого', 'Отдел или компания: несколько моделей и десятки пользователей одновременно.'], ['Подходящие модели', 'Модели до ~200 млрд параметров или несколько моделей поменьше параллельно.'], ['Размещение', 'Ваша серверная или ЦОД партнёра в России; резервное питание.'], ['Что входит', 'Подбор платформы, поставка, монтаж в стойку, настройка, мониторинг, SLA.']], en: [['Who it is for', 'A department or company: several models and dozens of users at once.'], ['Suitable models', 'Models up to ~200B parameters or several smaller ones in parallel.'], ['Hosting', 'Your server room or a partner data centre in Russia; redundant power.'], ['What’s included', 'Platform choice, supply, rack mounting, set-up, monitoring, SLA.']] },
    ru: ['Сервер 4× RTX PRO 6000 Server Edition', 'Стоечный сервер для отдела или всей компании: 384 ГБ видеопамяти.', ['4× RTX PRO 6000 96 ГБ', '2U/4U, стойка 19″', 'Резервные блоки питания', 'Несколько моделей одновременно']],
    en: ['4× RTX PRO 6000 Server Edition', 'A rack server for a department or company: 384 GB of GPU memory.', ['4× RTX PRO 6000 96 GB', '2U/4U, 19″ rack', 'Redundant power', 'Several models at once']] },
  { id: 'hgx-h200', mode: 'buy', art: 'hgx', rub: 68900000, market: [34000000, 72000000],
    more: { ru: [['Для кого', 'Крупная компания, которая обучает свои модели и запускает их под высокой нагрузкой.'], ['Подходящие модели', 'Обучение и дообучение крупных моделей. Запуск моделей на сотни миллиардов параметров.'], ['Требования', 'Стойка, питание порядка 10 кВт и охлаждение ЦОД — проверим площадку заранее.'], ['Что входит', 'Подбор вендора, поставка, монтаж, сеть, планировщик задач, сопровождение по SLA.']], en: [['Who it is for', 'A large company training its own models and running them under heavy load.'], ['Suitable models', 'Training and fine-tuning large models; inference for models with hundreds of billions of parameters.'], ['Requirements', 'A rack, around 10 kW of power and data-centre cooling — we check the site first.'], ['What’s included', 'Vendor choice, supply, mounting, networking, job scheduler, SLA support.']] },
    ru: ['Сервер HGX 8× H200', '1,1 ТБ памяти HBM3e для обучения моделей и работы под высокой нагрузкой.', ['8× H200 SXM 141 ГБ', 'NVLink между GPU', '2× AMD EPYC или Intel Xeon', 'Сеть 400G по запросу']],
    en: ['HGX 8× H200 server', '1.1 TB of HBM3e for model training and high-volume inference.', ['8× H200 SXM 141 GB', 'NVLink between GPUs', '2× AMD EPYC or Intel Xeon', '400G networking on request']] },
  { id: 'dgx-b200', mode: 'buy', art: 'hgx', rub: null, market: null,
    ru: ['NVIDIA DGX B200', 'Система Blackwell для работы с крупными моделями. Поставка и цена по запросу.', ['8× B200', '1 440 ГБ HBM3e суммарно', 'NVLink 5', 'Стойка 19″, 10U']],
    en: ['NVIDIA DGX B200', 'Blackwell system for large models. Supply and price on request.', ['8× B200', '1,440 GB HBM3e in total', 'NVLink 5', '19″ rack, 10U']] },
  { id: 'park-s', mode: 'buy', art: 'spark-duo', rub: 3890000, market: null,
    more: { ru: [['Состав', '4× DGX Spark, коммутатор 200 Гбит/с, стеллаж, ИБП.'], ['Для кого', 'Отдел до 30–50 человек: несколько моделей до ~200 млрд параметров одновременно.'], ['Что входит', 'Сборка, сеть, распределение моделей по узлам, единый API, мониторинг.']], en: [['Contents', '4× DGX Spark, a 200 Gb/s switch, shelf, UPS.'], ['Who it is for', 'A team of up to 30–50 people: several models up to ~200B parameters at once.'], ['What’s included', 'Assembly, networking, model placement, one API, monitoring.']] },
    ru: ['DGX-парк S: 4× DGX Spark', 'Компактный кластер для запуска моделей в офисе без серверной.', ['4× GB10, 512 ГБ памяти', 'Коммутатор и ИБП', 'Единый API', 'Монтаж и настройка']],
    en: ['DGX fleet S: 4× DGX Spark', 'A compact cluster for running models in an office without a server room.', ['4× GB10, 512 GB memory', 'Switch and UPS', 'One API', 'Installation and set-up']] },
  { id: 'park-m', mode: 'buy', art: 'hgx', rub: 139900000, market: null,
    more: { ru: [['Состав', '2× HGX 8× H200 в одной стойке, сеть 400G, СХД, ИБП.'], ['Для кого', 'Компания, которая обучает свои модели и обслуживает сотни пользователей.'], ['Что входит', 'Проект площадки, поставка, монтаж, сеть, планировщик задач, SLA.']], en: [['Contents', '2× HGX 8× H200 in one rack, 400G network, storage, UPS.'], ['Who it is for', 'A company training its own models and serving hundreds of users.'], ['What’s included', 'Site design, supply, mounting, networking, scheduler, SLA.']] },
    ru: ['DGX-парк M: 2× HGX H200', 'Стойка с двумя 8-GPU серверами: 16 GPU и 2,2 ТБ памяти HBM3e.', ['16× H200', 'Сеть 400G', 'СХД под датасеты', 'Сопровождение по SLA']],
    en: ['DGX fleet M: 2× HGX H200', 'A rack with two 8-GPU servers: 16 GPUs and 2.2 TB of HBM3e.', ['16× H200', '400G networking', 'Storage for datasets', 'SLA support']] },
  { id: 'park-l', mode: 'buy', art: 'hgx', rub: null, market: null,
    more: { ru: [['Состав', 'От трёх стоек DGX-класса, сеть, охлаждение и питание под проект.'], ['Для кого', 'Крупная компания или ЦОД, которому нужна собственная ИИ-фабрика.'], ['Что входит', 'Проект, поставки, монтаж, ввод в эксплуатацию, сопровождение.']], en: [['Contents', 'Three or more DGX-class racks, networking, cooling and power per project.'], ['Who it is for', 'A large company or data centre that needs its own AI factory.'], ['What’s included', 'Design, supply, mounting, commissioning, support.']] },
    ru: ['DGX-парк L: от трёх стоек', 'Кластер для обучения и запуска моделей на вашей площадке. Состав и цену уточним после обследования.', ['От 24 GPU', 'Проект охлаждения и питания', 'Сеть InfiniBand или 400G', 'Ввод в эксплуатацию']],
    en: ['DGX fleet L: three racks and up', 'A cluster for training and running models on your premises. Configuration and price after a site survey.', ['24+ GPUs', 'Cooling and power design', 'InfiniBand or 400G', 'Commissioning']] },
  { id: 'oem-servers', mode: 'buy', art: 'rack4', rub: null, market: null,
    ru: ['Готовые GPU-серверы Dell, Supermicro, Lenovo, HPE, xFusion', 'Подберём платформу под ваш ЦОД, бюджет и требования к поставщику, привезём и настроим.', ['От 2 до 8 GPU', 'NVIDIA H100/H200/B200 или RTX PRO', 'Гарантия производителя или партнёра', 'Под ваш стандарт стойки и питания']],
    en: ['Ready GPU servers from Dell, Supermicro, Lenovo, HPE, xFusion', 'We pick a platform for your data centre, budget and vendor policy, then deliver and set it up.', ['2 to 8 GPUs', 'NVIDIA H100/H200/B200 or RTX PRO', 'Vendor or partner warranty', 'Fits your rack and power standard']] },
  { id: 'amd-mi300x', mode: 'buy', art: 'hgx', rub: null, market: null,
    ru: ['Сервер 8× AMD Instinct MI300X', 'Сервер для запуска крупных моделей с 192 ГБ памяти на ускоритель.', ['8× MI300X 192 ГБ', '1,5 ТБ HBM3 суммарно', 'ROCm и vLLM', 'Поставка и цена по запросу']],
    en: ['8× AMD Instinct MI300X server', 'A server for running large models with 192 GB of memory per accelerator.', ['8× MI300X 192 GB', '1.5 TB HBM3 in total', 'ROCm and vLLM', 'Supply and price on request']] },
  // Инфраструктура рядом с ИИ-железом: хранилище и сеть. Цены собраны 22.11.2026.
  { id: 'macbook-air', mode: 'buy', art: 'spark-dark', rub: null, market: null,
    sources: { date: '2026-11-30', urls: ['https://www.apple.com/macbook-air/specs/'] },
    display: { touch: false, name: 'Liquid Retina', url: 'https://www.apple.com/macbook-air/specs/' },
    opts: {
      groups: [
        ['chip', ['Чип', 'Chip'], [['M5', 'M5', 'M5']]],
        ['size', ['Диагональ', 'Screen'], [['13', '13,6″', '13.6″'], ['15', '15,3″', '15.3″']]],
        ['mem', ['Память', 'Memory'], [['16', '16 ГБ', '16 GB'], ['24', '24 ГБ', '24 GB'], ['32', '32 ГБ', '32 GB']]],
        ['ssd', ['SSD', 'SSD'], [['512', '512 ГБ', '512 GB'], ['1t', '1 ТБ', '1 TB'], ['2t', '2 ТБ', '2 TB'], ['4t', '4 ТБ', '4 TB']]],
      ],
      allow: {},
      notes: { M5: { ru: 'M5: 10 ядер CPU, до 10 ядер GPU с нейроускорителями, 153 ГБ/с. Без вентилятора — полная тишина.', en: 'M5: 10-core CPU, up to 10-core GPU with Neural Accelerators, 153 GB/s. Fanless and silent.' } },
    },
    more: { ru: [['Для кого', 'Руководитель, менеджер, юрист, аналитик: документы, переписка и ИИ-помощник в дороге.'], ['Как выбрать', '13,6″ — лёгкий и компактный, 15,3″ — больше места для таблиц. 24–32 ГБ памяти — если нужны локальные ИИ-модели.'], ['Что входит', 'Поставка, настройка под вашу компанию: учётные записи, шифрование диска, VPN, офисные программы, локальный ИИ-помощник.']], en: [['Who it is for', 'Executives, managers, lawyers, analysts: documents, mail and an AI assistant on the go.'], ['How to choose', '13.6″ is light and compact, 15.3″ gives more room for spreadsheets. 24–32 GB if you want local AI models.'], ['What’s included', 'Supply and company set-up: accounts, disk encryption, VPN, office apps, a local AI assistant.']] },
    ru: ['Apple MacBook Air', 'Лёгкий и бесшумный ноутбук для работы и ИИ-помощника. Соберём конфигурацию и назовём цену под запрос.', ['Чип M5', 'Экран 13,6″ или 15,3″', 'Память 16–32 ГБ', 'SSD до 4 ТБ']],
    en: ['Apple MacBook Air', 'A light, silent laptop for work and an AI assistant. We put the configuration together and quote on request.', ['M5 chip', '13.6″ or 15.3″ screen', '16–32 GB memory', 'Up to 4 TB SSD']] },
  { id: 'macbook-pro', mode: 'buy', art: 'spark-dark', rub: null, market: null,
    sources: { date: '2026-11-30', urls: [macBookProSpecs.xdr, 'https://support.apple.com/en-us/148300'] },
    display: { touch: false, name: 'Liquid Retina XDR', url: macBookProSpecs.xdr },
    opts: macBookProOptions(false),
    ru: ['Apple MacBook Pro · Liquid Retina XDR', 'Модель с mini-LED для разработки, дизайна и локального ИИ. Выберите конфигурацию для расчёта цены.', ['M6, M5 Pro или M5 Max', '14,2″ или 16,2″', 'До 128 ГБ памяти', 'SSD до 8 ТБ']],
    en: ['Apple MacBook Pro · Liquid Retina XDR', 'A mini-LED model for development, design and local AI. Choose a configuration to request a quote.', ['M6, M5 Pro or M5 Max', '14.2″ or 16.2″', 'Up to 128 GB of memory', 'Up to 8 TB SSD']] },
  { id: 'macbook-pro-touch', mode: 'buy', art: 'spark-dark', rub: null, market: null,
    sources: { date: '2026-11-30', urls: [macBookProSpecs.touch, 'https://support.apple.com/en-us/148301', 'https://support.apple.com/en-us/148302'] },
    display: { touch: true, name: 'PROLED XDR', url: macBookProSpecs.touch },
    opts: macBookProOptions(true),
    ru: ['Apple MacBook Pro · PROLED XDR', 'Модель с тандемным OLED и Multi-Touch. Выберите конфигурацию для расчёта цены.', ['M5 Pro или M5 Max', '14,2″ или 16,3″', 'До 128 ГБ памяти', 'SSD до 16 ТБ']],
    en: ['Apple MacBook Pro · PROLED XDR', 'A tandem OLED model with Multi-Touch. Choose a configuration to request a quote.', ['M5 Pro or M5 Max', '14.2″ or 16.3″', 'Up to 128 GB of memory', 'Up to 16 TB SSD']] },
  { id: 'nas-ds925', mode: 'buy', art: 'rack4', rub: 87900, market: [79799, 88410],
    sources: { date: '2026-11-22', urls: [
      'https://www.dns-shop.ru/product/1d7423547737d9cb/setevoe-hranilise-nas-synology-diskstation-ds925/ — 79 799 ₽',
      'https://www.kns.ru/product/setevoe-hranilische-synology-ds925plus/ — 86 389 ₽',
      'https://synology.moscow/product/synology-ds925/ — 88 410 ₽',
      'https://www.synology.com/en-global/products/DS925+ — характеристики',
    ] },
    more: { ru: [['Для кого', 'Компания, которой нужно хранить документы, базу знаний для RAG и резервные копии рядом с локальной моделью.'], ['Что внутри', 'AMD Ryzen V1500B, 4 ГБ ECC (до 32 ГБ), 4 отсека 3,5″/2,5″ и 2 слота M.2 NVMe; до 9 дисков с модулем расширения.'], ['Диски', 'Цена — без дисков. Подберём диски под объём и RAID, посчитаем отдельно в КП.'], ['Что входит', 'Установка, RAID, права доступа, резервное копирование Mac и серверов, подключение к RAG-поиску.']], en: [['Who it is for', 'A company that needs to keep documents, a RAG knowledge base and backups next to its local model.'], ['Inside', 'AMD Ryzen V1500B, 4 GB ECC (up to 32 GB), 4 × 3.5″/2.5″ bays and 2 × M.2 NVMe; up to 9 drives with an expansion unit.'], ['Drives', 'Price excludes drives. We size drives and RAID and quote them separately.'], ['What’s included', 'Installation, RAID, access rights, backups of Macs and servers, RAG search integration.']] },
    ru: ['Сетевое хранилище Synology DS925+', 'Хранилище на 4 диска для документов, базы знаний и резервных копий — данные остаются в офисе.', ['4 отсека + 2× M.2 NVMe', '2× Ethernet 2,5 Гбит/с', 'Гарантия производителя 3 года', 'Без дисков']],
    en: ['Synology DS925+ network storage', 'A 4-bay storage unit for documents, the knowledge base and backups; the data stays in the office.', ['4 bays + 2× M.2 NVMe', '2× 2.5 Gb Ethernet', '3-year vendor warranty', 'Drives not included']] },
  { id: 'switch-crs312', mode: 'buy', art: 'rack4', rub: 99900, market: [70101, 107900],
    sources: { date: '2026-11-22', urls: [
      'https://www.mikc.ru/katalog/kommutatory/mikrotik-crs312-4c-8xg/ — 70 101–82 472 ₽',
      'https://www.xcom-shop.ru/mikrotik_crs312-4c8xg-rm_732405.html — 71 991 ₽',
      'https://shop.nag.ru/catalog/00001.kommutatory/40213.fiksirovannye-kommutatory/34828.crs312-4c8xg-rm — 88 107 ₽',
      'https://mikrotik.ru/katalog/katalog/hardware/switches/crs312-4c-8xg-rm — 99 850 ₽',
      'https://wifimag.ru/cat/mikrotik/marshrutizatory/mikrotik_cloud_router_switch_crs312_4c_8xg_rm/ — 107 900 ₽',
      'https://mikrotik.com/product/crs312_4c_8xg_rm — характеристики',
    ] },
    more: { ru: [['Для кого', 'Офис, где ИИ-станции, хранилище и рабочие места должны обмениваться данными быстрее гигабита.'], ['Порты', '8× 10 Гбит/с RJ45 и 4 комбо-порта RJ45/SFP+, два блока питания, монтаж в стойку 19″ (1U).'], ['Что входит', 'Схема сети, VLAN для ИИ-контура, подключение Mac, DGX Spark и хранилища, документация для службы безопасности.']], en: [['Who it is for', 'An office where AI machines, storage and workstations must exchange data faster than gigabit.'], ['Ports', '8× 10 Gb RJ45 and 4 RJ45/SFP+ combo ports, dual power supplies, 19″ rack mount (1U).'], ['What’s included', 'Network design, a VLAN for the AI perimeter, connecting Macs, DGX Spark and storage, documents for your security team.']] },
    ru: ['Коммутатор 10 Гбит/с MikroTik CRS312', 'Быстрая сеть для ИИ-контура: связывает Mac, DGX Spark, хранилище и рабочие места.', ['12 портов 10 Гбит/с', '4 комбо-порта SFP+', 'Два блока питания', 'Стойка 19″, 1U']],
    en: ['MikroTik CRS312 10 Gb switch', 'Fast networking for the AI perimeter: links Macs, DGX Spark, storage and workstations.', ['12× 10 Gb ports', '4 SFP+ combo ports', 'Dual power supplies', '19″ rack, 1U']] },
  { id: 'rent-h100', mode: 'rent', art: 'cloud', rub: 640, unit: 'hour', market: [340, 650],
    ru: ['Аренда 1× H100 80 ГБ', 'Выделенный GPU в российском ЦОД, модель развёрнута и отвечает по API.', ['H100 80 ГБ', 'Модель и API настроены', 'Изолированная сеть', 'Помесячно со скидкой']],
    en: ['Rent 1× H100 80 GB', 'A dedicated GPU in a Russian data centre with the model deployed and served by API.', ['H100 80 GB', 'Model and API set up', 'Isolated network', 'Monthly discount']] },
  { id: 'rent-h200', mode: 'rent', art: 'cloud', rub: 770, unit: 'hour', market: [420, 780],
    ru: ['Аренда 1× H200 141 ГБ', 'Больше памяти — больше модель без разбиения на несколько карт.', ['H200 141 ГБ', 'Модель и API настроены', 'Мониторинг нагрузки', 'Помесячно со скидкой']],
    en: ['Rent 1× H200 141 GB', 'More memory, larger models without splitting across cards.', ['H200 141 GB', 'Model and API set up', 'Load monitoring', 'Monthly discount']] },
  { id: 'rent-8h200', mode: 'rent', art: 'cloud8', rub: 5350, unit: 'hour', market: [3200, 5400],
    ru: ['Аренда сервера 8× H200', 'Целый сервер под вашу компанию: обучение, дообучение и высокая нагрузка.', ['8× H200, NVLink', 'Выделенный сервер', 'Резервное копирование в РФ', 'SLA в договоре']],
    en: ['Rent an 8× H200 server', 'A whole server for your company: training, fine-tuning and heavy load.', ['8× H200, NVLink', 'Dedicated server', 'Backups in Russia', 'SLA in the contract']] },
  { id: 'month-h100', mode: 'rent', art: 'cloud', rub: 449000, unit: 'month', market: [244800, 468000],
    ru: ['Аренда 1× H100 на месяц', 'Мощность в российском ЦОД партнёра по договору с нами. Дешевле почасовой при постоянной нагрузке.', ['H100 80 ГБ', 'Модель и API настроены', 'Помесячный договор', 'Мониторинг и поддержка']],
    en: ['Rent 1× H100 for a month', 'Capacity in a partner’s Russian data centre under a contract with us. Cheaper than hourly at steady load.', ['H100 80 GB', 'Model and API set up', 'Monthly contract', 'Monitoring and support']] },
  { id: 'month-h200', mode: 'rent', art: 'cloud', rub: 539000, unit: 'month', market: [302400, 561600],
    ru: ['Аренда 1× H200 на месяц', 'Больше памяти для крупных моделей, помесячно и с нашей настройкой.', ['H200 141 ГБ', 'Модель и API настроены', 'Помесячный договор', 'Мониторинг и поддержка']],
    en: ['Rent 1× H200 for a month', 'More memory for larger models, monthly and set up by us.', ['H200 141 GB', 'Model and API set up', 'Monthly contract', 'Monitoring and support']] },
  { id: 'month-8h200', mode: 'rent', art: 'cloud8', rub: 3749000, unit: 'month', market: [2300000, 3900000],
    ru: ['Аренда сервера 8× H200 на месяц', 'Выделенный сервер под вашу компанию на месяц и дольше.', ['8× H200, NVLink', 'Выделенный сервер', 'Резервные копии в РФ', 'SLA в договоре']],
    en: ['Rent an 8× H200 server for a month', 'A dedicated server for your company for a month or longer.', ['8× H200, NVLink', 'Dedicated server', 'Backups in Russia', 'SLA in the contract']] },
  { id: 'provider-pick', mode: 'rent', art: 'cloud', rub: null, market: null,
    ru: ['Подбор и настройка облачного GPU', 'Если удобнее платить провайдеру напрямую, подберём тариф в Selectel, Cloud.ru, Yandex Cloud или другом российском облаке и развернём там модель.', ['Сравнение тарифов под задачу', 'Договор напрямую с провайдером', 'Развёртывание модели и API', 'Сопровождение по желанию']],
    en: ['Cloud GPU selection and setup', 'If you prefer to pay a provider directly, we pick a plan at Selectel, Cloud.ru, Yandex Cloud or another Russian cloud and deploy the model there.', ['Plans compared for your task', 'Your own contract with the provider', 'Model and API deployment', 'Optional support']] },
];
// У позиций с конфигурациями цена «от» — самая дешёвая конфигурация (её показывают каталог и страница hardware/).
for (const h of hardware) {
  if (!h.configs) continue;
  const prices = h.configs.map(c => c.rub).filter(Number.isFinite);
  h.rub = prices.length ? Math.min(...prices) : null;
}

// ---------- SVG-иллюстрации устройств ----------
const fan = (x, y, r) => `<g transform="translate(${x} ${y})"><circle r="${r}" class="hw-fan-ring"/><g class="hw-fan"><path d="M0 ${-r * .8}c${r * .3} ${r * .2} ${r * .3} ${r * .55} 0 ${r * .7}M${r * .8} 0c${-r * .2} ${r * .3} ${-r * .55} ${r * .3} ${-r * .7} 0M0 ${r * .8}c${-r * .3} ${-r * .2} ${-r * .3} ${-r * .55} 0 ${-r * .7}M${-r * .8} 0c${r * .2} ${-r * .3} ${r * .55} ${-r * .3} ${r * .7} 0"/></g><circle r="${r * .18}" class="hw-hub"/></g>`;
const led = (x, y, i = 0) => `<circle cx="${x}" cy="${y}" r="2.6" class="hw-led" style="--d:${i * .37}s"/>`;
const mesh = (x, y, w, h, gold) => {
  let s = '';
  for (let i = 0; i < Math.floor(w / 9); i++) for (let j = 0; j < Math.floor(h / 9); j++) s += `<circle cx="${x + 5 + i * 9 + (j % 2) * 4.5}" cy="${y + 5 + j * 9}" r="2.4" class="${gold ? 'hw-mesh-gold' : 'hw-mesh'}"/>`;
  return s;
};

const MODEL3D = { 'park-s': 'spark', 'park-m': 'rack', 'park-l': 'rack', 'dgx-spark': 'spark', 'gb10-oem': 'spark', 'spark-cluster': 'spark', 'rtx5090-ws': 'workstation', 'rtx-pro-ws': 'workstation', 'rtx-pro-server': 'gpu-server', 'hgx-h200': 'hgx', 'dgx-b200': 'hgx', 'amd-mi300x': 'hgx', 'oem-servers': 'gpu-server' };
const G = n => 'gallery/' + n + '.jpg';
const GALLERY = {
  'dgx-spark': ['nvidia-dgx-spark-desk.jpg'],
  'gb10-oem': ['partners/asus-ascent-gx10.jpg'],
  'mac-mini': [G('mac-mini-1'), G('mac-mini-2'), G('mac-mini-3')],
  'mac-studio': [G('mac-studio-1'), G('mac-studio-2'), G('mac-studio-3')],
  'macbook-air': [G('macbook-air-1'), G('macbook-air-2'), G('macbook-air-3')],
  'macbook-pro': [G('macbook-pro-xdr-front'), G('macbook-pro-xdr-ports')],
  'macbook-pro-touch': [G('macbook-pro-1'), G('macbook-pro-2'), G('macbook-pro-3')],
  'nas-ds925': [G('ds925-1'), G('ds925-2'), G('ds925-3')],
  'switch-crs312': [G('crs312-1')],
};
// Ссылки на официальные фотографии проверены в источниках галереи.
const CREDIT = {
  'nvidia-dgx-spark-desk.jpg': 'NVIDIA', 'partners/asus-ascent-gx10.jpg': 'ASUS',
  ...Object.fromEntries(Object.entries(GALLERY).filter(([id]) => id.startsWith('mac')).flatMap(([, files]) => files.map(file => [file, 'Apple']))),
  ...Object.fromEntries(GALLERY['nas-ds925'].map(file => [file, 'Synology'])), [G('crs312-1')]: 'MikroTik',
};

export function deviceArt(kind) {
  const box = inner => `<svg class="hw-art" viewBox="0 0 240 150" aria-hidden="true">${inner}</svg>`;
  switch (kind) {
    case 'spark': return box(`<g class="hw-float"><rect x="60" y="34" width="120" height="86" rx="10" class="hw-gold"/>${mesh(68, 42, 104, 64, true)}<rect x="60" y="108" width="120" height="12" rx="4" class="hw-gold-edge"/>${led(170, 114)}</g><path d="M40 132h160" class="hw-shadow"/>`);
    case 'spark-dark': return box(`<g class="hw-float"><rect x="62" y="36" width="116" height="82" rx="12" class="hw-body"/><path d="M76 52h88M76 64h88M76 76h88M76 88h60" class="hw-vent"/>${led(164, 106)}${led(152, 106, 1)}</g><path d="M40 132h160" class="hw-shadow"/>`);
    case 'spark-duo': return box(`<g class="hw-float"><rect x="56" y="24" width="128" height="44" rx="8" class="hw-gold"/>${mesh(62, 28, 116, 34, true)}<rect x="56" y="78" width="128" height="44" rx="8" class="hw-gold"/>${mesh(62, 82, 116, 34, true)}</g><path d="M190 46c20 0 20 54 0 54" class="hw-cable"/><circle r="3.5" class="hw-packet"><animateMotion dur="1.6s" repeatCount="indefinite" path="M190 46c20 0 20 54 0 54"/></circle><path d="M36 136h168" class="hw-shadow"/>`);
    case 'workstation': return box(`<g class="hw-float"><rect x="78" y="14" width="84" height="120" rx="8" class="hw-body"/>${fan(120, 44, 18)}${fan(120, 88, 18)}<rect x="88" y="114" width="64" height="10" rx="3" class="hw-gpu"/>${led(150, 24)}</g>`);
    case 'rack4': return box(`<g class="hw-float"><rect x="24" y="44" width="192" height="62" rx="6" class="hw-body"/>${[0, 1, 2, 3].map(i => `<rect x="${34 + i * 38}" y="54" width="30" height="42" rx="3" class="hw-bay"/>${led(49 + i * 38, 88, i)}`).join('')}${fan(196, 75, 12)}</g><path d="M24 120h192" class="hw-shadow"/>`);
    case 'hgx': return box(`<g class="hw-float"><rect x="40" y="14" width="160" height="120" rx="8" class="hw-body"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect x="${50 + (i % 4) * 36}" y="${24 + Math.floor(i / 4) * 40}" width="30" height="32" rx="3" class="hw-bay"/>${led(65 + (i % 4) * 36, 50 + Math.floor(i / 4) * 40, i)}`).join('')}${[0, 1, 2, 3].map(i => fan(66 + i * 36, 116, 11)).join('')}</g>`);
    case 'cloud': return box(`<path d="M70 104a26 26 0 0 1 4-52 34 34 0 0 1 64-8 28 28 0 0 1 32 60z" class="hw-cloud"/><g class="hw-float"><rect x="98" y="58" width="44" height="34" rx="5" class="hw-chip"/><path d="M106 58v-8M120 58v-8M134 58v-8M106 92v8M120 92v8M134 92v8" class="hw-pins"/></g>${[0, 1, 2].map(i => `<circle r="3" class="hw-packet"><animateMotion dur="${1.8 + i * .3}s" begin="${i * .5}s" repeatCount="indefinite" path="M20 130C60 120 90 110 120 92"/></circle>`).join('')}`);
    case 'cloud8': return box(`<path d="M58 110a28 28 0 0 1 4-56 38 38 0 0 1 72-8 30 30 0 0 1 40 64z" class="hw-cloud"/><g class="hw-float">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect x="${78 + (i % 4) * 22}" y="${58 + Math.floor(i / 4) * 22}" width="16" height="16" rx="3" class="hw-chip"/>${led(86 + (i % 4) * 22, 66 + Math.floor(i / 4) * 22, i)}`).join('')}</g>`);
    default: return '';
  }
}

export function renderShop(lang, ctx) {
  const i = lang === 'ru' ? 0 : 1;
  const account = new URL(siteBase(process.env.DEVLARION_PORTAL_URL || site.portal.url));
  const canSendFromAccount = ctx.home && new URL(ctx.home).origin === account.origin;
  const accountRequest = new URL('api/requests', account).pathname;
  const searchAliases = {
    'mac-mini': 'мак мини макмини macmini',
    'mac-studio': 'мак студио макстудио macstudio',
    'macbook-air': 'макбук эйр мак бук air macbookair',
    'macbook-pro': 'макбук про мак бук pro macbookpro',
    'macbook-pro-touch': 'макбук про мак бук pro macbookpro тачскрин касания touchscreen touch screen',
    'dgx-spark': 'спарк dgxspark',
    'rtx5090-ws': 'джифорс джефорс geforce',
    'amd-mi300x': 'амд инстинкт',
    'nas-ds925': 'нас схд дискстейшн хранилище синолоджи synology',
    'switch-crs312': 'свитч коммутатор микротик switch mikrotik',
    bot: 'телеграм telegram макс max чатбот chatbot',
    mini: 'мини апп miniapp mini app',
    shop: 'ecommerce e-commerce интернет магазин',
    seo: 'сео seo поисковое продвижение',
    geo: 'гео geo ии поиск ai search',
  };
  const priceOf = p => typeof p === 'number' ? p : p ? packageStartingPrice(p, ctx.pricing) : null;
  const unitLabel = u => u === 'hour' ? pick(lang, ' / час', ' / hour') : u === 'month' ? pick(lang, ' / мес.', ' / month') : '';
  const num = n => n.toLocaleString(lang === 'ru' ? 'ru-RU' : 'en-GB');
  const marketText = (m, unit) => `${pick(lang, 'Цены поставщиков в ноябре 2026', 'Supplier prices in November 2026')}: ${num(m[0])}–${num(m[1])} ₽${unitLabel(unit)}`;
  // Переключатель чипа и конфигурации: цена, рынок и название в корзине меняются в shop.js.
  const configPicker = (configs, chips) => {
    const names = [...new Set(configs.map(c => c.chip))];
    return `<div class="shop-config"><p class="shop-config-label">${pick(lang, 'Чип', 'Chip')}</p>
      <div class="shop-seg" role="group" aria-label="${pick(lang, 'Чип', 'Chip')}">${names.map((n, j) => `<button type="button" data-chip="${esc(n)}" aria-pressed="${j ? 'false' : 'true'}">${esc(n)}</button>`).join('')}</div>
      <p class="shop-config-label">${pick(lang, 'Память и SSD', 'Memory and SSD')}</p>
      <div class="shop-seg" role="group" aria-label="${pick(lang, 'Память и SSD', 'Memory and SSD')}">${configs.map((c, j) => `<button type="button" data-pick-cfg="${c.k}" aria-pressed="${j ? 'false' : 'true'}"${c.chip === configs[0].chip ? '' : ' hidden'}>${esc(c[lang])}${c.rub == null ? ` <small>${pick(lang, 'по запросу', 'on request')}</small>` : ''}</button>`).join('')}</div>
      ${chips ? `<p class="shop-chip-note" data-chip-note>${esc(chips[configs[0].chip][lang])}</p>` : ''}</div>`;
  };
  const card = ({ id, cat, title, text, rub, unit, art, specs, market, kind, more, model, gallery, configs, chips, opts, vendor, display }) => {
    const configure = configs || opts;
    const cfgTitle = c => `${title} ${c.chip} · ${c[lang]}`;
    if (configs) ({ rub, market } = configs[0]);
    const cfgData = configs ? esc(JSON.stringify(configs.map(c => ({ k: c.k, chip: c.chip, title: cfgTitle(c), rub: c.rub, market: c.market ? marketText(c.market, unit) : '' })))) : '';
    const chipData = chips ? esc(JSON.stringify(Object.fromEntries(Object.entries(chips).map(([n, v]) => [n, v[lang]])))) : '';
    const price = rub == null ? `<p class="audience-price">${pick(lang, 'По запросу', 'On request')}</p>`
      : `<p class="audience-price" data-region-price-row>${priceMarkup(lang, rub, unitLabel(unit))}</p>`;
    const marketLine = market || configs ? `<p class="shop-market"${market ? '' : ' hidden'}>${market ? marketText(market, unit) : ''}</p>` : '';
    const L = lang === 'ru' ? 1 : 2;
    const optDef = opts ? { base: title, groups: opts.groups.map(([gid, , vals]) => ({ id: gid, values: vals.map(v => ({ v: v[0], label: v[L] })) })), allow: opts.allow, notes: Object.fromEntries(Object.entries(opts.notes || {}).map(([k, v]) => [k, v[lang]])) } : null;
    const compatible = opts ? opts.allow[opts.groups[0][2][0][0]] || {} : {};
    const optDefaults = opts ? opts.groups.map(([gid, , vals]) => compatible[gid]?.[0] ?? vals[0][0]) : [];
    const optSel = optDefaults.join('|');
    const screenSize = opts?.groups.find(([gid]) => gid === 'size')?.[2][0][L];
    const displayText = display?.touch ? pick(lang, 'Сенсорный экран', 'Touchscreen') : pick(lang, 'Без сенсорного управления', 'Non-touch display');
    const displaySummary = display ? `<p class="shop-display"><strong>${displayText}</strong> <span data-display-size>${esc(screenSize)}</span> · ${esc(display.name)} · <a href="${esc(display.url)}">${pick(lang, 'Характеристики Apple', 'Apple technical specs')}</a></p>` : '';
    const optPicker = opts ? `<div class="shop-config">${displaySummary}${opts.groups.map(([gid, names, vals], gi) => gid === 'screen' && display ? '' : `<p class="shop-config-label">${esc(names[lang === 'ru' ? 0 : 1])}</p>
      <div class="shop-seg" role="group" aria-label="${esc(names[lang === 'ru' ? 0 : 1])}">${vals.map(v => `<button type="button" data-opt="${gi}" data-val="${esc(v[0])}" aria-pressed="${v[0] === optDefaults[gi]}"${!compatible[gid] || compatible[gid].includes(v[0]) ? '' : ' hidden'}>${esc(v[L])}</button>`).join('')}</div>`).join('')}
      ${opts.notes ? `<p class="shop-chip-note" data-chip-note>${esc(Object.values(opts.notes)[0][lang])}</p>` : ''}</div>` : '';
    const gal = gallery ? esc(JSON.stringify(gallery.map(([file, credit]) => [ctx.asset + file, credit]))) : '';
    const pricing = [...new Set((configs?.map(c => c.rub) ?? [rub]).map(r => r == null ? 'quote' : 'estimate'))].join(' ');
    return `<article class="shop-item${kind === 'hw' ? ' shop-hw' : ' shop-row'}" id="${id}" aria-labelledby="shop-name-${id}" data-cat="${cat}" data-id="${id}"${display ? ` data-touch="${display.touch ? 'yes' : 'no'}"` : ''}${searchAliases[id] ? ` data-search-alias="${esc(searchAliases[id])}"` : ''} data-title="${esc(configs ? cfgTitle(configs[0]) : title)}" data-rub="${rub ?? ''}" data-unit="${unit ?? ''}" data-pricing="${pricing}"${gal ? ` data-gallery="${gal}"` : ''}${configs ? ` data-cfg="${configs[0].k}" data-configs="${cfgData}"` : ''}${opts ? ` data-cfg="${esc(optSel)}" data-opts="${esc(JSON.stringify(optDef))}"` : ''}${chips ? ` data-chips="${chipData}"` : ''}>
      ${art}
      <div class="shop-body">${vendor ? `<p class="shop-vendor">${esc(vendor)}</p>` : ''}<h3 id="shop-name-${id}">${gallery ? `<button type="button" class="shop-open" data-open-product aria-haspopup="dialog">${esc(title)}</button>` : esc(title)}</h3>${model ? `<button type="button" class="shop-3d" data-open3d="${model}" data-title="${esc(title)}">${pick(lang, 'Схема в 3D', '3D schematic')}</button>` : ''}<p class="shop-text">${esc(text)}</p>
      ${specs ? `<ul class="shop-specs">${specs.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
      ${configs ? configPicker(configs, chips) : ''}${optPicker}
      ${more ? `<details class="shop-more"><summary>${pick(lang, 'Подробнее', 'Details')}</summary><dl>${more.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></details>` : ''}
      <div class="shop-foot">${price}${marketLine}
      ${configure ? `<button type="button" class="btn shop-choose" data-open-product aria-haspopup="dialog">${pick(lang, 'Выбрать', 'Configure')}</button>` : ''}
      <div class="shop-qty" data-qty hidden><button type="button" data-dec aria-label="${pick(lang, 'Меньше', 'Fewer')}">−</button><output data-count>1</output><button type="button" data-inc aria-label="${pick(lang, 'Больше', 'More')}">+</button></div>
      <button type="button" class="btn shop-add" data-add="${id}"><span class="shop-add-label">${pick(lang, 'В корзину', 'Add to basket')}</span></button></div></div></article>`;
  };
  const serviceCards = services.map(([cat, , list]) => list.map(([id, title, p, text, icon, unit]) => {
    const iconMarkup = ctx.icons?.[icon] || '';
    const art = shopServiceImage(cat, ctx.asset) || (iconMarkup ? `<span class="service-mark shop-icon shop-service-art" aria-hidden="true">${iconMarkup}</span>` : '');
    return card({ id, cat: 'svc', title: title[i], text: text[i], rub: priceOf(p), unit, art });
  }).join(''));
  const FAM = { apple: ['mac-mini', 'macbook-air', 'macbook-pro', 'macbook-pro-touch', 'mac-studio'], nvidia: ['dgx-spark', 'gb10-oem', 'spark-cluster', 'park-s', 'park-m', 'park-l', 'hgx-h200', 'dgx-b200'], servers: ['rtx-pro-ws', 'rtx5090-ws', 'rtx-pro-server', 'oem-servers', 'amd-mi300x'], net: ['nas-ds925', 'switch-crs312'] };
  const famOf = h => h.mode === 'rent' ? 'rent' : Object.keys(FAM).find(f => FAM[f].includes(h.id)) || 'servers';
  const VENDOR = { apple: 'Apple', nvidia: 'NVIDIA', 'nas-ds925': 'Synology', 'switch-crs312': 'MikroTik', 'amd-mi300x': 'AMD', 'oem-servers': 'Dell · Supermicro · Lenovo · HPE' };
  const gridOf = h => h.mode === 'rent' ? 'rent-' + (h.unit || 'cloud') : famOf(h);
  const byFam = f => hardware.filter(h => gridOf(h) === f).sort((a, b) => (FAM[f]?.indexOf(a.id) ?? 0) - (FAM[f]?.indexOf(b.id) ?? 0));
  const hwCard = h => {
    const image = shopProductImage(h, lang, ctx.asset);
    const modelPath = shopModelPath(h.id);
    const gallery = [
      ...(modelPath ? [[modelPath, '']] : []),
      ...(GALLERY[h.id] || []).map(file => ['photos/' + file, CREDIT[file] || '']),
    ];
    const tag = h.mode === 'rent' ? pick(lang, 'Аренда', 'Rental') : pick(lang, 'Под заказ', 'To order');
    return card({
      id: h.id, cat: 'hw-' + famOf(h), vendor: VENDOR[h.id] || (famOf(h) === 'rent' ? pick(lang, 'Аренда GPU', 'GPU rental') : VENDOR[famOf(h)] || 'NVIDIA'),
      kind: 'hw', title: h[lang][0], text: h[lang][1], specs: h[lang][2], rub: h.rub, unit: h.unit, display: h.display,
      market: h.market, configs: h.configs, chips: h.chips, opts: h.opts, more: h.more?.[lang], model: MODEL3D[h.id], gallery: gallery.length ? gallery : null,
      art: `<div class="shop-art${image ? ' shop-art-photo' : ''}">${image || deviceArt(h.art)}<span class="shop-tag">${tag}</span>
        ${gallery.length > 1 ? `<span class="shop-image-count" aria-hidden="true"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="5.5" y="2.5" width="12" height="12" rx="2.5"/><path d="M2.5 6v9a2.5 2.5 0 0 0 2.5 2.5h9M6 12l4-4 3 3 2-2 2 2"/></svg>${gallery.length}</span>` : ''}
      </div>`,
    });
  };
  const HW_GROUPS = [['apple', pick(lang, 'Apple', 'Apple'), ''],
    ['nvidia', pick(lang, 'NVIDIA DGX и GB10', 'NVIDIA DGX and GB10'), pick(lang, 'Компактные системы и кластеры для запуска моделей.', 'Compact systems and clusters for running models.')],
    ['servers', pick(lang, 'Серверы и рабочие станции', 'Servers and workstations'), pick(lang, 'GPU-серверы и рабочие станции для обучения и запуска моделей.', 'GPU servers and workstations for training and inference.')],
    ['net', pick(lang, 'Хранение и сеть', 'Storage and networking'), pick(lang, 'Хранилища данных и сетевое оборудование на 10 Гбит/с.', 'Data storage and 10 Gb network equipment.')],
    ['rent-hour', pick(lang, 'Почасовая аренда GPU', 'Hourly GPU rental'), pick(lang, 'Для тестов и периодической нагрузки.', 'For tests and intermittent workloads.')],
    ['rent-month', pick(lang, 'GPU на месяц', 'Monthly GPU rental'), pick(lang, 'Для регулярной нагрузки.', 'For recurring workloads.')],
    ['rent-cloud', pick(lang, 'Подбор облака', 'Cloud options'), pick(lang, 'Сравним предложения провайдеров по вашей задаче.', 'Compare providers for your workload.')]];
  const hwGroups = HW_GROUPS.map(([f, title, lead]) => `<div class="shop-group" data-group="hw-${f}"><div class="shop-group-head"><h3>${esc(title)}</h3>${lead ? `<p>${esc(lead)}</p>` : ''}</div>
      <div class="shop-grid shop-grid-hw" data-grid="hw-${f}">${byFam(f).map(hwCard).join('')}</div></div>`).join('');
  const svcGroups = services.map(([cat, names], n) => `<div class="shop-group" data-group="svc-${cat}"><div class="shop-group-head"><h3>${esc(names[i])}</h3></div>
      <div class="shop-list-rows" data-grid="svc-${cat}">${serviceCards[n]}</div></div>`).join('');
  const sections = [
    ['all', pick(lang, 'Все', 'All')],
    ['hw', pick(lang, 'Техника', 'Hardware')],
    ['svc', pick(lang, 'Услуги', 'Services')],
    ['hw-rent', pick(lang, 'Аренда GPU', 'GPU rental')],
    ['order', pick(lang, 'Под заказ', 'Sourcing')],
  ];
  const filters = entries => entries.map(([id, name, count]) =>
    `<button type="button" aria-pressed="${id === 'all'}" data-filter="${id}">${esc(name)}${count ? `<small>${count}</small>` : ''}</button>`).join('');
  const hardwareCategories = HW_GROUPS.map(([id, title]) => ['hw-' + id, title, byFam(id).length]);
  const serviceCategories = services.map(([id, names, items]) => ['svc-' + id, names[i], items.length]);
  const labels = JSON.stringify({
    basket: pick(lang, 'Открыть корзину', 'View basket'), close: pick(lang, 'Закрыть', 'Close'),
    prev: pick(lang, 'Предыдущее фото', 'Previous image'), next: pick(lang, 'Следующее фото', 'Next image'),
    specs: pick(lang, 'Характеристики и поставка', 'Specifications and supply'),
    image: pick(lang, 'Изображение', 'Image'), photo: pick(lang, 'Фото:', 'Photo:'),
    illustration: pick(lang, 'Иллюстрация', 'Illustration'), limit: pick(lang, 'Достигнут лимит', 'Quantity limit reached'),
    again: pick(lang, 'Добавить ещё', 'Add another'), add: pick(lang, 'В корзину', 'Add to basket'),
    empty: pick(lang, 'Добавьте оборудование или услуги из каталога.', 'Add hardware or services from the catalogue.'),
    total: pick(lang, 'Итого от', 'Total from'), monthly: pick(lang, 'Ежемесячно от', 'Monthly from'), hourly: pick(lang, 'Аренда, в час от', 'Rental, per hour from'),
    onRequest: pick(lang, 'Позиции по запросу оценим отдельно', 'Items on request are quoted separately'),
    greeting: pick(lang, 'Здравствуйте! Прошу рассчитать стоимость:', 'Hello! Could you quote the following:'),
    remove: pick(lang, 'Убрать', 'Remove'), saved: pick(lang, 'Заявка отправлена из кабинета.', 'Enquiry sent from your account.'), login: pick(lang, 'Войдите в кабинет, чтобы отправить заявку.', 'Sign in to send an enquiry.'), open: pick(lang, 'Открыть кабинет', 'Open account'), added: pick(lang, 'В корзине', 'In basket'), from: pick(lang, 'от', 'from'), request: pick(lang, 'по запросу', 'on request'),
    more: pick(lang, 'Увеличить количество', 'Increase quantity'), less: pick(lang, 'Уменьшить количество', 'Decrease quantity'),
    found: pick(lang, 'Найдено', 'Results'), copied: pick(lang, 'Подборка скопирована.', 'List copied.'),
    verifyConfig: pick(lang, 'уточнить конфигурацию', 'verify configuration'), gb: pick(lang, 'ГБ', 'GB'),
    manualCopy: pick(lang, 'Скопируйте выделенный текст.', 'Copy the selected text.'),
    attemptFailed: pick(lang, 'Не удалось подтвердить отправку. Проверьте заявки в кабинете перед повтором.', 'Could not confirm delivery. Check your account before trying again.'),
    savedChanged: pick(lang, 'Заявка отправлена. Текущая подборка осталась в корзине.', 'Enquiry sent. Your current list is still in the basket.'),
    hour: pick(lang, '/ час', '/ hour'), month: pick(lang, '/ мес.', '/ month'), none: pick(lang, 'Ничего не нашлось. Попробуйте другое слово.', 'Nothing found. Try another word.'), lang,
  });
  const intro = `<div class="shop-intro" data-studio-film>
    <video class="shop-film" preload="none" data-src="${ctx.asset}shop/copper.mp4" poster="${ctx.asset}shop/copper.webp" width="1280" height="540" muted playsinline loop aria-hidden="true"></video>
    <div class="wrap shop-intro-inner">
      <div class="shop-intro-copy">
        <h1>${pick(lang, 'Магазин', 'Shop')}</h1>
        <p>${pick(lang, 'Техника, аренда GPU и разработка в одной заявке. Цену и сроки подтвердим перед заказом.', 'Combine hardware, GPU rental and development in one enquiry. We’ll confirm prices and lead times before you order.')}</p>
        <a href="${ctx.home}compute/">${pick(lang, 'Подобрать оборудование для ИИ', 'Choose hardware for AI')} <span aria-hidden="true">↗</span></a>
      </div>
      ${filmControl(pick(lang, 'Анимация вентилятора', 'Fan animation'), 'shop-play')}
    </div>
  </div>`;
  return `${intro}<section class="wrap shop" data-shop data-tg="${esc(ctx.tg)}" data-account="${esc(account.href)}" data-labels="${esc(labels)}">
    <div class="shop-toolbar">
      <button type="button" class="shop-categories" data-categories aria-expanded="false" aria-controls="shop-categories">
        <span>${pick(lang, 'Категории', 'Categories')}</span>
        <svg class="category-arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6l5 5 5-5"/></svg>
        <svg class="category-grid" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/></svg>
      </button>
      <div class="shop-options shop-directory" id="shop-categories" hidden>
        <div><strong>${pick(lang, 'Оборудование', 'Hardware')}</strong>${filters(hardwareCategories)}</div>
        <div><strong>${pick(lang, 'Услуги', 'Services')}</strong>${filters(serviceCategories)}</div>
      </div>
      <div class="shop-filters" role="group" aria-label="${pick(lang, 'Разделы каталога', 'Catalogue sections')}">${filters(sections)}</div>
      <div class="shop-search">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
        <input type="search" data-search maxlength="120" aria-label="${pick(lang, 'Поиск по каталогу', 'Search the catalogue')}" placeholder="${pick(lang, 'Поиск', 'Search')}">
        <button type="button" data-clear-search hidden aria-label="${pick(lang, 'Очистить поиск', 'Clear search')}">×</button>
      </div>
      <button type="button" class="shop-refine" data-refine aria-expanded="false" aria-controls="shop-options">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/></svg>
        <span>${pick(lang, 'Фильтры', 'Filters')}</span>
      </button>
      <div class="shop-options" id="shop-options" hidden>
        <div class="shop-tools">
        <label class="shop-sort shop-category-select" data-display-control hidden><span class="shop-field-label">${pick(lang, 'Экран MacBook', 'MacBook display')}</span><select data-display-filter><option value="">${pick(lang, 'Любой экран MacBook', 'Any MacBook display')}</option><option value="yes">${pick(lang, 'MacBook с сенсорным экраном', 'Touchscreen MacBook')}</option><option value="no">${pick(lang, 'MacBook без сенсорного экрана', 'Non-touch MacBook')}</option></select></label>
        <label class="shop-sort"><span class="shop-field-label">${pick(lang, 'Условия цены', 'Price type')}</span><select data-price-filter><option value="">${pick(lang, 'Все условия цены', 'All price types')}</option><option value="estimate">${pick(lang, 'Есть ориентир', 'Estimate available')}</option><option value="quote">${pick(lang, 'Есть варианты по запросу', 'Options on request')}</option></select></label>
        <label class="shop-sort"><span class="shop-field-label">${pick(lang, 'Сортировка внутри разделов', 'Sort within each section')}</span><select data-sort><option value="default">${pick(lang, 'Порядок каталога', 'Catalogue order')}</option><option value="asc">${pick(lang, 'Сначала дешевле', 'Price: low to high')}</option><option value="desc">${pick(lang, 'Сначала дороже', 'Price: high to low')}</option></select></label>
        </div>
      </div>
      <div class="shop-basket-row"><button type="button" class="shop-fab" data-shop-open aria-controls="shop-cart" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h3l2.4 11h10.2L21 7H7"/><circle cx="10" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/></svg><span>${pick(lang, 'Корзина', 'Basket')}</span><b data-shop-count>0</b></button></div>
    </div>
      <div class="shop-filter-state" data-shop-filter-state hidden>
        <p data-shop-results role="status"></p>
        <div class="shop-applied" data-applied hidden>
          ${['category', 'sort', 'display', 'price'].map(key => `<button type="button" data-clear-filter="${key}" hidden></button>`).join('')}
        </div>
        <button class="ghost" type="button" data-reset-catalog>${pick(lang, 'Сбросить фильтры', 'Reset filters')}</button>
      </div>
    <section class="shop-section" data-section="hw" aria-labelledby="shop-hardware-heading"><h2 class="sr-only" id="shop-hardware-heading">${pick(lang, 'Оборудование', 'Hardware')}</h2>${hwGroups}</section>
    <section class="shop-section" data-section="svc"><div class="shop-section-head"><h2>${pick(lang, 'Разработка и сопровождение', 'Development and support')}</h2></div>${svcGroups}</section>
    <div class="shop-none" data-none hidden>
      <p role="status"></p>
      <button class="ghost" type="button" data-search-all hidden>${pick(lang, 'Искать во всём каталоге', 'Search the full catalogue')} <b></b></button>
      <button class="ghost" type="button" data-reset-filters>${pick(lang, 'Сбросить фильтры', 'Reset filters')}</button>
    </div>
  </section>
  ${renderWhyPrice(lang)}
  <dialog class="shop-cart" id="shop-cart" aria-labelledby="shop-cart-heading">
    <div class="shop-cart-head"><h2 id="shop-cart-heading">${pick(lang, 'Подборка для заявки', 'Items for your enquiry')}</h2><button type="button" class="shop-close" data-shop-close autofocus aria-label="${pick(lang, 'Закрыть', 'Close')}">×</button></div>
    <ul class="shop-list" data-shop-list></ul>
    <button class="button shop-return" type="button" data-shop-return hidden><span aria-hidden="true">←</span> ${pick(lang, 'Каталог', 'Catalogue')}</button>
    <div class="shop-total" data-shop-total></div>
    <a class="button shop-send" data-shop-send href="${esc(ctx.tg)}">${pick(lang, 'Открыть черновик в Telegram', 'Open draft in Telegram')}</a>
    <button type="button" class="shop-save shop-copy" data-shop-copy disabled>${pick(lang, 'Скопировать подборку', 'Copy the list')}</button>
    ${canSendFromAccount
      ? `<button type="button" class="shop-save" data-shop-save="${esc(accountRequest)}" disabled>${pick(lang, 'Отправить заявку из кабинета', 'Send from your account')}</button>`
      : `<a class="shop-save shop-account-link" href="${esc(account.href)}" referrerpolicy="no-referrer">${pick(lang, 'Открыть кабинет', 'Open your account')}</a>`}
    <p class="shop-save-status" data-shop-status role="status"></p>
    <textarea class="shop-draft" data-shop-draft aria-label="${pick(lang, 'Текст заявки', 'Enquiry text')}" rows="3" readonly hidden></textarea>
    <button type="button" class="shop-clear" data-shop-clear disabled>${pick(lang, 'Очистить корзину', 'Clear basket')}</button>
    <p class="audience-note-line">${pick(lang, 'Стоимость, сроки и условия подтвердим в предложении.', 'We’ll confirm the price, lead time and terms in your quote.')}</p>
  </dialog>`;
}

function renderWhyPrice(lang) {
  const items = lang === 'ru' ? [
    ['Подбор и поставка', 'Подбираем конфигурацию под ваши модели и нагрузку, согласуем сроки поставки.'],
    ['Настройка и проверка', 'Устанавливаем ОС и драйверы, разворачиваем модель и API, проверяем работу системы под нагрузкой.'],
    ['Гарантия и документы', 'Ведём гарантийные обращения к поставщику и передаём описание архитектуры для службы безопасности.'],
  ] : [
    ['Sizing and supply', 'We choose a configuration for your models and workload and agree on delivery.'],
    ['Set-up and testing', 'We install the OS and drivers, deploy the model and API, and test the system under load.'],
    ['Warranty and documentation', 'We handle supplier warranty claims and provide an architecture description for your security team.'],
  ];
  return `<section class="section wrap audience-section why-price">
    <h2>${pick(lang, 'Как поставляем оборудование', 'How we supply hardware')}</h2>
    <div class="loss-grid">${items.map(([t, d]) => `<article><h3>${esc(t)}</h3><p>${esc(d)}</p></article>`).join('')}</div>
    <p class="audience-note-line">${pick(lang, 'Рыночные диапазоны взяты из открытых цен российских поставщиков на ноябрь 2026 года.', 'Market ranges are from prices published by Russian suppliers in November 2026.')}</p>
  </section>`;
}
