import { contacts } from './work.mjs';
import { esc, formatStartingPrice } from './site.mjs';

export const packageBasePrice = 12990;

export const studioOffers = [
  {
    id: 'start',
    rub: packageBasePrice,
    ru: {
      title: 'Сайт и Telegram-бот',
      description: 'Готовый дизайн сайта до пяти блоков. Бот принимает заявки и пересылает их в ваш чат.',
    },
    en: {
      title: 'Website and Telegram bot',
      description: 'A ready design with up to five sections. The bot takes enquiries and forwards them to your chat.',
    },
  },
  {
    id: 'landing',
    rub: 20000,
    ru: {
      title: 'Лендинг под заказ',
      description: 'Одна страница под конкретную услугу или запуск. Сделаем дизайн и подключим форму заявки.',
    },
    en: {
      title: 'Custom landing page',
      description: 'One page for a service or launch. We design it around your offer and connect an enquiry form.',
    },
  },
  {
    id: 'turnkey',
    rub: 50000,
    ru: {
      title: 'Сайт под ключ',
      description: 'Сайт с несколькими страницами, формами и управлением контентом. Подключим домен и покажем, как вносить изменения.',
    },
    en: {
      title: 'Turnkey website',
      description: 'A multi-page website with forms and content editing. We connect your domain and show you how to make updates.',
    },
  },
  {
    id: 'enterprise',
    rub: 75000,
    startingAt: true,
    ru: {
      title: 'Сайт с системой для крупной компании',
      description: 'Свяжем сайт с рабочим процессом компании. Что нужно вашей команде — CRM, кабинет или интеграции — определим по брифу.',
    },
    en: {
      title: 'Website and business system',
      description: 'A website connected to the way your company works. The brief determines whether you need a CRM, a portal or integrations.',
    },
  },
];

export function studioOfferHref(offer, lang, home, tg) {
  if (offer.id === 'start') return home + 'start/?plan=start#order';
  const greeting = lang === 'ru' ? 'Здравствуйте! Хочу обсудить проект.' : 'Hello! I’d like to discuss a project.';
  const message = new URL(tg);
  message.searchParams.set('text', `${greeting} ${offer[lang].title}.`);
  return message.href;
}

export function renderPartnership(lang, home) {
  const t = (ru, en) => lang === 'ru' ? ru : en;
  return `<aside id="partnership" class="partnership" aria-labelledby="partnership-title">
    <h3 id="partnership-title">${t("Разработка за процент от прибыли", "Development for a share of profit")}</h3>
    <div>
      <p>${t("Если результат можно измерить, мы готовы обсудить работу без предоплаты. Заранее договоримся, как считать прибыль, какие расходы учесть, какую долю получит студия и на какой срок.", "For selected projects, we can start without an upfront payment. Together we agree how to measure results, which costs to deduct, our share of the profit and how long payments will last.")}</p>
      <p>${t("Например, бот напоминает покупателям о брошенных корзинах. Мы можем получать долю прибыли только с заказов, оплаченных после напоминания. Тогда нам выгодно улучшать бота и после запуска.", "For example, if a bot reminds shoppers about abandoned carts, our share can come solely from the profit on recovered orders.")}</p>
    </div>
    <a class="link" data-goal="partnership_brief" href="${esc(new URL('links/?project=partnership#brief', home).href)}">${t("Обсудить партнёрство", "Discuss a partnership")} <span aria-hidden="true">→</span></a>
  </aside>`;
}

// The same frame grows from a single page into a connected set of modules.
const offerMarks = {
  start: `<rect x="3" y="6" width="46" height="33" rx="4"/><path d="M3 15H49 M9 10.5h1m4 0h1"/>
    <path d="M10 22h19m-19 6h12"/>
    <g class="plan-focus"><path d="M38 20h22a4 4 0 0 1 4 4v13a4 4 0 0 1-4 4h-7l-6 5v-5h-9a4 4 0 0 1-4-4V24a4 4 0 0 1 4-4Z"/>
    <path class="plan-ink" d="m41 30 15-6-3 13-5-4-3 2v-3l8-6-10 5Z"/></g>`,
  landing: `<rect x="4" y="5" width="49" height="37" rx="4"/><path d="M4 14h49 M10 9.5h1m4 0h1 M11 22h15m-15 5h11"/>
    <rect class="plan-ink" x="11" y="33" width="12" height="3" rx="1.5"/>
    <g class="plan-focus"><rect x="33" y="19" width="30" height="19" rx="2.5"/><path d="m34 35 9-9 5 5 4-4 10 9"/><circle class="plan-ink" cx="55" cy="24" r="1.7"/></g>`,
  turnkey: `<rect x="4" y="15" width="43" height="30" rx="3"/><rect x="12" y="10" width="43" height="30" rx="3"/>
    <g class="plan-focus"><rect x="20" y="5" width="43" height="30" rx="3"/><path d="M20 13h43 M26 9h1m4 0h1 M36 19h20m-20 5h17m-17 5h8"/>
    <rect class="plan-ink" x="25" y="18" width="6" height="12" rx="1"/></g>`,
  enterprise: `<rect x="3" y="13" width="31" height="24" rx="3"/><path d="M3 20h31 M8 16.5h1m3 0h1M9 26h17m-17 5h10"/>
    <path class="plan-wire" d="M34 25h10V9h8 M44 25h8 M44 25v16h8"/>
    <g class="plan-focus"><rect x="52" y="4" width="12" height="10" rx="2"/><rect x="52" y="20" width="12" height="10" rx="2"/><rect class="plan-ink" x="52" y="36" width="12" height="10" rx="2"/></g>`,
};

function offerMark(id) {
  return `<svg class="plan-mark" viewBox="0 0 68 50" width="68" height="50" aria-hidden="true" focusable="false" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">${offerMarks[id]}</svg>`;
}


export function renderStudioOffers(lang, { home, tg, title, offers = studioOffers }) {
  const ru = lang === 'ru';
  const heading = title ?? (ru ? 'Пакеты Studio' : 'Studio packages');
  return `<section class="section wrap studio-offers" id="studio-offers" aria-labelledby="studio-offers-title">
    <h2 id="studio-offers-title">${esc(heading)}</h2>
    <div class="service-grid audience-packages studio-offers-grid">
      ${offers.map(offer => {
        const { title: name, description } = offer[lang];
        const button = offer.id === 'start'
          ? (ru ? 'Выбрать оформление' : 'Choose a design')
          : (ru ? 'Описать задачу в Telegram' : 'Describe your project on Telegram');
        return `<article data-studio-offer="${offer.id}">
          ${offerMark(offer.id)}
          <h3>${esc(name)}</h3>
          <p>${esc(description)}</p>
          <p class="audience-price studio-offer-price" data-region-price-row>${offer.startingAt ? (ru ? 'от ' : 'Starting at ') : ''}<span data-region-price="${offer.rub}">${formatStartingPrice(offer.rub, lang)}</span></p>
          <div class="package-action"><a class="btn" href="${esc(studioOfferHref(offer, lang, home, tg))}">${esc(button)}</a></div>
        </article>`;
      }).join('')}
    </div>
    <a class="studio-offers-brief link" href="mailto:${esc(contacts.email)}">${ru ? 'Отправить техническое задание по почте' : 'Email your project brief'} <span aria-hidden="true">↗</span></a>
    ${renderPartnership(lang, home)}
  </section>`;
}
