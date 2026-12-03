import { esc } from './site.mjs';

const copy = {
  ru: {
    title: 'От расчёта до отслеживания',
    steps: 'Этап заявки',
    illustration: 'Схема экрана',
    stages: [
      {
        label: 'Сайт',
        title: 'Клиент запрашивает расчёт',
        text: 'Указывает маршрут, вес и объём груза. Эти данные передаются в заявку.',
        shotAlt: 'Форма расчёта Orient Logic с полями маршрута, веса и объёма груза',
      },
      {
        label: 'CRM',
        title: 'Менеджер проверяет заявку',
        text: 'Проверяет параметры груза и подтверждает клиенту стоимость и срок доставки.',
        screen: 'Заявка на перевозку',
        fields: [
          ['Маршрут', 'Откуда и куда везти груз'],
          ['Груз', 'Вес и объём'],
          ['Расчёт', 'Стоимость и срок доставки'],
        ],
      },
      {
        label: 'Кабинет',
        title: 'Клиент отслеживает заказ',
        text: 'После оформления клиент открывает заказ в кабинете и видит его текущий статус.',
        screen: 'Карточка заказа',
        fields: [
          ['Доставка', 'Маршрут заказа'],
          ['Статус заказа', 'Текущий этап перевозки'],
        ],
      },
    ],
  },
  en: {
    title: 'From quote to tracking',
    steps: 'Enquiry stage',
    illustration: 'Screen illustration',
    stages: [
      {
        label: 'Website',
        title: 'The customer requests a quote',
        text: 'The route, weight and volume entered on the website are carried over to the enquiry.',
        screen: 'Freight quote',
        fields: [
          ['Route', 'Origin and destination'],
          ['Cargo', 'Weight and volume'],
        ],
      },
      {
        label: 'CRM',
        title: 'The manager reviews the enquiry',
        text: 'The manager checks the cargo details and confirms the price and delivery timing.',
        screen: 'Shipping enquiry',
        fields: [
          ['Route', 'Origin and destination'],
          ['Cargo', 'Weight and volume'],
          ['Quote', 'Price and delivery timing'],
        ],
      },
      {
        label: 'Customer portal',
        title: 'The customer tracks the order',
        text: 'Once the order is placed, the customer can see its current status in the portal.',
        screen: 'Order details',
        fields: [
          ['Delivery', 'Order route'],
          ['Order status', 'Current shipping stage'],
        ],
      },
    ],
  },
};

const stageIds = ['website', 'crm', 'portal'];

function renderScreen(stage, illustration, asset) {
  if (stage.shotAlt) {
    return `<img class="orient-flow-shot" src="${esc(asset)}work/orient-quote.webp" width="1080" height="750" alt="${esc(stage.shotAlt)}" loading="lazy" decoding="async">`;
  }

  return `<div class="orient-flow-record">
    <p class="orient-flow-record-kind">${esc(illustration)}</p>
    <p class="orient-flow-record-title">${esc(stage.screen)}</p>
    <dl>${stage.fields.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>
  </div>`;
}

export function renderOrientFlow(lang, asset) {
  const t = copy[lang];

  return `<section class="orient-flow" aria-labelledby="orient-flow-heading">
    <h2 id="orient-flow-heading">${esc(t.title)}</h2>
    <div class="orient-flow-body">
      <fieldset class="orient-flow-choices">
        <legend>${esc(t.steps)}</legend>
        ${t.stages.map((stage, index) => {
          const id = stageIds[index];
          return `<label class="orient-flow-choice">
            <input id="orient-flow-${id}" type="radio" name="orient-flow-stage" value="${id}" aria-controls="orient-flow-panel-${id}"${index === 0 ? ' checked' : ''}>
            <span class="orient-flow-choice-label"><span class="orient-flow-number" aria-hidden="true">0${index + 1}</span> ${esc(stage.label)}</span>
          </label>`;
        }).join('')}
      </fieldset>
      <div class="orient-flow-panels">
        ${t.stages.map((stage, index) => {
          const id = stageIds[index];
          return `<section class="orient-flow-panel" id="orient-flow-panel-${id}" aria-labelledby="orient-flow-title-${id}" tabindex="0">
            <div class="orient-flow-panel-caption">
              <h3 id="orient-flow-title-${id}">${esc(stage.title)}</h3>
              <p>${esc(stage.text)}</p>
            </div>
            <div class="orient-flow-art">${renderScreen(stage, t.illustration, asset)}</div>
          </section>`;
        }).join('')}
      </div>
    </div>
  </section>`;
}
