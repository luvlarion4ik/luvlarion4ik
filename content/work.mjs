export const contacts = {
  github: 'https://github.com/luvlarion4ik',
  telegram: 'https://t.me/LuvLarion4ik',
  threads: 'https://www.threads.com/@luvlarion4ik',
  email: 'larion4ik123@gmail.com',
  channel: null,
};

const orient = {
  id: 'orient-logic',
  segments: ['business', 'enterprise'],
  name: 'Orient Logic',
  image: 'work/orient.webp',
  mobile: 'work/orient-mobile.webp',
  concept: false,
  status: 'live',
  size: [1440, 900],
  href: 'https://orientlogic.ru/',
  hrefLang: 'ru',
  tags: ['Next.js', 'TypeScript', 'Telegram'],
  stack: {
    front: ['Next.js', 'TypeScript', 'Tailwind CSS'],
    integrations: ['Telegram'],
  },
};

const kitchens = {
  id: 'kitchens',
  segments: ['self-employed', 'business'],
  name: 'Kitchen Showroom',
  image: 'work/kitchens.webp',
  mobile: 'work/kitchens-mobile.webp',
  concept: false,
  status: 'live',
  size: [1440, 900],
  href: 'https://luvlarion4ik.github.io/kuhni/',
  hrefLang: 'ru',
  tags: ['MAX', 'FastAPI', 'SQLite'],
  stack: {
    front: ['JavaScript', 'Vite'],
    back: ['Python', 'FastAPI'],
    data: ['SQLite'],
    integrations: ['MAX Bot API'],
    hosting: ['GitHub Pages'],
  },
};

const modular = {
  id: 'modular-houses',
  segments: ['self-employed'],
  name: 'Modular House',
  image: 'work/modular-houses.webp',
  mobile: 'work/modular-houses-mobile.webp',
  concept: true,
  status: 'demo',
  size: [1440, 900],
  href: 'https://luvlarion4ik.github.io/modular_houses/',
  hrefLang: 'ru',
  stack: {
    front: ['HTML', 'CSS', 'JavaScript'],
    integrations: ['Telegram'],
    hosting: ['GitHub Pages'],
  },
  curators: [],
};

const printed = {
  id: '3d-dom',
  segments: ['enterprise'],
  image: 'work/3d-dom.webp',
  mobile: 'work/3d-dom-mobile.webp',
  concept: true,
  status: 'demo',
  size: [1440, 900],
  href: 'https://luvlarion4ik.github.io/3dDom/',
  hrefLang: 'ru',
  stack: {
    front: ['HTML', 'CSS', 'JavaScript'],
    integrations: ['EmailJS'],
    hosting: ['GitHub Pages'],
  },
  curators: [],
};

