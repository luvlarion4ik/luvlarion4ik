// Enterprise: корпоративный ИИ в российском контуре, железо, отраслевые страницы и магазин услуг.
// Правила: не обещаем «сертификат соответствия 152-ФЗ», смоделированные кейсы помечаем,
// цены железа — по запросу (поставка под заказ через партнёров).
import { renderStudioFilm } from './studio-film.mjs';
import { offerPages } from './solutions.mjs';
import { esc } from './site.mjs';
import { renderGrowthMapServiceButton } from './growth-map.mjs';
import { packageStartingPrice, startingPrice } from './pricing.mjs';
import { parts, segments as segmentPages } from './segments.mjs';
import { renderShop, hardware, deviceArt } from './shop.mjs';
import { shopModelPath, shopProductImage } from './shop-visuals.mjs';
import { directions, scenarios, beforeOrder } from './directions.mjs';
import { renderStudioOffers } from './studio-offers.mjs';

const { hero, trustStrip, renderCapacity, renderFAQ, section, priceMarkup, estimateLink, telegramLink, pick } = parts;

// ---------- Штрафы по ст. 13.11 КоАП (ред. 420-ФЗ, действуют с 30.05.2025) ----------
const fines = {
  ru: {
    title: 'Штрафы за утечку персональных данных',
    lead: 'Штрафы по статье 13.11 КоАП для компаний с 30 мая 2025 года. Это суммы за одно нарушение, без учёта исков клиентов, проверок и потери репутации.',
    rows: [
      ['Утечка данных 1–10 тыс. человек', '3–5 млн ₽'],
      ['Утечка данных 10–100 тыс. человек', '5–10 млн ₽'],
      ['Утечка данных более 100 тыс. человек', '10–15 млн ₽'],
      ['Утечка специальных категорий (например, данные о здоровье)', 'до 15 млн ₽'],
      ['Утечка биометрических данных', 'до 20 млн ₽'],
      ['Не уведомили Роскомнадзор об утечке', '1–3 млн ₽'],
      ['Повторная утечка', '1–3% выручки, от 20 до 500 млн ₽'],
    ],
    head: ['Нарушение', 'Штраф для компании'],
    note: 'Источник: ст. 13.11 КоАП РФ в редакции Федерального закона № 420-ФЗ. Это справочная информация, а не юридическая консультация: точная квалификация зависит от обстоятельств.',
  },
  en: {
    title: 'Fines for personal data breaches',
    lead: 'Fines under Article 13.11 of the Russian Code of Administrative Offences for companies since 30 May 2025. These are amounts per violation, before customer claims, inspections and reputational damage.',
    rows: [
      ['Leak of data on 1,000–10,000 people', 'RUB 3–5 million'],
      ['Leak of data on 10,000–100,000 people', 'RUB 5–10 million'],
      ['Leak of data on more than 100,000 people', 'RUB 10–15 million'],
      ['Leak of special categories (e.g. health data)', 'up to RUB 15 million'],
      ['Leak of biometric data', 'up to RUB 20 million'],
      ['Failure to notify Roskomnadzor of a leak', 'RUB 1–3 million'],
      ['Repeat leak', '1–3% of revenue, RUB 20–500 million'],
    ],
    head: ['Violation', 'Fine for a company'],
    note: 'Source: Article 13.11 of the Russian Code of Administrative Offences as amended by Federal Law No. 420-FZ. For reference only, not legal advice.',
  },
};

function renderFines(lang) {
  const f = fines[lang];
  return `<section id="data-protection-fines" class="section wrap audience-section audience-loss fines">
    <h2>${esc(f.title)}</h2><p class="loss-lead">${esc(f.lead)}</p>
    <div class="bundle-table fines-table" role="table"><div role="row" class="bundle-row bundle-head">${f.head.map(c => `<span role="columnheader">${esc(c)}</span>`).join('')}</div>
    ${f.rows.map(([a, b]) => `<div role="row" class="bundle-row"><span role="rowheader">${esc(a)}</span><span role="cell" data-label="${esc(f.head[1])}">${esc(b)}</span></div>`).join('')}</div>
    <p class="audience-note-line">${esc(f.note)}</p>
  </section>`;
}

// ---------- Карточки ----------
function cards(lang, ctx, items, opts = {}) {
  return `<div class="service-grid audience-packages${opts.cls ? ' ' + opts.cls : ''}">${items.map(item => {
    const rubles = item.rub ?? (item.price ? packageStartingPrice(item.price, ctx.pricing) : null);
    const price = rubles == null
      ? `<p class="audience-price">${esc(item.priceLabel ?? pick(lang, 'По запросу', 'On request'))}</p>`
      : `<p class="audience-price" data-region-price-row>${priceMarkup(lang, rubles, item.suffix ?? '')}</p>`;
    return `<article>${item.badge ? `<small class="pack-badge">${esc(item.badge)}</small>` : ''}<h3>${esc(item.title)}</h3>${item.text ? `<p>${esc(item.text)}</p>` : ''}${price}
      ${item.items ? `<ul class="package-includes">${item.items.map(i => `<li><span aria-hidden="true">✓</span>${esc(i)}</li>`).join('')}</ul>` : ''}
      <div class="package-action"><a class="btn" href="${telegramLink(lang, ctx, opts.label ?? 'Devlarion', item.title)}">${pick(lang, 'Обсудить', 'Discuss')}</a></div></article>`;
  }).join('')}</div>`;
}

function grid(items) {
  return `<div class="loss-grid">${items.map(([title, text]) => `<article><h3>${esc(title)}</h3><p>${esc(text)}</p></article>`).join('')}</div>`;
}

function steps(items) {
  return `<ol class="bundle-flow" style="--n:${items.length}">${items.map(([t, d], i) => `<li style="--i:${i}"><span class="bundle-node">${i + 1}</span><strong>${esc(t)}</strong><span>${esc(d)}</span></li>`).join('')}</ol>`;
}

function links(lang, ctx, routes) {
  return `<div class="audience-related audience-cross">${routes.map(route => {
    const page = enterprisePages.find(p => p.route === route) ?? segmentPages.find(p => p.route === route);
    const offer = offerPages[route]?.[lang];
    const label = page ? page[lang].label : offer?.title ?? route;
    const text = page ? page[lang].card : offer?.description ?? '';
    return `<a href="${ctx.home}${route}"><strong>${esc(label)} <span aria-hidden="true">→</span></strong><span>${esc(text)}</span></a>`;
  }).join('')}</div>`;
}

function close(lang, page, ctx, title, text) {
  return `<section class="section wrap audience-section audience-contact audience-close"><h2>${esc(title)}</h2><p>${esc(text)}</p>
    <div class="actions"><a class="button" href="${telegramLink(lang, ctx, page[lang].label)}">${pick(lang, 'Написать в Telegram', 'Message us on Telegram')}</a>
    <a class="ghost" href="${ctx.home}shop/">${pick(lang, 'Открыть магазин услуг', 'Open the service shop')}</a></div></section>`;
}

const industries = ['industries/legal/', 'industries/clinics/', 'industries/finance/', 'industries/operations/', 'industries/contact-centers/'];

// ---------- Данные страниц ----------
const page = (route, icon, estimateServices, ru, en, extra = {}) => ({ route, icon, starting: null, estimateServices, estimateTier: 'medium', related: [], ru, en, ...extra });

const industry = (slug, ru, en) => page('industries/' + slug + '/', 'ai', ['private-ai', 'assistant'], ru, en, { industry: true });

