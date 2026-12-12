export const identity = {
  brand: "Devlarion",
  founder: {ru: "Илья Ларионов", en: "Ilia Larionov"},
  github: "https://github.com/luvlarion4ik",
  telegram: "https://t.me/LuvLarion4ik",
  threads: "https://www.threads.com/@luvlarion4ik",
  portfolio: "https://luvlarion4ik.github.io/luvlarion4ik/",
  domains: {ru: "https://devlarion.ru/", en: "https://devlarion.com/"}
};

export const portalBotUrl = "https://t.me/devlarion_ai";

export function portalBotLink(lang, intent = "menu") {
  if (!["ru", "en"].includes(lang) || !["menu", "map"].includes(intent)) {
    throw new Error("The portal bot link requires a supported language and entry point.");
  }
  const url = new URL(portalBotUrl);
  url.searchParams.set("start", intent + "_" + lang);
  return url.href;
}

export function siteBase(value = process.env.DEVLARION_SITE_URL ?? identity.portfolio) {
  const url = new URL(value);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error('DEVLARION_SITE_URL must be an HTTP(S) site URL without credentials, query or fragment.');
  }
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  return url.href;
}

// One public origin per language: devlarion.ru serves Russian, devlarion.com serves English.
// Override for local preview, e.g. DEVLARION_RU_URL=http://localhost:8080/ DEVLARION_EN_URL=http://localhost:8081/
export function languageBases() {
  const pick = (value, lang) => siteBase(value || identity.domains[lang]);
  return {ru: pick(process.env.DEVLARION_RU_URL, 'ru'), en: pick(process.env.DEVLARION_EN_URL, 'en')};
}

export const copy = {
 ru: {
  nav:["Услуги","Кейсы","Команда","Контакты"], cta:"Обсудить проект", cases:"Смотреть кейсы", eyebrow:"Студия разработки Devlarion",
  title:"Разработка сайтов, ботов и внедрение ИИ для бизнеса", intro:"Создаём сайты, обновляем дизайн и разрабатываем ботов для Telegram и MAX. Подключаем ИИ-ассистентов к базе знаний и передаём заявки в вашу CRM.",
  services:"Направления работы", fees:"Стоимость и сроки", estimate:"Рассчитать проект", work:"Избранные работы", process:"От задачи до запуска", bureau:"О студии",
  bio:"Я ваш контакт от первого сообщения до сдачи. На созвоне разбираю, как устроена работа сейчас, предлагаю варианты и показываю работу по этапам. При необходимости подпишем NDA до передачи материалов.",
  steps:[["Разбор задачи","Вы описываете процесс и ожидаемый результат. Мы готовим вопросы и варианты реализации к первому созвону."],["Проектирование","На первом созвоне обсуждаем варианты. На втором уточняем детали и согласуем итоговый объём."],["Договор","Фиксируем результат, сроки, этапы и порядок приёмки. Порядок оплаты согласуем в договоре."],["Разработка и сдача","Показываем результат по этапам или целиком, как договорились. Учитываем обратную связь, подписываем закрывающие документы и получаем остаток оплаты."],["Сопровождение","Два месяца после сдачи исправляем обнаруженные недочёты без доплаты. Дополнительные задачи оцениваем отдельно."]],products:"Продукты Devlarion", about:"Основатель Devlarion", faq:"Частые вопросы", ask:"Какую задачу решаем?", close:"Расскажите Илье, как сейчас устроена работа и что хотите изменить.",
  faqs:[["Как узнать стоимость небольшого проекта?","В разделе услуг указаны стартовые цены и состав каждого пакета. Если нужны интеграции или несколько сценариев, на созвоне уточним объём и возможную скидку. После встречи пришлём итоговую стоимость."],["Можно ли организовать встречу?","Начнём с видеозвонка. Если нужна личная встреча, напишите город и что хотите обсудить — согласуем формат заранее."],["Можно работать в нашем контуре?","Да. Для развёртывания моделей заранее разбираем доступные мощности, требования к данным и ограничения доступа."],["Как оформляется NDA?","Обсудим режим конфиденциальности до передачи закрытых материалов и закрепим условия в документах."],["Сколько правок входит и кому передаётся код?","Объём правок, передачу исходников и права на результат согласуем в договоре до начала разработки."],["Что после двух месяцев поддержки?","Дальнейшие доработки оцениваем отдельно. Для регулярных задач можно согласовать подписку на сопровождение."]]
 },
 en: {
  nav:["Services","Work","Team","Contact"], cta:"Discuss a project", cases:"View our work", eyebrow:"Devlarion development studio",
  title:"Website development, bots and AI integration", intro:"We build and redesign websites, create Telegram and MAX bots and connect AI assistants to your knowledge base and CRM.",
  services:"Our capabilities", fees:"Pricing and timelines", estimate:"Estimate a project", work:"Selected work", process:"From brief to launch", bureau:"Team",
  bio:"I’m your point of contact from the first message to handover. On our call I ask how the work gets done today, propose a solution and show progress as it takes shape. We can sign an NDA before you share confidential material.",
  steps:[["Scope the project","Tell us about the current process and the outcome you need. We prepare questions and options before our first call."],["Project design","We discuss alternatives together, refine the proposal and agree on the scope in a second meeting."],["Agreement","We document the deliverables, timeline and acceptance criteria. The agreement sets out the payment schedule."],["Delivery","We deliver in stages or in full, address feedback and sign the acceptance documents before final payment."],["Support","We fix issues in the delivered scope for two months at no extra charge. Additional work is estimated separately."]],products:"Devlarion products",about:"Founder of Devlarion",faq:"Common questions",ask:"What are you working on?",close:"Tell Ilia how the work happens today and what you’d like to change.",
  faqs:[["How do I price a small project?","The services section lists starting prices and what each package covers. For integrations or multiple workflows, we’ll discuss scope and any applicable discount on a call, then send a final quote."],["Can we arrange a meeting?","We can start with a video call. For an in-person meeting, send your city and the topics you’d like to cover so we can agree on the format in advance."],["Can you deploy on our infrastructure?","Yes. We review your compute capacity, data requirements and access restrictions before selecting the deployment architecture."],["Can we work under NDA?","We agree on confidentiality terms before you share restricted materials."],["How do revisions and source ownership work?","The agreement sets out the revision scope, source delivery and rights before development begins."],["What happens after two months?","Further work is quoted separately. A support subscription is available for ongoing needs."]]
 }
};

