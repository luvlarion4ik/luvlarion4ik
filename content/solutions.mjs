import { motionArt } from './page-art.mjs';
import { renderStudioFilm } from './studio-film.mjs';
import { packageStartingPrice, startingPrice } from './pricing.mjs';
import { packageBasePrice, renderPartnership } from './studio-offers.mjs';
import { formatStartingPrice } from './site.mjs';
import { quote } from './start.mjs';

const companySolutions = [
  {
    id: 'agents', icon: 'ai', service: 'agents', tier: 'medium',
    ru: {
      title: 'Мультиагентные системы',
      task: 'Распределить обработку заявок, проверку документов или контроль оборудования между агентами.',
      implementation: 'Назначаем каждому агенту задачу и подключаем нужные системы. На торговых и криптовалютных площадках агенты проверяют заданные сигналы и действуют в пределах выставленных прав и лимитов.',
      result: 'Пилот на одном процессе, журнал действий, правила доступа и список операций, которые подтверждает сотрудник.',
      scope: 'Пилот на одном процессе',
    },
    en: {
      title: 'Multi-agent systems',
      task: 'Route enquiries, review documents or monitor equipment readings through a defined workflow.',
      implementation: 'We give each agent a task and connect the systems it needs. On trading and cryptocurrency platforms, agents check the signals you specify and act within the permissions and limits you set.',
      result: 'A pilot for one workflow, an activity log, access rules and a list of actions that require human approval.',
      scope: 'One-workflow pilot',
    },
  },
  {
    id: 'private-ai', icon: 'server', service: 'private-ai', tier: 'medium',
    ru: {
      title: 'Развёртывание ИИ и серверы',
      task: 'Развернуть модель под вашу нагрузку и правила доступа к данным.',
      implementation: 'Разворачиваем модель на ваших серверах, сдаём серверы Devlarion в аренду или поставляем настроенное оборудование. Согласуем интеграции, хранение данных, резервные копии и поддержку.',
      result: 'Настроенная система, инструкция для команды и смета с отдельными строками за оборудование, внедрение и аренду.',
      action: 'Подобрать конфигурацию',
      scope: 'Развёртывание',
    },
    en: {
      title: 'AI infrastructure and deployment',
      task: 'Deploy a model that can handle your workload and meet your data access requirements.',
      implementation: 'We can use your servers, rent you Devlarion servers or supply configured equipment. We agree on integrations, data storage, backups and support.',
      result: 'A configured system, an operating guide, and separate estimates for hardware, deployment and rental.',
      action: 'Estimate a configuration',
      scope: 'Deployment',
    },
  },
  {
    id: 'web', icon: 'web', service: 'web', tier: 'small',
    example: ['Modular House', 'https://luvlarion4ik.github.io/modular_houses/'],
    ru: {
      title: 'Корпоративные сайты',
      task: 'Представить услуги или каталог и принимать заявки с сайта.',
      implementation: 'Проектируем страницы, настраиваем редактирование, формы, аналитику и SEO. По задаче подключаем CRM, мессенджеры, оплату через вашего провайдера, Gateway API или ботов без выделенного сервера.',
      result: 'Адаптивный сайт на вашем домене, доступ к управлению, инструкция и поддержка по договору.',
      scope: 'Сайт в базовой комплектации',
    },
    en: {
      title: 'Corporate websites',
      task: 'Present services or a catalogue and capture enquiries from your website.',
      implementation: 'We design the site and set up content editing, forms, analytics and SEO. We can connect a CRM, messaging platforms, Gateway API, serverless bots and your payment provider.',
      result: 'A responsive site on your domain, admin access, documentation and agreed support.',
      scope: 'Base website',
    },
  },
  {
    id: 'platform', icon: 'layers', service: 'platform', tier: 'small',
    example: ['Orient Logic', '#orient-logic'],
    ru: {
      title: 'Веб-приложения и CRM',
      task: 'Собрать заказы, документы и общение с клиентом в одном кабинете или CRM.',
      implementation: 'Описываем рабочие сценарии, роли и права. Подключаем 1С, маркетплейсы и внешние API. По задаче добавляем оплату, отчёты и админ-панель.',
      result: 'Сервис с согласованными сценариями, доступами и инструкцией для работы с данными.',
      scope: 'Первый сценарий',
    },
    en: {
      title: 'Web applications and CRM',
      task: 'Bring orders, documents and client communication together in a portal or CRM.',
      implementation: 'We map workflows, roles and permissions. We connect 1C, marketplaces and external APIs, with payments, reporting and an admin panel as needed.',
      result: 'A working service, access for each role and documentation for handling records.',
      scope: 'First workflow',
    },
  },
  {
    id: 'mini', icon: 'mini', service: 'mini', tier: 'small',
    ru: {
      title: 'Мини-приложения',
      task: 'Дать клиенту каталог, запись или оформление заказа внутри мессенджера.',
      implementation: 'Выбираем Telegram, MAX или VK. Проверяем требования платформы к авторизации, оплате и публикации, подключаем каталог и уведомления.',
      result: 'Опубликованное мини-приложение с выбранным сценарием и доступом к настройкам.',
      scope: 'Один сценарий',
    },
    en: {
      title: 'Mini apps',
      task: 'Let customers browse, book or order inside a messenger.',
      implementation: 'We choose Telegram, MAX or VK, review its sign-in, payment and publishing requirements, and connect the catalogue and notifications.',
      result: 'A published mini app with your chosen workflow and access to its settings.',
      scope: 'One workflow',
    },
  },
  {
    id: 'mobile', icon: 'mobile', service: 'mobile', tier: 'medium',
    ru: {
      title: 'Мобильные приложения',
      task: 'Дать сотрудникам или клиентам инструмент для работы с телефона.',
      implementation: 'Подбираем iOS, Android или кроссплатформенную разработку. Работаем с вашим дизайнером или берём интерфейс на себя. Настраиваем уведомления, аналитику и оплату, сопровождаем публикацию.',
      result: 'Сборки для выбранных платформ, исходный код по договору и помощь с выпуском в App Store или RuStore.',
      scope: 'Первая версия',
    },
    en: {
      title: 'Mobile applications',
      task: 'Give staff or customers a mobile tool for their day-to-day tasks.',
      implementation: 'We choose iOS, Android or a cross-platform approach. We work with your designer or handle the interface, then set up notifications, analytics and payments and help with publishing.',
      result: 'Builds for the agreed platforms, source handover per contract and App Store or RuStore submission support.',
      scope: 'First release',
    },
  },
  {
    id: 'automation', icon: 'bot', service: 'automation', tier: 'small',
    example: ['Kitchen Showroom', 'work/kitchens/'],
    ru: {
      title: 'Боты, ИИ-консультанты и телефония',
      task: 'Принимать заявки, записывать клиентов или отвечать на типовые вопросы в чатах и по телефону.',
      implementation: 'Готовим сценарий бота для Telegram, MAX или VK, подключаем базу знаний и передачу оператору. Для голосового секретаря подключаем телефонию и CRM, согласуем правила записи разговоров. Для Авито проверяем доступные интеграции.',
      result: 'Бот или голосовой помощник с уведомлениями и передачей обращения сотруднику.',
      scope: 'Бот с одним сценарием',
    },
    en: {
      title: 'Bots, AI assistants and telephony',
      task: 'Take enquiries, book appointments or answer common questions by chat or phone.',
      implementation: 'We build a workflow in Telegram, MAX or VK, connect a knowledge base and add a hand-off to staff. For voice assistants, we connect telephony and CRM and agree on call recording. For Avito, we check which integrations are available.',
      result: 'A bot or voice assistant that sends notifications and hands enquiries over to staff.',
      scope: 'Single-workflow bot',
    },
  },
  {
    id: 'security', icon: 'support', service: 'security', tier: 'small',
    ru: {
      title: 'Защита сервисов и данных',
      task: 'Проверить доступы и защитить данные при запуске сайта, кабинета или ИИ-системы.',
      implementation: 'Проверяем настройки и роли. По задаче добавляем двухфакторный вход, защиту форм, шифрование, резервные копии и журнал действий.',
      result: 'Для стартовой проверки небольшого сайта готовим отчёт. Внедрение мер и проверку восстановления согласуем отдельно.',
      scope: 'Проверка небольшого сайта',
    },
    en: {
      title: 'Application and data security',
      task: 'Review access controls and protect data before launching a site, portal or AI system.',
      implementation: 'We review settings and permissions and can add two-factor sign-in, form protection, encryption, backups and activity logs.',
      result: 'A findings report for a small-site review. Implementation and recovery testing are scoped separately.',
      scope: 'Small-site review',
    },
  },
  {
    id: 'design', icon: 'design', service: 'design', tier: 'small',
    ru: {
      title: 'Дизайн и редизайн сайтов и приложений',
      task: 'Обновить сайт или спроектировать новый продукт с единым дизайном.',
      implementation: 'Проводим аудит, собираем прототип и систему компонентов. При редизайне планируем перенос контента, адресов страниц и аналитики. Можно объединить дизайн, разработку и запуск в один проект.',
      result: 'Согласованный дизайн или готовый к запуску сервис, материалы для команды и план поддержки.',
      scope: 'Дизайн одной ключевой страницы',
    },
    en: {
      title: 'Website and app design',
      task: 'Update an existing site or design a new product with a consistent interface.',
      implementation: 'We review the current experience, prototype the key journeys and build a component system. Redesigns include planning for content, URLs and analytics. Design, development and launch can be delivered together.',
      result: 'An approved design or a launch-ready service, handover materials and a support plan.',
      scope: 'Design for one key page',
    },
  },
  {
    id: 'fine-tuning', icon: 'spark', service: 'fine-tuning', tier: 'medium',
    audit: true,
    ru: {
      title: 'Дообучение моделей',
      task: 'Адаптировать готовую модель к отраслевым терминам, классификации заявок, полям документа или формату ответа.',
      implementation: 'Согласуем право использования данных, собираем контрольную выборку и сравниваем исходную модель с дообученной. Для часто обновляемых документов проверяем поиск по базе знаний (RAG).',
      result: 'В зависимости от задачи проверим данные, проведём пилот с отчётом или запустим модель. Разметку, вычисления и поддержку оценим отдельно.',
      action: 'Рассчитать пилот',
      scope: 'Пилот дообучения',
    },
    en: {
      title: 'Model fine-tuning',
      task: 'Adapt an existing model to industry terms, enquiry classification, document fields or a consistent output format.',
      implementation: 'We agree on usage rights, reserve a held-out test set, and compare the base and tuned models. For frequently updated documents, we evaluate retrieval from a knowledge base (RAG).',
      result: 'Depending on the scope, we review your data, run a pilot with a report, or deploy the model. We quote annotation, computing time and support separately.',
      action: 'Estimate a fine-tuning pilot',
      scope: 'Fine-tuning pilot',
    },
  },
];