export const enterprisePages = [
  page('private-ai/', 'server', ['private-ai', 'assistant'], {
    eyebrow: 'Размещение в России',
    label: 'Корпоративный ИИ',
    card: 'LLM, RAG, распознавание документов и речи на серверах в России.',
    title: 'Корпоративный ИИ',
    description: 'Настроим поиск по документам и расшифровку встреч в выделенном контуре. Вы решаете, кто получит доступ к данным, и можете проверить историю запросов.',
    tags: ['Серверы в России', 'Изоляция данных', 'Журнал запросов', 'OpenAI-совместимый API'],
    whyTitle: 'Что проверить при выборе ИИ-сервиса',
    why: [
      ['Кто получает данные из запросов', 'Текст и документы из запросов обрабатывает внешний провайдер. Уточните, в какой стране он это делает.'],
      ['Где обрабатываются данные', 'Для проверки пригодятся документы о размещении серверов и журнал обработки запросов.'],
      ['Что влечёт утечка данных', 'За повторную утечку персональных данных штраф может составлять долю выручки.'],
      ['Используются ли запросы для обучения', 'Проверьте в условиях тарифа, может ли провайдер использовать ваши запросы для обучения.'],
    ],
    tiersTitle: 'Три формата',
    tiers: [
      { title: 'Local AI API', badge: 'Старт', text: 'Общая GPU-инфраструктура в РФ с изоляцией клиентов и OpenAI-совместимым API. Подключение к вашей CRM или сайту.', rub: 30000, items: ['Локальные модели (например, Qwen)', 'API-ключи и лимиты', 'Базовое подтверждение размещения', 'Оплата за запросы'] },
      { title: 'Private AI Cloud', badge: 'Выделенные ресурсы', text: 'Выделенная инфраструктура для одной компании: свои GPU, сеть, хранилище и ключи.', rub: 100000, items: ['Корпоративный RAG по вашим документам', 'Изолированные GPU и сеть', 'Мониторинг внутри контура', 'Интеграции и сопровождение'] },
      { title: 'Verified Enterprise AI', badge: 'С аудитом', text: 'Выделенный контур с журналом каждого запроса, документами по ИБ и независимой проверкой.', priceLabel: 'Индивидуальная смета', items: ['Подписанный журнал обработки', 'Пакет документов для службы ИБ', 'Независимый аудит', 'SLA в договоре'] },
    ],
    proofTitle: 'Как подтверждаем, что обработка в России',
    proof: [
      ['Размещение', 'Договор с российским ЦОД, площадка, идентификаторы оборудования. Документы того типа, что перечислены в разъяснениях Роскомнадзора о подтверждении локализации.'],
      ['Технический контроль', 'Запрет внешних LLM API, ограничение исходящего трафика, базы, мониторинг и резервные копии внутри контура.'],
      ['Журнал запросов', 'Для каждого запроса — ID, время, модель и вычислительный узел. Записи защищены от незаметного изменения, отчёт можно выгрузить.'],
    ],
    evidence: { title: 'Пример записи об обработке запроса', rows: [['ID запроса', 'req_8a72f1c'], ['Модель', 'Qwen 32B, локальный запуск'], ['Регион', 'Российская Федерация'], ['Узел', 'ru-cluster-01 / gpu-04'], ['Внешние LLM API', 'Не используются в конфигурации'], ['Статус', 'Демонстрационные данные']], note: 'Данные приведены для примера. Рабочий отчёт фиксирует, где обработан запрос. Он не заменяет сертификаты Роскомнадзора или ФСТЭК и правовую оценку.' },
    servicesTitle: 'Настройка и сопровождение',
    services: [
      { title: 'Настройка API и интеграция', rub: 30000, items: ['Подключение к CRM, сайту, МИС', 'Ключи и роли доступа'] },
      { title: 'Корпоративный RAG', rub: 100000, items: ['Поиск по документам компании', 'Ответы со ссылками на источник'] },
      { title: 'Подбор и дообучение модели', price: ['fine-tuning', 'small'], items: ['Выбор модели под задачу и оборудование', 'Дообучение на ваших данных'] },
      { title: 'Распознавание документов и речи', priceLabel: 'По смете', items: ['OCR договоров и заявлений', 'Расшифровка звонков'] },
      { title: 'Аудит данных и 152-ФЗ', price: ['security', 'small'], items: ['Карта потоков персональных данных', 'План мер защиты'] },
      { title: 'Сопровождение ИИ-сервиса', rub: 30000, suffix: ' / мес.', items: ['Обновления моделей', 'Мониторинг и поддержка'] },
    ],
    legal: 'Сам по себе российский сервер не делает обработку законной: основания обработки, согласия и меры защиты остаются на стороне оператора. Мы обеспечиваем инфраструктуру и доказательную базу, а юридическую часть помогаем выстроить с профильными специалистами.',
    closeTitle: 'Начнём с бесплатной диагностики',
    closeText: 'Разберём вашу задачу и требования к данным. Предложим подключение по API или выделенную инфраструктуру.',
    faq: [
      ['Это сертификат соответствия 152-ФЗ?', 'Нет. Мы подтверждаем факты: где размещена инфраструктура и как обрабатывались запросы. Соответствие процессов компании закону оценивается отдельно.'],
      ['Можно ли развернуть у нас, без интернета?', 'Да. Подбираем модель под ваше оборудование и разворачиваем в вашем контуре. Оборудование рассчитываем отдельно.'],
      ['Какие модели используете?', 'Открытые модели, которые можно запускать локально, например семейство Qwen. Выбор зависит от задачи, языка и железа.'],
    ],
  }, {
    eyebrow: 'Hosted in Russia',
    label: 'Private AI',
    card: 'Language models, document processing and speech recognition on servers in Russia.',
    title: 'Private AI for your company',
    description: 'We set up document search and meeting transcription on dedicated infrastructure. You control access to your data and can review the request history.',
    tags: ['Hosted in Russia', 'Private inference', 'Processing audit', 'OpenAI-compatible API'],
    whyTitle: 'What to check when choosing an AI service',
    why: [
      ['Who receives the data in your requests', 'An external provider processes any text and documents you submit. Check which country handles that processing.'],
      ['Where processing takes place', 'Hosting documents and request logs help security teams verify where processing takes place.'],
      ['What happens after a data breach', 'Under Russian law, a fine for a repeat personal data breach can be a percentage of revenue.'],
      ['Whether the provider uses requests for training', 'Check whether your plan allows the provider to use your requests for training.'],
    ],
    tiersTitle: 'Three formats',
    tiers: [
      { title: 'Local AI API', badge: 'Start', text: 'Shared GPU infrastructure in Russia with client isolation and an OpenAI-compatible API.', rub: 30000, items: ['Local models (e.g. Qwen)', 'API keys and limits', 'Basic hosting evidence', 'Pay per request'] },
      { title: 'Private AI Cloud', badge: 'Dedicated resources', text: 'Dedicated infrastructure for one company: its own GPUs, network, storage and keys.', rub: 100000, items: ['Corporate RAG on your documents', 'Isolated GPUs and network', 'Monitoring inside the perimeter', 'Integrations and support'] },
      { title: 'Verified Enterprise AI', badge: 'With an audit', text: 'Dedicated infrastructure with logs for every request, security documents and independent review.', priceLabel: 'Custom quote', items: ['Signed processing log', 'Security documentation pack', 'Independent audit', 'SLA in the contract'] },
    ],
    proofTitle: 'How we document processing in Russia',
    proof: [
      ['Hosting', 'A contract with a Russian data centre, site details and hardware identifiers — the kind of documents listed in Roskomnadzor’s guidance on proving localisation.'],
      ['Technical controls', 'No external LLM APIs, restricted outbound traffic, databases, monitoring and backups inside the perimeter.'],
      ['Request log', 'For each request: ID, time, model and compute node. Records are tamper-evident and can be exported.'],
    ],
    evidence: { title: 'Sample processing record', rows: [['Request ID', 'req_8a72f1c'], ['Model', 'Qwen 32B, local inference'], ['Region', 'Russian Federation'], ['Node', 'ru-cluster-01 / gpu-04'], ['External LLM APIs', 'Not used in this configuration'], ['Status', 'Demo data']], note: 'These are sample records. A live report records where a request was processed. It does not replace a Roskomnadzor or FSTEC certificate or a legal assessment.' },
    servicesTitle: 'Set-up and support',
    services: [
      { title: 'API set-up and integration', rub: 30000, items: ['Connect CRM, website or clinical systems', 'Keys and access roles'] },
      { title: 'Corporate RAG', rub: 100000, items: ['Search across company documents', 'Answers with source links'] },
      { title: 'Model selection and fine-tuning', price: ['fine-tuning', 'small'], items: ['Model chosen for the task and hardware', 'Fine-tuning on your data'] },
      { title: 'Document and speech recognition', priceLabel: 'Quoted', items: ['OCR for contracts and claims', 'Call transcription'] },
      { title: 'Data review under Russian Law 152-FZ', price: ['security', 'small'], items: ['Personal-data flow map', 'Protection plan'] },
      { title: 'AI service support', rub: 30000, suffix: ' / month', items: ['Model updates', 'Monitoring and support'] },
    ],
    legal: 'A Russian server alone does not make processing lawful: legal grounds, consent and protection measures remain the operator’s responsibility. We provide the infrastructure and the evidence, and help build the legal side with specialists.',
    closeTitle: 'Start with a free discovery call',
    closeText: 'We review the task and where your data must be processed, then propose an API or dedicated infrastructure. Tell us if the deployment must stay in your own environment.',
    faq: [
      ['Is this a 152-FZ compliance certificate?', 'No. We document where the infrastructure is and how requests were processed. Whether your processes comply with the law is assessed separately.'],
      ['Can you deploy on our premises without internet?', 'Yes. We size the model for your hardware and deploy it in your environment. Hardware is quoted separately.'],
      ['Which models do you use?', 'Open models that run locally, such as the Qwen family. The choice depends on the task, language and hardware.'],
    ],
  }),

  page('hardware/', 'server', ['private-ai'], {
    eyebrow: 'Железо для ИИ',
    label: 'GPU-серверы и DGX',
    card: 'Покупка или аренда GPU-серверов с нашей настройкой под вашу модель.',
    title: 'GPU-серверы и DGX с настройкой',
    description: 'Подбираем сервер под вашу модель ИИ. Поставляем через партнёров или настраиваем арендованные мощности в российском ЦОД.',
    optionsTitle: 'Поставка или аренда',
    options: [
      { title: 'Покупка', text: 'Сервер ставится на ваш баланс и в вашу серверную или ЦОД. Подходит, если данные нельзя выносить даже к подрядчику.', items: ['Подбор конфигурации под модель', 'Поставка под заказ через партнёров', 'Монтаж и запуск', 'Документы для подтверждения размещения'] },
      { title: 'Аренда', text: 'Подберём почасовой тариф для пилота или помесячный для постоянной нагрузки в российском ЦОД партнёра.', items: ['Выделенные GPU под вашу компанию', 'Изолированная сеть и хранилище', 'Масштабирование по мере роста', 'Договор аренды с площадкой в РФ'] },
    ],
    includedTitle: 'Что входит в нашу настройку',
    included: [
      ['Подбор модели и оборудования', 'Считаем, какая модель решит задачу и сколько видеопамяти ей нужно, чтобы не переплачивать за лишние GPU.'],
      ['Размещение нейросети', 'Разворачиваем inference-сервер, API, очереди и мониторинг. Модель отвечает вашим системам с первого дня.'],
      ['Дообучение', 'Адаптируем модель под ваши документы, термины и стиль ответов.'],
      ['Сопровождение', 'Обновляем модели, следим за нагрузкой и безопасностью, реагируем по SLA.'],
    ],
    lineupNote: 'Конкретные модели, сроки поставки и цены зависят от доступности у партнёров. Называем их после подбора конфигурации.',
    closeTitle: 'Подберём сервер под вашу нагрузку',
    closeText: 'Опишите задачу и объём данных. Предложим конфигурацию, вариант покупки или аренды и смету на настройку.',
    faq: [
      ['Что выгоднее: купить или арендовать?', 'Аренда — чтобы быстро начать и проверить спрос. Покупка — когда нагрузка стабильная и данные нельзя выносить за ваш периметр.'],
      ['Вы сами производите серверы?', 'Нет. Поставляем под заказ через партнёров и отвечаем за подбор, настройку и запуск.'],
      ['Можно ли использовать уже купленное железо?', 'Да. Проверим конфигурацию и развернём на ней модель.'],
    ],
  }, {
    eyebrow: 'Hardware for AI',
    label: 'GPU servers and DGX',
    card: 'Buy or rent GPU servers, set up for your model.',
    title: 'GPU servers and DGX with setup',
    description: 'We select a server for your AI model and supply it through partners or configure rented capacity in a Russian data centre.',
    optionsTitle: 'Purchase or rental',
    options: [
      { title: 'Purchase', text: 'The server goes on your balance sheet and into your server room or data centre.', items: ['Configuration sized to the model', 'Supply to order through partners', 'Installation and launch', 'Documents evidencing location'] },
      { title: 'Rental', text: 'We can arrange an hourly rate for a pilot or a monthly plan for steady workloads in a partner’s Russian data centre.', items: ['Dedicated GPUs for your company', 'Isolated network and storage', 'Scale as you grow', 'Rental contract with a Russian site'] },
    ],
    includedTitle: 'What our set-up includes',
    included: [
      ['Model and hardware sizing', 'We work out which model solves the task and how much GPU memory it needs.'],
      ['Model hosting', 'Inference server, API, queues and monitoring.'],
      ['Fine-tuning', 'We adapt the model to your documents, terms and tone.'],
      ['Support', 'Model updates, load and security monitoring, SLA response.'],
    ],
    lineupNote: 'Exact models, lead times and prices depend on partner availability. We name them after sizing.',
    closeTitle: 'Choose a server for your workload',
    closeText: 'Describe the task and data volume. We will propose a configuration, purchase or rental, and a set-up quote.',
    faq: [
      ['Is it better to buy or rent?', 'Rent to start fast and test demand. Buy when load is steady and data cannot leave your perimeter.'],
      ['Do you manufacture servers?', 'No. We supply to order through partners and handle sizing, set-up and launch.'],
      ['Can you use hardware we already own?', 'Yes. We check the configuration and deploy the model on it.'],
    ],
  }),

  industry('legal', {
    label: 'Юридические компании', card: 'Анализ договоров и судебных документов без передачи данных наружу.',
    title: 'ИИ для работы с договорами и архивом',
    description: 'Анализ договоров, поиск по архиву и черновики правок — в изолированном контуре, где документы одного клиента не видны другим.',
    risks: [['Адвокатская и коммерческая тайна', 'Договоры клиентов нельзя загружать в публичные ИИ-сервисы без риска раскрытия.'], ['Смешение данных клиентов', 'Документы разных доверителей должны быть изолированы друг от друга.'], ['Ответственность за ошибку', 'Итоговое решение и формулировки всегда утверждает юрист, а не модель.']],
    uses: [['Анализ договоров', 'Поиск рисков и противоречий между редакциями.'], ['Поиск по архиву', 'Нужные положения в тысячах документов за секунды.'], ['Черновики правок', 'По внутренним шаблонам фирмы.'], ['Сводки по делу', 'Краткое содержание судебных материалов.']].concat([['Проверка договора по чек-листу фирмы', 'Модель сверяет документ с вашими стандартами и подсвечивает отклонения.'], ['Сравнение редакций', 'Что изменил контрагент — построчно и с комментариями.'], ['Подготовка процессуальных документов', 'Черновики исков, отзывов и претензий по шаблонам фирмы.'], ['Due diligence', 'Разбор сотен документов сделки с реестром рисков.'], ['Ответы на запросы клиентов', 'Ассистент готовит первичный ответ по базе знаний фирмы.'], ['Учёт сроков и задач', 'Извлечение дат и обязательств из договоров в календарь.']]),
    example: { title: 'Корпоративный ИИ для юридической фирмы', task: 'Ускорить анализ конфиденциальных договоров.', solution: 'Изолированный RAG-сервис: загрузка договоров, поиск противоречий, выдержки из шаблонов, черновики правок. Данные клиентов разделены, доступ по корпоративным учётным записям, запросы не используются для обучения чужих моделей.', checks: ['Время первичной проверки договора', 'Быстрый поиск положений в архиве', 'Доступ по проектам и клиентам', 'Подтверждаемая история обращений к документам'] },
    product: ['Свой ИИ-сервис для других юристов', 'Ваша экспертиза + модель = продукт: сервис проверки договоров, конструктор документов или ассистент для частнопрактикующих юристов. Мы делаем платформу, вы — методологию. Это новый источник дохода, который масштабируется без найма.', ['Подписка для коллег и клиентов', 'Ваши шаблоны и чек-листы внутри', 'Работает на нашей или вашей инфраструктуре']],
    faqExtra: [['Сколько стоит пилот?', 'Пилот на одном процессе — от 220 000 ₽. Точную смету даём после бесплатной диагностики.'], ['Как обучается модель на наших документах?', 'Обычно хватает RAG — поиска по вашим документам. Если нужен особый стиль или терминология, дообучаем модель отдельно, документы при этом не покидают контур.'], ['Можно ли сделать продукт для других юристов?', 'Да. Строим платформу, вы наполняете её методологией и продаёте доступ. Права на продукт закрепляем в договоре.']],
    faq: [['Увидит ли модель документы других клиентов?', 'Нет. Пространства клиентов изолированы, доступ настраивается по проектам.'], ['Кто отвечает за юридический вывод?', 'Юрист. Модель готовит черновик и находит места, требующие внимания.']],
  }, {
    label: 'Law firms', card: 'Contract and litigation analysis without data leaving your perimeter.',
    title: 'AI for contracts and legal archives',
    description: 'Contract analysis, archive search and draft edits in an isolated environment where one client’s documents are never visible to another.',
    risks: [['Privilege and trade secrets', 'Client contracts cannot go into public AI services without disclosure risk.'], ['Mixing client data', 'Different clients’ documents must stay isolated.'], ['Liability for errors', 'A lawyer always approves the final decision and wording.']],
    uses: [['Contract analysis', 'Risks and contradictions between versions.'], ['Archive search', 'The right clause across thousands of documents.'], ['Draft edits', 'Based on the firm’s own templates.'], ['Case summaries', 'Short summaries of court materials.']],
    example: { title: 'Private AI for a law firm', task: 'Speed up analysis of confidential contracts.', solution: 'An isolated RAG service for uploading contracts, spotting contradictions, quoting templates and drafting edits. Client data is separated, access uses corporate accounts and requests never train other models.', checks: ['Time to complete a first-pass contract review', 'Fast clause search across the archive', 'Access by project and client', 'Verifiable document access history'] },
    faq: [['Can the model see other clients’ documents?', 'No. Client spaces are isolated and access is set per project.'], ['Who owns the legal conclusion?', 'The lawyer. The model drafts and flags what needs attention.']],
  }),

  industry('clinics', {
    label: 'Клиники и медицина', card: 'Медкарты, документы и ассистенты врачей в закрытом контуре.',
    title: 'ИИ для работы с документами клиники',
    description: 'Черновики медицинских записей, поиск по документам и ассистент администраторов — без отправки данных пациентов внешним сервисам.',
    risks: [['Специальная категория данных', 'Данные о здоровье — специальная категория по ст. 10 закона № 152-ФЗ, штраф за их утечку до 15 млн ₽.'], ['Врачебная тайна', 'Медицинская информация защищена ст. 13 закона № 323-ФЗ.'], ['Решение принимает врач', 'ИИ готовит черновик, врач проверяет и утверждает документ.']],
    uses: [['Черновики записей приёма', 'Структурирование жалоб, анамнеза и результатов исследований.'], ['Поиск по МИС', 'Внутренний ассистент по базе знаний клиники.'], ['Контроль качества звонков', 'Расшифровка разговоров администраторов.'], ['Обезличенные отчёты', 'Управленческая аналитика без персональных данных.']].concat([['Расшифровка приёма', 'Разговор врача и пациента превращается в структурированную запись.'], ['Подсказки по стандартам', 'Ассистент напоминает о клинических рекомендациях — решение за врачом.'], ['Обработка обращений', 'Запись, перенос и вопросы пациентов без нагрузки на администраторов.'], ['Анализ качества', 'Обезличенная аналитика по обращениям и жалобам.'], ['Документы для страховых', 'Подготовка пакетов документов по шаблонам.'], ['Обучение персонала', 'Ассистент по внутренним регламентам клиники.']]),
    example: { title: 'Закрытая ИИ-инфраструктура для сети клиник', task: 'Автоматизировать работу с документацией, сохранив контроль над данными пациентов.', solution: 'Выделенный LLM-кластер в российском ЦОД, интеграция с МИС через защищённый API. Врачи получают черновики записей приёма, администраторы — RAG-ассистента по базе знаний. Внешние LLM API не используются.', checks: ['Время подготовки черновика медицинской записи', 'Единое управление доступами', 'Выгрузка технических отчётов о запросах', 'Медданные не уходят внешним поставщикам моделей'] },
    product: ['Свой медицинский ИИ-продукт', 'Сеть клиник может превратить свои протоколы и опыт в сервис для других клиник: ассистента документации, сервис записи или базу знаний. Мы делаем технологию и инфраструктуру с учётом требований к медданным, вы — медицинскую часть.', ['Продажа по подписке другим клиникам', 'Ваши протоколы как ценность', 'Инфраструктура в РФ']],
    faqExtra: [['ИИ заменит врача?', 'Нет. Он экономит время на документации и поиске, медицинские решения принимает врач.'], ['Нужна ли регистрация как медизделия?', 'Зависит от функции. Помощь с документацией обычно не требует, диагностические функции — требуют. Определяем на диагностике вместе с юристами.'], ['Сколько стоит пилот?', 'От 220 000 ₽ за один процесс, точнее — после диагностики.']],
    faq: [['ИИ ставит диагнозы?', 'Нет. Он помогает с документацией и поиском, решения принимает врач.'], ['Нужно ли согласие пациентов?', 'Основания обработки определяет клиника как оператор. Мы помогаем выстроить процесс вместе с юристами.']],
  }, {
    label: 'Clinics and healthcare', card: 'Medical records, documents and clinician assistants in a closed perimeter.',
    title: 'AI for clinical documentation',
    description: 'Draft clinical notes, document search and a front-desk assistant, without sending patient data to external services.',
    risks: [['Special-category data', 'Russian Law 152-FZ (Article 10) treats health data as a special category; a leak can cost up to RUB 15 million.'], ['Medical confidentiality', 'Article 13 of Russian Law 323-FZ protects medical information.'], ['The clinician decides', 'AI drafts, the clinician reviews and approves.']],
    uses: [['Draft visit notes', 'Structuring complaints, history and test results.'], ['Clinical system search', 'An internal assistant over the clinic’s knowledge base.'], ['Call quality control', 'Transcribing front-desk conversations.'], ['Anonymised reports', 'Management analytics without personal data.']],
    example: { title: 'Private AI infrastructure for a clinic network', task: 'Automate documentation while keeping control of patient data.', solution: 'A dedicated LLM cluster in a Russian data centre integrated with the clinical system via a secure API. Clinicians get draft notes, staff get a RAG assistant. No external LLM APIs.', checks: ['Time to prepare a draft clinical note', 'Single access management', 'Exportable request reports', 'Medical data never goes to external model providers'] },
    faq: [['Does the AI diagnose?', 'No. It helps with documentation and search; the clinician decides.'], ['Is patient consent needed?', 'The clinic, as operator, sets the legal grounds. We help design the process with lawyers.']],
  }),

  industry('finance', {
    label: 'Банки, финтех, страхование', card: 'Документы клиентов, заявления и поддержка без внешних ИИ-провайдеров.',
    title: 'ИИ для банков, финтеха и страховых компаний',
    description: 'Обработка заявлений, проверка документов и ассистент поддержки в выделенном контуре с журналом каждого запроса для службы безопасности.',
    risks: [['Банковская и страховая тайна', 'Данные клиентов нельзя передавать внешним ИИ-сервисам без серьёзных рисков.'], ['Требования регулятора и ИБ', 'Служба безопасности проверяет договор, архитектуру и потоки данных, а не обещания.'], ['Решения о выплатах — за человеком', 'Модель готовит карточку, уполномоченный сотрудник принимает решение.']],
    uses: [['Обработка заявлений', 'OCR, извлечение реквизитов, проверка комплектности.'], ['Ассистент поддержки', 'Черновики ответов по утверждённой базе знаний.'], ['Внутренний поиск', 'Регламенты и инструкции для сотрудников.'], ['Журнал для ИБ', 'ID, модель, узел и время каждого запроса.']].concat([['Скоринг документов', 'Проверка комплектности и противоречий в заявках.'], ['Антифрод-подсказки', 'Модель подсвечивает подозрительные паттерны для аналитика.'], ['Ответы по продуктам', 'Ассистент для операторов по тарифам и условиям.'], ['Регуляторная отчётность', 'Сбор данных и черновики отчётов по шаблонам.'], ['Анализ звонков', 'Контроль скриптов и выявление жалоб.'], ['Поиск по внутренним регламентам', 'Ответы со ссылкой на пункт документа.']]),
    example: { title: 'Private AI для страховой компании', task: 'Ускорить обработку заявлений и страховых документов.', solution: 'Локальная система обработки документов на OCR, LLM и базе знаний: распознаёт документы, извлекает реквизиты, проверяет комплектность и готовит карточку обращения. Решения принимает сотрудник. Изолированный контур и журнал обработки.', checks: ['Время подготовки страхового дела', 'Автоматический поиск недостающих документов', 'Без зарубежных облачных LLM', 'Отчёты для внутреннего аудита ИБ'] },
    product: ['Свой финтех-продукт на ИИ', 'Банк или страховая может вывести на рынок собственный сервис: проверку документов для брокеров, ассистента для агентов, аналитику для партнёров. Мы строим продукт и защищённую инфраструктуру.', ['Новый канал дохода', 'Данные остаются у вас', 'Готовность к проверкам ИБ']],
    faqExtra: [['Подходит ли это под требования ЦБ?', 'Оцениваем отдельным проектом с вашей службой ИБ и даём документы для оценки.'], ['Можно ли начать без доступа к реальным данным?', 'Да, пилот можно сделать на обезличенных или синтетических данных.'], ['Сколько стоит?', 'Пилот от 220 000 ₽, промышленное внедрение — по смете после пилота.']],
    faq: [['Подходит ли это под требования ЦБ?', 'Требования к финансовым организациям оцениваются отдельным проектом с вашей службой ИБ. Мы даём инфраструктуру и документы для такой оценки.'], ['Можно начать с поддержки клиентов?', 'Да, это частый первый пилот: быстрый результат при понятных рисках.']],
  }, {
    label: 'Banking, fintech, insurance', card: 'Client documents, claims and support without external AI providers.',
    title: 'AI for banks, fintech and insurers',
    description: 'Claims processing, document checks and a support assistant in a dedicated perimeter with a per-request log for your security team.',
    risks: [['Banking and insurance secrecy', 'Client data cannot go to external AI services without serious risk.'], ['Regulator and security requirements', 'Security teams check contracts, architecture and data flows, not promises.'], ['Payout decisions stay human', 'The model prepares the file, an authorised employee decides.']],
    uses: [['Claims processing', 'OCR, field extraction, completeness checks.'], ['Support assistant', 'Draft replies from an approved knowledge base.'], ['Internal search', 'Policies and procedures for staff.'], ['Security log', 'ID, model, node and time for each request.']],
    example: { title: 'Private AI for an insurer', task: 'Speed up processing of claims and documents.', solution: 'Local OCR + LLM + knowledge base: recognises documents, extracts fields, checks completeness and prepares a case file. Staff make decisions. Isolated perimeter with a processing log.', checks: ['Time to prepare a claim file', 'Missing documents flagged automatically', 'No foreign cloud LLMs', 'Reports for internal security audit'] },
    faq: [['Does this meet Central Bank requirements?', 'Requirements for financial organisations are assessed as a separate project with your security team. We provide the infrastructure and documents for it.'], ['Can we start with customer support?', 'Yes, it is a common first pilot with fast results and clear risks.']],
  }),

  industry('operations', {
    label: 'Производство, ритейл, логистика', card: 'Документооборот, закупки и поддержка клиентов с ИИ внутри компании.',
    title: 'ИИ для производства, ритейла и логистики',
    description: 'Обработка накладных и заявок, поиск по регламентам и ассистент поддержки — с данными клиентов и поставщиков внутри вашего контура.',
    risks: [['Коммерческие данные', 'Цены поставщиков, объёмы и маршруты — то, что конкуренты хотели бы знать.'], ['Персональные данные клиентов', 'История заказов и контакты покупателей подпадают под 152-ФЗ.'], ['Ручная рутина', 'Сотрудники тратят часы на перенос данных между системами.']],
    uses: [['Документы и накладные', 'Распознавание и перенос в учётную систему.'], ['Закупки', 'Сравнение предложений поставщиков.'], ['Поддержка клиентов', 'Ответы о статусе заказа и доставки.'], ['База знаний', 'Регламенты и инструкции для смен и складов.']].concat([['Прогноз спроса', 'Подсказки по закупкам на основе истории продаж.'], ['Контроль качества по фото', 'Распознавание дефектов на изображениях с линии.'], ['Обработка заказов', 'Заказы из почты и мессенджеров сразу в учётную систему.'], ['Сверка документов', 'Накладные, акты и счета сверяются автоматически.'], ['Ассистент склада', 'Ответы сменам по регламентам и остаткам.'], ['Аналитика маршрутов', 'Подсказки по оптимизации доставки.']]),
    example: { title: 'Ассистент для логистической компании', task: 'Убрать ручной перенос заявок и ответы на однотипные вопросы клиентов.', solution: 'Ассистент принимает заявки, уточняет условия, передаёт их в CRM и отвечает клиентам о статусе. Данные остаются во внутренней инфраструктуре.', checks: ['Заявки сразу в CRM', 'Ответы клиентам без ожидания менеджера', 'Личный кабинет клиента', 'Меньше ручной работы у менеджеров'] },
    product: ['Свой отраслевой ИИ-продукт', 'Если вы решили задачу у себя, её можно продать другим: сервис сверки документов для дистрибьюторов, систему контроля качества для похожих производств. Мы превращаем внутреннее решение в продукт.', ['Окупаемость за счёт продаж', 'Ваше ноу-хау защищено', 'Масштабирование без найма']],
    faqExtra: [['Работаете с 1С?', 'Да, интегрируемся после изучения конфигурации и доступов.'], ['Можно ли распознавать брак по камерам?', 'Да, компьютерное зрение под ваши детали и линию — оцениваем на пилоте.'], ['Сколько стоит?', 'Пилот от 220 000 ₽, точнее после диагностики.']],
    faq: [['Интегрируетесь с 1С?', 'Да, после изучения документации и доступов. Готовые CRM подключаем быстрее.'], ['С чего начать?', 'С одного процесса, где больше всего ручной работы. Это и будет пилот.']],
  }, {
    label: 'Manufacturing, retail, logistics', card: 'Documents, procurement and customer support with AI inside the company.',
    title: 'AI for manufacturing, retail and logistics',
    description: 'Invoice and order processing, policy search and a support assistant, with customer and supplier data kept inside your perimeter.',
    risks: [['Commercial data', 'Supplier prices, volumes and routes are what competitors want.'], ['Customer personal data', 'Order history and contacts fall under 152-FZ.'], ['Manual routine', 'Staff spend hours moving data between systems.']],
    uses: [['Documents and invoices', 'Recognition and transfer to accounting.'], ['Procurement', 'Comparing supplier offers.'], ['Customer support', 'Order and delivery status answers.'], ['Knowledge base', 'Procedures for shifts and warehouses.']],
    example: { title: 'An assistant for a logistics company', task: 'Remove manual order entry and repetitive customer questions.', solution: 'The assistant takes orders, clarifies terms, passes them to the CRM and answers status questions. Data stays inside.', checks: ['Orders go straight to the CRM', 'Customers get answers without waiting', 'Customer portal', 'Less manual work for managers'] },
    faq: [['Do you integrate with 1C?', 'Yes, after reviewing documentation and access. Off-the-shelf CRMs are faster.'], ['Where to start?', 'With the one process that has the most manual work. That becomes the pilot.']],
  }),

  industry('contact-centers', {
    label: 'Контакт-центры', card: 'Расшифровка звонков, контроль качества и ИИ-операторы локально.',
    title: 'ИИ для расшифровки и разбора звонков',
    description: 'Локальная расшифровка разговоров, контроль качества и заполнение CRM — записи и тексты обрабатываются в согласованном российском контуре.',
    risks: [['Голос и персональные данные', 'Записи звонков содержат ФИО, телефоны, адреса и иногда платёжные данные.'], ['Объём ручного контроля', 'Прослушать вручную можно лишь малую часть звонков.'], ['Заполнение CRM', 'Операторы тратят время после звонка на карточку клиента.']],
    uses: [['Расшифровка звонков', 'Сразу после завершения разговора.'], ['Контроль качества', 'Проверка скриптов и стандартов по всем звонкам.'], ['Черновик карточки CRM', 'Тема, суть и следующий шаг.'], ['Аналитика обращений', 'Причины звонков без прослушивания вручную.']].concat([['Голосовой ИИ-оператор', 'Принимает типовые звонки и передаёт сложные людям.'], ['Подсказки оператору в реальном времени', 'Ответы по базе знаний прямо во время разговора.'], ['Оценка эмоций и жалоб', 'Автоматическое выявление недовольных клиентов.'], ['Скрипты и обучение', 'Разбор лучших звонков для обучения новичков.'], ['Сводки для руководителя', 'Ежедневная аналитика по темам обращений.'], ['Заполнение CRM', 'Карточка клиента после звонка без ручного ввода.']]),
    example: { title: 'Локальное распознавание звонков', task: 'Транскрибация, контроль качества и аналитика обращений.', solution: 'Запись поступает в защищённое хранилище, превращается в текст, модель готовит краткое содержание, тему и черновик карточки CRM. Руководители видят сводную аналитику.', checks: ['Качество расшифровки звонков', 'Меньше ручной работы с CRM', 'Автоматическая классификация обращений', 'Отчёты по качеству обслуживания'] },
    product: ['Свой продукт для контакт-центров', 'Отлаженную систему контроля качества можно продавать другим контакт-центрам по подписке. Мы делаем мультиклиентскую платформу с изоляцией данных.', ['Подписка для других центров', 'Изоляция данных клиентов', 'Работа на русском языке']],
    faqExtra: [['Сколько звонков обрабатывает система?', 'Зависит от железа: на одном сервере — тысячи часов записей в сутки. Считаем под ваш объём.'], ['Нужно ли хранить записи у вас?', 'Нет, всё хранится в вашем контуре или у партнёра в РФ по договору.'], ['Сколько стоит?', 'Пилот от 220 000 ₽.']],
    faq: [['Работает с русской речью?', 'Да, используем модели распознавания, которые хорошо работают с русским языком и запускаются локально.'], ['Можно ли подключить ИИ-оператора?', 'Да, начиная с простых сценариев и с передачей сложных вопросов человеку.']],
  }, {
    label: 'Contact centres', card: 'Call transcription, quality control and AI agents run locally.',
    title: 'AI for call transcription and review',
    description: 'Local transcription, quality control and CRM filling, with recordings and text processed in an agreed Russian perimeter.',
    risks: [['Voice and personal data', 'Recordings contain names, phones, addresses and sometimes payment details.'], ['Manual QA volume', 'Only a fraction of calls can be reviewed by hand.'], ['CRM entry', 'Agents spend time after each call on the client record.']],
    uses: [['Call transcription', 'Right after the call ends.'], ['Quality control', 'Script and standard checks on every call.'], ['CRM draft', 'Topic, summary and next step.'], ['Contact analytics', 'Call reasons without manual listening.']],
    example: { title: 'Local call recognition', task: 'Transcription, quality control and analytics.', solution: 'Recordings go to secure storage, become text, and the model prepares a summary, topic and CRM draft. Managers get aggregate analytics.', checks: ['Transcription quality', 'Less manual CRM work', 'Automatic call classification', 'Service quality reports'] },
    faq: [['Does it work with Russian speech?', 'Yes, we use recognition models that handle Russian well and run locally.'], ['Can we add an AI agent?', 'Yes, starting with simple scenarios and handing complex ones to people.']],
  }),

  page('compute/', 'server', ['private-ai'], {
    eyebrow: 'Вычисления для бизнеса',
    label: 'Купить или арендовать мощности',
    card: 'Калькулятор видеопамяти и сравнение покупки с арендой.',
    title: 'Купить или арендовать мощности для ИИ',
    description: 'Подберите объём памяти под модели и нагрузку, затем сравните покупку и аренду.',
    startingPoints: [
      ['Аренда на пилот', 'Проверьте модель и нагрузку до закупки оборудования.', 'rent-h100', 'Аренда H100'],
      ['Локальная разработка', 'Проверьте, поместится ли модель в компактный DGX Spark для работы на своём оборудовании.', 'dgx-spark', 'NVIDIA DGX Spark'],
      ['Многокарточный сервер', 'Сравните стоечные конфигурации для постоянной нагрузки или нескольких моделей.', 'hgx-h200', 'NVIDIA HGX H200'],
    ],
    compareTitle: 'Купить или арендовать',
    compare: [['Стартовые затраты', 'Закупка и монтаж', 'Почасовой или месячный тариф'], ['Если нагрузка стабильная', 'Сравните покупку, питание и обслуживание', 'Сравните ежемесячную плату'], ['Если нагрузка скачет', 'Часть мощности может простаивать', 'Объём и условия — по тарифу'], ['Размещение', 'В вашей серверной или ЦОД', 'В ЦОД партнёра в РФ по договору'], ['Срок запуска', 'Зависит от поставки и монтажа', 'Зависит от наличия GPU'], ['Обновление железа', 'На вашей стороне', 'На стороне провайдера']],
    compareHead: ['', 'Своё железо', 'Аренда'],
    fairTitle: 'Условия аренды',
    fair: [['Прозрачный договор', 'Цена, объём, SLA и ответственность записаны, без скрытых платежей.'], ['Размещение в РФ с документами', 'Договор с площадкой и описание контура: то, что спрашивает служба безопасности.'], ['Вы можете уйти', 'Данные и конфигурации выгружаются, привязки нет.'], ['Что входит в настройку', 'Что включено в цену, указано заранее.']],
    closeTitle: 'Посчитаем под вашу нагрузку',
    closeText: 'Расскажите, какие модели и сколько пользователей. Сравним покупку и аренду в цифрах и предложим вариант.',
    faq: [['С чего начать?', 'С пилота на одном процессе: арендованная мощность или один Spark. Решение о покупке — после результатов.'], ['Можно ли потом выкупить арендованное?', 'Это обсуждается индивидуально, зависит от провайдера и конфигурации.']],
  }, {
    eyebrow: 'Compute for business',
    label: 'Buy or rent capacity',
    card: 'Estimate GPU memory requirements and compare purchase with rental.',
    title: 'Buy or rent compute for AI',
    description: 'Estimate how much memory your models and workloads need, then compare purchase with rental.',
    startingPoints: [
      ['Rent for a pilot', 'Test the model and workload before buying equipment.', 'rent-h100', 'H100 rental'],
      ['Local development', 'Check whether the model fits on a compact DGX Spark for development on your own hardware.', 'dgx-spark', 'NVIDIA DGX Spark'],
      ['Multi-GPU server', 'Compare rack systems for steady workloads or several models.', 'hgx-h200', 'NVIDIA HGX H200'],
    ],
    compareTitle: 'Buy or rent',
    compare: [['Upfront cost', 'Purchase and installation', 'Hourly or monthly rate'], ['Steady load', 'Compare purchase, power and maintenance', 'Compare the monthly rental charge'], ['Spiky load', 'Some capacity may sit idle', 'Capacity and terms depend on the plan'], ['Hosting', 'In your server room or data centre', 'In a partner data centre in Russia, by contract'], ['Time to launch', 'Depends on supply and installation', 'Depends on GPU availability'], ['Hardware refresh', 'Your responsibility', 'Provider responsibility']],
    compareHead: ['', 'Own hardware', 'Rental'],
    fairTitle: 'Rental terms',
    fair: [['A transparent contract', 'Price, scope, SLA and liability in writing, no hidden fees.'], ['Hosting in Russia with documents', 'A site contract and a perimeter description, the things security teams ask for.'], ['You can leave', 'Data and configurations can be exported; no lock-in.'], ['What setup includes', 'What is included in the price is stated upfront.']],
    closeTitle: 'Let’s size it for your load',
    closeText: 'Tell us which models and how many users. We will compare buying and renting in numbers and propose an option.',
    faq: [['Where to start?', 'A pilot on one process: rented capacity or a single Spark. Decide on buying after the results.'], ['Can rented capacity be bought out later?', 'That is agreed individually and depends on the provider and configuration.']],
  }),

  page('import/', 'layers', ['custom'], {
    label: 'Техника под заказ',
    card: 'Подбираем поставщика и привозим технику под заказ.',
    title: 'Техника под заказ, в том числе из Китая',
    description: 'Серверы, рабочие станции, сетевое и торговое оборудование, станки и комплектующие. Подбираем поставщика, проверяем, везём, оформляем и запускаем.',
    catsTitle: 'Что привозим',
    cats: [
      ['Серверы и GPU', 'DGX, HGX, GPU-серверы, станции на RTX, СХД и сетевые карты.'],
      ['Сеть и ЦОД', 'Коммутаторы, маршрутизаторы, межсетевые экраны, ИБП, стойки.'],
      ['Рабочие станции и ноутбуки', 'Для проектирования, монтажа видео, разработки и офиса.'],
      ['Торговое и офисное оборудование', 'Кассы, терминалы, принтеры, дисплеи, камеры и терминалы доступа.'],
      ['Промышленное оборудование', 'Станки, контроллеры, датчики, 3D-принтеры и ЧПУ.'],
      ['Комплектующие и запчасти', 'Платы, блоки питания, накопители, модули памяти.'],
    ],
    stepsTitle: 'Как это работает',
    steps: [
      ['Заявка', 'Вы описываете, что нужно: модель или задачу, количество, срок.'],
      ['Подбор и КП', 'Находим поставщиков, сравниваем и присылаем коммерческое предложение с ценой и сроком.'],
      ['Договор', 'Фиксируем состав, цену, этапы оплаты и ответственность.'],
      ['Закупка и проверка', 'Заказываем, проверяем комплектность и работоспособность перед отправкой.'],
      ['Доставка и оформление', 'Везём из Китая или другой страны, оформляем ввоз через партнёров-таможенных брокеров.'],
      ['Запуск', 'Устанавливаем и настраиваем: для серверов и ИИ — вместе с моделью.'],
    ],
    whyTitle: 'Что вы получаете',
    why: [
      ['Поставщик, доставка и таможня', 'Не нужно искать поставщика, логиста и брокера отдельно: за цепочку отвечаем мы.'],
      ['Работающая техника', 'Проверяем оборудование перед отправкой и после получения.'],
      ['Документы для бухгалтерии', 'Договор, счёт, закрывающие документы. Подробности по оплате и ввозу согласуем до заказа.'],
      ['Настройка и сопровождение', 'Для серверов и ИИ — установка, модели, мониторинг. Для остального — запуск и инструкции.'],
    ],
    notice: 'Сроки и стоимость зависят от поставщика, страны отправки, курса и таможенного оформления, поэтому цену называем в коммерческом предложении. Ввоз выполняем в рамках законодательства РФ и ограничений на конкретные товары: что ввозить нельзя или требует разрешений, скажем сразу.',
    closeTitle: 'Напишите, что нужно привезти',
    closeText: 'Модель или задача, количество и желаемый срок. Ответим в течение дня и предложим вариант.',
    faq: [['Привозите только из Китая?', 'Нет. Китай — частый вариант, но подбираем страну и поставщика под задачу и сроки.'], ['Можно ли заказать одну единицу?', 'Да, но стоимость логистики на одну единицу выше. Мы подскажем, как объединить заказ.'], ['Кто отвечает за гарантию?', 'Гарантийные условия фиксируем в договоре: часть случаев ведём мы с поставщиком, часть — по условиям производителя.'], ['Сколько это занимает?', 'От нескольких недель, зависит от товара и страны. Точный срок — в коммерческом предложении.']],
  }, {
    eyebrow: 'Equipment to order',
    label: 'Equipment to order',
    card: 'We bring in any working equipment to order, including from China.',
    title: 'Equipment to order, including from China',
    description: 'Servers, workstations, network and retail equipment, machine tools and components. We find the supplier, check, ship, clear and commission.',
    catsTitle: 'What we bring in',
    cats: [
      ['Servers and GPUs', 'DGX, HGX, GPU servers, RTX workstations, storage and network cards.'],
      ['Network and data centre', 'Switches, routers, firewalls, UPS units, racks.'],
      ['Workstations and laptops', 'For design, video editing, development and the office.'],
      ['Retail and office equipment', 'Tills, terminals, printers, displays, cameras and access terminals.'],
      ['Industrial equipment', 'Machine tools, controllers, sensors, 3D printers and CNC.'],
      ['Components and spares', 'Boards, power supplies, drives, memory modules.'],
    ],
    stepsTitle: 'How it works',
    steps: [
      ['Enquiry', 'Tell us what you need: model or task, quantity, deadline.'],
      ['Sourcing and quote', 'We find suppliers, compare and send a quote with price and lead time.'],
      ['Contract', 'We fix scope, price, payment stages and liability.'],
      ['Purchase and check', 'We order and check completeness and operation before shipping.'],
      ['Delivery and clearance', 'We ship from China or elsewhere and clear import through partner customs brokers.'],
      ['Commissioning', 'We install and set up; for servers and AI, together with the model.'],
    ],
    whyTitle: 'What you get',
    why: [
      ['Sourcing, shipping and customs', 'We coordinate the supplier, freight forwarder and customs broker.'],
      ['Equipment that works', 'We check the equipment before shipping and after arrival.'],
      ['Documents for accounting', 'Contract, invoice and closing documents. Payment and import details are agreed before ordering.'],
      ['Set-up and support', 'For servers and AI: installation, models and monitoring. For the rest: commissioning and guides.'],
    ],
    notice: 'Lead times and cost depend on the supplier, country of origin, exchange rates and customs clearance, so we state the price in a quote. Import is carried out within Russian law and restrictions on specific goods; we say upfront what cannot be imported or needs permits.',
    closeTitle: 'Tell us what you need brought in',
    closeText: 'Model or task, quantity and desired date. We reply within a day with an option.',
    faq: [['Only from China?', 'No. China is common, but we choose the country and supplier for the task and deadline.'], ['Can I order a single unit?', 'Yes, but logistics per unit costs more. We will suggest how to combine orders.'], ['Who handles warranty?', 'Warranty terms are fixed in the contract: we handle some cases with the supplier, others follow the manufacturer’s terms.'], ['How long does it take?', 'From a few weeks, depending on the goods and country. The exact date is in the quote.']],
  }),

  page('services/', 'layers', ['landing'], {
    label: 'Все услуги', card: 'Сайты, боты, ИИ, продвижение и оборудование.',
    title: 'Услуги Devlarion',
    description: 'Делаем сайты и ботов, подключаем ИИ к вашим документам и подбираем оборудование для команды.',
    faq: [['Не нашли свою задачу?', 'Опишите задачу в Telegram. Скажем, можем ли помочь и с чего начнём.']],
  }, {
    label: 'All services', card: 'Websites, bots, AI, search and hardware.',
    title: 'Devlarion services',
    description: 'We build websites and bots, connect AI to your documents and help you choose equipment for your team.',
    faq: [['Can’t find your task?', 'Tell us what you need on Telegram. We’ll explain how we can help.']],
  }),

  ...directions.map(d => page(d.route, d.icon, d.estimateServices, { ...d.ru, faq: [...d.ru.faq, ...beforeOrder.ru] }, { ...d.en, faq: [...d.en.faq, ...beforeOrder.en] }, { direction: d })),
  page('scenarios/', 'layers', ['custom'], {
    label: 'Кейсы и типовые сценарии', card: 'Наши проекты и задачи, которые мы решаем, с фильтрами по отрасли и технологии.',
    title: 'Кейсы и типовые сценарии',
    description: 'Проекты студии и примеры задач. Выберите отрасль или технологию.',
    faq: beforeOrder.ru,
  }, {
    label: 'Cases and typical scenarios', card: 'Our projects and the tasks we solve, filtered by industry and technology.',
    title: 'Cases and typical scenarios',
    description: 'Studio projects and example workflows. Filter by industry or technology.',
    faq: beforeOrder.en,
  }),

  page('shop/', 'layers', ['landing', 'automation'], {
    label: 'Магазин услуг',
    card: 'Соберите корзину услуг и оборудования для заявки.',
    title: 'Магазин услуг и оборудования',
    description: 'Подберите компьютер, арендуйте GPU или закажите разработку. Стоимость и сроки уточним по вашей заявке.',
    faq: [['Как оплатить?', 'Для позиций из этого каталога оплату согласуем после заявки. После согласования пришлём договор и счёт. Готовые пакеты оплачиваются отдельно на странице пакетов.'], ['Можно изменить подборку?', 'Да. Состав заявки можно уточнить до подписания договора.']],
  }, {
    label: 'Service shop',
    card: 'Add services and equipment to prepare an enquiry.',
    title: 'Services and hardware shop',
    description: 'Choose a computer, rent a GPU or request development work. Send your selection for a quote and delivery dates.',
    faq: [['How do I pay?', 'We agree payment terms for catalogue items after your enquiry, then send a contract and invoice. Ready packages have separate checkout on the packages page.'], ['Can I change my selection?', 'Yes. You can refine the enquiry before signing the contract.']],
  }),
];


