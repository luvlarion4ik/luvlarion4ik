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
    motion: 'in motion',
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

const threadPath = 'M1480 102C1303 104 1172 25 1030 91c-134 63-194 248-94 270 87 20 103-100 31-133-97-45-221 15-277 153-67 167 144 283 75 366-65 79-225-81-394-106-92-14-155 14-181 73-25 55 42 100 19 152';
const mobileThreadPath = 'M1460 82c-273-90-179 141-363 217-103 43-184-14-160-76 21-55 139-37 162 47 28 102-196 160-548 193-285 27-306 128-157 165 166 41 332 63 346 128 9 44-156 66-217 98';
const sceneObjects = [
  ['computer', 700, 432], ['mic', 640, 427], ['earbuds', 896, 672],
  ['laptop', 1000, 750], ['watch', 720, 480], ['keyboard', 800, 400],
];
const photoCredits = [
  ['AirPods Pro 2', 'Hajoon0102', 'AirPods_Pro_(2nd_generation).jpg', 'by-sa'],
  ['DJI Mic Mini 2S', 'Linie29', 'DJI_Mic_Mini_2S_Mikro_Windschutz.jpg', 'by'],
  ['NVIDIA DGX Spark', 'Daniel Lu', 'Nvidia_DGX_Spark_oblique_view_dllu.jpg', 'by-sa'],
];

const renderThread = (width, path) => `<g class="project-thread-${width}">
  <path class="project-thread-base" d="${path}"/>
  <path class="project-thread-draw" pathLength="1" d="${path}"/>
  <path class="project-thread-glint" pathLength="1" d="${path}"/>
</g>`;

function renderScene(t, asset) {
  const sceneAsset = name => esc(asset + 'project-scene-' + name + '.webp');
  return `<div class="project-scene" data-project-scene>
    <div class="project-scene-stage">
      <div class="project-scene-art" aria-hidden="true">
        <picture class="project-scene-sky">
          <source media="(max-width: 700px)" srcset="${sceneAsset('sky-small')}">
          <img src="${sceneAsset('sky')}" width="1672" height="941" alt="" fetchpriority="high" decoding="async">
        </picture>
        <div class="project-scene-light"></div>
        <div class="project-scene-grid"></div>
        <svg class="project-scene-thread" viewBox="0 0 1440 820" preserveAspectRatio="none" focusable="false">
          <defs><linearGradient id="project-thread-color" x1="0" x2="1" y1="1" y2="0">
            <stop stop-color="#fff5e0"/><stop offset=".58" stop-color="#efb185"/><stop offset="1" stop-color="#ffe2c3"/>
          </linearGradient></defs>
          ${renderThread('wide', threadPath)}
          ${renderThread('narrow', mobileThreadPath)}
        </svg>
        ${sceneObjects.map(([name, width, height]) => `<div class="project-scene-object project-scene-${name}">
          <img src="${sceneAsset(name)}" width="${width}" height="${height}" alt="" decoding="async">
        </div>`).join('')}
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
  </div>`;
}