const primaryOffers = [
  {
    icon: 'ai', services: 'assistant', tier: 'small', route: 'ai-assistant/',
    ru: ['ИИ-ассистент для заявок', 'Отвечает на типовые вопросы и передаёт заявки в CRM.'],
    en: ['AI enquiry assistant', 'Answers common questions and passes enquiries to your CRM.'],
  },
  {
    icon: 'bot', services: 'mini', tier: 'medium', route: 'telegram-bot/',
    ru: ['Запись, каталог и оплата в мессенджере', 'Создаём ботов и мини-приложения для Telegram и MAX.'],
    en: ['Bookings, catalogues and checkout in chat', 'Bots and mini apps for Telegram and MAX.'],
  },
  {
    icon: 'web', services: 'landing', tier: 'small', route: 'website/',
    ru: ['Разработка и редизайн сайтов', 'Проектируем сайт с формами заявок и аналитикой.'],
    en: ['Website launch or redesign', 'A site with enquiry forms and analytics.'],
  },
];

const bundles = [
  { services: 'landing automation', tier: 'small',
    ru: ['Старт', 'Сайт, бот для заявок и базовая аналитика.'],
    en: ['Start', 'Website, enquiry bot and basic analytics.'] },
  { route: 'business/#package-growth',
    ru: ['Рост', 'Сайт, ИИ-ассистент, CRM и личный кабинет клиента.'],
    en: ['Growth', 'Website, AI assistant, CRM and customer portal.'] },
  { services: 'design web mobile automation support', tier: 'large',
    ru: ['Под ключ', 'Дизайн, сайт, мобильное приложение, боты и сопровождение.'],
    en: ['End to end', 'Design, website, mobile app, bots and support.'] },
];

