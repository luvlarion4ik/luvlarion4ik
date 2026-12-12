import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { esc } from './site.mjs';

const window = {};
runInNewContext(readFileSync(new URL('../docs/assets/growth-map/gm-copy.js', import.meta.url), 'utf8'), { window });
runInNewContext(readFileSync(new URL('../docs/assets/growth-map/gm-icons.js', import.meta.url), 'utf8'), { window });
runInNewContext(readFileSync(new URL('../docs/assets/growth-map/gm-catalog.js', import.meta.url), 'utf8'), { window });
runInNewContext(readFileSync(new URL('../docs/assets/growth-map/gm-panel.js', import.meta.url), 'utf8'), { window });
const { copy, icons: gmIcons, renderChooser } = window.DevlarionGM;
export const growthMapText = (lang, key) => copy[lang][key];
export function growthMapEnglishMessages() {
  const messages = new Set(Object.values(copy.en));
  function collect(value) {
    if (!value || typeof value !== 'object') return;
    if (typeof value.en === 'string') messages.add(value.en);
    for (const child of Object.values(value)) collect(child);
  }
  collect(window.DevlarionGM.catalog);
  return [...messages];
}

export const growthMapAssets = [
  'gm-copy.js', 'gm-catalog.js', 'gm-icons.js', 'gm-engine.js',
  'gm-canvas.js', 'gm-panel.js', 'gm-pdf.js', 'gm-app.js'
].map(name => 'growth-map/' + name);

const json = value => JSON.stringify(value).replaceAll('<', '\\u003c');

export function renderGrowthMapPreview(lang) {
  const t = key => esc(growthMapText(lang, key));
  const stops = [
    ['traffic', '#8bd3e6'], ['entry', '#aaadf2'], ['process', '#dfa278'],
    ['pay', '#f0ca83'], ['retain', '#97d8ad']
  ];
  return `<svg class="gm-preview-art" viewBox="0 0 560 175" width="560" height="175" role="img" aria-label="${t('intro.eyebrow')}">
    <path class="gm-preview-rail" d="M51 75H509M509 95C509 160 150 160 150 95" fill="none" stroke="#9bd0b1" stroke-opacity=".42" stroke-width="2"/>
    <path class="gm-preview-flow" d="M51 75H509M509 95C509 160 150 160 150 95" fill="none" stroke="#f3dda7" stroke-width="2" stroke-dasharray="2 10"/>
    ${stops.map(([stage, color], index) => {
      const x = 51 + index * 114.5;
      return `<g transform="translate(${x} 75)"><rect x="-43" y="-24" width="86" height="48" rx="10" fill="#252825" stroke="${color}" stroke-opacity=".6"/>
        <circle cy="-3" r="6" fill="${color}"/><path d="M-12 11H12" stroke="${color}" stroke-width="2" stroke-opacity=".55" stroke-linecap="round"/>
        <text y="-39" text-anchor="middle" fill="#f3eee4">${t(stage)}</text></g>`;
    }).join('')}
  </svg>`;
}

export function renderGrowthMapTeaser(lang, home, asset) {
  const t = key => esc(growthMapText(lang, key));
  return `<section id="growth-map-teaser" class="section wrap gm-teaser">
    <div><h2>${t('home.teaser.title')}</h2>
      <p>${t('home.teaser.text')}</p>
      <a class="button" href="${home}growth-map/" data-goal="growthmap_teaser">${t('home.teaser.cta')} ${gmIcons.arrow}</a>
    </div>
    <figure class="gm-teaser-art">
      <img src="${asset}growth-map/growth-flow.svg" width="600" height="320" alt="" loading="lazy" decoding="async">
      <figcaption>
        <ol class="gm-teaser-stages" role="list">
          ${['entry', 'process', 'pay'].map(stage => `<li>${t(stage)}</li>`).join('')}
        </ol>
        <p class="gm-teaser-loss">${t('legend.loss')}</p>
      </figcaption>
    </figure>
  </section>`;
}

export function renderGrowthMapServiceButton(lang, home, { inline = false } = {}) {
  const label = esc(growthMapText(lang, 'home.teaser.title'));
  return `<a class="${inline ? '' : 'button '}service-growth-map" href="${home}growth-map/" data-goal="growthmap_services">${label}${gmIcons.arrow}</a>`;
}

