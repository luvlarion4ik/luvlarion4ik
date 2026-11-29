import { createHash } from 'node:crypto';

const reservedSlugs = new Set([
  'www', 'api', 'admin', 'account', 'app', 'studio', 'status', 'mail', 'static',
  'assets', 'support', 'webhook', 'test', 'dev', 'panel', 'dashboard', 'checkout',
  'billing', 'preview',
]);
const themes = new Set(['ink', 'sage', 'sand', 'blue']);
const designs = new Set(['editorial', 'natural', 'bold']);
const imagePath = /^\/media\/showcase\/[a-z0-9][a-z0-9-]{0,63}\.webp$/;
const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 2, minimumFractionDigits: 0 });

const css = `
  :root{color-scheme:light;font:100%/1.55 system-ui,sans-serif}
  *{box-sizing:border-box}body{margin:0;overflow-wrap:anywhere}
  [data-theme]{--bg:#f7f8ee;--ink:#20251c;--muted:#535b49;--accent:#ddf16d;--hero:#22291b;--hero-ink:#f6f7ed;--line:#d9ddca;background:var(--bg);color:var(--ink)}
  [data-theme=sage]{--bg:#e9eee0;--hero:#d5dfbe;--hero-ink:#263921;--line:#c6d2b5;--accent:#becf9a}
  [data-theme=sand]{--bg:#f8efe6;--hero:#472d20;--hero-ink:#fff6ed;--line:#e4d4c6;--accent:#f3ccb1}
  [data-theme=blue]{--bg:#eff1fa;--hero:#202d53;--hero-ink:#f2f5ff;--line:#d7dff0;--accent:#c6d4ff}
  a{color:inherit;text-underline-offset:.23em}a:focus-visible{outline:2px solid currentColor;outline-offset:4px}
  .wrap{width:min(72rem,100%);margin-inline:auto;padding-inline:clamp(1.1rem,5vw,4rem)}
  .skip{position:absolute;top:0;left:0;padding:.55rem 1rem;background:#fff;color:#20251c;transform:translateY(-120%);z-index:2}.skip:focus{transform:none}
  .top .wrap{display:flex;justify-content:space-between;align-items:center;gap:.5rem 1.5rem;flex-wrap:wrap;min-height:4rem;padding-block:.8rem}
  .brand{font-weight:750}.top a{display:inline-block;padding:.5rem 0;font-size:.92rem}
  .hero{background:var(--hero);color:var(--hero-ink)}
  .hero .wrap{display:grid;align-items:center;gap:2rem;grid-template-columns:minmax(0,1fr);min-height:23rem;padding-block:clamp(2.5rem,7vw,6rem)}
  .hero.has-image .wrap{grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr)}
  h1,h2,p{margin:0}h1,h2{line-height:1.06;text-wrap:balance}
  h1{font-size:clamp(2.4rem,6vw,5.2rem);letter-spacing:-.055em}h2{font-size:clamp(1.7rem,4.5vw,3.2rem);letter-spacing:-.04em}
  .lede{max-width:55ch;margin-block:1rem;white-space:pre-wrap;font-size:clamp(1rem,2vw,1.25rem)}
  .hero img{display:block;width:100%;aspect-ratio:1.1;object-fit:cover;border-radius:.8rem}
  .hero-link{display:inline-flex;align-items:center;min-height:44px;margin-top:.6rem;padding:.5rem 1rem;background:var(--accent);color:#22281c;border-radius:.45rem;text-decoration:none;font-weight:750}
  .promo{background:var(--accent);color:#22281c}.promo .wrap{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1.25rem;padding-block:clamp(1.75rem,4vw,3rem)}
  .promo p{margin-top:.35rem;white-space:pre-wrap}.promo-label{display:block;margin-bottom:.35rem;font-size:.82rem;font-weight:750}
  .code{padding:.55rem .85rem;border:1px dashed #465130;border-radius:.55rem}.code span{display:block;font-size:.78rem}
  .offers{padding-block:clamp(2rem,6vw,4.5rem);scroll-margin-top:1rem}.cards{list-style:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr));gap:.7rem;margin:1.35rem 0 0;padding:0}
  .cards li{display:grid;align-content:start;gap:.35rem;padding:1rem;border:1px solid var(--line);border-radius:.6rem}.cards h3{margin:0;font-size:1.06rem}.cards p{color:var(--muted);white-space:pre-wrap}.price{font-weight:750}
  [data-design=editorial] .hero,[data-design=editorial] .hero.has-image .wrap{background:var(--bg);color:var(--ink);text-align:center;grid-template-columns:1fr}
  [data-design=editorial] :is(h1,h2){font-family:Georgia,serif;font-weight:500}[data-design=editorial] .lede{margin-inline:auto}[data-design=editorial] .hero img{aspect-ratio:2;border-radius:0}
  [data-design=natural] .hero{margin-inline:auto;width:min(72rem,calc(100% - 1rem));border-radius:2rem}[data-design=natural] .hero img{border-radius:1.5rem}[data-design=natural] .hero-link{border-radius:3rem}
  [data-design=bold] .hero{background:#20251c;color:#fff}[data-design=bold] h1{font-weight:850}[data-design=bold] :is(.cards li,.hero-link,.hero img){border-radius:0}
  @media(max-width:40rem){.hero.has-image .wrap{grid-template-columns:1fr;min-height:0}.hero img{aspect-ratio:1.6}}
`;
const styleHash = createHash('sha256').update(css).digest('base64');

