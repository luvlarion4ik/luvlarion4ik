import { esc } from './site.mjs';

const copy = {
  ru: {
    title: 'Работы студии',
    navigation: 'Кейсы на этой странице',
    client: 'Клиентский проект',
    demo: 'Демо',
    open: 'Открыть кейс',
    all: 'Все проекты',
    pricing: 'К тарифам',
  },
  en: {
    title: 'Studio work',
    navigation: 'Case studies on this page',
    client: 'Client project',
    demo: 'Demo',
    open: 'Open case',
    all: 'All projects',
    pricing: 'See pricing',
  },
};

const arrow = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19 19 5M7 5h12v12"/></svg>';
const down = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14m-6-6 6 6 6-6"/></svg>';
const caseId = project => project.id === 'orient-logic' ? 'orient-logic' : `work-case-${project.id}`;

export function renderHomeCaseReel({ lang, home, asset, work, caseRoute }) {
  if (!work.length) return '';
  const t = copy[lang];
  const total = String(work.length).padStart(2, '0');
  return `<section class="section wrap home-case-reel" id="work" aria-labelledby="work-title" data-home-case-reel>
    <div class="home-case-reel-rail">
      <h2 id="work-title">${esc(t.title)}</h2>
      <div class="home-case-reel-actions">
        <a class="home-case-reel-all" href="${esc(home + 'projects/')}">${esc(t.all)}${arrow}</a>
        <a class="home-case-reel-pricing" href="#studio-offers">${esc(t.pricing)}${down}</a>
      </div>
      <p class="home-case-reel-count" aria-hidden="true">
        <span data-home-case-current>01</span> <span>/</span> <span>${total}</span>
      </p>
      <nav class="home-case-reel-nav" aria-label="${esc(t.navigation)}">
        <ul>${work.map(project => `<li><a href="#${esc(caseId(project))}">${esc(project.name)}</a></li>`).join('')}</ul>
      </nav>
    </div>
    <div class="home-case-reel-list">
      ${work.map(project => {
        const id = esc(project.id);
        const cover = project.gallery ?? project;
        const [width, height] = cover.size;
        const status = project.concept ? t.demo : t.client;
        return `<article class="home-case-reel-slot" id="${esc(caseId(project))}" aria-labelledby="work-name-${id}" tabindex="-1" data-home-case-slot>
          ${project.id === 'orient-logic' ? '<span class="home-case-reel-alias" id="work-case-orient-logic" aria-hidden="true"></span>' : ''}
          <a class="home-case-reel-card" href="${esc(home + caseRoute(project))}" aria-labelledby="work-link-${id} work-name-${id}">
            <div class="home-case-reel-head">
              <p class="home-case-reel-meta"><strong>${esc(status)}</strong> <span>${esc(project.type)}</span></p>
              <h3 id="work-name-${id}">${esc(project.name)}</h3>
            </div>
            <picture class="home-case-reel-media">
              ${project.mobile ? `<source media="(max-width: 560px)" srcset="${esc(asset + project.mobile)}">` : ''}
              <img src="${esc(asset + cover.image)}" width="${width}" height="${height}" alt="${esc(cover.alt)}" loading="lazy" decoding="async">
            </picture>
            <div class="home-case-reel-caption">
              <p>${esc(project.result)}</p>
              <span class="home-case-reel-action" id="work-link-${id}">${esc(t.open)}${arrow}</span>
            </div>
          </a>
        </article>`;
      }).join('')}
    </div>
  </section>`;
}
