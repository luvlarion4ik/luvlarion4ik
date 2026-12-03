import { auraCopy, auraCover } from './aurawatch.mjs';
import { esc } from './site.mjs';
import { cases } from './work.mjs';

const copy = {
  ru: {
    title: 'Проекты',
    description: 'Клиентские проекты, продукты студии и демо Devlarion.',
    open: 'Открыть кейс',
    contact: 'Обсудить проект',
    demo: 'Демо',
    studio: 'Собственный продукт',
    filter: 'Тип проекта',
    all: 'Все',
    client: 'Клиентские',
    product: 'Продукты',
    demos: 'Демо',
    view: 'Вид портфолио',
    gallery: 'Галерея',
    list: 'Список',
    preview: 'Другой экран',
    matching: 'Найдено проектов',
  },
  en: {
    title: 'Projects',
    description: 'Client work, studio products and demos by Devlarion.',
    open: 'Open case',
    contact: 'Discuss a project',
    demo: 'Demo',
    studio: 'Studio product',
    filter: 'Project type',
    all: 'All',
    client: 'Client work',
    product: 'Products',
    demos: 'Demos',
    view: 'Portfolio view',
    gallery: 'Gallery',
    list: 'List',
    preview: 'Alternate screen',
    matching: 'Matching projects',
  },
};

export const projectsTitle = lang => copy[lang].title;
export const projectsDescription = lang => copy[lang].description;

const arrow = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19 19 5M7 5h12v12"/></svg>';
const swap = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h15m-4-4 4 4-4 4m5 4H5m4-4-4 4 4 4"/></svg>';

const renderChoices = (type, group, choices) => `<div class="projects-${type}-choices" role="group" aria-label="${esc(group)}">${choices.map(([value, name], index) =>
  `<button type="button" data-project-${type}-choice="${value}" aria-pressed="${index === 0}">${esc(name)}</button>`,
).join('')}</div>`;

function renderPreview(asset, preview) {
  if (!preview) return '';
  const { image, size, screen } = preview;
  const photo = `<img${screen ? '' : ' class="project-art-preview"'} src="${esc(asset + image)}" width="${size[0]}" height="${size[1]}" alt="" loading="lazy" decoding="async">`;
  if (!screen) return photo;
  return `<div class="project-art-preview project-art-preview--device" aria-hidden="true"><div class="project-watch-frame">
    ${photo}<img class="project-watch-screen" src="${esc(asset + screen)}" width="416" height="496" alt="" loading="lazy" decoding="async">
  </div></div>`;
}

export function renderProjects(lang, home, asset) {
  const t = copy[lang];
  const [orient, kitchens, ...demos] = cases[lang];
  const aura = auraCopy[lang];
  const projects = [
    {
      ...orient,
      category: 'client',
      preview: { image: 'work/orient-compact.webp', size: [760, 475] },
    },
    {
      ...kitchens,
      ...kitchens.gallery,
      category: 'client',
      preview: { image: kitchens.image, size: kitchens.size },
    },
    {
      id: 'aurawatch',
      name: 'AuraWatch',
      route: 'aurawatch/',
      category: 'product',
      type: aura.subtitle,
      result: aura.card,
      label: t.studio,
      image: auraCover,
      size: [1200, 630],
      alt: aura.imageAlt,
      preview: {
        image: 'aurawatch/media/session-watch.webp',
        size: [960, 960],
        screen: 'aurawatch/media/watch-chat.png',
      },
    },
    ...demos.map(project => ({ ...project, category: 'demo', label: t.demo })),
  ];

  return `<div class="wrap projects" data-project-intro="gallery">
    <div class="projects-heading" data-project-intro-header>
      <h1><span>${esc(t.title)}</span></h1>
      <p>${esc(t.description)}</p>
    </div>
    <div class="projects-toolbar" data-project-toolbar hidden>
      ${renderChoices('filter', t.filter, [['all', t.all], ['client', t.client], ['product', t.product], ['demo', t.demos]])}
      ${renderChoices('layout', t.view, [['gallery', t.gallery], ['list', t.list]])}
      <output class="sr-only" aria-label="${esc(t.matching)}" data-project-count>${projects.length}</output>
    </div>
    <div class="projects-grid">
      ${projects.map((project, index) => {
        const { id, name, type, label, image, size, alt, preview, result, category } = project;
        const href = home + (project.route ?? `work/${id}/`);
        return `<article class="project-card${index < 2 ? ' project-card--lead' : ''}" id="project-${id}" data-project-category="${category}">
          <div class="project-card-body">
            <div class="project-art${preview ? ' project-art--preview' : ''}" data-project-cover="${id}">
              <img class="project-art-base" src="${esc(asset + image)}" width="${size[0]}" height="${size[1]}" alt="${esc(alt)}" decoding="async"${index === 0 ? ' fetchpriority="high"' : index > 1 ? ' loading="lazy"' : ''}>
              ${renderPreview(asset, preview)}
              <span class="project-art-pointer" aria-hidden="true">${arrow}</span>
            </div>
            <div class="project-card-meta">
              <div>
                <h2><a class="project-card-link" href="${esc(href)}">${esc(name)}</a></h2>
                <p class="project-card-type">${label ? `<span class="project-card-label">${esc(label)}</span><span aria-hidden="true"> · </span>` : ''}<span>${esc(type)}</span></p>
              </div>
              <span class="project-card-action" aria-hidden="true">${esc(t.open)}${arrow}</span>
            </div>
            ${preview ? `<button type="button" class="project-preview-control" aria-pressed="false" hidden>${swap}<span>${esc(t.preview)}</span></button>` : ''}
          </div>
          <p class="project-card-result">${esc(result)}</p>
        </article>`;
      }).join('')}
    </div>
    <div class="projects-contact">
      <a href="${esc(home + 'links/')}">${esc(t.contact)}${arrow}</a>
    </div>
  </div>`;
}