export function renderGrowthMapPage(lang, { home, tg, icons, estimator, growthMap, region, exchangeRates, logo }) {
  const t = key => esc(growthMapText(lang, key));
  const gi = name => gmIcons[name];
  const action = (id, label, icon, attributes = '') => `<button type="button" data-gm-action="${id}" title="${t(label)}" aria-label="${t(label)}"${attributes}>${icon ?? t(label)}</button>`;
  const variants = ['now', 'base', 'boost', 'auto'];
  const guideActions = [
    ['compare', 'guide.compare', 'guide.compare.text', gi('chart'), 'aria-controls="gm-workspace-panel"'],
    ['guide-block', 'guide.block', 'guide.block.text', gi('settings'), 'aria-controls="gm-workspace-panel"'],
    ['pdf', 'pdf.download', 'guide.pdf.text', gi('download'), 'aria-haspopup="dialog"'],
    ['share', 'act.share', 'guide.share.text', icons.share, 'aria-haspopup="dialog"'],
  ];
  return `<div class="gm-page">
    <div class="wrap gm-intro">
      <p class="eyebrow">${t('intro.eyebrow')}</p>
      <h1>${t('intro.h1')}</h1>
      <p class="intro">${t('intro.lead')}</p>
      <ul class="gm-trust">
        <li>${gi('check')}${t('trust.free')}</li><li>${gi('lock')}${t('trust.noreg')}</li>
        <li>${gi('shield')}${t('trust.local')}</li>
      </ul>
    </div>
    <div class="wrap gm-app ym-hide-content" data-gm-app data-gm-logo="${esc(logo)}" data-telegram="${esc(tg)}" data-portal="${home}cabinet/" data-phase="choose" inert>
      <section class="gm-overview" data-gm-overview hidden aria-labelledby="gm-route-title"></section>
      <div class="gm-workbench">
        <div class="gm-main">
          <div class="gm-toolbar" data-gm-toolbar>
            <div class="gm-variants" role="group" aria-label="${t('intro.eyebrow')}">
              ${variants.map(key => `<button type="button" data-gm-variant="${key}" aria-pressed="false">${t('v.' + key)}</button>`).join('')}
            </div>
            <div class="gm-tools">
              ${action('undo', 'tb.undo', gi('undo'))}
              ${action('redo', 'tb.redo', gi('redo'))}
              ${action('layout', 'tb.layout', gi('layout'))}
              ${action('fit', 'tb.fit', gi('fit'))}
              <div class="gm-zoom">
                ${action('minus', 'tb.zoomOut', gi('minus'))}
                <output data-gm-zoom>100%</output>
                ${action('plus', 'tb.zoomIn', gi('plus'))}
              </div>
              ${action('3d', 'tb.3d', gi('cube'))}
              ${action('list', 'tb.list', gi('list'))}
              ${action('panel', 'tb.panel', gi('sidebar') + `<span class="gm-panel-label">${t('tb.panel')}</span>`, ' aria-controls="gm-workspace-panel" aria-expanded="true"')}
              <details class="gm-menu"><summary aria-label="${t('tb.more')}" title="${t('tb.more')}">${gi('more')}</summary><div>
                ${action('guide', 'guide.open', null, ' data-gm-guide-menu aria-controls="gm-guide"')}
                ${action('import', 'act.import')}
                ${action('reset', 'tb.reset')}
              </div></details>
            </div>
          </div>
          <div class="gm-mobile-map-actions">
            <button type="button" class="gm-secondary" data-gm-action="compare" data-gm-mobile-compare aria-controls="gm-workspace-panel">${gi('chart')}${t('guide.compare')}</button>
            <button type="button" class="gm-text-button gm-guide-jump" data-gm-action="guide" aria-controls="gm-guide">${t('guide.title')}</button>
          </div>
          <div class="gm-scene">
            <div class="gm-stage" data-gm-stage tabindex="0" role="application" aria-label="${t('intro.eyebrow')}" aria-describedby="gm-keyboard-help"></div>
            <p class="gm-sr" id="gm-keyboard-help">${t('canvas.keys')}</p>
            <div class="gm-overlay" data-gm-overlay>${renderChooser(t, gi, { aiOn: growthMap?.ai === 'on' })}</div>
            <ul class="gm-legend" aria-hidden="true">
              <li data-kind="flow">${t('legend.flow')}</li><li data-kind="loss">${t('legend.loss')}</li><li data-kind="loop">${t('legend.loop')}</li>
            </ul>
          </div>
          <div class="gm-foot">
            <div class="gm-economy" data-gm-economy></div>
            <div class="gm-map-actions">
              <button type="button" class="gm-secondary" data-gm-action="pdf" aria-haspopup="dialog">${gi('download')}${t('pdf.download')}</button>
              <button type="button" class="gm-secondary" data-gm-action="share" aria-haspopup="dialog">${icons.share}${t('act.share')}</button>
            </div>
            <button type="button" class="button gm-toolbar-cta" data-gm-action="handoff">${t('act.handoff')}</button>
          </div>
        </div>
        <section class="gm-guide" id="gm-guide" data-gm-guide aria-labelledby="gm-guide-title" hidden>
          <div class="gm-guide-header">
            <h2 id="gm-guide-title" tabindex="-1">${t('guide.title')}</h2>
            <button type="button" class="gm-text-button" data-gm-action="guide-hide">${t('guide.hide')}</button>
          </div>
          <ul class="gm-guide-actions">
            ${guideActions.map(([id, label, description, icon, attrs]) => `<li><button type="button" data-gm-action="${id}" ${attrs}>
              <strong>${icon}${t(label)}</strong><span>${t(description)}</span>
            </button></li>`).join('')}
          </ul>
        </section>
        <aside class="gm-panel" id="gm-workspace-panel" data-gm-panel aria-label="${t('panel.tabs')}">
          <div class="gm-panel-content" data-gm-panel-content></div>
          <div class="gm-panel-currency" data-gm-currency hidden>${region}</div>
          <div class="gm-panel-actions" data-gm-actions hidden>
            <button type="button" class="button gm-handoff" data-gm-action="handoff">${icons.telegram}${t('act.handoff')}</button>
            <div class="gm-action-links">
              ${action('download', 'act.download')}
              ${action('save', 'act.cabinet')}
            </div>
          </div>
        </aside>
      </div>
      <section class="gm-verdict" data-gm-verdict hidden aria-labelledby="gm-result-title"></section>
      <div class="gm-feedback" hidden data-gm-feedback>
        <p role="status" data-gm-status></p>
        <input type="url" data-gm-share-field aria-label="${t('act.share.link')}" readonly hidden>
        <a href="${home}cabinet/" data-gm-portal hidden>${t('act.openPortal')}</a>
        <button type="button" data-gm-action="dismiss" aria-label="${t('tb.close')}">×</button>
      </div>
      <dialog class="gm-dialog gm-pdf-dialog" data-gm-pdf-dialog aria-labelledby="gm-pdf-title">
        <form method="dialog"><button type="submit" class="gm-dialog-close" aria-label="${t('tb.close')}">×</button></form>
        <h2 id="gm-pdf-title">${t('pdf.download')}</h2>
        <p>${t('pdf.description')}</p>
        <fieldset class="gm-pdf-options">
          <legend>${t('pdf.variants')}</legend>
          ${variants.map(key => `<label><input type="checkbox" name="gm-pdf-variant" value="${key}"> ${t('v.' + key)}</label>`).join('')}
        </fieldset>
        <fieldset class="gm-pdf-options" data-gm-pdf-formats hidden>
          <legend>${t('pdf.format')}</legend>
          <label><input type="radio" name="gm-pdf-format" value="pdf" checked> ${t('pdf.format.combined')}</label>
          <label><input type="radio" name="gm-pdf-format" value="zip"> ${t('pdf.format.separate')}</label>
        </fieldset>
        <fieldset class="gm-pdf-options gm-pdf-sheets">
          <legend>${t('pdf.paper')}</legend>
          ${['landscape', 'portrait'].map(orientation => `<label class="gm-pdf-sheet-option">
            <input type="radio" name="gm-pdf-orientation" value="${orientation}"${orientation === 'landscape' ? ' checked' : ''}>
            <span><strong>${t('pdf.' + orientation)}</strong><small>${t('pdf.' + orientation + '.size')}</small></span>
            <i class="gm-pdf-sheet" data-orientation="${orientation}" aria-hidden="true"></i>
          </label>`).join('')}
        </fieldset>
        <p class="gm-pdf-status" role="status" data-gm-pdf-status></p>
        <template data-gm-pdf-template><span>${gi('download')}</span><span data-gm-pdf-label>${t('pdf.download')}</span></template>
      </dialog>
      <dialog class="gm-dialog gm-share-dialog" data-gm-share-dialog aria-labelledby="gm-share-title">
        <form method="dialog"><button type="submit" class="gm-dialog-close" aria-label="${t('tb.close')}">×</button></form>
        <h2 id="gm-share-title">${t('act.share')}</h2>
        <p>${t('act.share.description')}</p>
        <input type="url" data-gm-map-url aria-label="${t('act.share.link')}" readonly hidden>
        <p class="gm-share-note" data-gm-share-note hidden></p>
        <div class="gm-share-actions">
          <button type="button" class="button" data-gm-action="copy-map-link" hidden>${t('act.share.copy')}</button>
          <button type="button" class="gm-secondary" data-gm-action="send-map-link" hidden>${icons.share}${t('act.share.send')}</button>
          <button type="button" class="gm-secondary" data-gm-action="download" data-gm-share-file hidden>${t('act.share.file')}</button>
        </div>
        <p class="gm-share-status" role="status" data-gm-share-status></p>
      </dialog>
      <input type="file" data-gm-import accept="application/json,.json" hidden>
    </div>
    <section class="wrap gm-about" aria-labelledby="gm-about-title">
      <h2 id="gm-about-title">${t('about.title')}</h2>
      <div class="gm-about-grid">
        ${[['route', 1], ['trend', 2], ['download', 3]].map(([icon, n]) => `<article><span class="gm-about-icon">${gi(icon)}</span>
          <h3>${t('about.' + n + '.title')}</h3><p>${t('about.' + n + '.text')}</p></article>`).join('')}
      </div>
      <div class="gm-how">
        <div><h2>${t('how.title')}</h2><p>${t('how.text')}</p></div>
        <div class="gm-faq"><h2>${t('faq.title')}</h2>
          ${[1, 2, 3, 4].map(n => `<details><summary>${t('faq.' + n + '.q')}</summary><p>${t('faq.' + n + '.a')}</p></details>`).join('')}
        </div>
      </div>
      <aside class="gm-cta">
        <div><h2>${t('cta.title')}</h2><p>${t('cta.text')}</p></div>
        <a class="button" href="${esc(tg)}" data-goal="growthmap_handoff">${gi('telegram')}${t('act.handoff')}</a>
      </aside>
    </section>
    <noscript><section class="wrap gm-no-script">
      <h2>${t('mode.example')}</h2>${renderGrowthMapPreview(lang)}
      <p>${t('act.noScript')}</p>
      <a class="button" href="${esc(tg)}">${t('act.handoff')}</a>
    </section></noscript>
    <script type="application/json" id="gm-pricing">${json(estimator)}</script>
    <script type="application/json" id="gm-config">${json(growthMap ?? {})}</script>
    <script type="application/json" id="gm-fx">${json(exchangeRates)}</script>
  </div>`;
}

