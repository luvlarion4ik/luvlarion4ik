import { auraCopy, auraCover } from './aurawatch.mjs';
import { esc } from './site.mjs';
import { cases } from './work.mjs';
import { projectStory } from './home-case-reel.mjs';

const copy = {
  ru: {
    title: 'Проекты',
    seeWork: 'Смотреть работы',
    selected: 'Работы студии',
    credits: 'Фотографии и лицензии',
    changes: 'Фотографии кадрированы. На экране MacBook размещён кейс Orient Logic.',
    description: 'Сайты, приложения и боты Devlarion.',
    directionsLabel: 'Что мы разрабатываем',
    directions: ['Боты', 'Сайты', 'Приложения', 'CRM-системы', 'Интернет-магазины', 'Локальные нейросети'],
    localNote: 'В контуре компании',
    staticDirections: 'Разрабатываем ботов, сайты, приложения, CRM-системы и интернет-магазины. Разворачиваем нейросети в контуре компании.',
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
    preview: 'Интерфейс',
    matching: 'Найдено проектов',
  },
  en: {
    title: 'Projects',
    seeWork: 'View the work',
    selected: 'Studio work',
    credits: 'Photo credits',
    changes: 'The photographs are cropped. The MacBook screen shows the Orient Logic project.',
    description: 'Websites, apps and bots by Devlarion.',
    directionsLabel: 'What we build',
    directions: ['Bots', 'Sites', 'Apps', 'CRM systems', 'Online stores', 'Locally hosted AI'],
    localNote: 'On your own infrastructure',
    staticDirections: 'We build bots, websites, apps, CRM systems and online stores. We run AI models on your own infrastructure.',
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

const threadPath = 'M96 448C75 250 258 72 482 49C706 25 866 97 902 256C946 449 758 658 525 720C293 782 116 664 96 448Z';
const sideThread = 'M-16 540C138 536 152 606 91 649S20 751 28 820';
const sideThreadMobile = 'M-16 615C99 610 92 650 49 689S27 778 28 820';
const sceneHeadingSizes = ['short', 'short', 'medium', 'medium', 'long', 'long'];
const sceneObjects = [
  ['mic', 'dji-mic', 403, 361, .135],
  ['earbuds', 'airpods-pro', 365, 220, .435],
  ['computer', 'dgx-spark', 420, 306, .595],
  ['rtx', 'rtx', 960, 659, .88],
];
const photoCredits = [
  ['MacBook Pro (16-inch, M4 Pro, Silver)', 'AzureSaturn', 'MacBook_Pro_(16-inch,_M4_Pro,_Silver).jpg', 'CC0', 'https://creativecommons.org/publicdomain/zero/1.0/'],
  ['AirPods Pro 2', 'Hajoon0102', 'AirPods_Pro_(2nd_generation).jpg', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
  ['DJI Mic Mini 2S', 'Linie29', 'DJI_Mic_Mini_2S_Mikro_Windschutz.jpg', 'CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'],
  ['NVIDIA DGX Spark', 'Daniel Lu', 'Nvidia_DGX_Spark_oblique_view_dllu.jpg', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
  ['Palit GeForce RTX 5090 GameRock', 'PantheraLeo1359531', 'Palit_GeForce_RTX_5090_Gamerock_20250530_HOF4166_RAW-Export.png', 'CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'],
];

function renderScene(t, asset) {
  const sceneAsset = name => esc(asset + 'project-scene-' + name + '.webp');
  return `<div class="project-scene" data-project-scene>
    <div class="project-scene-stage">
      <picture class="project-scene-sky" aria-hidden="true">
        <source media="(max-width: 700px)" srcset="${sceneAsset('sky-small')}">
        <img src="${sceneAsset('sky')}" width="1672" height="941" alt="" fetchpriority="high" decoding="async">
      </picture>
      <svg class="project-scene-side-thread" aria-hidden="true" focusable="false" viewBox="0 0 1440 820" preserveAspectRatio="none">
        <path class="project-thread-side project-thread-wide" d="${sideThread}"/>
        <path class="project-thread-side project-thread-narrow" d="${sideThreadMobile}"/>
      </svg>
      <div class="wrap project-scene-frame">
        <div class="project-scene-copy" data-project-intro-header>
          <div data-scene-chapter>
            <h1><span>${esc(t.title)}</span></h1>
          </div>
          <ul class="project-scene-directions" role="list" aria-label="${esc(t.directionsLabel)}">
            ${t.directions.map((direction, index) => `<li class="project-scene-heading" data-scene-chapter data-scene-heading-size="${sceneHeadingSizes[index]}">
              <span>${esc(direction)}</span>${index === t.directions.length - 1 ? `<small>${esc(t.localNote)}</small>` : ''}
            </li>`).join('')}
          </ul>
        </div>
        <div class="project-scene-visual" aria-hidden="true">
          <div class="project-scene-art">
            <svg class="project-scene-thread" viewBox="0 0 1000 800" focusable="false">
              <defs><linearGradient id="project-thread-color" x1="0%" x2="85%" y1="92%" y2="18%">
                <stop stop-color="#ae806e"/><stop offset=".6" stop-color="#f6c7a6"/><stop offset="1" stop-color="#ffdec6"/>
              </linearGradient></defs>
              <path class="project-thread-main" d="${threadPath}" data-scene-track/>
            </svg>
            <span class="project-thread-glint" data-scene-glint></span>
            ${sceneObjects.map(([name, file, width, height, offset]) => `<div class="project-scene-object project-scene-${name}" data-scene-prop="${offset}">
              <img src="${sceneAsset(file)}" width="${width}" height="${height}" alt="" fetchpriority="low" decoding="async">
            </div>`).join('')}
            <div class="project-scene-macbook" data-scene-macbook>
              <img src="${sceneAsset('macbook')}" width="880" height="944" alt="" fetchpriority="high" decoding="async">
              <div class="project-macbook-screen" data-scene-screen>
                <img src="${esc(asset + 'work/orient-compact.webp')}" width="760" height="475" alt="" decoding="async">
              </div>
            </div>
          </div>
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
  const galleryItem = project => {
    const { name, summary, image, size, alt, service } = projectStory(project, lang);
    const preview = project.gallery ?? project;
    return {
      ...project, name, image, size, alt, result: summary,
      type: project.concept ? project.type : service,
      category: project.concept ? 'demo' : 'client',
      label: project.concept ? t.demo : undefined,
      preview: { image: preview.image, size: preview.size },
    };
  };
  const projects = [
    galleryItem(orient),
    galleryItem(kitchens),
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
    ...demos.map(galleryItem),
  ];

  return `<div class="projects" data-project-intro="gallery">
    ${renderScene(t, asset)}
    <div class="project-catalog-region">
    <svg class="project-catalog-thread" aria-hidden="true" focusable="false" viewBox="0 0 100 630" preserveAspectRatio="none">
      <path id="project-catalog-thread-path" d="M28 0C11 63 87 125 61 203S5 295 27 367 95 460 67 550 17 590 23 630"/>
      <use class="project-catalog-trace" href="#project-catalog-thread-path"/>
    </svg>
    <div class="wrap project-catalog" id="${projectsCatalogId}" tabindex="-1">
    <div class="projects-heading">
      <h2>${esc(t.selected)}</h2>
      <p class="project-catalog-description">${esc(t.staticDirections)}</p>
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