export const readySolutions = [
  { id: 'avito', status: 'progress',
    ru: ['Автоматизация Авито', 'Обработка обращений, сбор заявок и передача в CRM или Telegram.'],
    en: ['Avito marketplace automation', 'Collect customer enquiries from Avito and send them to a CRM or Telegram.'] },
  { id: 'telegram', status: 'progress',
    ru: ['Автоматизация Telegram', 'Бот для заявок, записи и уведомлений.'],
    en: ['Telegram automation', 'A bot for enquiries, bookings and notifications.'] },
  { id: 'assistant', status: 'soon',
    ru: ['ИИ-консультант на сайт', 'Ответы по базе знаний и передача вопроса сотруднику.'],
    en: ['Website AI assistant', 'Answers from your knowledge base with a hand-off to staff.'] },
  { id: 'crm', status: 'soon',
    ru: ['Заявки в CRM', 'Форма передаёт заявку с сайта в CRM или таблицу и отправляет уведомление.'],
    en: ['Enquiry routing to CRM', 'A website form sends the enquiry to a CRM or spreadsheet and notifies staff.'] },
  { id: 'mini-shop', status: 'soon',
    ru: ['Каталог и оплата в мини-приложении', 'Товары, корзина и оплата внутри мессенджера.'],
    en: ['Mini app catalogue and payments', 'Products, a cart and payments inside a messenger.'] },
  { id: 'appointments', status: 'soon',
    ru: ['Запись и напоминания', 'Выбор времени и напоминания для клиентов.'],
    en: ['Bookings and reminders', 'Appointment slots and reminders for your customers.'] },
  { id: 'voice', status: 'soon',
    ru: ['ИИ-секретарь для звонков', 'Приём звонков, запись клиента и создание заявки в CRM.'],
    en: ['AI phone receptionist', 'Answer calls, book appointments and create CRM enquiries.'] },
  { id: 'axenta', status: 'progress',
    ru: ['Мини-школа для педагога', 'Демо Аксенты с заданиями, учебной группой и отчётами.'],
    en: ['Mini-school for teachers', 'The Axenta demo with assignments, a study group and progress reports.'] },
  { id: 'estimate', status: 'soon',
    ru: ['Квиз-калькулятор для сайта', 'Предварительная оценка услуг и передача выбранных параметров в заявку.'],
    en: ['Website estimator', 'Estimate services and send the selected options with an enquiry.'] },
  { id: 'price-monitor', status: 'soon',
    ru: ['Мониторинг цен конкурентов', 'Отчёт о ценах из выбранных источников.'],
    en: ['Competitor price monitoring', 'Price reports from the sources you choose.'] },
  { id: 'broadcasts', status: 'soon',
    ru: ['Рассылки в мессенджерах', 'Сегменты подписчиков и цепочки сообщений по согласию.'],
    en: ['Messenger newsletters', 'Subscriber segments and opt-in message sequences.'] },
  { id: 'sales-dashboard', status: 'soon',
    ru: ['Дашборд заявок и продаж', 'Источники заявок, этапы и суммы в одном отчёте.'],
    en: ['Enquiries and sales dashboard', 'Enquiry sources, stages and revenue in one report.'] },
];

export const solutionsMeta = {
  ru: {
    title: 'Каталог модулей',
    description: 'Подберите решение для онлайн-записи, каталога в Telegram, базы знаний или передачи заявок в CRM. Сравните готовые пакеты и разработку под заказ.',
  },
  en: {
    title: 'Module catalogue',
    description: 'Find a solution for online bookings, a Telegram catalogue, knowledge-base answers or CRM enquiries. Explore ready packages and bespoke development.',
  },
};

export const solutionPaths = [
  {
    id: 'appointments',
    order: { plan: 'start', addons: ['booking'] },
    ru: {
      title: 'Записывать клиентов в Telegram',
      summary: 'Онлайн-запись в боте и сайт для заявок.',
      details: 'Подключим онлайн-запись к сайту и Telegram-боту из пакета «Старт».',
      inputs: 'Услуги, расписание и контакт для уведомлений.',
      action: 'Собрать пакет с записью',
    },
    en: {
      title: 'Take bookings in Telegram',
      summary: 'Online booking in a bot and a website for enquiries.',
      details: 'Add online booking to the website and Telegram bot in the Start package.',
      inputs: 'Your services, opening hours and a contact for notifications.',
      action: 'Configure the booking package',
    },
  },
  {
    id: 'mini-shop',
    order: { plan: 'business', addons: [] },
    ru: {
      title: 'Показать товары в Telegram',
      summary: 'Каталог в боте. Мини-приложение с корзиной — по смете.',
      details: 'В «Бизнесе» можно выбрать каталог вместо записи. Укажите это в заказе. Мини-приложение с корзиной и оплатой оценим отдельно.',
      inputs: 'Товары, фотографии, цены и способ оформления заказа.',
      action: 'Выбрать «Бизнес»',
      brief: 'Обсудить мини-приложение',
    },
    en: {
      title: 'Show products in Telegram',
      summary: 'A catalogue in the bot. A mini app with a cart is quoted separately.',
      details: 'Choose a catalogue for the Business package and mention it in your order. We quote separately for a mini app with a cart and payments.',
      inputs: 'Products, photos, prices and how customers should place an order.',
      action: 'Choose Business',
      brief: 'Discuss a mini app',
    },
  },
  {
    id: 'assistant',
    ru: {
      title: 'Отвечать по базе знаний',
      summary: 'ИИ-консультант отвечает на вопросы из ваших материалов.',
      details: 'Настроим ответы по вашим источникам. Согласуем, какие вопросы нужно передавать сотруднику.',
      inputs: 'FAQ или документы, примеры вопросов и контакт для передачи обращений.',
      action: 'Обсудить ИИ-консультанта',
    },
    en: {
      title: 'Answer from a knowledge base',
      summary: 'An AI assistant answers questions using your material.',
      details: 'We set up answers grounded in your sources and agree on which questions to pass to staff.',
      inputs: 'FAQs or documents, sample questions and a contact for escalations.',
      action: 'Discuss an AI assistant',
    },
  },
  {
    id: 'crm',
    ru: {
      title: 'Связать форму с процессом в CRM',
      summary: 'Передача заявок по правилам вашей CRM и уведомления для команды.',
      details: 'Проверим, какие поля и события поддерживает CRM, и настроим интеграцию под ваш процесс. Стандартная передача заявок в CRM или таблицу входит в пакет «Бизнес».',
      inputs: 'Название CRM, поля заявки и канал уведомлений.',
      action: 'Обсудить интеграцию с CRM',
    },
    en: {
      title: 'Connect your form to a CRM workflow',
      summary: 'Route enquiries and notify your team according to your CRM rules.',
      details: 'We check the fields and events your CRM supports, then set up the integration for your workflow. Standard enquiry routing to a CRM or spreadsheet is included in Business.',
      inputs: 'Your CRM, the enquiry fields and where your team receives notifications.',
      action: 'Discuss a CRM integration',
    },
  },
];

