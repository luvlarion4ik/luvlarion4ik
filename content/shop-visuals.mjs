const imagesByDevice = {
  'dgx-spark': 'edge',
  'gb10-oem': 'edge',
  'spark-cluster': 'cluster',
  'park-s': 'cluster',
  'park-m': 'server',
  'park-l': 'rack',
  'rtx-pro-ws': 'tower',
  'rtx5090-ws': 'tower',
  'rtx-pro-server': 'server',
  'hgx-h200': 'server',
  'dgx-b200': 'rack',
  'oem-servers': 'server',
  'amd-mi300x': 'server',
  'mac-mini': 'desktop',
  'mac-studio': 'desktop',
  'macbook-air': 'laptop',
  'macbook-pro': 'laptop',
  'nas-ds925': 'storage',
  'switch-crs312': 'network',
  'rent-h100': 'server',
  'rent-h200': 'server',
  'rent-8h200': 'rack',
  'month-h100': 'server',
  'month-h200': 'server',
  'month-8h200': 'rack',
  'provider-pick': 'rack',
};

const serviceIcons = new Set(['sites', 'bots', 'ai', 'search', 'security', 'order', 'care']);

function themeImage(stem, className, width, height) {
  return `<img class="${className}" src="${stem}-copper.webp" data-theme-image="${stem}" width="${width}" height="${height}" loading="lazy" decoding="async" alt="">`;
}

// Per-product cut-outs without a background (docs/assets/shop/items/<id>.webp). The card behind them
// takes its colour from the theme, so one file works for copper, sky and midnight.
import { existsSync } from 'node:fs';
const itemImageFor = { 'rent-h100': 'rent-gpu', 'rent-h200': 'rent-gpu', 'month-h100': 'rent-gpu', 'month-h200': 'rent-gpu', 'rent-8h200': 'rent-8gpu', 'month-8h200': 'rent-8gpu', 'provider-pick': 'rent-provider' };
export function shopItemCutout(item, lang, assets, title = '') {
  const stem = itemImageFor[item.id] ?? item.id;
  if (!existsSync(new URL('../docs/assets/shop/items/' + stem + '.webp', import.meta.url))) return '';
  const alt = title ? title.replace(/"/g, '&quot;') : '';
  return `<img class="shop-product-cutout" src="${assets}shop/items/${stem}.webp" width="1024" height="768" loading="lazy" decoding="async" alt="${alt}">`;
}

export function shopProductImage(item, lang, assets) {
  const image = imagesByDevice[item.id];
  if (!image) return '';
  const label = lang === 'ru' ? 'Иллюстрация' : 'Illustration';
  return `${themeImage(assets + 'shop/hardware/' + image, 'shop-product-image', 512, 341)}<span class="shop-illustration-label">${label}</span>`;
}

export function shopServiceImage(category, assets) {
  if (!serviceIcons.has(category)) return '';
  return `<span class="service-mark shop-icon shop-service-art">${themeImage(assets + 'shop/services/' + category, 'shop-service-image', 128, 128)}</span>`;
}
