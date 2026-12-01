import site from './site.json' with { type: 'json' };
import exchangeSnapshot from '../docs/assets/exchange-rates.json' with { type: 'json' };
import { identity } from './profile.mjs';

export { site };
export const esc = value => String(value)
  .replaceAll('&', '&amp;').replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export const projectTeam = [
  {
    id: 'ilya',
    name: identity.founder,
    role: { ru: 'Основатель · архитектор и разработчик', en: 'Founder · architect and developer' },
    stack: ['Next.js', 'TypeScript', 'FastAPI', 'SwiftUI', 'Telegram', 'MAX'],
    photo: site.founderPhoto,
  },
  ...site.team.filter(person => person.consent),
];

const localized = (lang, ru, en) => lang === 'ru' ? ru : en;

const defaultDisplayCurrency = lang => lang === 'ru' ? 'RUB' : 'EUR';
const priceLocales = { en: 'en-US', es: 'es-ES', de: 'de-DE', fr: 'fr-FR', ru: 'ru-RU' };
const displayLocale = lang => priceLocales[lang] ?? 'en-US';
const europeanQuickCurrencies = ['EUR', 'GBP', 'CHF', 'USD'];

function initialExchangeRates(lang) {
  const { date, BYN, KZT, USD, EUR } = site.exchange;
  const source = localized(lang, 'Банк России', 'Bank of Russia');
  const rates = {
    BYN: { rate: 1 / BYN, date, source },
    KZT: { rate: 100 / KZT, date, source },
    USD: { rate: 1 / USD, date, source },
    EUR: { rate: 1 / EUR, date, source },
  };
  if (lang !== 'ru') {
    for (const code of europeanQuickCurrencies) {
      const quote = exchangeSnapshot.rates[code];
      if (quote) {
        rates[code] = { ...quote, source: 'Frankfurter' };
      }
    }
  }
  return rates;
}

const ruInitialRates = initialExchangeRates('ru');
const enInitialRates = initialExchangeRates('en');

export function formatStartingPrice(rubles, lang) {
  const currency = defaultDisplayCurrency(lang);
  const amount = currency === 'RUB' ? rubles : rubles * enInitialRates[currency].rate;
  const price = new Intl.NumberFormat(displayLocale(lang), {
    currency, style: 'currency', maximumFractionDigits: 0,
  }).format(amount);
  return currency === 'RUB' ? price : '≈ ' + price;
}

export function regionControl(lang, asset) {
  const ru = lang === 'ru';
  const t = (rus, eng) => ru ? rus : eng;
  const rates = ru ? ruInitialRates : enInitialRates;
  const currencyNames = new Intl.DisplayNames(displayLocale(lang), { type: 'currency' });
  const quick = ru ? [
    ['RUB', 'Российский рубль'],
    ['USD', 'Доллар США'],
    ['EUR', 'Евро'],
    ['BYN', 'Белорусский рубль'],
    ['KZT', 'Казахстанский тенге'],
  ] : europeanQuickCurrencies.filter(code => Object.hasOwn(rates, code))
    .map(code => [code, currencyNames.of(code)]);
  const initial = defaultDisplayCurrency(lang);
  return `<div class="region-control" data-region-control data-rates-url="${asset}exchange-rates.json"
    data-default-currency="${initial}" data-initial-rates="${esc(JSON.stringify(rates))}" hidden>
    <details>
      <summary><span class="region-label-prefix">${t('Выбрать валюту', 'Choose a currency')} </span><span data-region-label>${initial}</span></summary>
      <div class="region-panel">
        <fieldset class="currency-quick">
          <legend>${t('Валюта цен', 'Display currency')}</legend>
          ${quick.map(([code, name]) => `<label title="${name}"><input type="radio" name="region" value="${code}" ${initial === code ? 'checked' : ''}><span>${code}</span></label>`).join('')}
        </fieldset>
        <div class="currency-list" data-currency-picker hidden>
          <label for="currency-search">${t('Все валюты', 'All currencies')}</label>
          <input type="search" id="currency-search" data-currency-search placeholder="${t('Код или название', 'Code or name')}" autocomplete="off">
          <ul data-currency-list aria-label="${t('Доступные валюты', 'Available currencies')}"></ul>
          <p data-currency-empty role="status" hidden>${t('Валюты не найдены.', 'No matching currencies.')}</p>
        </div>
        <p data-currency-status role="status"></p>
        <p>${t('Валюту счёта согласуем в договоре.', 'We agree on the billing currency in the contract.')}</p>
      </div>
    </details>
  </div>`;
}