export const cases = {
  ru: [
    {
      ...orient,
      type: 'Международная логистика',
      task: 'Объединить расчёт доставки из Китая в Россию, обработку обращений и работу с заказами.',
      solution: 'Клиент указывает маршрут, вес и объём груза в форме расчёта. Менеджер проверяет заявку в CRM и подтверждает цену и срок доставки. После оформления клиент отслеживает заказ в личном кабинете.',
      result: 'Клиент подаёт заявку на сайте и отслеживает заказ в личном кабинете. Менеджер обрабатывает заявку в CRM.',
      curators: [{ person: 'ilya', role: 'Руководство проектом и разработка' }],
      flow: ['Сайт и ИИ-ассистент', 'Заявка', 'CRM', 'Личный кабинет'],
      alt: 'Главная страница логистической компании Orient Logic с переходом к расчёту доставки',
    },
    {
      ...kitchens,
      type: 'Мебельный салон «Интерьер» · сайт и MAX-бот',
      task: 'Помочь покупателю увидеть выбранную кухню в своём помещении, оценить бюджет и передать салону готовую заявку.',
      solution: 'Подключили к каталогу MAX-бота. Он принимает фото комнаты, помогает выбрать кухню, готовит визуализацию и считает предварительную стоимость. Сотрудники салона управляют настройками в панели.',
      result: 'Салон получает выбранную кухню, фото, визуализацию и расчёт в одной заявке. Менеджер уточняет комплектацию и итоговую стоимость.',
      curators: [],
      flow: ['Фото помещения', 'Выбор кухни', 'Визуализация', 'Предварительный расчёт', 'Заявка в салоне'],
      alt: 'Первый экран Kitchen Showroom с названием мебельного салона «Интерьер»',
      gallery: {
        image: 'work/kitchens-gallery.webp',
        size: [1440, 900],
        alt: 'Галерея установленных кухонь и блок MAX-бота на сайте мебельного салона «Интерьер»',
      },
    },
    {
      ...modular,
      type: 'Модульные дома',
      task: 'Сделать каталог для компании, которая продаёт и перевозит модульные дома.',
      solution: 'Собрали каталог моделей с планировками, площадью, отделкой и комплектацией. Запросы на расчёт и заявки приходят в Telegram.',
      result: 'Посетитель сравнивает модели и может запросить расчёт или оставить заявку в Telegram.',
      demoNote: 'Рабочий сайт использует название, логотип и каталог клиента. Здесь показана версия с условными данными.',
      tags: ['Каталог', 'Telegram'],
      alt: 'Карточка модульного дома Vista 28 / E5 с фотографией, площадью и размерами',
    },
    {
      ...printed,
      name: 'Дома из 3D-принтера',
      type: 'Строительные технологии',
      task: 'Объяснить покупателю, как печатают дом и в каком виде его можно получить.',
      solution: 'Разложили процесс по этапам и показали четыре варианта готовности — от коробки до полной отделки.',
      result: 'Можно посмотреть состав работ по каждому варианту и выбрать, на каком этапе принимать дом.',
      demoNote: 'У клиента работает тот же сайт под своим названием и логотипом. Название, цены и объекты в демонстрационной версии условные.',
      tags: ['3D-печать', 'Каталог комплектаций'],
      alt: 'Демонстрационный сайт о строительстве домов методом 3D-печати',
    },
  ],
  en: [
    {
      ...orient,
      type: 'International freight',
      task: 'Let customers request a quote for shipping from China to Russia, send enquiries and track their orders.',
      solution: 'The customer enters the route, weight and volume in the quote form. The manager reviews the enquiry in the CRM and confirms the price and timing. The customer can track the order in their account.',
      result: 'Clients can clarify terms and send enquiries online. The freight team handles them in the CRM, and clients can track their orders in their accounts.',
      curators: [{ person: 'ilya', role: 'Project lead and developer' }],
      flow: ['Website and AI assistant', 'Enquiry', 'CRM', 'Client account'],
      demoNote: 'Localized preview. The original client website is in Russian.',
      alt: 'Localized illustration of the Orient Logic freight quote form',
    },
    {
      ...kitchens,
      type: 'Interier kitchen showroom · website and MAX bot',
      task: 'Help buyers preview a kitchen in their own room, estimate the cost and send the showroom a complete enquiry.',
      solution: 'We connected the catalogue to a MAX bot. It accepts room photos, helps buyers choose a kitchen, generates a preview and estimates the cost. Showroom staff control the settings in an admin panel.',
      result: 'The showroom receives the selection, photo, visualisation and estimate in one enquiry. Staff confirm the final specification and price.',
      curators: [],
      flow: ['Room photo', 'Kitchen selection', 'Visualisation', 'Initial estimate', 'Showroom enquiry'],
      demoNote: 'Localized preview. The original client website is in Russian.',
      alt: 'Localized illustration of the Interier showroom and its kitchen planning workflow',
      gallery: {
        image: 'work/kitchens-gallery.webp',
        size: [1440, 900],
        alt: 'Localized illustration of the Interier kitchen gallery and the MAX bot',
      },
    },
    {
      ...modular,
      name: 'Modular Houses',
      type: 'Modular housing',
      task: 'Build a catalogue for a business that sells and transports modular homes.',
      solution: 'We built a catalogue with floor plans, sizes, finishes and fittings. Quote requests and enquiries go to Telegram.',
      result: 'Visitors can compare models and request a quote or leave an enquiry in Telegram.',
      demoNote: 'The client runs the same site with its own name, logo and catalogue. This demo uses sample data.',
      tags: ['Product catalogue', 'Telegram'],
      alt: 'Modular Houses product page showing the Vista 28 / E5 with dimensions and floor area',
    },
    {
      ...printed,
      name: '3D-printed homes',
      type: 'Construction technology',
      task: 'Show prospective buyers how a house is printed and what they can expect at handover.',
      solution: 'We documented the construction stages and four handover options, from a structural shell to a fully finished home.',
      result: 'Buyers can review the work included at each handover stage and choose the option that suits them.',
      demoNote: 'The client runs the same site under its own name and logo. The demo uses a sample name, prices and properties.',
      tags: ['3D printing', 'Specifications'],
      alt: 'Demonstration website explaining 3D-printed housing',
    },
  ],
};

const keyway = (text, upstream) => [
  { label: text, href: contacts.telegram },
  { label: upstream, href: 'https://github.com/Magerko/copilot' },
];