function rack3d(lang) {
  const trays = n => Array.from({ length: n }, (_, i) => `<i style="--i:${i}"><b></b><b></b><b></b><em></em></i>`).join('');
  const face = (cls, inner = '') => `<div class="r3-face ${cls}">${inner}</div>`;
  return `<div class="rack3d" data-rack3d>
    <div class="r3-stage" role="img" aria-label="${pick(lang, 'Трёхмерная стойка DGX: тяните, чтобы вращать', 'A 3D DGX rack: drag to rotate')}">
      <div class="r3-glow" aria-hidden="true"></div>
      <div class="r3-rack">
        ${face('front', `<div class="r3-trays">${trays(14)}</div><span class="r3-badge">DGX</span>`)}
        ${face('back', `<div class="r3-fans">${Array.from({ length: 12 }, () => '<i></i>').join('')}</div>`)}
        ${face('left', '<div class="r3-side"></div>')}${face('right', '<div class="r3-side"></div>')}
        ${face('top')}${face('bottom')}
      </div>
      <div class="r3-floor" aria-hidden="true"></div>
    </div>
    <div class="r3-bar"><span>${pick(lang, 'Тяните мышью или пальцем', 'Drag to rotate')}</span><button type="button" data-r3-toggle aria-pressed="false">${pick(lang, 'Пауза', 'Pause')}</button></div>
  </div>`;
}