function technologyList(values) {
  return `<ul class="tech-list">${values.map(value => `<li>${esc(value)}</li>`).join('')}</ul>`;
}

export function renderTeam(lang, { bio, work, home, asset, link }) {
  const l = (ru, en) => localized(lang, ru, en);
  const [founder, ...partners] = projectTeam;
  const renderPerson = person => {
    const projects = work.filter(project => project.curators?.some(({ person: id }) => id === person.id));
    const photo = person.photo
      ? `<img class="team-photo" width="400" height="500" loading="lazy" src="${asset}${esc(person.photo)}" alt="${esc(person.name[lang])}">`
      : '';
    const text = person === founder ? bio : person.bio?.[lang];
    return `<article id="team-${esc(person.id)}" class="team-person${photo ? ' with-photo' : ''}">
      ${photo}<div>
        <h3>${esc(person.name[lang])}</h3>
        <p class="team-role">${esc(person.role[lang])}</p>
        ${text ? `<p>${esc(text)}</p>` : ''}
        ${person.stack?.length ? technologyList(person.stack) : ''}
        ${projects.length ? `<details class="team-projects"><summary>${l('Проекты', 'Projects')}</summary><ul>${projects.map(project => `<li><a class="underlined" href="${home}#${esc(project.id)}">${esc(project.name)}</a></li>`).join('')}</ul></details>` : ''}
        ${person === founder ? link(l('Написать Илье', 'Contact Ilia'), identity.telegram, 'button', 'telegram') : ''}
      </div>
    </article>`;
  };

  return `<div class="founder-grid">
    ${renderPerson(founder)}
    <aside class="discovery">
      <h3>${l('На первом созвоне', 'On the first call')}</h3>
      <ol>
        <li>${l('Вы показываете, как сейчас устроена работа и что хотите изменить.', 'Show us how the work gets done today and what you want to change.')}</li>
        <li>${l('Обсуждаем, какие функции нужны в первой версии.', 'We discuss which features the first version needs.')}</li>
        <li>${l('По итогам готовим смету и план работ.', 'We use the discussion to prepare an estimate and plan the work.')}</li>
      </ol>
    </aside>
  </div>${partners.length ? `<div class="team-grid">${partners.map(renderPerson).join('')}</div>` : ''}`;
}

export function renderCaseFilter(lang, work) {
  const assigned = projectTeam.filter(person => work.some(project => project.curators?.some(({ person: id }) => id === person.id)));
  if (assigned.length < 2) return '';
  return `<fieldset class="case-filter" data-case-filter hidden>
    <legend>${localized(lang, 'Проекты по участникам', 'Projects by contributor')}</legend>
    <label><input type="radio" name="curator" value="" checked>${localized(lang, 'Все', 'All')}</label>
    ${assigned.map(person => `<label><input type="radio" name="curator" value="${esc(person.id)}">${esc(person.name[lang])}</label>`).join('')}
  </fieldset>`;
}

