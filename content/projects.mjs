import { auraCopy, auraCover } from './aurawatch.mjs';
import { esc } from './site.mjs';
import { cases } from './work.mjs';

const copy = {
  ru: {
    title: 'Проекты',
    motion: 'в движении',
    seeWork: 'Смотреть работы',
    selected: 'Работы студии',
    credits: 'Фотографии и лицензии',
    changes: 'Фотографии кадрированы. На экране MacBook размещён кейс Orient Logic.',
    description: 'Сайты, приложения и боты Devlarion.',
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
    motion: 'in motion',
    seeWork: 'View the work',
    selected: 'Studio work',
    credits: 'Photo credits',
    changes: 'The photographs are cropped. The MacBook screen shows the Orient Logic project.',
    description: 'Websites, apps and bots by Devlarion.',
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
export const projectsCatalogId = 'selected-work';

const arrow = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19 19 5M7 5h12v12"/></svg>';
const swap = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h15m-4-4 4 4-4 4m5 4H5m4-4-4 4 4 4"/></svg>';
const down = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v15m-5-5 5 5 5-5"/></svg>';

const threadPath = 'M658 481C632 362 861 225 1094 194 1277 169 1394 231 1389 335 1384 466 1173 620 920 654 770 673 673 591 658 481Z';
const mobileThreadPath = 'M89 592C-20 518 169 408 507 369 813 333 1255 357 1350 439 1453 532 1205 672 877 700 536 730 216 681 89 592Z';
const sideThread = 'M-16 540C138 536 152 606 91 649S20 751 28 820';
const sideThreadMobile = 'M-16 615C99 610 92 650 49 689S27 778 28 820';
const sceneObjects = [
  ['earbuds', 896, 672, .49],
  ['rtx', 960, 659, .935],
];
const photoCredits = [
  ['MacBook Pro (16-inch, M4 Pro, Silver)', 'AzureSaturn', 'MacBook_Pro_(16-inch,_M4_Pro,_Silver).jpg', 'CC0', 'https://creativecommons.org/publicdomain/zero/1.0/'],
  ['AirPods Pro 2', 'Hajoon0102', 'AirPods_Pro_(2nd_generation).jpg', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
  ['Palit GeForce RTX 5090 GameRock', 'PantheraLeo1359531', 'Palit_GeForce_RTX_5090_Gamerock_20250530_HOF4166_RAW-Export.png', 'CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'],
];

const renderThread = (width, path, side) => `<g class="project-thread-${width}">
  <path data-scene-track="${width}" class="project-thread-main" d="${path}"/>
  <path class="project-thread-side" d="${side}"/>
</g>`;

function renderScene(t, asset) {
  const sceneAsset = name => esc(asset + 'project-scene-' + name + '.webp');
  return `<div class="project-scene" data-project-scene>
    <div class="project-scene-stage">
      <div class="project-scene-art" aria-hidden="true">
        <picture class="project-scene-sky">
          <source media="(max-width: 700px)" srcset="${sceneAsset('sky-small')}">
          <img src="${sceneAsset('sky')}" width="1672" height="941" alt="" decoding="async">
        </picture>
        <svg class="project-scene-thread" viewBox="0 0 1440 820" preserveAspectRatio="none" focusable="false">
          <defs><linearGradient id="project-thread-color" x1="0%" x2="85%" y1="92%" y2="18%">
            <stop stop-color="#ae806e"/><stop offset=".6" stop-color="#f6c7a6"/><stop offset="1" stop-color="#ffdec6"/>
          </linearGradient></defs>
          ${renderThread('wide', threadPath, sideThread)}
          ${renderThread('narrow', mobileThreadPath, sideThreadMobile)}
        </svg>
        <span class="project-thread-glint" data-scene-glint></span>
        ${sceneObjects.map(([name, width, height, offset]) => `<div class="project-scene-object project-scene-${name}" data-scene-prop="${offset}">
          <img src="${sceneAsset(name)}" width="${width}" height="${height}" alt="" decoding="async">
        </div>`).join('')}
        <div class="project-scene-macbook" data-scene-macbook>
          <img src="${sceneAsset('macbook')}" width="880" height="944" alt="" fetchpriority="high" decoding="async">
          <div class="project-macbook-screen" data-scene-screen>
            <img src="${esc(asset + 'work/orient-compact.webp')}" width="760" height="475" alt="" decoding="async">
          </div>
        </div>
      </div>
      <div class="wrap project-scene-frame">
        <div class="project-scene-copy" data-project-intro-header>
          <h1><span>${esc(t.title)}</span> <span>${esc(t.motion)}</span></h1>
          <p>${esc(t.description)}</p>
        </div>
        <a class="project-scene-link" href="#${projectsCatalogId}"><span>${esc(t.seeWork)}</span> ${down}</a>
      </div>
    </div>
  </div>`;
}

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

  return `<div class="projects" data-project-intro="gallery">
    ${renderScene(t, asset)}
    <div class="project-catalog-region">
    <svg class="project-catalog-thread" aria-hidden="true" focusable="false" viewBox="0 0 100 630" preserveAspectRatio="none"><path d="M28 0C11 63 87 125 61 203S5 295 27 367 95 460 67 550 17 590 23 630"/></svg>
    <div class="wrap project-catalog" id="${projectsCatalogId}" tabindex="-1">
    <div class="projects-heading">
      <h2>${esc(t.selected)}</h2>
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
              <img class="project-art-base" src="${esc(asset + image)}" width="${size[0]}" height="${size[1]}" alt="${esc(alt)}" decoding="async" loading="lazy">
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
    <details class="project-scene-credits">
      <summary>${esc(t.credits)}</summary>
      <ul>${photoCredits.map(([product, author, source, license, licenseUrl]) => `<li><a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(source)}">${product} · ${author}</a> · <a href="${licenseUrl}">${license}</a></li>`).join('')}</ul>
      <p>${esc(t.changes)}</p>
    </details>
    </div>
    </div>
  </div>`;
}
