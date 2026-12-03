import { auraCopy, auraCover } from './aurawatch.mjs';
import { esc } from './site.mjs';
import { cases } from './work.mjs';

const copy = {
  ru: {
    title: 'Проекты',
    sceneNavigation: 'Что делает студия',
    websites: 'Сайты',
    apps: 'Приложения',
    bots: 'Боты',
    botName: 'Карта роста в Telegram',
    botFlow: ['Сайт компании', 'Диагностика', 'Рекомендации'],
    seeWork: 'Смотреть работы',
    selected: 'Работы студии',
    credits: 'Фотографии и лицензии',
    changes: 'Фотографии кадрированы для сцены и сохранены в WebP.',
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
    sceneNavigation: 'Explore our work',
    websites: 'Sites',
    apps: 'Apps',
    bots: 'Bots',
    botName: 'Growth Map in Telegram',
    botFlow: ['Company website', 'Site review', 'Recommendations'],
    seeWork: 'View the work',
    selected: 'Studio work',
    credits: 'Photo credits',
    changes: 'The photographs are cropped for the scene and saved as WebP.',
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
export const projectsCatalogId = 'selected-work';

const arrow = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19 19 5M7 5h12v12"/></svg>';
const swap = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h15m-4-4 4 4-4 4m5 4H5m4-4-4 4 4 4"/></svg>';
const down = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v15m-5-5 5 5 5-5"/></svg>';

const threadPath = 'M1460 222C1260 116 902 94 717 238S621 606 917 659 1381 533 1365 369 1071 175 975 268';
const mobileThreadPath = 'M1460 340C1248 277 840 277 440 321S-120 474 119 600 1044 694 1298 569 1287 414 1056 403';
const sideThread = 'M-14 473C99 464 76 523 39 548S4 623 29 655 46 758 28 820';
const sideThreadMobile = 'M-12 454C100 466 62 516 26 549S23 665 34 699 48 765 28 820';
const sceneObjects = [
  ['computer', 700, 432, -1.78], ['mic', 640, 427, -.52],
  ['earbuds', 896, 672, 2.85], ['keyboard', 800, 400, 1.57],
  ['rtx', 960, 659, 1.03],
];
const photoCredits = [
  ['AirPods Pro 2', 'Hajoon0102', 'AirPods_Pro_(2nd_generation).jpg', 'by-sa'],
  ['DJI Mic Mini 2S', 'Linie29', 'DJI_Mic_Mini_2S_Mikro_Windschutz.jpg', 'by'],
  ['NVIDIA DGX Spark', 'Daniel Lu', 'Nvidia_DGX_Spark_oblique_view_dllu.jpg', 'by-sa'],
  ['Palit GeForce RTX 5090 GameRock', 'PantheraLeo1359531', 'Palit_GeForce_RTX_5090_Gamerock_20250530_HOF4166_RAW-Export.png', 'by'],
];

const renderThread = (width, path, side) => `<g class="project-thread-${width}">
  <path data-scene-track="${width}" class="project-thread-main" d="${path}"/>
  <path class="project-thread-side" d="${side}"/>
</g>`;

function renderScene(t, lang, home, asset, [orient, , aura]) {
  const sceneAsset = name => esc(asset + 'project-scene-' + name + '.webp');
  const stages = [
    { label: t.websites, name: orient.name, href: home + 'work/' + orient.id + '/', image: 'work/orient-compact.webp', size: [760, 475] },
    { label: t.apps, name: aura.name, href: home + aura.route, image: aura.image, size: aura.size },
    { label: t.bots, name: t.botName, href: 'https://t.me/devlarion_ai?start=map_' + lang },
  ];
  return `<div class="project-scene" data-project-scene>
    <div class="project-scene-stage">
      <div class="project-scene-art" aria-hidden="true">
        <picture class="project-scene-sky">
          <source media="(max-width: 700px)" srcset="${sceneAsset('sky-small')}">
          <img src="${sceneAsset('sky')}" width="1672" height="941" alt="" decoding="async">
        </picture>
        <div class="project-scene-grid"></div>
        <svg class="project-scene-thread" viewBox="0 0 1440 820" preserveAspectRatio="none" focusable="false">
          <defs><linearGradient id="project-thread-color" x1="0%" x2="85%" y1="92%" y2="18%">
            <stop stop-color="#a97357"/><stop offset=".58" stop-color="#e6b78f"/><stop offset="1" stop-color="#d5aa8b"/>
          </linearGradient></defs>
          ${renderThread('wide', threadPath, sideThread)}
          ${renderThread('narrow', mobileThreadPath, sideThreadMobile)}
        </svg>
        <span class="project-thread-glint" data-scene-glint></span>
        <div class="project-scene-orbit" data-scene-orbit>
        ${sceneObjects.map(([name, width, height, angle]) => `<div class="project-scene-object project-scene-${name}" data-scene-prop="${angle}">
          <img src="${sceneAsset(name)}" width="${width}" height="${height}" alt="" decoding="async">
        </div>`).join('')}
        </div>
      </div>
      <div class="wrap project-scene-frame">
        <div class="project-scene-copy" data-project-intro-header>
          <h1><span>${esc(t.title)}</span></h1>
          <p>${esc(t.description)}</p>
          <div class="project-scene-choices" role="group" aria-label="${esc(t.sceneNavigation)}" hidden data-scene-choices>
            ${stages.map(({ label }, index) => `<button type="button" aria-pressed="${index === 0}">${esc(label)}</button>`).join('')}
          </div>
        </div>
        <div class="project-scene-showcase">
          ${stages.map(({ name, href, image, size }, index) => `<a class="project-scene-panel" href="${esc(href)}" data-scene-panel${index === 0 ? ' data-active' : ' inert hidden'}>
            <div class="project-scene-preview">
              ${image ? `<img src="${esc(asset + image)}" width="${size[0]}" height="${size[1]}" alt="" decoding="async"${index ? ' loading="lazy"' : ' fetchpriority="high"'}>` :
              `<ol class="project-scene-flow">${t.botFlow.map(step => `<li>${esc(step)}</li>`).join('')}</ol>`}
            </div>
            <span class="project-scene-caption"><span>${esc(name)}</span>${arrow}</span>
          </a>`).join('')}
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
    ${renderScene(t, lang, home, asset, projects)}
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
      <ul>${photoCredits.map(([product, author, source, license]) => `<li><a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(source)}">${product} · ${author}</a> · <a href="https://creativecommons.org/licenses/${license}/4.0/">CC ${license.toUpperCase()} 4.0</a></li>`).join('')}</ul>
      <p>${esc(t.changes)}</p>
    </details>
    </div>
    </div>
  </div>`;
}