export function renderCaseDetails(lang, project) {
  const l = (ru, en) => localized(lang, ru, en);
  const labels = {
    apps: l('Приложения', 'Native apps'),
    front: l('Фронтенд', 'Frontend'), back: l('Сервер', 'Backend'), data: l('Данные', 'Data'),
    ai: l('Модели ИИ', 'AI models'), integrations: l('Интеграции', 'Integrations'), hosting: l('Размещение', 'Hosting'),
  };
  const stack = Object.entries(project.stack ?? {}).filter(([key, values]) => labels[key] && values.length);
  const flow = project.flow?.length
    ? `<ol class="case-flow" aria-label="${l('Сценарий работы', 'Workflow')}">${project.flow.map(step => `<li>${esc(step)}</li>`).join('')}</ol>`
    : '';
  return `${flow}${stack.length ? `<details class="case-tech"><summary>${l('Технологии', 'Technology')}</summary>
    <dl>${stack.map(([key, values]) => `<div><dt>${labels[key]}</dt><dd>${technologyList(values)}</dd></div>`).join('')}</dl>
  </details>` : ''}`;
}

export function renderCurators(lang, project) {
  return (project.curators ?? []).map(curator => {
    const person = projectTeam.find(member => member.id === curator.person);
    return person ? `<a class="case-curator underlined" href="#team-${esc(person.id)}">${esc(person.name[lang])} · ${esc(curator.role)}</a>` : '';
  }).join('');
}

export function renderProductDetails(lang, details) {
  if (!details) return '';
  const l = (ru, en) => localized(lang, ru, en);
  return `<details class="product-details"><summary>${esc(details.title)}</summary>
    <p>${esc(details.description)}</p>
    ${details.roles?.length ? `<dl>${details.roles.map(([role, task]) => `<div><dt>${esc(role)}</dt><dd>${esc(task)}</dd></div>`).join('')}</dl>` : ''}
    ${details.metrics?.length ? `<div class="results-table"><table>
      <thead><tr><th scope="col">${l('Показатель', 'Metric')}</th><th scope="col">${l('Источник', 'Source')}</th><th scope="col">${l('Доступ', 'Access')}</th></tr></thead>
      <tbody>${details.metrics.map(([metric, source, access]) => `<tr><th scope="row">${esc(metric)}</th><td>${esc(source)}</td><td>${esc(access)}</td></tr>`).join('')}</tbody>
    </table></div>` : ''}
  </details>`;
}

export function renderReferral(lang, telegram) {
  const { percent, cap, days } = site.referral;
  const l = (ru, en) => localized(lang, ru, en);
  const question = l('У меня действующий проект. Хочу получить код для рекомендации.', 'I have an active project and would like a referral code.');
  return `<div class="referral" id="referral"><div>
    <h3>${l('Скидка за рекомендацию', 'Referral discount')}</h3>
    <p>${l(
      `Рекомендуйте Devlarion во время работы над вашим проектом. После оплаты первого этапа новым заказчиком вы оба получаете скидку ${percent}% на ближайший неоплаченный этап или сопровождение.`,
      `Refer a new customer during an active project. After they pay for their first milestone, you both get ${percent}% off the next unpaid milestone or support work.`
    )}</p>
    <details><summary>${l('Условия скидки', 'Discount terms')}</summary><p>${l(
      `Код указывается в первой заявке. Скидка действует ${days} дней с подтверждения, один раз на нового заказчика. Суммарная скидка на работы — до ${cap}%. Оборудование, аренда, лицензии и сторонние услуги оплачиваются по смете.`,
      `Include the code in the first enquiry. The discount lasts ${days} days after confirmation and applies once per new customer. Combined discounts on work are capped at ${cap}%. Equipment, rental, licences and third-party fees are quoted separately.`
    )}</p></details>
    </div><a class="ghost" href="${telegram}?text=${encodeURIComponent(question)}" data-goal="telegram">${l('Запросить код', 'Request a code')}</a>
  </div>`;
}

export function renderLegal(lang) {
  const { name, inn, ogrnip } = site.legal;
  return [localized(lang, 'ИП', 'Sole proprietor') + ' ' + (name || identity.founder[lang]),
    inn && `${localized(lang, 'ИНН', 'Tax ID')} ${inn}`,
    ogrnip && `${localized(lang, 'ОГРНИП', 'Registration no.')} ${ogrnip}`].filter(Boolean).map(esc).join(' · ');
}