const pick = (lang, ru, en) => lang === 'ru' ? ru : en;
const markup = value => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;');

function estimateLink(label, services, tier, options, className = 'link') {
  return `<a class="${className}" href="#quiz" data-estimate-services="${services}" data-estimate-tier="${tier}"${options ? ` data-estimate-options="${options}"` : ''}>${label}</a>`;
}

function offerCard(offer, lang, icons, titleLevel) {
  const [title, description] = offer[lang];
  return `<article>
    ${offer.icon ? `<span class="service-mark" aria-hidden="true">${icons[offer.icon] || ''}</span>` : ''}
    <${titleLevel}>${title}</${titleLevel}>
    <p>${description}</p>
    <div class="offer-actions">
      ${offer.services ? estimateLink(pick(lang, 'Рассчитать', 'Estimate'), offer.services, offer.tier, offer.options) : ''}
      ${offer.route ? `<a class="link" href="${offer.route}">${pick(lang, 'Подробнее', 'Learn more')}</a>` : ''}
    </div>
  </article>`;
}

function readyStatusBadge(solution, status, lang) {
  const labels = {
    ready: pick(lang, 'Готово', 'Ready'),
    progress: pick(lang, 'В работе', 'In development'),
    soon: pick(lang, 'Запланировано', 'Planned'),
  };
  const value = Object.hasOwn(labels, status) ? status : solution.status;
  return { value, html: `<small class="solution-status" data-status="${value}">${labels[value]}</small>` };
}

export function solutionPathAvailability(path, lang) {
  return path.order
    ? pick(lang, 'В готовом пакете', 'In a ready package')
    : pick(lang, 'Под заказ', 'Built to order');
}

export function renderOffers(lang, icons, statusOverrides = {}) {
  const popular = pick(lang, 'Сайты, боты и ассистенты', 'Websites, bots and assistants');
  const ready = pick(lang, 'Каталог модулей', 'Modules catalogue');
  const preview = readySolutions.slice(0, 2).map(solution => {
    const [title, description] = solution[lang];
    const status = readyStatusBadge(solution, statusOverrides[solution.id], lang);
    return `<article>
      ${status.html}
      <h3><a href="solutions/#ready-${solution.id}">${title}</a></h3>
      <p>${description}</p>
    </article>`;
  }).join('');
  return `<section class="section wrap featured-offers" data-featured-offers aria-label="${pick(lang, 'Услуги и решения Devlarion', 'Devlarion services and solutions')}">
    <nav class="offer-tabs" aria-label="${pick(lang, 'Услуги и модули', 'Services and modules')}">
      <a id="offer-tab-popular" href="#popular-projects">${popular}</a>
      <a id="offer-tab-ready" href="#ready-solutions">${ready}</a>
    </nav>
    <div class="offer-panel" id="popular-projects">
      <h2 class="offer-panel-heading">${popular}</h2>
      <div class="service-grid">${primaryOffers.map(offer => offerCard(offer, lang, icons, 'h3')).join('')}</div>
      <h3 class="offer-bundle-title">${pick(lang, 'Проект из нескольких услуг сразу', 'Several services in one project')}</h3>
      <p>${pick(lang, 'Калькулятор учтёт скидку за несколько услуг.', 'The estimator applies the discount for multiple services.')}</p>
      <div class="service-grid offer-bundles">${bundles.map(offer => offerCard(offer, lang, icons, 'h4')).join('')}</div>
    </div>
    <div class="offer-panel" id="ready-solutions">
      <h2 class="offer-panel-heading">${ready}</h2>
      <div class="ready-solutions-grid ready-solutions-preview">${preview}</div>
      <a class="button ready-catalog-link" href="solutions/">${pick(lang, 'Открыть каталог', 'Browse the catalogue')}</a>
    </div>
  </section>`;
}

function startingPriceLine(lang, rubles, scope) {
  if (rubles == null) return '';
  const prefix = pick(lang, 'от', 'from');
  return `<p class="solution-scope" data-region-price-row>${scope ? scope + ' · ' : ''}${prefix} <span data-region-price="${rubles}">${formatStartingPrice(rubles, lang)}</span></p>`;
}

function renderIndustrySolutions(lang, icons) {
  const tiles = ['fintech/', 'edtech/'].map(route => {
    const { icon, [lang]: { label, description } } = offerPages[route];
    return `<article>
      <span class="service-mark" aria-hidden="true">${icons[icon] || ''}</span>
      <h5><a class="link" href="${route}">${label}<span aria-hidden="true">${icons.diagonal || ''}</span></a></h5>
      <p>${description}</p>
    </article>`;
  }).join('');
  return `<section class="industry-solutions" aria-labelledby="industry-solutions-title">
    <h4 id="industry-solutions-title">${pick(lang, 'Отраслевые решения', 'Industry solutions')}</h4>
    <div class="service-grid industry-grid">${tiles}</div>
  </section>`;
}

