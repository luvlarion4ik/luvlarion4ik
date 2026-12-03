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
          <h3>${esc(name)}</h3>
          <p>${esc(description)}</p>
          <p class="audience-price studio-offer-price" data-region-price-row>${offer.startingAt ? (ru ? 'от ' : 'Starting at ') : ''}<span data-region-price="${offer.rub}">${formatStartingPrice(offer.rub, lang)}</span></p>
          <div class="package-action"><a class="btn" href="${esc(studioOfferHref(offer, lang, home, tg))}">${esc(button)}</a></div>
        </article>`;
      }).join('')}
    </div>
    <a class="studio-offers-brief link" href="mailto:${esc(contacts.email)}">${ru ? 'Отправить техническое задание по почте' : 'Email your project brief'} <span aria-hidden="true">↗</span></a>
  </section>`;
}