// Data module for the AI server (server/growth-map/data.mjs), regenerated by every build.
export function renderGrowthMapServerData(growthMap = {}) {
  const { catalog } = window.DevlarionGM;
  const ru = value => value?.ru ?? '';
  const rows = list => list.map(row => ({ id: row.id, title: ru(row.title) }));
  const data = {
    catalog: {
      blocks: catalog.blocks.map(block => ({ id: block.id, stage: block.stage, tier: block.tier, title: ru(block.title), benefit: ru(block.benefit) })),
      categories: catalog.categories.map(category => ({ id: category.id, title: ru(category.title), niches: rows(category.niches) })),
      models: rows(catalog.models), sources: rows(catalog.sources), intake: rows(catalog.intake),
      payment: rows(catalog.payment), pains: rows(catalog.pains), wishes: rows(catalog.wishes),
    },
    sales: {
      guarantees: (growthMap.guarantees ?? []).map(item => item.ru),
      reviews: (growthMap.reviews ?? []).map(item => ({ name: item.name, business: item.business ?? '', text: item.text?.ru ?? '' })),
    },
  };
  return '// Generated by `npm run build` from docs/assets/growth-map/gm-catalog.js and content/site.json. Do not edit.\n' +
    `export const catalog = ${JSON.stringify(data.catalog, null, 1)};\nexport const sales = ${JSON.stringify(data.sales, null, 1)};\n`;
}