export function renderCompanySolutions(lang, icons, pricingOverrides = {}) {
  const tablist = companySolutions.map(solution => `<button type="button" id="solution-tab-${solution.id}" data-solution="${solution.id}" role="tab" aria-selected="false" aria-controls="solution-panel-${solution.id}" tabindex="-1">
    <span aria-hidden="true">${icons[solution.icon] || ''}</span>${solution[lang].title}
  </button>`).join('');

  const panels = companySolutions.map(solution => {
    const { title, task, implementation, result, action, scope } = solution[lang];
    const price = startingPrice(solution.service, solution.tier, pricingOverrides);
    const auditPrice = solution.audit ? startingPrice(solution.service, 'small', pricingOverrides) : null;
    return `<details id="solution-${solution.id}" data-company-panel="${solution.id}" open>
      <summary><span aria-hidden="true">${icons[solution.icon] || ''}</span>${title}</summary>
      <div class="solution-content" id="solution-panel-${solution.id}">
        <h4 class="solution-desktop-title" hidden>${title}</h4>
        <dl>
          <dt>${pick(lang, 'Задача', 'Use case')}</dt><dd>${task}</dd>
          <dt>${pick(lang, 'Работы', 'Implementation')}</dt><dd>${implementation}</dd>
          <dt>${pick(lang, 'Что получите', 'What you receive')}</dt><dd>${result}</dd>
        </dl>
        ${startingPriceLine(lang, price, scope)}
        <div class="solution-actions">
          ${estimateLink(action || pick(lang, 'Посчитать проект', 'Estimate this project'), solution.service, solution.tier, null, 'button')}
          ${solution.example ? `<a class="link" href="${solution.example[1]}">${exampleTitle(lang, solution.example)}</a>` : ''}
        </div>
        ${solution.audit ? `<div class="solution-audit">
          ${startingPriceLine(lang, auditPrice, pick(lang, 'Аудит данных', 'Data audit'))}
          ${estimateLink(pick(lang, 'Рассчитать аудит данных', 'Estimate a data audit'), solution.service, 'small')}
        </div>` : ''}
      </div>
    </details>`;
  }).join('');

  return `${renderIndustrySolutions(lang, icons)}
  <div class="company-solutions" data-company-solutions>
    <div class="solution-tablist" role="tablist" aria-label="${pick(lang, 'Направления для компаний', 'Company solutions')}" aria-orientation="vertical" hidden>${tablist}</div>
    <div class="solution-panels">${panels}</div>
  </div><a class="link ready-catalog-link" href="#ready-solutions">${pick(lang, 'Открыть каталог модулей', 'Browse the module catalogue')}</a>`;
}

function moduleDraft(solution, lang, telegramUrl, launch) {
  const [title] = solution[lang];
  const comment = launch
    ? pick(lang, 'Хочу обсудить запуск решения', 'I’d like to discuss launching')
    : pick(lang, 'Хочу узнать о запуске решения', 'I’d like to ask about');
  const telegram = new URL(telegramUrl);
  telegram.searchParams.set('text', `${comment} «${title}» [sol_${solution.id.replaceAll('-', '_')}]`);
  return telegram.href;
}

function renderSolutionPath(path, lang, home, telegramUrl, statusOverrides) {
  const solution = readySolutions.find(item => item.id === path.id);
  const { html: statusBadge } = readyStatusBadge(solution, statusOverrides[solution.id], lang);
  const copy = path[lang];
  const briefUrl = moduleDraft(solution, lang, telegramUrl, true);
  const orderQuote = path.order ? quote(path.order) : null;
  const checkout = new URLSearchParams();
  if (orderQuote) {
    checkout.set('plan', orderQuote.plan);
    for (const addon of orderQuote.addons) checkout.append('addons', addon);
  }
  const price = orderQuote
    ? `<p class="solution-path-price" data-region-price-row><span data-region-price="${orderQuote.once}">${formatStartingPrice(orderQuote.once, lang)}</span></p>`
    : `<p class="solution-path-price">${pick(lang, 'По смете', 'Quote on request')}</p>`;
  return `<article class="solution-path" id="ready-${path.id}" tabindex="-1" aria-labelledby="solution-task-${path.id}">
    <p class="solution-path-availability">${solutionPathAvailability(path, lang)}</p>
    <h2 id="solution-task-${path.id}">${markup(copy.title)}</h2>
    <p>${markup(copy.details)}</p>
    <dl><dt>${pick(lang, 'Что подготовить', 'What to prepare')}</dt><dd>${markup(copy.inputs)}</dd></dl>
    ${price}
    <div class="solution-path-actions">
      <a class="button" href="${markup(orderQuote ? home + 'start/?' + checkout + '#order' : briefUrl)}"${orderQuote ? '' : ' data-goal="telegram"'}>${markup(copy.action)}</a>
      ${copy.brief ? `<a class="link" href="${markup(briefUrl)}" data-goal="telegram">${markup(copy.brief)}</a>` : ''}
    </div>
    <p class="solution-path-status"><span>${pick(lang, 'Отдельный модуль', 'Standalone module')}</span><strong>${markup(solution[lang][0])}</strong> ${statusBadge}</p>
  </article>`;
}

export function renderReadySolutions(lang, telegramUrl, statusOverrides = {}, home) {
  const heading = home ? "h1" : "h2";
  const paths = home ? solutionPaths : [];
  const cards = readySolutions.filter(solution => !paths.some(path => path.id === solution.id)).map(solution => {
    const [title, description] = solution[lang];
    const { value: status, html: statusBadge } = readyStatusBadge(solution, statusOverrides[solution.id], lang);
    return `<article id="ready-${solution.id}">
      ${statusBadge}
      <h3>${title}</h3>
      <p>${description}</p>
      <div class="offer-actions">
        <a class="link" href="${markup(moduleDraft(solution, lang, telegramUrl, status === 'ready'))}" data-goal="telegram">${status === 'ready' ? pick(lang, 'Обсудить запуск', 'Discuss launch') : pick(lang, 'Узнать о запуске', 'Ask about launch')}</a>
        ${solution.id === 'estimate' ? `<a class="link" href="${home ?? ''}#quiz">${pick(lang, 'Посмотреть пример', 'See example')}</a>` : ''}
      </div>
    </article>`;
  }).join('');
  return `<section class="section wrap ready-solutions" id="ready-solutions" aria-labelledby="ready-solutions-title">
    <${heading} id="ready-solutions-title">${solutionsMeta[lang].title}</${heading}>
    ${home ? `<p class="solution-paths-intro">${pick(lang, 'Выберите задачу. Посмотрите, что входит в готовый пакет и что понадобится для индивидуального проекта.', 'Choose a task to see what the ready package includes or what we need for a bespoke project.')}</p>
    <div class="solution-paths-grid">${paths.map(path => renderSolutionPath(path, lang, home, telegramUrl, statusOverrides)).join('')}</div>
    <h2 class="solution-paths-more">${pick(lang, 'Другие модули', 'Other modules')}</h2>` : ''}
    <div class="ready-solutions-grid">${cards}</div>
  </section>`;
}