function capacityHero(lang, p, ctx) {
  const c = p[lang];
  const compute = p.route === 'compute/';
  const primary = compute ? ['#memory-calculator', pick(lang, 'Рассчитать видеопамять', 'Estimate GPU memory')] : ['#hardware-catalogue', pick(lang, 'К моделям и ценам', 'Browse models and prices')];
  const secondary = compute ? ['#buy-or-rent', pick(lang, 'Сравнить покупку и аренду', 'Compare buying and renting')] : [ctx.home + 'compute/#memory-calculator', pick(lang, 'Рассчитать видеопамять', 'Estimate GPU memory')];
  return `<section class="capacity-hero" aria-labelledby="capacity-title"><div class="wrap capacity-hero-grid">
    <div class="capacity-hero-copy"><p class="capacity-kicker">${esc(c.eyebrow)}</p><h1 id="capacity-title">${esc(c.title)}</h1><p class="capacity-deck">${esc(c.description)}</p>
    <div class="actions"><a class="button" href="${primary[0]}">${primary[1]} <span aria-hidden="true">↓</span></a><a class="ghost" href="${secondary[0]}">${secondary[1]}</a></div></div>
    ${compute ? renderStudioFilm(lang, p.route, ctx.asset) : `<figure>
      <img src="${ctx.asset}photos/nvidia-gb200-nvl72.jpg" width="1600" height="900" alt="${pick(lang, 'Стойка NVIDIA GB200 NVL72', 'An NVIDIA GB200 NVL72 rack')}" fetchpriority="high">
      <figcaption><strong>NVIDIA GB200 NVL72</strong><span>${pick(lang, 'Фото NVIDIA', 'Photo by NVIDIA')}</span></figcaption>
    </figure>`}
  </div></section>`;
}

