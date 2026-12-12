import { esc, renderProductDetails } from './site.mjs';
import { renderStudioFilm } from './studio-film.mjs';
import { products } from './work.mjs';

const chevron = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';

export function renderProductGallery(lang, { title, home, asset, aura, link }) {
  const l = (ru, en) => lang === 'ru' ? ru : en;
  const items = new Map(products[lang].map(product => [product.preview, product]));
  items.set('aurawatch', {
    name: 'AuraWatch', status: 'watchOS / iOS', summary: aura.card,
    links: [{ label: l('Читать кейс', 'Read the case study'), href: home + 'aurawatch/' }],
  });
  const sequence = ['city', 'axenta', 'cognivue', 'aurawatch', 'keyway'];
  return `<section class="section wrap" id="products" aria-labelledby="collection-title">
    <div class="collection-head">
      <h2 id="collection-title">${esc(title)}</h2>
      <div class="collection-controls" hidden>
        <button type="button" aria-controls="studio-products" data-product-prev aria-label="${l('Предыдущий продукт', 'Previous product')}">${chevron}</button>
        <button type="button" aria-controls="studio-products" data-product-next aria-label="${l('Следующий продукт', 'Next product')}">${chevron}</button>
      </div>
    </div>
    <div class="collection-track" id="studio-products">
      ${sequence.map(key => {
        const { name, summary, status, details, links } = items.get(key);
        const cover = key === 'aurawatch' ? 'aurawatch/media/cover.jpg' : `products/showcase-${key}.svg`;
        const media = key === 'keyway' ? renderStudioFilm(lang, '', asset) :
          `<img alt="" src="${asset}${cover}" loading="lazy" decoding="async" width="1200" height="${key === 'aurawatch' ? 630 : 760}">`;
        return `<article data-studio-product="${key}">
          ${key === 'keyway' ? media : key === 'aurawatch'
            ? `<a class="collection-cover" href="${esc(links[0].href)}" tabindex="-1" aria-hidden="true">${media}</a>`
            : `<div class="collection-cover">${media}</div>`}
          <p class="collection-status">${esc(status)}</p>
          <h3>${esc(name)}</h3>
          <p class="collection-description">${esc(summary)}</p>
          ${renderProductDetails(lang, details)}
          <div class="collection-links">${links.map(item => link(item.label, item.href)).join('')}</div>
        </article>`;
      }).join('')}
    </div>
  </section>`;
}