export const offerPages = {
  'fintech/': {
    icon: 'server', service: 'custom', tier: 'medium',
    ru: {
      label: 'FinTech',
      title: 'Разработка FinTech-решений для компаний',
      description: 'Виртуальные карты через API эмитента, платёжные кабинеты и программное обеспечение для биржевых и обменных платформ.',
      features: [
        ['Виртуальные карты и платежи', 'Интегрируем API вашего банка или эмитента. Разрабатываем кабинет держателя карты с запросом на выпуск, управлением картами и историей операций. Подключаем платежи через выбранного провайдера.'],
        ['Балансы и сверка', 'Отображаем балансы и статусы платежей по данным провайдеров, принимаем обновления через вебхуки и готовим сверку операций по выпискам.'],
        ['ПО для биржевых и обменных платформ', 'Разрабатываем интерфейсы котировок и заявок, подключаем поставщиков ликвидности, операторов исполнения и хранения активов. По требованиям проекта интегрируем проверку клиентов и контроль операций на стороне согласованных операторов.'],
      ],
      process: 'Начинаем с требований, распределения ролей и проверки API партнёров. В тестовой среде проверяем основной сценарий, статусы и сверку. По результатам пилота согласуем объём работ и условия запуска.',
      faq: [
        ['Кто выпускает карты и проводит операции?', 'Карты выпускает банк или эмитент. Платежи, исполнение заявок и хранение активов выполняют подключённые операторы в рамках своих полномочий. Devlarion разрабатывает интерфейсы и интеграции.'],
        ['Что нужно для подготовки сметы?', 'Опишите сценарий, рынок запуска и роль партнёров. Если провайдеры уже выбраны, укажите доступные API, тестовые среды и требования к журналу операций.'],
      ],
    },
    en: {
      label: 'FinTech',
      title: 'FinTech software development',
      description: 'Virtual cards through an issuer’s API, payment dashboards and software for trading and exchange platforms.',
      features: [
        ['Virtual cards and payments', 'We integrate with your bank’s or issuer’s API and build cardholder portals with issuance requests, card controls and activity history. We connect payments through your chosen provider.'],
        ['Balances and reconciliation', 'We display balances and payment statuses from provider records, handle updates through webhooks and reconcile transactions against statements.'],
        ['Trading and exchange software', 'We build interfaces for quotes and orders and connect liquidity, execution and custody providers. Where the project requires it, we integrate identity checks and transaction monitoring with the relevant operators.'],
      ],
      process: 'We start with requirements, responsibilities and a review of partner APIs. We test the core workflow, status updates and reconciliation in a sandbox. After the pilot, we agree on scope and launch conditions.',
      faq: [
        ['Who issues cards and handles operations?', 'The bank or issuer issues cards. Payment, execution and custody operators perform their respective functions. Devlarion develops the interfaces and integrations.'],
        ['What do you need to prepare a quote?', 'Describe the workflow, launch market and partner roles. If you have selected providers, share the available APIs, test environments and requirements for transaction records.'],
      ],
    },
  },
  'edtech/': {
    icon: 'layers', service: 'custom', tier: 'medium',
    ru: {
      label: 'EduTech',
      title: 'Разработка EduTech-решений для школ и онлайн-курсов',
      description: 'Системы управления обучением, кабинеты педагогов, учеников и родителей, задания, оценки, отчёты и оплата курсов.',
      features: [
        ['Платформа обучения', 'Разрабатываем LMS с курсами, группами и расписанием. Педагоги назначают и проверяют задания, ученики сдают работы и смотрят обратную связь.'],
        ['Роли, оценки и отчёты', 'Настраиваем доступы педагогов, учеников, родителей и администраторов. Добавляем журнал оценок, отчёты о прогрессе и уведомления.'],
        ['Оплата и интеграции', 'Подключаем платёжного провайдера заказчика, настраиваем доступ к курсам и связываем платформу с существующими сервисами. Для совместимых учебных инструментов используем LTI 1.3 там, где это подходит проекту.'],
      ],
      process: 'Согласуем учебный сценарий, роли, требования к доступам и интеграции. Проводим пилот с одной группой, проверяем задания, обратную связь и отчёты. Перед запуском готовим инструкции и план сопровождения.',
      faq: [
        ['Можно подключить существующую LMS?', 'Проверим API и поддержку LTI 1.3. Вместе выберем, какие задания, оценки или данные о группах должны передаваться между системами.'],
        ['Кто видит оценки и отчёты?', 'Доступ определяется ролью. Например, ученик видит свой прогресс, педагог видит данные своей группы, а родитель получает отчёт по своему ребёнку, если это предусмотрено проектом.'],
      ],
    },
    en: {
      label: 'EduTech',
      title: 'EduTech software for schools and online courses',
      description: 'Learning management systems, portals for teachers, learners and parents, assignments, grades, reports and course payments.',
      features: [
        ['Learning management platform', 'We build an LMS with courses, groups and schedules. Teachers assign and mark work, while learners submit it and view feedback.'],
        ['Roles, grades and reports', 'We set up access for teachers, learners, parents and administrators, with a gradebook, progress reports and notifications.'],
        ['Payments and integrations', 'We connect your payment provider, set up course access and integrate with existing systems. Where the project calls for it, we connect compatible learning tools through LTI 1.3.'],
      ],
      process: 'We agree on the learning workflow, roles, access requirements and integrations. We pilot with one group and check assignments, feedback and reports. We prepare handover instructions and a support plan for launch.',
      faq: [
        ['Can you connect to our existing LMS?', 'We review API and LTI 1.3 support, then agree on which assignments, grades or group records should move between systems.'],
        ['Who can see grades and reports?', 'Access follows each user’s role. A learner sees their own progress, a teacher sees their group, and a parent can receive a report on their child where the project includes that feature.'],
      ],
    },
  },
  'ai-assistant/': {
    service: 'assistant', tier: 'small', partnership: true, goal: 'offer_assistant',
    ru: {
      title: 'ИИ-ассистент для сайта и заявок',
      description: 'Ассистент отвечает по вашей базе знаний, уточняет запрос и передаёт заявку с контекстом в CRM.',
      process: 'Например, покупатель просит рассчитать доставку, а в базе нет тарифа для его города. Ассистент уточняет адрес и вес заказа, передаёт вопрос менеджеру и сохраняет контекст в CRM. Перед запуском проверяем такие ситуации на ваших примерах.',
      faq: [
        ['Какие данные нужны для запуска?', 'Описание услуг, действующие ответы на частые вопросы и правила передачи заявки менеджеру.'],
        ['Можно подключить нашу CRM?', 'Да, если ваша CRM поддерживает нужный обмен данными. До работ согласуем поля заявки, доступы и обработку повторных обращений.'],
      ],
    },
    en: {
      title: 'AI assistant for website enquiries',
      description: 'An assistant answers from your knowledge base, clarifies requests and sends enquiries with context to your CRM.',
      process: 'Suppose a customer asks for a delivery quote and their town has no listed rate. The assistant asks for the address and order weight, then sends the question and context to a manager via CRM. We test cases like this with your examples before launch.',
      faq: [
        ['What information is needed to get started?', 'A list of services, existing FAQ answers and rules for routing enquiries to staff.'],
        ['Can you connect our CRM?', 'Yes, when your CRM supports the required exchange. We agree on enquiry fields, access and handling of duplicate requests before work begins.'],
      ],
    },
  },
  'telegram-bot/': {
    service: 'automation', tier: 'small', partnership: true, goal: 'offer_bot', example: ['Kitchen Showroom', 'work/kitchens/'],
    ru: {
      title: 'Боты для Telegram и MAX',
      description: 'Бот помогает принять заявку, забронировать время, показать каталог или оформить заказ в мессенджере.',
      process: 'Начинаем с одного сценария, проверяем сообщения и шаги, настраиваем уведомление менеджеру. Для каталога и оплаты можно добавить мини-приложение.',
      faq: [
        ['На каких платформах можно запуститься?', 'Выбираем Telegram, MAX или другую согласованную платформу с учётом нужных функций и требований к публикации.'],
        ['Что входит в стартовый пакет?', 'Одна платформа, меню, один сценарий и уведомление менеджеру. Каталог, оплата и подключение CRM оцениваются по составу работ.'],
      ],
    },
    en: {
      title: 'Telegram and MAX bots',
      description: 'A bot can capture enquiries, take bookings, show a catalogue or accept orders in a messenger.',
      process: 'We start with one workflow, test the messages and steps, then set up notifications for staff. A mini app can add catalogue browsing and checkout.',
      faq: [
        ['Which platforms can I launch on?', 'We choose Telegram, MAX or another suitable platform based on the functions you need and publishing requirements.'],
        ['What is included in the starter package?', 'One platform, a menu, one workflow and a staff notification. Catalogue, payments and CRM integration are quoted by scope.'],
      ],
    },
  },
  'website/': {
    service: 'landing', tier: 'small', partnership: true, goal: 'offer_website', example: ['Orient Logic', 'work/orient-logic/'],
    ru: {
      title: 'Разработка и редизайн сайтов для бизнеса',
      description: 'Сравните сайт с Telegram-ботом и лендинг на заказ. При редизайне спланируем перенос контента, старых ссылок и форм заявок.',
      process: 'Согласуем структуру и прототип. После утверждения дизайна проверим страницу на телефоне и компьютере, подключим домен и передадим инструкцию. Если адрес услуги меняется, например с /old/ на /service/, посетитель по старой ссылке попадёт сразу на новую страницу.',
      faq: [
        ['Что входит в стартовую цену?', 'Одна адаптивная страница до пяти блоков, одна форма заявки и передача обращения в один канал.'],
        ['Можно ли подключить каталог, CRM или оплату?', 'Да. Состав страниц, интеграции и доступы уточняем на разборе задачи и оцениваем отдельно.'],
      ],
    },
    en: {
      title: 'Website development and redesign',
      description: 'Launch or update a website with enquiry forms, analytics and content editing.',
      process: 'We agree on a prototype, test the design on mobile and desktop, connect your domain and hand over a guide. If a service moves from /old/ to /service/, visitors following the old link reach the new page directly.',
      faq: [
        ['What is included at the starting price?', 'One responsive page with up to five sections, an enquiry form and routing to one channel.'],
        ['Can you add a catalogue, CRM or payments?', 'Yes. We review the required pages, integrations and access and quote that work separately.'],
      ],
    },
  },
};