function computeChoices(lang, ctx, c) {
  return `<section class="section wrap audience-section capacity-choices" aria-labelledby="capacity-choice-title">
    <h2 id="capacity-choice-title">${pick(lang, 'С чего начать', 'Where to start')}</h2>
    <div class="capacity-choice-grid">${c.startingPoints.map(([title, description, sku, action]) => `<article><h3>${esc(title)}</h3><p>${esc(description)}</p><a class="capacity-link" href="${ctx.home}shop/#${sku}">${esc(action)} <span aria-hidden="true">↗</span></a></article>`).join('')}</div>
  </section>`;
}

function capacityComparison(c) {
  return `<section id="buy-or-rent" class="section wrap audience-section capacity-comparison" aria-labelledby="capacity-compare-title">
    <h2 id="capacity-compare-title">${esc(c.compareTitle)}</h2><div class="bundle-table" role="table" aria-labelledby="capacity-compare-title">
    <div role="row" class="bundle-row bundle-head">${c.compareHead.map(x => `<span role="columnheader">${esc(x)}</span>`).join('')}</div>
    ${c.compare.map(row => `<div role="row" class="bundle-row">${row.map((value, i) => `<span role="${i ? 'cell' : 'rowheader'}"${i ? ` data-label="${esc(c.compareHead[i])}"` : ''}>${esc(value)}</span>`).join('')}</div>`).join('')}
    </div>
  </section>`;
}

function hardwareOptions(lang, c) {
  const links = [['#hardware-catalogue', pick(lang, 'Смотреть модели', 'Browse hardware')], ['#hardware-rental', pick(lang, 'Смотреть тарифы', 'View rental rates')]];
  return `<section class="section wrap audience-section capacity-choices" aria-labelledby="capacity-options-title">
    <h2 id="capacity-options-title">${esc(c.optionsTitle)}</h2>
    <div class="capacity-choice-grid capacity-choice-grid--two">${c.options.map((item, i) => `<article>
      <h3>${esc(item.title)}</h3><p>${esc(item.text)}</p><ul>${item.items.map(text => `<li>${esc(text)}</li>`).join('')}</ul>
      <a class="capacity-link" href="${links[i][0]}">${links[i][1]} <span aria-hidden="true">↓</span></a>
    </article>`).join('')}</div>
  </section>`;
}

function hardwareCatalogue(lang, ctx, c) {
  const [title, rentalTitle, otherTitle] = lang === 'ru' ? ['Оборудование на заказ', 'Аренда GPU', 'Рабочие устройства и сеть'] : ['Hardware to order', 'GPU rental', 'Work devices and networking'];
  const cards = items => `<div class="hw-lineup">${items.map(h => {
    const price = h.rub == null ? pick(lang, 'По запросу', 'On request') : priceMarkup(lang, h.rub, h.unit === 'hour' ? pick(lang, ' / час', ' / hour') : h.unit === 'month' ? pick(lang, ' / мес.', ' / month') : '');
    return `<a class="hw-pick" href="${ctx.home}shop/#${h.id}"><span class="hw-pick-img" aria-hidden="true">${shopProductImage(h, lang, ctx.asset) || deviceArt(h.art)}</span><strong>${esc(h[lang][0])}</strong><span>${price}</span></a>`;
  }).join('')}</div>`;
  const other = new Set(['mac-mini', 'mac-studio', 'macbook-air', 'macbook-pro', 'macbook-pro-touch', 'nas-ds925', 'switch-crs312']);
  return `<section id="hardware-catalogue" class="section wrap audience-section capacity-catalogue" aria-labelledby="capacity-catalogue-title">
    <div class="capacity-section-heading"><h2 id="capacity-catalogue-title">${title}</h2><a class="capacity-link" href="${ctx.home}shop/#dgx-spark">${pick(lang, 'Открыть магазин', 'Open the shop')} <span aria-hidden="true">↗</span></a></div>
    <p class="audience-note-line">${esc(c.lineupNote)}</p>${cards(hardware.filter(h => h.mode === 'buy' && !other.has(h.id)))}
    <section id="hardware-rental" aria-labelledby="capacity-rental-title"><h3 id="capacity-rental-title">${rentalTitle}</h3>${cards(hardware.filter(h => h.mode === 'rent'))}</section>
    <details class="capacity-other"><summary>${otherTitle}</summary>${cards(hardware.filter(h => other.has(h.id)))}</details>
  </section>`;
}

