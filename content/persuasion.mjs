// Shared copy and page-specific examples for segment and service pages.

export const shared = {
  ru: {
    trust: [
      ['Ведёт Илья', 'Один контакт от первого созвона до сдачи.'],
      ['Смета до старта', 'Объём, цену и сроки фиксируем в договоре.'],
      ['2 месяца поддержки', 'Исправления в согласованном объёме входят в каждый проект.'],
      ['Кейсы и демо', 'Можно посмотреть, как работают проекты.'],
    ],
    capacityTitle: 'Когда можно начать',
    capacityText: 'Напишите, к какой дате хотите запуститься. Согласуем дату старта после первого разговора.',
    capacityCta: 'Уточнить сроки',
    nextTitle: 'Другие услуги',
    bundleTitle: 'Сайт, поиск и бот в одном проекте',
    bundleText: 'Одна команда настраивает сайт, поиск и бота, который передаёт заявки. Сопровождение можно включить в проект.',
    bundleCta: 'Как работает пакет',
    shiftsTitle: 'Что меняется',
    before: 'Сейчас',
    after: 'С Devlarion',
  },
  en: {
    trust: [
      ['Your contact is Ilia', 'Ilia leads the project from the first call through launch.'],
      ['A quote before we start', 'Scope, price and timing are agreed in the contract before any work begins.'],
      ['Two months of support', 'Fixes within the agreed scope are included in every project.'],
      ['Case studies and demos', 'See how the projects work.'],
    ],
    capacityTitle: 'Project start dates',
    capacityText: 'Tell us when you want to launch. We agree a start date after the first call.',
    capacityCta: 'Ask about timing',
    nextTitle: 'Related services',
    bundleTitle: 'Website, search and bot in one project',
    bundleText: 'One team sets up the website, search visibility and the bot that routes enquiries. You can include ongoing support in the project.',
    bundleCta: 'How the bundle works',
    shiftsTitle: 'What changes',
    before: 'Today',
    after: 'With Devlarion',
  },
};