export function isStudioPublicationSlug(value) {
  return typeof value === 'string' && value.length >= 3 && value.length <= 50
    && !/[^a-z0-9-]|^-|-$/.test(value) && !reservedSlugs.has(value);
}

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function escape(value) {
  return value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function validAmount(value) {
  return Number.isFinite(value) && value >= 0 && value <= 10_000_000;
}

function renderPage(project, canonical, studio) {
  const name = clean(project.name);
  const headline = clean(project.headline) || name || 'Сайт';
  const title = name && name !== headline ? `${headline} · ${name}` : headline;
  const description = clean(project.description);
  const metaDescription = (description || title).replace(/\s+/g, ' ').slice(0, 160);
  const theme = themes.has(project.theme) ? project.theme : 'ink';
  const design = designs.has(project.designStyle) ? ` data-design="${project.designStyle}"` : '';
  const image = imagePath.test(clean(project.image)) ? new URL(project.image.trim(), studio).href : '';
  const items = project.sections?.offer === true && Array.isArray(project.items)
    ? project.items.slice(0, 40).filter(item => clean(item?.name)) : [];
  const hasOffers = items.length > 0;
  const promo = project.promo?.enabled === true ? project.promo : null;
  const promoSection = promo && (clean(promo.title) || clean(promo.description) || clean(promo.code))
    ? `<section class="promo" aria-labelledby="promo-title"><div class="wrap"><div><span class="promo-label">Спецпредложение</span><h2 id="promo-title">${escape(clean(promo.title) || 'Акция')}</h2>${clean(promo.description) ? `<p>${escape(promo.description.trim())}</p>` : ''}</div>${clean(promo.code) ? `<p class="code"><span>Промокод</span><strong>${escape(promo.code.trim())}</strong></p>` : ''}</div></section>`
    : '';
  const offerSection = hasOffers ? `<section class="offers wrap" id="offers" aria-labelledby="offers-title"><h2 id="offers-title">Предложения</h2><ul class="cards">${items.map(item => `<li><h3>${escape(item.name.trim())}</h3>${clean(item.detail) ? `<p>${escape(item.detail.trim())}</p>` : ''}${validAmount(item.price) ? `<span class="price">${rubles.format(item.price)}</span>` : ''}</li>`).join('')}</ul></section>` : '';

  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)}</title><meta name="description" content="${escape(metaDescription)}"><meta name="robots" content="index, follow"><link rel="canonical" href="${escape(canonical)}"><meta property="og:type" content="website"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(metaDescription)}"><meta property="og:url" content="${escape(canonical)}">${image ? `<meta property="og:image" content="${escape(image)}">` : ''}<style>${css}</style></head>