export const products = {
  ru: [
    { name: 'Технологии города', preview: 'city', status: 'B2B / B2G · NDA', summary: 'Подключаем коммерческий сервис к государственной платформе, чтобы упростить доступ к услуге. Детали проекта закрыты по NDA.', links: [{ label: 'Обсудить похожую задачу', href: contacts.telegram + '?text=' + encodeURIComponent('Хочу обсудить похожую интеграцию.') }] },
    { name: 'Larion Keyway', status: 'Бета · подготовка к лицензированию', summary: 'Приложение для macOS с управлением с клавиатуры на основе открытого Copilot от Magerko. Готовим коммерческий выпуск.', links: keyway('Обсудить бету или лицензию', 'Исходный проект · MIT') },
    {
      name: 'Cognivue', preview: 'cognivue', status: 'MVP в разработке',
      summary: 'Инструмент для команд, которые хотят оценить реакцию аудитории на интерфейс или рекламный материал до запуска.',
      details: {
        title: 'Пример оценки макета',
        description: 'Загрузите макет и задайте вопрос. Отчёт покажет, какие элементы привлекли внимание и что стоит проверить перед запуском.',
      },
      links: [{ label: 'Запросить пилот', href: contacts.telegram + '?text=' + encodeURIComponent('Хочу обсудить пилот Cognivue.') }],
    },
    {
      name: 'Аксента', preview: 'axenta', status: 'Демо · в разработке',
      summary: 'ИИ-репетитор, который определяет уровень ученика и помогает разбирать задания по конспектам и фотографиям тетрадей.',
      details: {
        title: 'Мини-школа для педагога',
        description: 'В демо педагог подключает учеников и назначает задания. Родители видят прогресс своего ребёнка. Для демонстрации используется учебная группа с условными данными.',
        roles: [
          ['Педагог', 'Назначает задания и отслеживает выполнение'],
          ['Ученик', 'Выполняет задания и видит свой прогресс'],
          ['Родитель', 'Просматривает отчёт по своему ребёнку'],
        ],
        metrics: [
          ['Назначенные и выполненные задания', 'Назначения и статус сдачи', 'Педагог и родитель'],
          ['Прогресс по темам', 'Результаты проверенных работ', 'Педагог, ученик и родитель'],
          ['Недавние результаты', 'Освоенная тема или завершённый этап с датой', 'Педагог, ученик и родитель'],
        ],
      },
      links: [{ label: 'Запросить доступ к демо', href: contacts.telegram + '?text=' + encodeURIComponent('Хочу запросить доступ к демо «Аксента».') }],
    },
  ],
  en: [
    { name: 'City Technologies', preview: 'city', status: 'B2B / B2G · NDA', summary: 'We are integrating a commercial service into a public-sector platform to simplify access for users. Project details are covered by a confidentiality agreement.', links: [{ label: 'Discuss a similar project', href: contacts.telegram + '?text=' + encodeURIComponent('I would like to discuss a similar integration.') }] },
    { name: 'Larion Keyway', status: 'Beta · preparing for licensing', summary: 'A keyboard-driven macOS app based on Magerko’s open-source Copilot. A commercial release is in preparation.', links: keyway('Discuss beta access or licensing', 'Original project · MIT') },
    {
      name: 'Cognivue', preview: 'cognivue', status: 'MVP in development',
      summary: 'A tool for teams exploring how an audience might respond to an interface or advertising creative before launch.',
      details: {
        title: 'Sample design review',
        description: 'Upload a design and ask a question. The report shows which elements drew attention and what to test before launch.',
      },
      links: [{ label: 'Request a pilot', href: contacts.telegram + '?text=' + encodeURIComponent('I would like to discuss a Cognivue pilot.') }],
    },
    {
      name: 'Axenta', preview: 'axenta', status: 'Demo · in development',
      summary: 'An AI tutor that assesses a learner’s level and helps explain assignments using notes and photos of their work.',
      details: {
        title: 'A mini-school for teachers',
        description: 'In the demo, a teacher adds students and assigns work. Parents can see their child’s progress. The example class uses sample data.',
        roles: [
          ['Teacher', 'Assigns work and tracks completion'],
          ['Student', 'Completes work and sees their progress'],
          ['Parent', 'Reviews their child’s report'],
        ],
        metrics: [
          ['Assigned and completed work', 'Assignment and submission status', 'Teacher and parent'],
          ['Progress by topic', 'Results of graded work', 'Teacher, student and parent'],
          ['Recent progress', 'A completed stage or topic with its date', 'Teacher, student and parent'],
        ],
      },
      links: [{ label: 'Request demo access', href: contacts.telegram + '?text=' + encodeURIComponent('I would like access to the Axenta demo.') }],
    },
  ],
};