function renderOfferChoices(lang, service, home, estimate, price) {
  const t = (ru, en) => pick(lang, ru, en);
  const redesign = `${home}?service=design&tier=medium#quiz`;
  const start = `${home}start/`;
  const kitchen = `${home}work/kitchens/`;
  const growth = `${home}business/#package-growth`;
  let heading, rows;
  if (service === 'landing') {
    heading = t('Какой сайт вам нужен?', 'Which website fits your needs?');
    rows = [
      [t('Готовый сайт и Telegram-бот', 'Ready-made site and Telegram bot'),
        t('Выберите дизайн и пришлите тексты и фото. Соберём страницу до пяти блоков и настроим уведомления о заявках в Telegram. Срок — 1–3 дня.',
          'Choose a design and send your copy and photos. We set up a page with up to five sections and Telegram alerts for enquiries in 1–3 days.'),
        start, t('Выбрать дизайн', 'Choose a design'), 'offer_website_start', packageBasePrice, true],
      [t('Лендинг на заказ', 'Custom landing page'),
        t('Спроектируем страницу под вашу услугу. В базовую смету входят до пяти блоков, одна форма и один канал для заявок. Срок — от недели.',
          'We design the page around your service. The base quote covers up to five sections, one form and one enquiry channel. Allow at least a week.'),
        estimate, t('Рассчитать лендинг', 'Estimate a landing page'), 'offer_website_custom', price],
      [t('Редизайн сайта', 'Website redesign'),
        t('Сначала изучим действующий сайт. Сохраним нужные адреса, для изменённых составим карту 301-редиректов. Перед запуском проверим переходы и отправку форм.',
          'We review the current site, keep useful URLs and map 301 redirects for the rest. We test links and form submissions before launch.'),
        redesign, t('Оценить редизайн', 'Estimate a redesign'), 'offer_website_migration'],
    ];
  } else if (service === 'assistant') {
    heading = t('Подключить ассистента или собрать систему?', 'An assistant or a complete system?');
    rows = [
      [t('Ассистент для заявок', 'Enquiry assistant'),
        t('Один канал и одна база знаний. Ассистент уточняет детали и передаёт их в вашу CRM. Проверим совместимость до старта. Срок — 2–4 недели.',
          'One channel and one knowledge base. The assistant collects details and sends them to your CRM. We check compatibility first. Allow 2–4 weeks.'),
        estimate, t('Рассчитать ассистента', 'Estimate an assistant'), 'offer_assistant_standalone', price],
      [t('Пакет «Рост»', 'Growth bundle'),
        t('Если вы запускаете продажи с нуля, объединим сайт, ассистента, CRM и личный кабинет. Срок зависит от числа страниц, ролей и интеграций.',
          'Starting from scratch? We connect a website, assistant, CRM and client portal. Timing depends on the pages, roles and integrations.'),
        growth, t('Состав пакета', 'See package details'), 'offer_assistant_growth', packageStartingPrice('growth')],
    ];
  } else if (service === 'automation') {
    heading = t('Что будет делать бот?', 'What should the bot do?');
    rows = [
      [t('Запись на услугу', 'Book an appointment'),
        t('Клиент выбирает услугу, предлагает время и оставляет контакт. Менеджер получает заявку и подтверждает запись. На один сценарий в Telegram или MAX ориентируйтесь на 5–7 дней.',
          'The client picks a service, suggests a time and shares contact details. A team member confirms the booking. Allow 5–7 days for one workflow in Telegram or MAX.'),
        estimate, t('Рассчитать бота', 'Estimate a bot'), 'offer_bot_booking', price],
      [t('Подбор товара в MAX', 'Choose a product in MAX'),
        t('В проекте для мебельного салона продавец получает выбранную кухню, фото и расчёт в одной заявке. Каталог и визуализацию оцениваем отдельно.',
          'In our showroom project the sales team receives the kitchen selection, photo and estimate in one enquiry. We quote catalogues and visualisations separately.'),
        kitchen, t('Посмотреть путь заявки', 'Follow the enquiry'), 'offer_bot_showroom'],
    ];
  } else return '';

  return `<section class="offer-choices">
    <h2>${heading}</h2>
    ${rows.map(([title, detail, href, action, goal, rub, fixed]) => `<article>
      <div><h3>${title}</h3>${fixed
        ? `<p class="solution-scope" data-region-price-row><span data-region-price="${rub}">${formatStartingPrice(rub, lang)}</span></p>`
        : startingPriceLine(lang, rub)}</div>
      <p>${detail}</p>
      <a class="link" href="${markup(href)}" data-goal="${goal}">${action} <span aria-hidden="true">→</span></a>
    </article>`).join('')}
  </section>`;
}