<body data-theme="${theme}"${design}><a class="skip" href="#content">К содержанию</a><header class="top"><div class="wrap"><span class="brand">${escape(name || headline)}</span>${hasOffers ? '<a href="#offers">Предложения</a>' : ''}</div></header><main id="content"><section class="hero${image ? ' has-image' : ''}"><div class="wrap"><div><h1>${escape(headline)}</h1>${description ? `<p class="lede">${escape(description)}</p>` : ''}${hasOffers ? '<a class="hero-link" href="#offers">Посмотреть предложения</a>' : ''}</div>${image ? `<img src="${escape(image)}" alt="" fetchpriority="high">` : ''}</div></section>${promoSection}${offerSection}</main></body></html>`;
}

function publicationSlug(host, studio) {
  const suffix = `.${studio.host}`;
  if (typeof host !== 'string' || !host.endsWith(suffix)) return null;
  const slug = host.slice(0, -suffix.length);
  return isStudioPublicationSlug(slug) ? slug : null;
}

function available(publication) {
  if (!publication?.project || typeof publication.project !== 'object' || Array.isArray(publication.project)) return false;
  return publication.activeUntil === undefined || Date.parse(publication.activeUntil) > Date.now();
}

function respond(request, response, status, type, body, headers = {}) {
  if (request.method !== 'GET' && request.method !== 'HEAD') request.resume();
  response.writeHead(status, {
    'Cache-Control': 'no-store',
    'Content-Type': `${type}; charset=utf-8`,
    'Content-Length': Buffer.byteLength(body),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    ...(status === 200 ? {} : { 'X-Robots-Tag': 'noindex, nofollow' }),
    ...headers,
  });
  response.end(request.method === 'HEAD' ? undefined : body);
}

export function createStudioPublishedSite({ studioOrigin, readPublic }) {
  const studio = new URL(studioOrigin);
  if (studio.origin !== studioOrigin || !['http:', 'https:'].includes(studio.protocol) || typeof readPublic !== 'function') {
    throw new TypeError('Published sites require the Studio origin and a publication reader.');
  }
  const policy = `default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; img-src ${studio.origin}; style-src 'sha256-${styleHash}'`;
  const paths = new Set(['/', '/robots.txt', '/sitemap.xml']);

  return async (request, response) => {
    const path = request.url?.split('?')[0];
    const slug = publicationSlug(request.headers.host, studio);
    const reply = (status, type, body, headers) => respond(request, response, status, type, body, headers);
    const missing = () => reply(404, 'text/plain', 'Сайт не найден.\n');
    if (!slug || !paths.has(path)) return missing();
    if (request.method !== 'GET' && request.method !== 'HEAD') return reply(405, 'text/plain', 'Метод не поддерживается.\n', { Allow: 'GET, HEAD' });
    try {
      const publication = await readPublic(slug);
      if (!available(publication)) return missing();
      const canonical = `${studio.protocol}//${slug}.${studio.host}/`;
      if (path === '/robots.txt') return reply(200, 'text/plain', `User-agent: *\nAllow: /\nSitemap: ${canonical}sitemap.xml\n`);
      if (path === '/sitemap.xml') {
        const updated = new Date(publication.updatedAt);
        const modified = Number.isFinite(updated.getTime()) ? `<lastmod>${updated.toISOString()}</lastmod>` : '';
        return reply(200, 'application/xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${escape(canonical)}</loc>${modified}</url></urlset>`);
      }
      return reply(200, 'text/html', renderPage(publication.project, canonical, studio), { 'Content-Security-Policy': policy });
    } catch {
      return reply(503, 'text/plain', 'Сайт временно недоступен.\n', { 'Retry-After': '60' });
    }
  };
}