function computeViewer(lang, ctx) {
  const models = [
    ['spark', 'DGX Spark', pick(lang, 'Компактный компьютер для локальной разработки ИИ.', 'A compact computer for local AI development.'), 'dgx-spark'],
    ['workstation', pick(lang, 'Рабочая станция', 'Workstation'), pick(lang, 'На рендере видеокарта RTX PRO 6000 из конфигурации рабочей станции.', 'The render shows the RTX PRO 6000 GPU in the workstation configuration.'), 'rtx-pro-ws'],
    ['gpu-server', pick(lang, 'GPU-сервер', 'GPU server'), pick(lang, 'На рендере ускоритель RTX PRO Server Edition для стоечного сервера.', 'The render shows an RTX PRO Server Edition accelerator for a rack-mounted server.'), 'rtx-pro-server'],
    ['hgx', 'HGX 8 GPU', pick(lang, 'Серверная платформа для обучения и ресурсоёмкого инференса.', 'A server platform for training and demanding inference.'), 'hgx-h200'],
    ['rack', pick(lang, 'Серверная стойка', 'Server rack'), pick(lang, 'Пример размещения оборудования в ЦОД.', 'An example data centre installation.'), 'park-l'],
  ];
  return `<section class="section wrap audience-section capacity-explorer v3d" aria-labelledby="capacity-explorer-title">
    <h2 id="capacity-explorer-title">${pick(lang, 'Как выглядит оборудование', 'See what the hardware looks like')}</h2>
    <div class="capacity-viewer">
      <div class="v3d-box" data-model3d="spark" data-model-preview-only>
        ${models.map(([id, name, , sku]) => `<img class="capacity-fallback" data-model-preview="${id}" src="${ctx.asset}${shopModelPath(sku)}" width="768" height="512" alt="${esc(name)}" loading="lazy">`).join('')}
      </div>
      <div class="capacity-viewer-controls">
        <div class="v3d-picks" role="group" aria-label="${pick(lang, 'Модель', 'Model')}">${models.map(([id, name, caption], i) => `<button type="button" data-model-pick="${id}" data-caption="${esc(caption)}" aria-pressed="${i === 0}">${esc(name)}</button>`).join('')}</div>
        <p class="v3d-caption" data-model-caption aria-live="polite">${esc(models[0][2])}</p>
        ${models.map(([id, name, , sku]) => `<div class="actions" data-model-link="${id}"><a class="capacity-link" href="${ctx.home}shop/#${sku}">${esc(name)} ${pick(lang, 'в магазине', 'in the shop')} <span aria-hidden="true">↗</span></a><button class="ghost" type="button" data-open3d="${id}" data-title="${esc(name)}">${pick(lang, 'Схема в 3D', '3D schematic')}</button></div>`).join('')}
      </div>
    </div>
  </section>`;
}