export const sell = {
  'self-employed/': {
    ru: {
      lossTitle: 'Где теряются заявки',
      lossLead: 'Если заявки приходят в личные сообщения, их легко пропустить во время работы.',
      losses: [
        ['Цены и свободное время', 'Клиент может узнать стоимость и выбрать время, пока вы заняты.'],
        ['Комиссия площадки', 'Сравните комиссию агрегатора с расходами на собственный сайт и запись.'],
        ['Заявки вне рабочего времени', 'Форма или бот примет заявку, которую вы обработаете в удобное время.'],
        ['Прямая ссылка на запись', 'Добавьте ссылку в профиль и отправляйте её постоянным клиентам.'],
      ],
      shifts: [
        ['Одни и те же вопросы в переписке', 'Бот отвечает на частые вопросы и собирает данные для записи.'],
        ['Обращения в разных чатах', 'Заявки из подключённых каналов приходят в один чат Telegram.'],
        ['Запись через площадку', 'Добавляется прямая запись по ссылке с сайта, из профиля и с карт.'],
      ],
      cross: [
        ['seo/', 'Сайт в поиске и на картах', 'Проверяем страницы услуг, карточки на картах и технические настройки сайта.'],
        ['geo/', 'Упоминания в ответах ИИ', 'Проверяем, как ассистенты описывают ваши услуги и какие источники используют.'],
        ['support/', 'Обновления на сайте', 'Меняем цены, акции и расписание по вашей заявке.'],
      ],
      closeTitle: 'Обсудим сайт или запись через бота',
      closeText: 'Расскажите, чем занимаетесь и как сейчас принимаете заявки. Илья предложит подходящий вариант.',
    },
    en: {
      lossTitle: 'Where enquiries get lost',
      lossLead: 'It is easy to miss an enquiry in direct messages while you are working.',
      losses: [
        ['Prices and available times', 'Customers can check prices and choose a time while you are working.'],
        ['Platform fees', 'Compare platform fees with the cost of running your own website and booking system.'],
        ['Out-of-hours enquiries', 'A form or bot can collect requests for you to answer when you are available.'],
        ['Direct booking link', 'Add the link to your profile and share it with returning customers.'],
      ],
      shifts: [
        ['Repeated questions in chat', 'A bot answers common questions and collects booking details.'],
        ['Enquiries scattered across apps', 'Enquiries from connected channels arrive in one Telegram chat.'],
        ['Booking through a platform', 'Customers can also book directly from your site, profile or map listing.'],
      ],
      cross: [
        ['seo/', 'Search and map listings', 'We review service pages, map listings and the site’s technical settings.'],
        ['geo/', 'Mentions in AI answers', 'We check how assistants describe your services and which sources they use.'],
        ['support/', 'Website updates', 'We update prices, offers and opening hours on request.'],
      ],
      closeTitle: 'Discuss a website or booking bot',
      closeText: 'Tell us what you do and how you currently take enquiries. Ilia will suggest a starting point.',
    },
  },

  'business/': {
    ru: {
      lossTitle: 'Во что обходится «пока и так работает»',
      lossLead: 'Проверьте, где сотрудники переносят заявки вручную и какие каналы приводят клиентов.',
      losses: [
        ['Ручной перенос', 'Проверьте, кто переносит заявки в таблицу или CRM и какие поля приходится заполнять повторно.'],
        ['Источник заявки', 'Посмотрите, видит ли менеджер, с какой страницы или из какой рекламы пришёл клиент.'],
        ['Форма на телефоне', 'Попробуйте сами отправить заявку с телефона и проверьте, куда она попадёт.'],
        ['Очередь обращений', 'Уточните, кто отвечает за заявки с сайта, из мессенджеров и с маркетплейсов.'],
      ],
      shifts: [
        ['Заявки вручную в таблицах', 'Форма передаёт данные в CRM и отправляет уведомление менеджеру.'],
        ['Источник не записан', 'В карточке обращения видны источник и итог работы с заявкой.'],
        ['Сайт, который неудобно обновлять', 'Свои тексты и цены меняете сами, без программиста.'],
      ],
      cross: [
        ['seo/', 'Настройка поиска', 'Подбираем запросы клиентов и готовим под них страницы услуг.'],
        ['geo/', 'Упоминания в ответах ИИ', 'Проверяем ответы об услугах и уточняем данные на страницах.'],
        ['bundle/', 'Сайт, бот и CRM', 'Можно оценить сайт, запись и обработку заявок в одной смете.'],
      ],
      closeTitle: 'Пилот на одном процессе',
      closeText: 'Расскажите, где сейчас теряются заявки. Я предложу первый этап с понятной сметой, без обязательств на весь проект.',
    },
    en: {
      lossTitle: 'What “it works well enough” really costs',
      lossLead: 'Check where staff transfer enquiries by hand and which channels bring in customers.',
      losses: [
        ['Manual data entry', 'Check who copies enquiries into the spreadsheet or CRM and which fields have to be entered again.'],
        ['Enquiry source', 'Check whether the team can see which page or ad brought in an enquiry.'],
        ['Forms on phones', 'Send a test enquiry from your phone and see where it lands.'],
        ['Who follows up?', 'Check who handles enquiries from the site, messaging apps and marketplaces.'],
      ],
      shifts: [
        ['Enquiries copied into spreadsheets', 'The form records the details in the CRM and notifies the right person.'],
        ['Enquiry source not recorded', 'The enquiry record shows where it came from and how it was handled.'],
        ['A site that is hard to update', 'You change copy and prices yourself, without a developer.'],
      ],
      cross: [
        ['seo/', 'Search optimisation', 'We review the terms customers use and build service pages around them.'],
        ['geo/', 'Mentions in AI answers', 'We check answers about your services and clarify the information on your pages.'],
        ['bundle/', 'Website, bot and CRM', 'Get one estimate for the website, booking and enquiry handling.'],
      ],
      closeTitle: 'Pilot one workflow',
      closeText: 'Tell me where enquiries get lost today. I will propose a first stage with a clear quote and no commitment to the whole project.',
    },
  },

  'enterprise/': {
    ru: {
      lossTitle: 'Что согласовать до пилота',
      lossLead: 'Выберите один процесс и определите, кто отвечает за данные, интеграции и оценку пилота.',
      losses: [
        ['Ограничения на данные', 'Уточните, какие данные можно передавать, где их хранить и кто получит доступ.'],
        ['Обмен между системами', 'Отметьте, какие данные сотрудники переносят вручную между CRM, ERP и учётом.'],
        ['Согласование с ИТ-службой', 'До начала работ соберите требования к безопасности, документации и запуску.'],
        ['Критерии пилота', 'Заранее договоритесь, какой результат позволит расширить проект.'],
      ],
      shifts: [
        ['Данные должны оставаться внутри компании', 'При локальном развёртывании модель работает на ваших серверах.'],
        ['Эффект пока не измерен', 'Проверяем один процесс и оцениваем результат по согласованным показателям.'],
        ['Материалы требуют NDA', 'Согласуем NDA до передачи материалов и назначим ответственного за проект.'],
      ],
      cross: [
        ['support/', 'Поддержка после запуска', 'Согласуем время реакции по SLA и график обновлений.'],
        ['why-website/', 'Корпоративный сайт и заявки', 'Страницы услуг, формы и связь с вашей системой работы с заявками.'],
        ['bundle/', 'Сайт и сервисы в одном проекте', 'Подготовим общую смету на сайт, интеграции и поддержку.'],
      ],
      closeTitle: 'Начните с бесплатной диагностики',
      closeText: 'Созвон, разбор процесса и оценка эффекта ничего не стоят и ни к чему не обязывают. Решение о пилоте вы принимаете после.',
    },
    en: {
      lossTitle: 'What to agree before a pilot',
      lossLead: 'Pick one process and decide who is responsible for the data, integrations and pilot evaluation.',
      losses: [
        ['Data restrictions', 'Decide what can be shared, where data should be stored and who may access it.'],
        ['Exchange between systems', 'List the fields staff copy by hand between CRM, ERP and accounting.'],
        ['IT review', 'Gather the security, documentation and deployment requirements before work begins.'],
        ['Pilot criteria', 'Agree in advance what result would justify expanding the project.'],
      ],
      shifts: [
        ['Data must stay inside the company', 'With an on-premises deployment, the model runs on your servers.'],
        ['Impact still unmeasured', 'We test one process and evaluate it against agreed measures.'],
        ['Materials require an NDA', 'We agree on an NDA before sharing materials and assign a project lead.'],
      ],
      cross: [
        ['support/', 'Support after launch', 'Agree on response times and an update schedule.'],
        ['why-website/', 'A website for enquiries', 'Service pages, forms and a connection to the system you use to handle enquiries.'],
        ['bundle/', 'Website and services in one project', 'Get one estimate for the site, integrations and support.'],
      ],
      closeTitle: 'Start with a free discovery call',
      closeText: 'The call, process review and impact estimate cost nothing and commit you to nothing. You decide on a pilot afterwards.',
    },
  },

  'why-website/': {
    ru: {
      lossTitle: 'Что клиенту нужно узнать до заявки',
      lossLead: 'Проверьте, может ли клиент с телефона найти услугу, посмотреть примеры и связаться с вами.',
      losses: [
        ['Где вас найти', 'Добавьте ссылку на сайт в профиль и проверьте, куда ведёт ссылка с карты.'],
        ['Сколько стоит и что входит', 'Соберите в одном месте цены, примеры работ и реквизиты.'],
        ['Как оставить заявку', 'Форма или бот принимает запрос и уведомляет вас, даже если вы не можете ответить сразу.'],
        ['Куда вернуться позже', 'Домен и прямая ссылка на запись остаются у вас.'],
      ],
      shifts: [
        ['Только соцсети', 'Соцсети дают охват, сайт даёт решение о покупке.'],
        ['«Нет времени этим заниматься»', 'Структуру и тексты берём на себя. От вас — один созвон и материалы.'],
        ['«Это дорого»', 'Калькулятор покажет пример по вашему среднему чеку и доле заявок, которые доходят до оплаты.'],
      ],
      cross: [
        ['seo/', 'Сайт в поиске', 'Проверяем, доступны ли страницы поисковикам и совпадают ли они с запросами клиентов.'],
        ['geo/', 'Сведения о компании в ответах ИИ', 'Проверяем упоминания и помогаем исправить данные на сайте.'],
        ['bundle/', 'Сайт, поиск, бот и поддержка', 'В калькуляторе можно оценить эти услуги вместе со скидкой за объём.'],
      ],
      closeTitle: 'Выберите вариант сайта',
      closeText: 'Посмотрите варианты ниже или напишите Илье. Он ответит в течение дня.',
    },
    en: {
      lossTitle: 'What customers need before they enquire',
      lossLead: 'Check whether a customer on a phone can find the service, see examples and contact you.',
      losses: [
        ['Where to find you', 'Add your website to your profile and test the link from your map listing.'],
        ['Price and scope', 'Put prices, examples and business details where customers can find them together.'],
        ['How to enquire', 'A form or bot can collect a request and notify you when you are away.'],
        ['Where to come back', 'You keep the domain and direct booking link.'],
      ],
      shifts: [
        ['Social media only', 'Social media gives reach, a website closes the decision.'],
        ['“I don’t have time for this”', 'We handle structure and copy. You bring one call and your materials.'],
        ['“It’s expensive”', 'Run an example using your average order value and the share of enquiries that become sales.'],
      ],
      cross: [
        ['seo/', 'Search visibility', 'Check whether search engines can read the pages and whether they match what customers search for.'],
        ['geo/', 'Business details in AI answers', 'We review mentions and help correct information on the site.'],
        ['bundle/', 'Website, search, bot and support', 'Estimate these services together with the volume discount.'],
      ],
      closeTitle: 'Choose a website option',
      closeText: 'See the options below or message Ilia. He will reply within a day.',
    },
  },

  'seo/': {
    ru: {
      lossTitle: 'Что проверяем на SEO-аудите',
      lossLead: 'Смотрим, есть ли в поиске нужные страницы и что мешает посетителям перейти на сайт.',
      losses: [
        ['Запросы по услуге и городу', 'Сопоставляем слова клиентов в поиске с названиями и содержанием страниц.'],
        ['Переходы из поиска и рекламы', 'Смотрим посещения по источникам, чтобы видеть их по отдельности.'],
        ['Ошибки на сайте', 'Проверяем скорость, дубли страниц и разметку.'],
        ['Карточка на картах', 'Проверяем адрес, график, телефон и ссылку на сайт в Яндекс Картах.'],
      ],
      shifts: [
        ['Общая страница на все услуги', 'У каждой услуги есть страница с ответами на вопросы клиентов.'],
        ['Нет данных о показах в поиске', 'Инструменты поисковиков показывают, какие страницы видны и по каким запросам.'],
        ['В отчёте видны только платные переходы', 'Отслеживаем обычный поиск отдельно от рекламы.'],
      ],
      cross: [
        ['geo/', 'ИИ-поиск', 'Для него тоже пригодятся страницы с актуальной информацией об услугах.'],
        ['why-website/', 'Если сайта пока нет', 'Посмотрите, что включить в первые страницы.'],
        ['bundle/', 'Сайт и SEO в одном проекте', 'Планируем страницы под поисковые запросы до запуска.'],
      ],
      closeTitle: 'Начните с аудита',
      closeText: 'Пришлите ссылку на сайт. Илья проверит, какие страницы видны поисковикам, и подскажет, с чего начать правки.',
    },
    en: {
      lossTitle: 'What we check in an SEO audit',
      lossLead: 'We check whether the right pages appear in search and what makes it harder for customers to reach the site.',
      losses: [
        ['Service and location searches', 'Compare the words customers use with the titles and content of your pages.'],
        ['Search and advertising traffic', 'Review visits by source to see search and advertising traffic separately.'],
        ['Technical problems', 'Check loading times, duplicate pages and site markup.'],
        ['Map listing', 'Verify the address, opening hours, phone number and website link.'],
      ],
      shifts: [
        ['One general page for every service', 'Each service has a page that answers customer questions.'],
        ['No data on search impressions', 'Search tools show which pages appear and for which queries.'],
        ['Only paid visits appear in reporting', 'Track organic search separately from ads.'],
      ],
      cross: [
        ['geo/', 'AI search', 'Up-to-date service pages are useful here too.'],
        ['why-website/', 'If you have no site yet', 'See what to include on your first pages.'],
        ['bundle/', 'Website and SEO in one project', 'Plan the pages around search terms before launch.'],
      ],
      closeTitle: 'Start with an audit',
      closeText: 'Send us your website link. Ilia will check which pages are visible in search and suggest what to fix first.',
    },
  },

  'geo/': {
    ru: {
      lossTitle: 'Что ИИ отвечает о вашей компании',
      lossLead: 'На аудите задаём ChatGPT, Алисе и Perplexity вопросы об услугах и проверяем ответы и источники.',
      losses: [
        ['Упоминания компании', 'Проверяем, появляется ли название компании в ответах на вопросы о её услугах.'],
        ['Источники', 'Записываем, на какие страницы и справочники ссылается ассистент.'],
        ['Сравнение формулировок', 'Задаём вопросы по-разному и смотрим, что меняется в ответах.'],
        ['Точность сведений', 'Сверяем названия услуг, цены и контакты с тем, что опубликовано на вашем сайте.'],
      ],
      shifts: [
        ['На сайте нет ответа на частый вопрос', 'Добавляем на страницу сведения, на которые можно сослаться.'],
        ['Неясно, какие данные использует ИИ', 'В отчёте видны вопросы, ответы и источники.'],
        ['Информация противоречива', 'Контакты, цены и описание согласованы между сайтом и справочниками.'],
      ],
      cross: [
        ['seo/', 'Технические настройки для поиска', 'Проверяем, какие страницы доступны для индексации.'],
        ['support/', 'Актуальные сведения на сайте', 'Обновляем разметку и тексты, когда меняются услуги и цены.'],
        ['bundle/', 'GEO и SEO в одном проекте', 'Общие правки структуры и разметки включаем в одну смету.'],
      ],
      closeTitle: 'Проверим ответы о вашей компании',
      closeText: 'Пришлите ссылку на сайт и несколько вопросов, которые обычно задают клиенты. С них начнём проверку.',
    },
    en: {
      lossTitle: 'What AI assistants say about your business',
      lossLead: 'We ask ChatGPT, Alice and Perplexity about your services and check their answers and sources.',
      losses: [
        ['Business mentions', 'Check whether the company comes up in answers about its services.'],
        ['Sources', 'Record which pages and directories an assistant cites.'],
        ['Different ways of asking', 'Phrase the questions differently and see how the answers change.'],
        ['Accuracy', 'Check services, prices and contact details against the information on your site.'],
      ],
      shifts: [
        ['A common question has no answer on the site', 'Add clear information to the page that assistants can cite.'],
        ['Unknown sources', 'The audit lists questions, answers and sources.'],
        ['Contradicting information', 'Contacts, prices and descriptions are consistent between your site and directories.'],
      ],
      cross: [
        ['seo/', 'Technical search settings', 'Check which pages search engines can index.'],
        ['support/', 'Up-to-date information', 'We update markup and copy when services or prices change.'],
        ['bundle/', 'GEO and SEO in one project', 'We quote shared work on structure and markup together.'],
      ],
      closeTitle: 'Request a visibility audit',
      closeText: 'Send your website link and a few questions customers typically ask. We will start with those.',
    },
  },

  'support/': {
    ru: {
      lossTitle: 'Что проверять после запуска сайта',
      lossLead: 'Начинаем с доступности, форм и страниц, которые чаще всего меняются.',
      losses: [
        ['Формы заявок', 'Проверяем, что тестовая заявка доходит до нужной почты, чата или CRM.'],
        ['Цены и расписание', 'Обновляем цены, график работы и акции по вашим заявкам.'],
        ['Безопасность и обновления', 'Следим за обновлениями компонентов и резервными копиями.'],
        ['Новые страницы', 'Согласуем правки, когда появляется услуга, филиал или новый канал связи.'],
      ],
      shifts: [
        ['Доступность проверяют вручную', 'Настраиваем мониторинг и уведомления о сбоях.'],
        ['Правки копятся в переписке', 'Задачи можно присылать в Telegram в рамках часов по тарифу.'],
        ['Статистика в разных местах', 'На тарифах выше базового готовим ежемесячный отчёт.'],
      ],
      cross: [
        ['seo/', 'Поиск', 'На тарифе «Рост» включены работы по SEO и GEO.'],
        ['geo/', 'Сведения для ИИ-поиска', 'Обновляем данные об услугах, когда они меняются.'],
        ['bundle/', 'Разработка с сопровождением', 'Поддержку сайта можно включить в проект.'],
      ],
      closeTitle: 'Подобрать тариф поддержки',
      closeText: 'Первые два месяца после запуска исправления входят в проект. Дальше выберите тариф. Сайт, сделанный не нами, берём после аудита.',
    },
    en: {
      lossTitle: 'What to check after the site goes live',
      lossLead: 'Start with uptime, enquiry forms and the pages that change most often.',
      losses: [
        ['Enquiry forms', 'Check that a test enquiry reaches the right inbox, chat or CRM.'],
        ['Prices and opening hours', 'We update prices, hours and promotions on request.'],
        ['Security and updates', 'We check component updates and backups.'],
        ['New pages', 'Agree on changes when you add a service, branch or contact channel.'],
      ],
      shifts: [
        ['Uptime checked by hand', 'We set up monitoring and outage alerts.'],
        ['Edits spread across messages', 'Send changes through Telegram and use the hours included in your plan.'],
        ['Stats in different places', 'Plans above Basic include a monthly analytics report.'],
      ],
      cross: [
        ['seo/', 'Search optimisation', 'The Growth plan includes SEO and GEO work.'],
        ['geo/', 'Information for AI search', 'We update your published service details when they change.'],
        ['bundle/', 'Development with ongoing support', 'Include website support in the project.'],
      ],
      closeTitle: 'Choose a support plan',
      closeText: 'For the first two months after launch, fixes are part of the project. After that, choose a plan. We take on sites we did not build after an audit.',
    },
  },
};

