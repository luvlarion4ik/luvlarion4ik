import { esc } from './site.mjs';
import { filmControl } from './studio-film.mjs';

// The index shows the subject of each project. Original interface captures stay
// in the case studies and in the switchable preview on /projects/.
const stories = {
  'orient-logic': {
    image: 'terminal.webp', size: [1440, 810], film: 'terminal.mp4',
    ru: ['Сайт, CRM и личный кабинет', 'Клиент рассчитывает доставку из Китая и следит за грузом в личном кабинете. Менеджер ведёт заказ в CRM.', 'Грузовик у ворот логистического терминала'],
    en: ['Website, CRM and client portal', 'Customers estimate shipping from China and track their cargo in a portal. Managers handle the order in the CRM.', 'Truck at the loading bay of a freight terminal'],
  },
  kitchens: {
    image: 'kitchen-oak.png', size: [1448, 1086],
    ru: ['Сайт и бот в MAX', 'Бот в MAX показывает кухню на фото комнаты покупателя и отправляет в салон заявку с предварительным расчётом.', 'Визуализация угловой кухни из светлого дуба'],
    en: ['Website and MAX bot', 'The MAX bot uses a photo of the room to show how the kitchen would look and estimate the price.', 'Visualisation of a corner kitchen in light oak'],
  },
  'modular-houses': {
    image: 'modular-exterior.jpg', size: [3024, 3024],
    ru: ['Каталог модульных домов', 'Покупатель сравнивает планировки и комплектации домов. Заявка на расчёт приходит менеджеру в Telegram.', 'Модульный дом с панорамными окнами и террасой'],
    en: ['Modular home catalogue', 'Buyers compare floor plans and finishes. Quote requests go straight to the sales team on Telegram.', 'A modular home with panoramic windows and a terrace'],
  },
  '3d-dom': {
    image: 'print.jpg', size: [1280, 720], film: 'print.mp4',
    ru: ['Сайт застройщика', 'Показываем, как принтер возводит стены дома. На сайте можно сравнить четыре варианта сдачи дома от коробки до полной отделки.', 'Строительный принтер укладывает бетон слой за слоем'],
    en: ['Construction website', 'Watch a printer build the walls and compare four handover stages, from the structural shell to a fully finished home.', 'A construction printer lays concrete in layers'],
  },
};

export function projectStory(project, lang) {
  const { image, size, film, [lang]: [service, summary, alt] } = stories[project.id];
  return { name: project.name, service, summary, alt, image: 'work/' + image, size, film };
}

const arrow = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19 19 5M7 5h12v12"/></svg>';
const caseId = project => project.id === 'orient-logic' ? 'orient-logic' : `work-case-${project.id}`;
const number = i => String(i + 1).padStart(2, '0');

// The drawing follows the cabinet edges in the 4:3 showroom render.
const kitchenDrawing = `<svg class="case-plan" viewBox="0 0 724 543" preserveAspectRatio="xMidYMid slice" aria-hidden="true" fill="none">
  <g stroke="currentColor" stroke-linejoin="round" stroke-width="1.2">
    <path d="M-5 11 133 89 577 91 673 16H730M133 89V383H557L632 457H720V16M-5 455 133 383M30 97 114 130V290L30 307ZM31 112 83 131V285L31 295M31 119 76 136V275L31 281"/>
    <path d="M145 90V382M217 89V383M145 150H217M145 286H217M145 371H217M225 92V214H573L670 204V17M225 106H573L670 36M286 106V214M351 106V214M421 106V214M487 106V214M530 106V214M573 106V214M614 73V210M641 55V207M351 207H421M670 204H721"/>
    <path d="M217 286H553L630 306H720M217 290H552L631 312H721M217 370H553L631 445M553 286V370M631 312V456M598 305V416M218 306H348M218 330H348M348 290V370M424 290V370M488 290V370M348 303H424M348 362H423M568 288H628L648 294H589ZM617 260Q615 242 629 251L643 257V292M348 284H423L417 278H352ZM598 324 631 338M598 365 631 386"/>
    <path opacity=".6" stroke-width=".8" d="M127 72H580M133 62V79M577 63V79M133 400H555M145 394V408M553 394V408M201 156V174M201 255V277M273 294H293M273 311H293M273 337H293M445 295H468M505 295H531M357 311H415V354H357Z"/>
  </g>
</svg>`;

function artwork(id, story, asset) {
  const [width, height] = story.size;
  const src = esc(asset + story.image);
  return `<div class="case-stage">
    <div class="case-frame">
      <picture><img src="${src}" width="${width}" height="${height}" loading="lazy" decoding="async" alt="${esc(story.alt)}"></picture>
      ${story.film ? `<video data-src="${asset}work/${story.film}" muted playsinline loop preload="none" aria-hidden="true"></video>` : ''}
      ${id === 'kitchens' ? kitchenDrawing : ''}
      ${id === 'modular-houses' ? `<img class="case-inside" src="${asset}work/modular-interior.jpg" width="800" height="800" alt="" loading="lazy" decoding="async">` : ''}
    </div>
  </div>`;
}

export function renderHomeCaseReel({ lang, home, asset, work, caseRoute }) {
  if (!work.length) return '';
  const t = (ru, en) => lang === 'ru' ? ru : en;
  const entries = work.map(project => ({ project, story: projectStory(project, lang) }));
  return `<section class="section wrap home-case-reel" id="work" aria-labelledby="work-title" data-home-case-reel>
    <div class="reel-header">
      <h2 id="work-title">${t('Работы студии', 'Studio work')}</h2>
      <nav class="reel-index" aria-label="${t('Кейсы на этой странице','Case studies on this page')}">
        ${entries.map(({ project, story }, i) => `<a href="#${caseId(project)}" aria-label="${esc(story.name)}">${number(i)}</a>`).join('')}
      </nav>
      <a class="reel-all" href="${esc(home)}projects/">${t('Все проекты', 'All projects')}${arrow}</a>
    </div>
    <div class="reel-list">
      ${entries.map(({ project, story }) => {
        const id = project.id;
        return `<article id="${caseId(project)}" class="reel-slot" aria-labelledby="work-name-${id}" tabindex="-1" data-home-case-slot>
          ${id === 'orient-logic' ? '<span id="work-case-orient-logic" class="reel-alias"></span>' : ''}
          <div class="reel-piece"${story.film ? ' data-reel-film' : ''}>
            <a class="home-case-reel-card" href="${esc(home + caseRoute(project))}" aria-labelledby="work-link-${id} work-name-${id}">
              ${artwork(id, story, asset)}
              <div class="case-description">
                <p class="case-kind">${project.concept ? `<span>${t('Демо', 'Demo')}</span>` : ''}${esc(story.service)}</p>
                <h3 id="work-name-${id}">${esc(story.name)}</h3>
                <p class="case-summary">${esc(story.summary)}</p>
                <span class="case-open" id="work-link-${id}">${t('Открыть кейс','Open case')}${arrow}</span>
              </div>
            </a>
            ${story.film ? filmControl(esc(story.alt)) : ''}
          </div>
        </article>`;
      }).join('')}
    </div>
    <a class="reel-prices link" href="#studio-offers">${t('К тарифам', 'See pricing')}<span aria-hidden="true">↓</span></a>
  </section>`;
}