function calculator(lang, ctx) {
  const models = [['7', 'Qwen 7B'], ['8', 'Llama 8B'], ['14', 'Qwen 14B'], ['32', 'Qwen 32B'], ['70', 'Llama 3.3 70B'], ['72', 'Qwen 72B'], ['120', 'gpt-oss-120B'], ['235', 'Qwen3 235B (MoE)'], ['405', 'Llama 3.1 405B'], ['671', 'DeepSeek V3 / R1 671B']];
  return `<section id="memory-calculator" class="section wrap audience-section gpu-calc" data-gpucalc data-lang="${lang}" data-calc-shop="${ctx.home}shop/" aria-labelledby="memory-calculator-title">
    <h2 id="memory-calculator-title">${pick(lang, 'Калькулятор видеопамяти и оборудования', 'GPU memory and hardware calculator')}</h2>
    <p class="loss-lead">${pick(lang, 'Укажите модель и нагрузку. Получите оценку памяти и сравните ориентиры по ценам.', 'Enter your model and workload to estimate memory use and compare indicative prices.')}</p>
    <noscript><p>${pick(lang, 'Для расчёта нужен JavaScript. Модели и тарифы доступны в магазине.', 'The calculator requires JavaScript. Models and rental rates are available in the shop.')} <a class="capacity-link" href="${ctx.home}shop/#rent-h100">${pick(lang, 'Открыть магазин', 'Open the shop')}</a></p></noscript>
    <form class="calc-grid" onsubmit="return false">
      <label><span>${pick(lang, 'Модель', 'Model')}</span><select name="m">${models.map(([p, t]) => `<option value="${p}"${p === '70' ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label><span>${pick(lang, 'Квантизация весов', 'Weight quantisation')}</span><select name="q"><option value="2">FP16 / BF16</option><option value="1" selected>FP8 / INT8</option><option value="0.55">${pick(lang, '4 бита (AWQ, GPTQ, FP4)', '4-bit (AWQ, GPTQ, FP4)')}</option></select></label>
      <label><span>${pick(lang, 'Длина контекста', 'Context length')}</span><select name="c"><option value="4096">${pick(lang, "4 тыс. токенов", "4k tokens")}</option><option value="8192" selected>8k</option><option value="32768">32k</option><option value="131072">128k</option></select></label>
      <label><span>${pick(lang, 'Одновременных пользователей', 'Concurrent users')}: <b data-u>10</b></span><input type="range" name="u" min="1" max="200" value="10"></label>
    </form>
    <div class="calc-result" aria-live="polite">
      <div class="calc-total"><small>${pick(lang, 'Оценка видеопамяти', 'Estimated GPU memory')}</small><b data-mem>—</b><div class="calc-bars"><i data-bar="w"></i><i data-bar="k"></i><i data-bar="o"></i></div><p class="calc-why" data-why></p></div>
      <div class="calc-matrix"><small>${pick(lang, 'Та же модель при разной квантизации', 'The same model at other quantisations')}</small><div data-matrix></div></div>
    </div>
    <div class="calc-options"><h3 id="capacity-estimate-title">${pick(lang, 'Ориентиры по оборудованию', 'Indicative hardware costs')}</h3><div class="calc-table" data-options role="table" aria-labelledby="capacity-estimate-title"></div>
    <p class="audience-note-line">${pick(lang, 'Месячная аренда рассчитана на 720 часов. Перед выбором проверяем, как модель распределяется по GPU, совместимость и скорость на вашем сценарии.', 'Monthly rental assumes 720 hours of use. Before choosing hardware, we check how the model can be split across GPUs, compatibility and performance on your workload.')}</p>
    <details class="capacity-other"><summary>${pick(lang, 'Как считаем память', 'How we estimate memory')}</summary><p>${pick(lang, 'Учитываем число параметров и байты на параметр, примерный кэш контекста и 10% запаса. Реальный расход зависит от модели и движка запуска.', 'The estimate uses the parameter count and bytes per parameter, a rough context cache estimate and a 10% margin. Actual usage depends on the model and runtime.')}</p></details>
    <div class="actions"><a class="button" data-calc-contact data-calc-link href="${telegramLink(lang, ctx, pick(lang, 'Подбор GPU', 'GPU sizing'))}">${pick(lang, 'Обсудить расчёт в Telegram', 'Discuss the estimate on Telegram')}</a><a class="ghost" href="${ctx.home}hardware/#hardware-catalogue">${pick(lang, 'Модели и поставка', 'Models and supply')}</a></div></div>
  </section>`;
}
function cloudCompare(lang) {
  const head = lang === 'ru' ? ['', 'Зарубежный ИИ-сервис', 'Локальный ИИ Devlarion'] : ['', 'Third-party AI service', 'Devlarion private AI in Russia'];
  const rows = lang === 'ru' ? [
    ['Где обрабатываются данные', 'За рубежом, по правилам провайдера', 'В российском ЦОД, по вашему договору'],
    ['Подтверждение обработки', 'Нет журнала по запросам', 'Журнал: ID, время, модель, узел'],
    ['Обучение на ваших данных', 'Зависит от тарифа', 'Исключено конфигурацией'],
    ['Персональные данные клиентов', 'Риск трансграничной передачи', 'Остаются в вашем контуре'],
    ['Штраф за утечку (ст. 13.11 КоАП)', 'На вас: от 3 до 15 млн ₽ и выше', 'Риск снижен, ответственность — по договору'],
    ['Скорость старта', 'Минуты', 'Недели (пилот)'],
  ] : [
    ['Where data is processed', 'In a region offered by the provider, under its terms', 'In a Russian data centre, under your contract'],
    ['Evidence of processing', 'Depends on the provider and plan', 'Log: ID, time, model, node'],
    ['Training on your data', 'Depends on plan', 'Excluded by configuration'],
    ['Customers’ personal data', 'Cross-border transfer risk', 'Stays in your perimeter'],
    ['Data breach fine under Russian law (Art. 13.11)', 'RUB 3–15m and up, where applicable', 'Incident responsibilities agreed by contract'],
    ['Speed to start', 'Minutes', 'Weeks (pilot)'],
  ];
  return `<section class="section wrap audience-section"><h2>${pick(lang, 'Обработка данных во внешнем сервисе и локальном ИИ', 'Data processing in an external service and in private AI')}</h2><div class="bundle-table cmp3" role="table"><div role="row" class="bundle-row bundle-head">${head.map(x => `<span role="columnheader">${esc(x)}</span>`).join('')}</div>${rows.map(r => `<div role="row" class="bundle-row">${r.map((x, i) => `<span role="${i ? 'cell' : 'rowheader'}"${i ? ` data-label="${esc(head[i])}"` : ''}>${esc(x)}</span>`).join('')}</div>`).join('')}</div><p class="audience-note-line">${pick(lang, 'Сравнение общее и не заменяет юридическую оценку вашего случая.', 'A general comparison; it does not replace a legal assessment of your case.')}</p></section>`;
}


const TREE = [
  ['web', ['Сайты и боты', 'Websites and bots'], ['Сайты с каталогом, запись и заявки в мессенджерах', 'Catalogue websites, bookings and enquiries in chat apps'], [
    ['website/', ['Разработка сайта', 'Website development'], ['Лендинг, интернет-магазин или сайт компании', 'Landing page, online store or company website']],
    ['telegram-bot/', ['Бот и мини-приложение', 'Bot and mini app'], ['Telegram, MAX, VK', 'Telegram, MAX, VK']],
    ['solutions/', ['Готовые модули', 'Ready modules'], ['Что входит в модуль и готов ли он к запуску', 'What each module includes and whether it is ready to launch']],
    ['bundle/', ['Сайт и продвижение в пакете', 'Website and promotion bundle'], ['Сайт, бот, продвижение и поддержка', 'Site + SEO + GEO + bot + support']],
  ]],
  ['ai', ['ИИ для бизнеса', 'AI for business'], ['Помощники, обработка документов и локальные модели', 'Assistants, document processing and local models'], [
    ['ai-assistant/', ['ИИ-ассистент', 'AI assistant'], ['Отвечает и передаёт заявки в CRM', 'Answers and passes enquiries to CRM']],
    ['documents/', ['Документы, OCR и 1С', 'Documents, OCR and 1C'], ['Сканы в учёт, сверка, интеграции', 'Scans into accounting, reconciliation']],
    ['vision/', ['Компьютерное зрение', 'Computer vision'], ['Контроль качества и подсчёт объектов', 'Defects, PPE, counting']],
    ['ml/', ['Дообучение и точность', 'Fine-tuning and accuracy'], ['Проверка ответов на ваших примерах', 'Evaluate answers using your own examples']],
    ['private-ai/', ['Корпоративный ИИ', 'Private AI'], ['LLM, RAG, документы и речь в вашем контуре', 'LLMs, RAG, documents and speech in your perimeter']],
  ]],
  ['grow', ['Продвижение и поддержка', 'Growth and support'], ['Поиск, аналитика и техническая поддержка', 'Search, analytics and technical support'], [
    ['why-website/', ['Зачем бизнесу сайт', 'Why a website'], ['Когда сайт помогает получать заявки', 'When a site helps bring enquiries']],
    ['seo/', ['Продвижение в поиске', 'Search optimisation'], ['SEO для Яндекса, Google и карт', 'SEO for search engines and local listings']],
    ['geo/', ['Продвижение в ответах ИИ', 'Visibility in AI answers'], ['GEO и упоминания компании в ответах моделей', 'GEO and brand mentions in AI answers']],
    ['support/', ['Сопровождение', 'Support'], ['Правки, мониторинг, обновления', 'Edits, monitoring, updates']],
    ['outsourcing/', ['ИТ-аутсорсинг', 'IT outsourcing'], ['Серверы, 1С, сайты и ИИ по подписке', 'Servers, 1C, sites and AI by subscription']],
  ]],
  ['hw', ['Оборудование', 'Hardware'], ['Поставка, аренда и настройка', 'Purchasing, rental and setup'], [
    ['shop/', ['Магазин', 'Shop'], ['Цены и комплектации', 'Prices and configurations']],
    ['compute/', ['Покупка или аренда GPU', 'Buy or rent GPUs'], ['3D-модели, калькулятор, сравнение', '3D models, calculator, comparison']],
    ['hardware/', ['GPU-серверы и DGX', 'GPU servers and DGX'], ['Модели, цены, фото', 'Models, prices, photos']],
    ['import/', ['Техника под заказ', 'Equipment to order'], ['Поставка оборудования, в том числе из Китая', 'Equipment sourcing, including from China']],
  ]],
  ['who', ['По типу бизнеса', 'By business type'], ['Услуги для самозанятых, малого бизнеса и крупных компаний', 'Services for freelancers, small businesses and large companies'], [
    ['self-employed/', ['Самозанятым и ИП', 'Self-employed'], ['Сайт или бот, чтобы клиенты писали напрямую', 'A site or bot so customers write to you']],
    ['business/', ['Малому и среднему бизнесу', 'Small and medium business'], ['Сайт, CRM, бот и кабинет', 'Website, CRM, bot and portal']],
    ['enterprise/', ['Крупным компаниям', 'Large companies'], ['Пилот, интеграции, NDA', 'Pilot, integrations, NDA']],
  ]],
  ['cases', ['Примеры по отраслям', 'Industry examples'], ['Задачи клиник, банков, складов и контакт-центров', 'Tasks in clinics, banks, warehouses and contact centres'], [
    ['industries/clinics/', ['Клиники', 'Clinics'], ['Медицинские записи и документы', 'Medical records and documents']],
    ['industries/legal/', ['Юристы', 'Law firms'], ['Анализ договоров и поиск по архиву', 'Contract review and archive search']],
    ['industries/finance/', ['Банки и страхование', 'Banking and insurance'], ['Заявления и поддержка', 'Claims and support']],
    ['industries/operations/', ['Производство и логистика', 'Manufacturing and logistics'], ['Документы, закупки, склад', 'Documents, procurement, warehouse']],
    ['industries/contact-centers/', ['Контакт-центры', 'Contact centres'], ['Расшифровка и качество', 'Transcription and quality']],
    ['scenarios/', ['Кейсы и типовые сценарии', 'Cases and scenarios'], ['С фильтрами по отрасли и технологии', 'Filter by industry and technology']],
    ['fintech/', ['FinTech-продукты', 'FinTech products'], ['Сервисы для финансовых компаний', 'Services for financial firms']],
    ['edtech/', ['EdTech-продукты', 'EdTech products'], ['Платформы и ИИ для обучения', 'Learning platforms and AI']],
  ]],
];

const menuIcons = { web: 'web', ai: 'ai', grow: 'support', hw: 'server' };

export function renderServiceMenu(lang, home, label, icons, currentRoute) {
  const i = lang === 'ru' ? 0 : 1;
  const groups = TREE.filter(([id]) => menuIcons[id]);
  const guides = TREE.filter(([id]) => !menuIcons[id]);
  const selected = groups.find(([,,, links]) => links.some(([route]) => route === currentRoute)) ?? groups[0];
  return `<details class="services-nav">
    <summary>${esc(label)}<svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m3 6 5 5 5-5"/></svg></summary>
    <div class="services-nav-links">
      <div class="services-tabs" role="tablist" aria-orientation="vertical" aria-label="${esc(label)}" hidden>
        ${groups.map(([id, title]) => `<button type="button" role="tab" id="nav-${id}" aria-controls="group-${id}" aria-selected="${id === selected[0]}" tabindex="${id === selected[0] ? 0 : -1}"><span aria-hidden="true">${icons[menuIcons[id]]}</span>${esc(title[i])}</button>`).join('')}
      </div>
      <div class="services-lists">
        ${groups.map(([id, title,, links]) => `<div id="group-${id}" role="tabpanel" aria-labelledby="nav-${id}">
          <strong>${esc(title[i])}</strong>
          ${links.map(([route, name]) => `<a href="${home}${route}"${currentRoute === route ? ' aria-current="page"' : ''}>${esc(name[i])}</a>`).join('')}
        </div>`).join('')}
      </div>
      <div class="services-guides">
        <a href="${home}services/">${pick(lang, 'Все услуги', 'All services')} <span aria-hidden="true">→</span></a>
        ${guides.map(([id, title]) => `<a href="${home}services/#svc-${id}">${esc(title[i])}</a>`).join('')}
      </div>
    </div>
  </details>`;
}

function serviceMetadata(lang, overrides) {
  const landing = startingPrice('landing', 'small', overrides);
  const website = startingPrice('web', 'small', overrides);
  const assistant = startingPrice('assistant', 'small', overrides);
  const bot = startingPrice('automation', 'small', overrides);
  const withTerm = (rubles, ru, en) => priceMarkup(lang, rubles) + ' · ' + pick(lang, ru, en);
  const monthly = rubles => priceMarkup(lang, rubles, pick(lang, '/мес.', '/month'));
  return {
    'self-employed/': landing === null ? undefined : withTerm(landing, '5–7 дней', '5–7 days'),
    'business/': website === null ? undefined : withTerm(website, '2–6 недель', '2–6 weeks'),
    'enterprise/': pick(lang, 'пилот ', 'pilot ') + priceMarkup(lang, 220000),
    'website/': landing === null ? undefined : withTerm(landing, 'от 1 недели', '1+ week'),
    'telegram-bot/': bot === null ? undefined : withTerm(bot, '5–7 дней', '5–7 days'),
    'ai-assistant/': assistant === null ? undefined : withTerm(assistant, '2–4 недели', '2–4 weeks'),
    'private-ai/': priceMarkup(lang, 30000),
    'documents/': withTerm(50000, '1–6 недель', '1–6 weeks'),
    'vision/': withTerm(150000, '4–10 недель', '4–10 weeks'),
    'ml/': withTerm(45000, '1–6 недель', '1–6 weeks'),
    'scenarios/': pick(lang, '12 сценариев + наши проекты', '12 scenarios + our projects'),
    'compute/': pick(lang, 'калькулятор и 3D', 'calculator and 3D'),
    'hardware/': priceMarkup(lang, 87900),
    'import/': pick(lang, 'по коммерческому предложению', 'quoted'),
    'shop/': pick(lang, 'цены и корзина', 'prices and basket'),
    'why-website/': priceMarkup(lang, landing),
    'seo/': withTerm(15000, '3–5 дней', '3–5 days'),
    'geo/': withTerm(20000, '5–7 дней', '5–7 days'),
    'support/': monthly(8000),
    'outsourcing/': monthly(15000),
  };
}
function serviceTree(lang, ctx) {
  const i = lang === 'ru' ? 0 : 1;
  const meta = serviceMetadata(lang, ctx.pricing);
  return `<div class="svc" data-svc>
    <div class="shop-search svc-search" hidden><label><span class="sr-only">${pick(lang, 'Поиск по услугам', 'Search services')}</span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="search" data-svc-search placeholder="${pick(lang, 'Бот, сайт, SEO, оборудование', 'Bot, website, SEO, equipment')}"></label>
      <span class="svc-search-tools">
        <span role="status" aria-atomic="true" data-svc-results hidden><span class="sr-only">${pick(lang, 'Найдено', 'Results')} </span><b></b></span>
        <button type="button" aria-label="${pick(lang, 'Очистить поиск', 'Clear search')}" data-svc-clear hidden>×</button>
      </span>
    </div>

    <ul class="svc-tree">${TREE.map(([id, name, sub, leaves]) => `<li class="svc-branch" id="svc-${id}"><details><summary><span class="svc-num" aria-hidden="true">›</span><span class="svc-name">${esc(name[i])}</span><small>${esc(sub[i])}</small><em>${leaves.length}</em></summary>
      <ul class="svc-leaves">${leaves.map(([route, t, d]) => `<li><a href="${ctx.home}${route}"><strong>${esc(t[i])}</strong><span>${esc(d[i])}</span>${meta[route] ? `<em class="svc-meta" data-region-price-row>${meta[route]}</em>` : ''}</a></li>`).join('')}</ul></details></li>`).join('')}</ul>
    <p class="svc-empty" data-svc-none role="status" hidden>${pick(lang, 'Услуги не найдены. Попробуйте другое слово.', 'No services found. Try a different search term.')}</p>
  </div>`;
}


const moreFaq = {
  'private-ai/': [['Насколько точно отвечает модель?', 'Точность измеряем на ваших данных до запуска: готовим набор контрольных вопросов, сравниваем ответы с эталоном и показываем результат. Цель и порог качества фиксируем в договоре пилота.'], ['Что даёт дообучение?', 'Модель лучше понимает вашу терминологию и стиль, реже ошибается в типовых задачах. Дообучаем на ваших данных внутри контура, данные не уходят наружу.'], ['Можно ли подключить ИИ к 1С, CRM, почте?', 'Да, через API или коннекторы. Интеграции оцениваем после изучения ваших систем.'], ['Кто поддерживает систему после запуска?', 'Мы: обновления моделей, мониторинг, исправления по SLA. Можно подключить вашу ИТ-команду.']],
  'hardware/': [['Есть ли гарантия на железо?', 'Да. Гарантия производителя или партнёра плюс наша гарантия на сборку и настройку. Гарантийные случаи с поставщиком ведём сами.'], ['Сколько ждать поставку?', 'От нескольких недель, зависит от модели и наличия у партнёров. Точный срок — в коммерческом предложении.'], ['Поможете разместить сервер?', 'Да: в вашей серверной или в ЦОД партнёра в России.']],
  'compute/': [['Как пользоваться калькулятором?', 'Выберите модель, квантизацию, контекст и число пользователей. Калькулятор покажет объём видеопамяти и примерные цены оборудования. Это ориентир, точный подбор — на пилоте.'], ['Что такое квантизация?', 'Сжатие весов модели: 8 бит почти не влияет на качество, 4 бит экономит память, но для некоторых задач точность снижается — проверяем на ваших данных.']],
  'import/': [['Можно ли привезти б/у технику?', 'Да, если она проходит проверку. Состояние и гарантию фиксируем в договоре.'], ['Работаете с юрлицами и НДС?', 'Работаем по договору, документы для бухгалтерии предоставляем. Детали оплаты согласуем до заказа.']],
  'shop/': [['Цены окончательные?', 'Нет, это ориентир «от». Итоговая цена — в коммерческом предложении после уточнения состава.'], ['Можно ли собрать комплект из услуг и железа?', 'Да, добавьте в корзину всё нужное — посчитаем вместе со скидкой за объём.'], ['Есть ли рассрочка?', 'Для проектов от 100 000 ₽ — оплата по этапам. Лизинг железа — через партнёров, по запросу.']],
  'services/': [['Чем вы отличаетесь от других студий?', 'Один человек отвечает за проект от созвона до запуска, смета фиксируется до старта, а сайты, ИИ и железо делаются в одной команде.'], ['Берёте ИТ-аутсорсинг?', 'Да: сопровождение сайтов и сервисов, администрирование серверов и поддержка ИИ-систем по договору.']],
};
for (const p of enterprisePages) {
  const extra = [...(p.ru.faqExtra ?? []), ...(moreFaq[p.route] ?? [])];
  if (extra.length) p.ru.faq = [...(p.ru.faq ?? []), ...extra];
}


function leadForm(lang) {
  return `<section class="section wrap audience-section lead" data-lead><div class="lead-copy"><h2>${pick(lang, 'Обсудить задачу', 'Tell us about your task')}</h2><p class="loss-lead">${pick(lang, 'Опишите задачу и оставьте имя и контакт для ответа.', 'Describe the task and leave your name and contact details so we can reply.')}</p></div>
    <form class="lead-form" novalidate>
      <label><span>${pick(lang, 'Как вас зовут', 'Your name')} *</span><input name="name" required maxlength="80" autocomplete="name"></label>
      <label><span>${pick(lang, 'Телефон, почта или Telegram', 'Phone, email or Telegram')} *</span><input name="contact" required maxlength="120" autocomplete="email"></label>
      <label class="lead-wide"><span>${pick(lang, 'Что нужно сделать', 'What needs doing')} <small>${pick(lang, 'по желанию', 'optional')}</small></span><textarea name="text" rows="3" maxlength="2000"></textarea></label>
      <div class="lead-actions"><button class="button" type="submit">${pick(lang, 'Отправить задачу', 'Send')}</button><span class="lead-status" role="status"></span></div>
      <p class="audience-note-line">${pick(lang, 'Нажимая кнопку, вы соглашаетесь с политикой конфиденциальности.', 'By sending you agree to the privacy policy.')}</p>
    </form></section>`;
}
function atlasCards(lang, ctx, list, label) {
  return `<div class="service-grid audience-packages atlas">${list.map(([t, d, rub, term]) => `<article><h3>${esc(t)}</h3><p>${esc(d)}</p>
    ${rub === 0 ? `<p class="audience-price">${pick(lang, 'Бесплатно', 'Free')}</p>` : rub == null ? `<p class="audience-price">${pick(lang, 'По смете', 'Quoted')}</p>` : `<p class="audience-price" data-region-price-row>${priceMarkup(lang, rub)}</p>`}
    <p class="atlas-term">${esc(term)}</p><div class="package-action"><a class="btn" href="${telegramLink(lang, ctx, label, t)}">${pick(lang, 'Обсудить', 'Discuss')}</a></div></article>`).join('')}</div>`;
}
function scenarioCards(lang, ctx, list, withReal = false) {
  const real = withReal ? ctx.work.map(w => ({ t: w.name, d: w.result, ind: w.type, tech: (w.stackTags || []), href: ctx.home + 'work/' + w.id + '/', real: w.status !== 'demo', demo: w.status === 'demo' })) : [];
  const items = [...real, ...list.map(([t, d, ind, tech, href]) => ({ t, d, ind, tech, href: ctx.home + href }))];
  return `<div class="scn-grid">${items.map(x => `<a class="scn" href="${x.href}" data-ind="${esc(x.ind)}" data-tech="${esc(x.tech.join('|'))}"><small class="scn-kind${x.real ? ' is-real' : ''}">${x.demo ? pick(lang, 'Демонстрация', 'Demo project') : x.real ? pick(lang, 'Проект студии', 'Studio project') : pick(lang, 'Типовой сценарий', 'Typical scenario')}</small><strong>${esc(x.t)}</strong><span>${esc(x.d)}</span><em>${esc(x.ind)}${x.tech.length ? ' · ' + esc(x.tech.join(', ')) : ''}</em></a>`).join('')}</div>`;
}

// ---------- Рендеры ----------
export function renderEnterprisePage(lang, route, ctx) {
  const p = enterprisePages.find(x => x.route === route);
  const c = p[lang];
  const label = c.label;
  const tags = c.tags ? `<div class="wrap tag-strip">${c.tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : '';
  let body = '';
  if (route === 'private-ai/') {
    body = `${tags}${trustStrip(lang)}
      ${section(c.whyTitle, grid(c.why), 'audience-loss')}
      ${renderFines(lang)}
      ${section(c.tiersTitle, cards(lang, ctx, c.tiers, { label, cls: 'tiers' }))}
      ${section(c.proofTitle, steps(c.proof), 'audience-flow')}
      <p class="wrap audience-note-line">${pick(lang, 'Для пилота подготовьте документы с разными правами доступа. Проверьте два запроса к одному файлу от сотрудника с доступом и без него. В ответе второго не должно быть ни текста, ни названия закрытого файла.', 'For a pilot, test the same document with two accounts. The account without permission should see neither the contents nor the file name.')} <a class="underlined" href="${ctx.home}compute/#memory-calculator">${pick(lang, 'Подобрать память под модель', 'Estimate model memory')}</a></p>
      <section class="section wrap audience-section evidence"><h2>${esc(c.evidence.title)}</h2><div class="evidence-card"><div class="evidence-top"><strong>${pick(lang, 'Отчёт об обработке', 'Processing report')}</strong><small>${pick(lang, 'Образец', 'Sample')}</small></div><dl>${c.evidence.rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div><p class="audience-note-line">${esc(c.evidence.note)}</p></section>
      ${section(c.servicesTitle, cards(lang, ctx, c.services, { label }))}
      <aside class="wrap audience-note"><p>${esc(c.legal)}</p></aside>
      ${section(pick(lang, 'Для каких отраслей', 'Industries'), links(lang, ctx, industries).replace('audience-related audience-cross', 'audience-related audience-cross cols5'))}
      ${renderCapacity(lang, p, ctx)}
      ${renderFAQ(lang, p, ctx)}
      ${section(pick(lang, 'Другие услуги', 'Related services'), links(lang, ctx, ['hardware/', 'shop/', 'enterprise/']), 'audience-next')}
      ${close(lang, p, ctx, c.closeTitle, c.closeText)}`;
  } else if (route === 'hardware/') {
    body = `${hardwareOptions(lang, c)}
      <p class="wrap audience-note-line">${pick(lang, 'Цены в каталоге ориентировочные. Для сметы укажите модель, число одновременных запросов и место установки. Наличие, комплектацию, гарантию и стоимость доставки уточняем у поставщика.', 'Catalogue prices are indicative. Tell us the model, concurrent requests and installation location. We confirm availability, configuration, warranty and shipping costs with the supplier.')} <a class="underlined" href="${ctx.home}compute/#buy-or-rent">${pick(lang, 'Сравнить покупку и аренду', 'Compare buying and renting')}</a></p>
      ${hardwareCatalogue(lang, ctx, c)}
      ${section(c.includedTitle, grid(c.included), 'audience-loss')}
      ${trustStrip(lang)}
      ${renderCapacity(lang, p, ctx)}
      ${renderFAQ(lang, p, ctx)}
      ${section(pick(lang, 'Другие услуги', 'Related services'), links(lang, ctx, ['import/', 'compute/', 'shop/']), 'audience-next')}
      ${close(lang, p, ctx, c.closeTitle, c.closeText)}`;
  } else if (route === 'compute/') {
    body = `${computeChoices(lang, ctx, c)}
      ${calculator(lang, ctx)}
      ${capacityComparison(c)}
      <p class="wrap audience-note-line">${pick(lang, 'Пример для одной конфигурации. Четыре часа работы в день × 22 дня дают 88 часов аренды в месяц. Умножьте тариф на 88 и добавьте хранение и трафик. Для покупки разделите цену сервера на срок использования в месяцах и прибавьте расходы на размещение, электричество и поддержку.', 'Example for the same configuration. Four hours a day for 22 days means 88 rental hours per month. Multiply the hourly rate by 88 and add storage and traffic. For a purchase, divide the server price by its useful life in months, then add hosting, electricity and support.')}</p>
      ${computeViewer(lang, ctx)}
      ${section(c.fairTitle, grid(c.fair), 'audience-loss')}
      ${trustStrip(lang)}
      ${cloudCompare(lang)}
      ${section(pick(lang, 'Модели и аренда в каталоге', 'Models and rental in the catalogue'), links(lang, ctx, ['hardware/', 'shop/', 'import/']), 'audience-next')}
      ${renderCapacity(lang, p, ctx)}
      ${renderFAQ(lang, p, ctx)}
      ${close(lang, p, ctx, c.closeTitle, c.closeText)}`;
  } else if (route === 'import/') {
    body = `${trustStrip(lang)}
      ${section(c.catsTitle, `<div class="loss-grid cat-grid">${c.cats.map(([t, d]) => `<article><h3>${esc(t)}</h3><p>${esc(d)}</p></article>`).join('')}</div>`, 'audience-loss')}
      ${section(c.stepsTitle, steps(c.steps), 'audience-flow')}
      ${section(c.whyTitle, grid(c.why), 'audience-loss')}
      <aside class="wrap audience-note"><p>${esc(c.notice)}</p></aside>
      ${renderCapacity(lang, p, ctx)}
      ${renderFAQ(lang, p, ctx)}
      ${section(pick(lang, 'Другие услуги', 'Related services'), links(lang, ctx, ['hardware/', 'shop/', 'enterprise/']), 'audience-next')}
      ${close(lang, p, ctx, c.closeTitle, c.closeText)}`;
  } else if (route === 'services/') {
    body = `<section class="svc-directory audience-hero audience-hero--directory"><div class="wrap svc-layout">
      <div><h1>${esc(c.title)}</h1><p class="intro">${esc(c.description)}</p></div>
      ${serviceTree(lang, ctx)}
      <div class="svc-contact">
        <div class="actions">
          ${estimateLink(lang, ctx.home, p.estimateServices, p.estimateTier)}
          <a class="ghost" href="${telegramLink(lang, ctx, label)}">${pick(lang, 'Написать в Telegram', 'Message us on Telegram')}</a>
        </div>
        ${renderGrowthMapServiceButton(lang, ctx.home, { inline: true })}
      </div>
    </div></section>
    ${renderStudioOffers(lang, ctx)}${renderFAQ(lang, p, ctx)}${leadForm(lang)}${close(lang, p, ctx, pick(lang, 'Подобрать услугу', 'Find the right service'), pick(lang, 'Расскажите о задаче. В течение дня подскажем, какая услуга подойдёт.', 'Tell us what you need. We’ll suggest a service within a day.'))}`;
  } else if (p.direction) {
    const acc = c.accuracy;
    const related = scenarios[lang].filter(x => x[4] === route);
    body = `${trustStrip(lang)}
      ${section(pick(lang, 'Услуги, цены и сроки', 'Services, prices and timing'), atlasCards(lang, ctx, c.atlas, c.label))}
      ${acc ? `<section class="section wrap audience-section accuracy" aria-labelledby="model-accuracy"><h2 id="model-accuracy"><strong class="acc-num">${esc(acc[0])}</strong><span>${esc(acc[1])}</span></h2><p>${esc(acc[2])}</p></section>` : ''}
      ${route === 'vision/' ? `<p class="wrap audience-note-line">${pick(lang, 'Пример проверки на производстве. Отложите записи с разных смен для приёмки. На них отдельно посчитайте пропущенные дефекты и ложные остановки линии. Согласуйте допустимое число ошибок каждого типа до начала пилота.', 'Production test example. Reserve footage from different shifts for acceptance testing. Count missed defects and false line stops separately. Agree on a limit for each error type before the pilot.')}</p>` : ''}
      ${related.length ? section(pick(lang, 'Типовые сценарии', 'Typical scenarios'), scenarioCards(lang, ctx, related)) : ''}
      ${renderCapacity(lang, p, ctx)}
      ${renderFAQ(lang, p, ctx)}
      ${leadForm(lang)}
      ${section(pick(lang, 'Что ещё посмотреть', 'See also'), links(lang, ctx, ['scenarios/', 'services/', 'private-ai/']), 'audience-next')}`;
  } else if (route === 'scenarios/') {
    const all = scenarios[lang];
    const inds = [...new Set(all.map(x => x[2]))], techs = [...new Set(all.flatMap(x => x[3]))];
    body = `<section class="section wrap audience-section scn-page" data-scn>
        <div class="scn-filters"><div class="shop-filters" role="group" aria-label="${pick(lang, 'Отрасль', 'Industry')}"><button type="button" aria-pressed="true" data-scn-ind="">${pick(lang, 'Все отрасли', 'All industries')}</button>${inds.map(x => `<button type="button" aria-pressed="false" data-scn-ind="${esc(x)}">${esc(x)}</button>`).join('')}</div>
        <div class="shop-filters scn-tech" role="group" aria-label="${pick(lang, 'Технология', 'Technology')}"><button type="button" aria-pressed="true" data-scn-tech="">${pick(lang, 'Все технологии', 'All technologies')}</button>${techs.map(x => `<button type="button" aria-pressed="false" data-scn-tech="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>
        ${scenarioCards(lang, ctx, all, true)}
        <p class="shop-none" data-scn-none hidden>${pick(lang, 'По этим фильтрам ничего не найдено. Измените отрасль или технологию.', 'No matches. Try changing the industry or technology.')}</p>
      </section>
      ${section(pick(lang, 'С чего начать проект', 'Where to start'), links(lang, ctx, ['website/', 'telegram-bot/', 'ai-assistant/']), 'audience-next')}
      ${renderFAQ(lang, p, ctx)}
      ${leadForm(lang)}`;
  } else if (route === 'shop/') {
    body = `<div id="shop-catalogue">${renderShop(lang, ctx)}</div>${trustStrip(lang)}${renderFAQ(lang, p, ctx)}
      ${section(pick(lang, 'Не нашли нужное?', 'Can’t find it?'), links(lang, ctx, ['private-ai/', 'hardware/']), 'audience-next')}`;
  } else if (p.industry) {
    const k = c.example;
    body = `${trustStrip(lang)}
      ${section(pick(lang, 'Риски отрасли', 'Industry risks'), grid(c.risks), 'audience-loss')}
      <p class="wrap audience-note-line"><a class="underlined" href="${ctx.home}private-ai/#data-protection-fines">${pick(lang, 'Ответственность за утечки персональных данных', 'Liability for personal data breaches')}</a></p>
      ${section(pick(lang, 'Что можно доверить ИИ', 'What AI can take on'), `<div class="service-grid audience-benefits">${c.uses.map(([t, d]) => `<article><h3>${esc(t)}</h3><p>${esc(d)}</p></article>`).join('')}</div>`)}
      ${c.product ? `<section class="section wrap audience-section own-product"><h2>${esc(c.product[0])}</h2><p class="loss-lead">${esc(c.product[1])}</p><ul class="package-includes">${c.product[2].map(x => `<li><span aria-hidden="true">✓</span>${esc(x)}</li>`).join('')}</ul></section>` : ''}
      <section class="section wrap audience-section case-sim"><h2>${pick(lang, 'Пример внедрения', 'Example implementation')}: ${esc(k.title)}</h2>
        <div class="case-sim-grid"><div><small>${pick(lang, 'Задача', 'Task')}</small><p>${esc(k.task)}</p><small>${pick(lang, 'Как это работает', 'How it works')}</small><p>${esc(k.solution)}</p></div>
        <div class="case-sim-results"><small>${pick(lang, 'Что проверяем на пилоте', 'What we test in a pilot')}</small><ul>${k.checks.map(check => `<li>${esc(check)}</li>`).join('')}</ul></div></div>
        ${route === 'industries/operations/' ? `<p class="audience-note-line"><a class="underlined" href="${ctx.home}work/orient-logic/">${pick(lang, 'Кейс Orient Logic', 'Orient Logic case study')}</a></p>` : ''}
      </section>
      ${section(pick(lang, 'Форматы', 'Formats'), cards(lang, ctx, enterprisePages[0][lang].tiers, { label, cls: 'tiers' }))}
      ${renderCapacity(lang, p, ctx)}
      ${renderFAQ(lang, p, ctx)}
      ${section(pick(lang, 'Другие отрасли', 'Other industries'), links(lang, ctx, industries.filter(r => r !== route).slice(0, 3)), 'audience-next')}
      ${close(lang, p, ctx, pick(lang, 'Обсудим пилот для вашей компании', 'Let’s discuss a pilot for your company'), pick(lang, 'Начинаем с бесплатной диагностики одного процесса. Решение о пилоте принимаете после.', 'We start with a free discovery of one process. You decide on a pilot afterwards.'))}`;
  }
  const capacity = ['hardware/', 'compute/'].includes(route);
  const dc = capacity || route === 'private-ai/';
  return `<article class="audience-page enterprise-page${dc ? ' dc-page' : ''}${capacity ? ' capacity-page' : ''}">${['shop/', 'services/'].includes(route) ? '' : capacity ? capacityHero(lang, p, ctx) : hero(lang, p, ctx)}${body}</article>`;
}