export const homeCopy = {
  ru: {
    intro: 'Сайты с каталогом, боты для записи, интеграция с CRM и ИИ-сервисы. Посмотрите услуги, цены и примеры проектов Devlarion.',
    audience: 'Для кого',
    segmentAction: 'Смотреть решения',
    visited: 'Вы смотрели',
    why: 'Зачем бизнесу сайт',
    whyText: 'На сайте клиент может проверить условия, записаться или оставить заявку. Заявку можно передать в Telegram или CRM, чтобы менеджеру не пришлось переносить её вручную.',
    whyLink: 'Когда стоит делать сайт',
    growth: 'Рост после запуска',
    growthLinks: [['SEO', 'Видимость в Яндексе и Google.'], ['GEO', 'Присутствие в ответах ИИ.'], ['Сопровождение', 'Правки, мониторинг и развитие.']],
  },
  en: {
    intro: 'Catalogue websites, booking bots, CRM integrations and AI services. Browse Devlarion’s services, prices and projects.',
    audience: 'Who we work with',
    segmentAction: 'Explore solutions',
    visited: 'You viewed this',
    why: 'When a website helps',
    whyText: 'Customers can check your terms, book or leave an enquiry. You can route enquiries to Telegram or your CRM so staff don’t have to copy them by hand.',
    whyLink: 'When to build a website',
    growth: 'Growth after launch',
    growthLinks: [['SEO', 'Visibility in Google and Yandex.'], ['GEO', 'Visibility in AI answers.'], ['Support', 'Updates, monitoring and improvements.']],
  },
};

export const styleCopy = {
  ru: { label: 'Версия сайта', classic: 'Классическая', motion: 'С анимацией', link: 'Версия с анимацией' },
  en: { label: 'Site version', classic: 'Classic', motion: 'Animated', link: 'Animated version' },
};