// The bundle page (route: bundle/)
export const bundle = {
  ru: {
    label: 'Пакеты услуг',
    title: 'Сайт, SEO, GEO, бот и поддержка в одном проекте',
    description: 'Согласуем, какие страницы нужны, как бот будет принимать заявки и кто обновит сайт после запуска. Соберём работы в одну смету.',
    card: 'Что входит в один проект и как посчитать стоимость.',
    whyTitle: 'Что согласуем до начала работ',
    why: [
      ['Общий бриф', 'Записываем, какие услуги вы продаёте, как клиенты находят вас и что нужно команде.'],
      ['Что происходит с заявкой', 'Определяем, какие данные собирают форма и бот и кто получает уведомления.'],
      ['Страницы и поиск', 'Планируем структуру, тексты и разметку до разработки сайта.'],
      ['Смета и поддержка', 'Указываем состав работ, этапы, цену и условия сопровождения после запуска.'],
    ],
    flowTitle: 'Как работают услуги в пакете',
    flow: [
      ['Сайт', 'Собирает заявки и показывает цены'],
      ['SEO', 'Готовит страницы к показу в поиске'],
      ['GEO', 'Проверяет сведения о компании в ответах ИИ'],
      ['Бот', 'Отвечает сразу и передаёт заявку вам'],
      ['Поддержка', 'Обновляем сайт и проверяем формы'],
    ],
    compareTitle: 'По отдельности и пакетом',
    compareHead: ['', 'По отдельности', 'Пакетом'],
    compare: [
      ['Кто отвечает', 'Ответственные за каждую услугу', 'Илья ведёт проект'],
      ['Описание бизнеса', 'Бриф на каждую услугу', 'Общий бриф'],
      ['Интеграции', 'Согласуются отдельно', 'Входят в общую смету, если нужны'],
      ['Структура сайта и SEO', 'Отдельные планы работ', 'Общий план до запуска'],
      ['Стоимость', 'Смета на каждую услугу', 'Одна смета со скидкой за объём'],
      ['После запуска', 'Поддержка по каждой услуге', 'Два месяца исправлений и поддержка'],
    ],
    plansTitle: 'С чего начать',
    plans: [
      ['Старт', 'Сайт, бот для заявок и базовая аналитика.', 'landing automation', 'small'],
      ['Рост', 'Сайт, ИИ-ассистент, CRM и личный кабинет клиента.', 'web assistant platform', 'medium'],
      ['Под ключ', 'Дизайн, сайт, приложение, боты и сопровождение.', 'design web mobile automation support', 'large'],
    ],
    discountNote: 'Скидку за объём калькулятор учитывает сам. Итоговую цену и состав фиксируем в договоре до старта.',
    faqTitle: 'Частые вопросы про пакет',
    faq: [
      ['Можно начать с малого и расширить проект позже?', 'Да. Можно начать со «Старта» и позже добавить поиск или сопровождение. Что понадобится при расширении, обсудим до начала работ.'],
      ['Когда действует скидка?', 'Калькулятор учитывает скидку при выборе нескольких разовых услуг. Итоговую цену подтвердим после звонка.'],
      ['Можно заказать одну услугу?', 'Да. Выберите её отдельно в калькуляторе.'],
    ],
  },
  en: {
    label: 'Service bundles',
    title: 'Website, SEO, GEO, bot and support in one project',
    description: 'Agree on the pages, how the bot will take enquiries and who will look after the site after launch. Get one estimate for the work.',
    card: 'What is included and how to estimate the cost.',
    whyTitle: 'What we agree before starting',
    why: [
      ['One brief', 'We record the services you sell, how people find you and what your team needs.'],
      ['Enquiry handling', 'We decide what the forms and bot collect and who receives the notifications.'],
      ['Pages and search', 'We plan the site structure, copy and markup before development.'],
      ['Quote and support', 'The quote lists the work, stages, price and terms for support after launch.'],
    ],
    flowTitle: 'What each service does',
    flow: [
      ['Website', 'Collects enquiries and shows prices'],
      ['SEO', 'Prepares pages for search'],
      ['GEO', 'Checks business information in AI answers'],
      ['Bot', 'Replies at once and passes the enquiry to you'],
      ['Support', 'We update the site and test the forms'],
    ],
    compareTitle: 'Separately versus as a bundle',
    compareHead: ['', 'Separately', 'As a bundle'],
    compare: [
      ['Who is responsible', 'Lead for each service', 'Ilia leads the project'],
      ['Business brief', 'One brief for each service', 'One shared brief'],
      ['Integrations', 'Agreed separately', 'Included in the same quote when needed'],
      ['Site structure and SEO', 'Separate plans', 'One plan before launch'],
      ['Cost', 'A quote for each service', 'One quote with a volume discount'],
      ['After launch', 'Support for each service', 'Two months of fixes plus support'],
    ],
    plansTitle: 'Where to start',
    plans: [
      ['Start', 'Website, enquiry bot and basic analytics.', 'landing automation', 'small'],
      ['Growth', 'Website, AI assistant, CRM and customer portal.', 'web assistant platform', 'medium'],
      ['End to end', 'Design, website, app, bots and support.', 'design web mobile automation support', 'large'],
    ],
    discountNote: 'The calculator applies the volume discount itself. We fix the final price and scope in the contract before starting.',
    faqTitle: 'Common questions about bundles',
    faq: [
      ['Can I start small and expand later?', 'Yes. You can begin with the Start bundle and add search or support later. We’ll discuss what an expansion would require before work begins.'],
      ['When does the discount apply?', 'The estimator applies a discount when you choose multiple one-off services. We confirm the final price after a call.'],
      ['Can I order a single service?', 'Yes. Select it on its own in the estimator.'],
    ],
  },
};
