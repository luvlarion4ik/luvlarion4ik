const hardwareVisuals = {
  'dgx-spark': ['dgx-spark'],
  'gb10-oem': ['asus-ascent-gx10', 'На примере ASUS Ascent GX10', 'ASUS Ascent GX10 shown'],
  'spark-cluster': ['spark-cluster'],
  'park-s': ['park-s'],
  'park-m': ['park-m', 'Пример серверной сборки', 'Example server build'],
  'park-l': ['rack-example', 'Пример размещения в ЦОД', 'Example data centre installation'],
  'rtx-pro-ws': ['rtx-pro-6000', 'Видеокарта из конфигурации', 'GPU in this configuration'],
  'rtx5090-ws': ['rtx-5090', 'На примере Founders Edition', 'Founders Edition shown'],
  'rtx-pro-server': ['rtx-pro-6000-server', 'Ускоритель Server Edition', 'Server Edition accelerator'],
  'hgx-h200': ['hgx-h200', 'Платформа HGX H200', 'HGX H200 platform'],
  'dgx-b200': ['dgx-b200'],
  'oem-servers': ['oem-server', 'Пример OEM-сервера', 'Example OEM server'],
  'amd-mi300x': ['mi300x', 'Платформа AMD Instinct', 'AMD Instinct platform'],
  'mac-mini': ['mac-mini'],
  'mac-studio': ['mac-studio'],
  'macbook-air': ['macbook-air'],
  'macbook-pro': ['macbook-pro'],
  'macbook-pro-touch': ['macbook-pro-touch'],
  'nas-ds925': ['nas-ds925'],
  'switch-crs312': ['switch-crs312'],
  'rent-h100': ['h100', 'Ускоритель NVIDIA H100', 'NVIDIA H100 accelerator'],
  'rent-h200': ['h200', 'На примере H200 NVL', 'H200 NVL shown'],
  'rent-8h200': ['hgx-h200', 'Пример платформы HGX', 'Example HGX platform'],
  'month-h100': ['h100', 'Ускоритель NVIDIA H100', 'NVIDIA H100 accelerator'],
  'month-h200': ['h200', 'На примере H200 NVL', 'H200 NVL shown'],
  'month-8h200': ['hgx-h200', 'Пример платформы HGX', 'Example HGX platform'],
  'provider-pick': ['rack-example', 'Пример инфраструктуры', 'Example infrastructure'],
};

const serviceIcons = new Set(['sites', 'bots', 'ai', 'search', 'security', 'order', 'care']);

function themeImage(stem, className, width, height) {
  return `<img class="${className}" src="${stem}-copper.webp" data-theme-image="${stem}" width="${width}" height="${height}" loading="lazy" decoding="async" alt="">`;
}

export function shopProductImage(item, lang, assets) {
  const visual = hardwareVisuals[item.id];
  if (!visual) return '';
  const label = lang === 'ru' ? (visual[1] || 'Рендер модели') : (visual[2] || 'Product render');
  return `<img class="shop-product-image" src="${assets}${shopModelPath(item.id)}" width="768" height="512" loading="lazy" decoding="async" alt=""><span class="shop-illustration-label">${label}</span>`;
}

export function shopModelPath(id) {
  const name = hardwareVisuals[id]?.[0];
  return name ? `shop/models/${name}.webp` : '';
}

export function shopServiceImage(category, assets) {
  if (!serviceIcons.has(category)) return '';
  return `<span class="service-mark shop-icon shop-service-art">${themeImage(assets + 'shop/services/' + category, 'shop-service-image', 128, 128)}</span>`;
}