export function renderOfferPage(lang, route, home, pricingOverrides = {}, asset = '/assets/') {
  const { service, tier, option, example, goal } = offerPages[route];
  const { title, description, features, process, faq } = offerPages[route][lang];
  const price = startingPrice(service, tier, pricingOverrides);
  const estimate = new URL(home);
  estimate.searchParams.set('service', service);
  estimate.searchParams.set('tier', tier);
  if (option) estimate.searchParams.set('options', option);
  if (features) estimate.searchParams.set('utm_campaign', route.slice(0, -1));
  estimate.hash = 'quiz';
  const contactLabel = service === 'custom'
    ? pick(lang, 'Запросить индивидуальную смету', 'Request a tailored quote')
    : pick(lang, 'Рассчитать проект', 'Estimate a project');
  const visual = renderStudioFilm(lang, route, asset) || motionArt(route);
  const intro = `<a class="link" href="${home}${features ? '#companies' : 'services/'}">${features ? pick(lang, 'Решения для компаний', 'Company solutions') : pick(lang, 'Все услуги', 'All services')}</a>
    <h1>${title}</h1>
    <p class="intro">${description}</p>
    ${startingPriceLine(lang, price)}
    ${price == null ? '' : '<p data-region-note hidden></p>'}
    <div class="actions">
      <a class="button" href="${markup(estimate)}"${goal ? ` data-goal="${goal}_quote"` : ''}>${contactLabel}</a>
      ${service === 'landing' ? `<a class="link" href="${markup(home)}?service=design&amp;tier=medium#quiz" data-goal="offer_website_redesign">${pick(lang, 'Рассчитать редизайн', 'Estimate a redesign')}</a>` : ''}
      ${example ? `<a class="link offer-example" href="${markup(new URL(example[1], home))}" data-goal="${goal}_case">${pick(lang, 'Пример', 'Example')} · ${exampleTitle(lang, example)}</a>` : ''}
    </div>`;
  return `<div class="wrap sub offer-page">
    <div class="offer-intro"><div>${intro}</div>${visual}</div>
    ${renderOfferChoices(lang, service, home, estimate, price)}
    ${offerPages[route].partnership ? renderPartnership(lang, home) : ''}
    ${features ? `<h2>${pick(lang, 'Что разрабатываем', 'What we build')}</h2>
      <dl>${features.map(([name, detail]) => `<dt>${name}</dt><dd>${detail}</dd>`).join('')}</dl>` : ''}
    <h2>${pick(lang, 'Как проходит работа', 'How we work')}</h2>
    <p>${process}</p>
    <h2>${pick(lang, 'Частые вопросы', 'Frequently asked questions')}</h2>
    <dl>${faq.map(([question, answer]) => `<dt>${question}</dt><dd>${answer}</dd>`).join('')}</dl>
  </div>`;
}

function exampleTitle(lang, [name, path]) {
  return lang === 'ru' && path === 'work/kitchens/' ? 'Салон «Интерьер»' : name;
}
