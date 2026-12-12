import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { contacts } from '../content/work.mjs';

const ru = 'https://devlarion.ru';
const en = 'https://devlarion.com';
const domains = new Map([['ru', ru], ['en', en]]);
const siteLanguages = new Map([['ru', ru], ['en', en], ['es', en + '/es'], ['de', en + '/de'], ['fr', en + '/fr']]);
let output;

before(async () => {
  output = await mkdtemp(join(tmpdir(), 'devlarion-site-output-'));
  execFileSync(process.execPath, [fileURLToPath(new URL('./build.mjs', import.meta.url)), '--preview'], {
    env: { ...process.env, DEVLARION_PREVIEW_DIR: output, DEVLARION_RU_URL: ru + '/', DEVLARION_EN_URL: en + '/' },
  });
});

after(async () => {
  if (output) await rm(output, { recursive: true, force: true });
});

const html = (lang, path) => readFile(join(output, lang, path), 'utf8');

test('all five language outputs agree on canonical URLs and reciprocal locales', async () => {
  const routes = new Map([...siteLanguages.keys()].map(locale => [locale, new Set()]));
  for (const [lang, domain] of domains) {
    const sitemap = await html(lang, 'sitemap.xml');
    const entries = [...sitemap.matchAll(/<url><loc>([^<]+)<\/loc>(.*?)<\/url>/g)];
    assert(entries.length > 1, 'Expected a populated sitemap');
    assert(!sitemap.includes('/uk/'));
    for (const [, location, xml] of entries) {
      const url = new URL(location);
      const locale = lang === 'ru' ? 'ru' : url.pathname.match(/^\/(es|de|fr)\//)?.[1] ?? 'en';
      const prefix = siteLanguages.get(locale).slice(domain.length);
      const route = url.pathname.slice(prefix.length);
      const paths = routes.get(locale);
      assert.equal(url.origin, domain);
      assert(!paths.has(route), `Duplicate sitemap entry: ${location}`);
      paths.add(route);
      const page = await html(lang, join(url.pathname, 'index.html'));
      assert(page.includes(`<html lang="${locale}">`), location);
      const og = { ru: 'ru_RU', en: 'en_GB', es: 'es_ES', fr: 'fr_FR', de: 'de_DE' };
      assert(page.includes(`property="og:locale" content="${og[locale]}"`), location);
      const alternates = [...page.matchAll(/property="og:locale:alternate" content="([^"]+)"/g)].map(match => match[1]);
      assert.deepEqual(alternates.sort(), Object.values(og).filter(code => code !== og[locale]).sort(), location);
      if (route === '/start/') {
        const config = page.match(/<script type="application\/json" data-start-config>(.*?)<\/script>/s);
        assert.equal(JSON.parse(config[1]).lang, locale, location);
        assert(page.includes('/assets/start/site-bot-share.jpg'), location);
      }
      if (route.startsWith('/work/')) {
        const share = page.match(/property="og:image" content="([^"]+)"/)[1];
        assert(share.endsWith('-share.jpg'), location);
        assert((await readFile(join(output, lang, new URL(share).pathname))).length > 1000, share);
      }
      if (['de', 'es', 'fr'].includes(locale)) {
        for (const [, href] of page.matchAll(/href="(https:\/\/t\.me\/[^"]+)"/g)) {
          const draft = new URL(href.replaceAll('&amp;', '&')).searchParams.get('text');
          if (draft) assert.doesNotMatch(draft, /^(?:Hello!|I[’']d |I would |I have )/, location);
        }
      }
      assert(page.includes(`<link rel="canonical" href="${location}">`), location);
      assert(!page.includes('name="robots" content="noindex'), location);
      for (const [alternate, host] of [...siteLanguages, ['x-default', en]]) {
        const href = host + route;
        assert(page.includes(`rel="alternate" hreflang="${alternate}" href="${href}"`), location);
        assert(xml.includes(`rel="alternate" hreflang="${alternate}" href="${href}"`), location);
      }
    }
  }
  for (const [locale, paths] of routes) {
    assert(paths.size > 1, locale);
    assert.deepEqual(paths, routes.get('en'), locale);
  }
});

test('the international navigation and both demo case links preserve the selected language', async () => {
  for (const locale of ['en', 'es', 'de', 'fr']) {
    const root = locale === 'en' ? '' : locale;
    const home = await html('en', join(root, 'index.html'));
    assert.match(home, /<a class="wordmark"[^>]*aria-label="[^"]*Devlarion/, locale);
    assert.match(home, /<h1 id="studio-cover-title">/, locale);
    assert.equal((home.match(/data-studio-offer="/g) ?? []).length, 4, locale);
    assert.match(home, /class="studio-cover-secondary" href="[^"]+projects\/"/, locale);
    assert.doesNotMatch(home, /href="[^"]*#bureau"/, locale);
    for (const [route, demo] of [['modular-houses', 'modular_houses'], ['3d-dom', '3dDom']]) {
      const page = await html('en', join(root, 'work', route, 'index.html'));
      assert(page.includes(`href="https://luvlarion4ik.github.io/${demo}/${locale}/"`), `${locale} ${route}`);
      assert(page.includes(`data-language-link href="${siteLanguages.get(locale)}/work/${route}/" lang="${locale}" hreflang="${locale}" aria-current="page"`));
      assert(!page.includes('/uk/'));
    }
  }
});

test('the opening leads into four navigable case studies with a scroll-controlled ring and direct access to pricing', async () => {
  for (const [locale, base] of siteLanguages) {
    const lang = locale === 'ru' ? 'ru' : 'en';
    const prefix = new URL(base).pathname;
    const home = await html(lang, join(prefix, 'index.html'));
    const opening = home.indexOf('data-studio-cover');
    const work = home.indexOf('data-home-case-reel');
    const offers = home.indexOf('id="studio-offers"');
    assert(opening > 0 && opening < work && work < offers, locale);
    const cover = home.slice(opening, work);
    const compactPoster = cover.match(/<source\b[^>]*home-copper-loop-small\.webp[^>]*>/)?.[0];
    const widePoster = cover.match(/<img\b[^>]*home-copper-loop\.webp[^>]*>/)?.[0];
    assert(compactPoster?.includes('width="800" height="800"'), locale);
    assert(widePoster?.includes('width="1536" height="1024"'), locale);
    assert.doesNotMatch(cover, /<video\b|\.mp4\b/, locale);
    assert.doesNotMatch(cover, /class="studio-cover-toggle"/, locale);
    // The product cards orbit the ring and stay decorative: nine cards, nine chapter names, no focusable controls.
    assert.equal((cover.match(/data-orbit-card="/g) ?? []).length, 9, locale);
    assert.equal((cover.match(/data-orbit-name="/g) ?? []).length, 9, locale);
    assert.match(cover, /<div class="studio-orbit" data-studio-orbit aria-hidden="true">/, locale);
    assert.match(cover, /<div class="studio-orbit-rail" data-orbit-rail>/, locale);
    assert.equal((cover.match(/data-orbit-go="/g) ?? []).length, 9, locale);
    assert.doesNotMatch(cover.slice(cover.indexOf('data-studio-orbit'), cover.indexOf('<a class="studio-cover-case"')), /<(a|button|input)\b/, locale);
    assert.match(home, /<script defer src="[^"]*\/home-orbit\.js\?v=[0-9a-f]{10}"><\/script>/, locale);
    const art = cover.match(/<div\b[^>]*class="studio-cover-art"[^>]*>/)?.[0];
    assert(art, locale);
    for (const [attribute, name] of [['renderer', 'ribbon-renderer.js'], ['scene', 'copper-scene.bin']]) {
      const source = art.match(new RegExp(`data-${attribute}="([^"]+)"`))?.[1];
      assert(source, locale);
      const url = new URL(source, base);
      assert.equal(url.origin, new URL(base).origin);
      assert.equal(url.pathname, '/assets/ribbon/' + name);
      const bytes = await readFile(join(output, lang, url.pathname));
      assert.equal(url.searchParams.get('v'), createHash('sha256').update(bytes).digest('hex').slice(0, 10), source);
    }
    for (const layout of ['wide', 'compact']) {
      const overview = art.match(new RegExp(`data-overview-${layout}="([^"]+)"`))?.[1];
      const frames = art.match(new RegExp(`data-frames-${layout}="([^"]+)"`))?.[1].trim().split(/\s+/);
      assert(overview && frames, `${locale} ${layout} frame sources`);
      assert.equal(frames.length, 15, `${locale} ${layout} detail sheets`);
      const suffixes = [`overview-${layout}.webp`, ...frames.map((_, index) => `${layout}-${String(index).padStart(2, '0')}.webp`)];
      await Promise.all([overview, ...frames].map(async (source, index) => {
        const url = new URL(source, base);
        assert.equal(url.origin, new URL(base).origin, source);
        assert(url.pathname.endsWith('/assets/ribbon/' + suffixes[index]), source);
        const webp = await readFile(join(output, lang, url.pathname));
        assert.equal(webp.subarray(0, 4).toString(), 'RIFF', source);
        assert.equal(webp.subarray(8, 12).toString(), 'WEBP', source);
        assert.equal(url.searchParams.get('v'), createHash('sha256').update(webp).digest('hex').slice(0, 10), source);
      }));
    }
    const cases = home.slice(work, offers);
    for (const id of ['orient-logic', 'kitchens', 'modular-houses', '3d-dom']) {
      const anchor = id === 'orient-logic' ? id : 'work-case-' + id;
      assert(cases.includes('href="#' + anchor + '"') && cases.includes('id="' + anchor + '"'), locale + ' ' + id);
      const card = cases.split(`<a class="home-case-reel-card" href="${base}/work/${id}/"`)[1]?.split('</a>')[0];
      assert(card?.includes('<picture') && card.includes('id="work-link-' + id + '"'), locale + ' ' + id);
    }
    assert(cases.includes('href="#studio-offers"'), locale);
    const alias = await html(lang, join(prefix, 'work', 'index.html'));
    assert(alias.includes('content="0;url=' + base + '/projects/"'), locale);
    assert(alias.includes('href="' + base + '/projects/"'), locale);
  }
});

test('process steps can be read before enhancement and the contact form opens a native Telegram draft', async () => {
  for (const [locale, base] of siteLanguages) {
    const home = await html(locale === 'ru' ? 'ru' : 'en', join(new URL(base).pathname, 'index.html'));
    for (let step = 1; step <= 5; step++) {
      assert(home.includes(`id="process-step-${step}" aria-controls="process-panel-${step}"`), locale);
      const panel = home.match(new RegExp(`<div[^>]*id="process-panel-${step}"[^>]+>`))?.[0];
      assert(panel?.includes(`aria-labelledby="process-step-${step}"`) && !panel.includes(' hidden'), locale);
    }
    const form = home.match(/<form[^>]*data-brief-form[^>]*>[\s\S]*?<\/form>/)?.[0];
    assert.match(form, /action="https:\/\/t\.me\/[^"?]+" method="get" target="_blank" rel="noopener"/, locale);
    assert.match(form, /<textarea name="text" required/, locale);
  }
});

test('portfolio destinations opt into motion before external styles load', async () => {
  for (const [locale, base] of siteLanguages) {
    const lang = locale === 'ru' ? 'ru' : 'en';
    const root = new URL(base).pathname;
    for (const path of ['index.html', 'projects/index.html', 'work/kitchens/index.html', 'aurawatch/index.html', 'start/index.html']) {
      const page = await html(lang, join(root, path));
      const beforeStylesheet = page.slice(0, page.indexOf('<link rel="stylesheet"'));
      const earlyOptIn = beforeStylesheet.includes('<style>@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }</style>');
      assert.equal(earlyOptIn, path !== 'start/index.html', locale + ' ' + path);
    }
  }
});

test('the four product paths reach matching modules and the orderable options retain their checkout selections', async () => {
  for (const [locale, base] of siteLanguages) {
    const lang = locale === 'ru' ? 'ru' : 'en';
    const prefix = new URL(base).pathname;
    const home = await html(lang, join(prefix, 'index.html'));
    const catalogue = await html(lang, join(prefix, 'solutions', 'index.html'));
    for (const id of ['appointments', 'mini-shop', 'assistant', 'crm']) {
      assert(home.includes('href="' + base + '/solutions/#ready-' + id + '"'), locale + ' ' + id);
      assert.equal(catalogue.split('id="ready-' + id + '"').length, 2, locale + ' ' + id);
    }
    const links = [...catalogue.matchAll(/href="([^"]+\/start\/\?[^"]+)"/g)].map(([, href]) => new URL(href.replaceAll('&amp;', '&')));
    assert(links.some(url => url.hash === '#order' && url.searchParams.get('plan') === 'start' && url.searchParams.get('addons') === 'booking'), locale);
    assert(links.some(url => url.hash === '#order' && url.searchParams.get('plan') === 'business'), locale);
    const menu = home.match(/<dialog id="commands"[\s\S]+?<\/dialog>/)?.[0];
    for (const route of ['/growth-map/', '/solutions/']) assert(menu?.includes('href="' + base + route + '"'), locale);
  }
});

test('all studio offers keep the displayed prices and take visitors to the matching order or brief', async () => {
  const rates = [['start', 12990], ['landing', 20000], ['turnkey', 50000], ['enterprise', 75000]];
  for (const [locale, base] of siteLanguages) {
    const lang = locale === 'ru' ? 'ru' : 'en';
    const prefix = new URL(base).pathname;
    for (const route of ['', 'services/', 'start/']) {
      const page = await html(lang, join(prefix, route, 'index.html'));
      const cards = [...page.matchAll(/<article data-studio-offer="([^"]+)">([\s\S]*?)<\/article>/g)];
      assert(page.includes(`class="studio-offers-brief link" href="mailto:${contacts.email}"`), base + '/' + route);
      const shown = route === 'start/' ? rates.slice(1) : rates;
      assert.deepEqual(cards.map(match => match[1]), shown.map(([id]) => id), base + '/' + route);
      for (const [index, [, id, card]] of cards.entries()) {
        assert(card.includes(`data-region-price="${shown[index][1]}"`), locale + ' ' + id);
        const href = new URL(card.match(/<a class="btn" href="([^"]+)"/)[1].replaceAll('&amp;', '&'));
        if (id === 'start') assert.equal(href.href, base + '/start/?plan=start#order');
        else {
          assert.equal(href.host, 't.me');
          assert(href.searchParams.get('text')?.trim(), locale + ' ' + id);
        }
      }
    }
  }
});

test('the projects gallery localizes project types next to status labels', async () => {
  const projectTypes = ['AI assistant for Apple Watch and iPhone', 'Modular housing', 'Construction technology'];
  for (const locale of ['es', 'de', 'fr']) {
    const page = await html('en', join(locale, 'projects', 'index.html'));
    const dictionary = JSON.parse(await readFile(new URL(`../content/locales/${locale}.json`, import.meta.url), 'utf8'));
    const cardsWithStatus = [...page.matchAll(/<p class="project-card-type">(.*?)<\/p>/g)].slice(-projectTypes.length);
    assert.equal(cardsWithStatus.length, projectTypes.length, locale);
    for (const [index, type] of projectTypes.entries()) {
      assert(dictionary[type] && dictionary[type] !== type, `${locale}: missing translation for ${type}`);
      assert(cardsWithStatus[index][1].includes(dictionary[type]), `${locale}: ${type}`);
    }
  }
});

test('every portfolio locale ships the five credited device photographs', async () => {
  const devices = [
    ['macbook', 'AzureSaturn'],
    ['airpods-pro', 'Hajoon0102'],
    ['dji-mic', 'Linie29'],
    ['dgx-spark', 'Daniel Lu'],
    ['rtx', 'PantheraLeo1359531'],
  ];
  for (const locale of siteLanguages.keys()) {
    const domain = locale === 'ru' ? 'ru' : 'en';
    const prefix = locale === domain ? '' : locale;
    const page = await html(domain, join(prefix, 'projects/index.html'));
    for (const [device, photographer] of devices) {
      const path = `assets/project-scene-${device}.webp`;
      const file = await readFile(join(output, domain, path));
      const version = createHash('sha256').update(file).digest('hex').slice(0, 10);
      assert(page.includes(`src="/${path}?v=${version}"`), `${locale}: ${device}`);
      assert(page.includes(` · ${photographer}</a>`), `${locale}: ${photographer}`);
    }
  }
});

test('browser icon discovery works from both domain roots and localized pages', async () => {
  for (const domain of domains.keys()) {
    const favicon = await readFile(join(output, domain, 'favicon.ico'));
    assert.equal(favicon.subarray(0, 6).toString('hex'), '000001000300');
    assert.deepEqual([6, 22, 38].map(offset => [favicon[offset], favicon[offset + 1]]),
      [[16, 16], [32, 32], [48, 48]]);
    for (const file of ['favicon.ico', 'apple-touch-icon.png']) {
      assert.deepEqual(await readFile(join(output, domain, file)),
        await readFile(join(output, domain, 'assets', 'brand', file)));
    }
  }
  for (const locale of siteLanguages.keys()) {
    const root = ['en', 'ru'].includes(locale) ? '' : locale;
    const page = await html(locale === 'ru' ? 'ru' : 'en', join(root, 'work', 'orient-logic', 'index.html'));
    assert.match(page, /rel="icon" type="image\/vnd\.microsoft\.icon" sizes="16x16 32x32 48x48" href="\/assets\/brand\/favicon\.ico\?v=[0-9a-f]{10}"/);
    assert.match(page, /rel="icon" type="image\/svg\+xml" sizes="any" href="\/assets\/brand\/favicon\.svg\?/);
    assert.match(page, /rel="apple-touch-icon" sizes="180x180" href="\/assets\/brand\/apple-touch-icon\.png\?/);
  }
});

test('example media follows the selected language on homepages and detail pages', async () => {
  const caseImages = [
    ['orient-logic', 'orient'], ['kitchens', 'kitchens'],
    ['modular-houses', 'modular-houses'], ['3d-dom', '3d-dom'],
  ];
  for (const locale of ['ru', 'en', 'es', 'de', 'fr']) {
    const domain = locale === 'ru' ? 'ru' : 'en';
    const root = ['en', 'ru'].includes(locale) ? '' : locale;
    const suffix = locale === 'ru' ? '' : `localized/${locale}/`;
    const home = await html(domain, join(root, 'index.html'));
    assert(home.includes(`/assets/brand/${suffix}${suffix ? 'og.png' : 'og-ru.png'}`), `${locale}: share image`);
    for (const [route, image] of caseImages) {
      const page = await html(domain, join(root, 'work', route, 'index.html'));
      assert.ok(page.includes('name="case-screen" value="mobile" checked'));
      assert.ok(page.includes('name="case-screen" value="desktop"'));
      const catalogue = await html(domain, join(root, 'projects/index.html'));
      const preview = route === 'kitchens' ? 'kitchens-gallery' : image;
      assert(catalogue.includes(`/assets/work/${suffix}${preview}.webp`), `${locale} preview: ${preview}`);
      for (const file of [image + '.webp', image + '-mobile.webp']) {
        assert(page.includes(`/assets/work/${suffix}${file}`), `${locale} ${route}: ${file}`);
        assert((await readFile(join(output, domain, 'assets', 'work', suffix, file))).length > 0);
        if (suffix) assert(!page.includes(`/assets/work/${file}`), `${locale} exposes original ${file}`);
      }
    }
    const kitchens = await html(domain, join(root, 'work', 'kitchens', 'index.html'));
    assert(kitchens.includes(`/assets/work/${suffix}kitchens-gallery.webp`));
    const aura = await html(domain, join(root, 'aurawatch', 'index.html'));
    for (const file of ['watch-home.png', 'iphone-knowledge.png', 'session-input.png', 'session-hint.png', 'session-summary.png', 'cover.jpg']) {
      assert(aura.includes(`/assets/aurawatch/media/${suffix}${file}`), `${locale}: ${file}`);
      if (suffix) assert(!aura.includes(`/assets/aurawatch/media/${file}`), `${locale} exposes original ${file}`);
    }
  }
});

test('the order form links to examples in the selected language and uses a regional business example', async () => {
  for (const [locale, city] of [['en', 'Leeds'], ['es', 'Sevilla'], ['de', 'Leipzig'], ['fr', 'Lille']]) {
    const root = locale === 'en' ? '' : locale;
    const start = await html('en', join(root, 'start', 'index.html'));
    assert(start.includes(`class="st-options-note"><a class="link" href="${siteLanguages.get(locale)}/#work"`));
    assert.match(start, new RegExp(`name="business"[^>]+placeholder="[^"]*${city}`));
  }
});

test('public portal invoices show language-appropriate sample amounts before JavaScript loads', async () => {
  for (const locale of ['ru', 'en', 'es', 'de', 'fr']) {
    const ru = locale === 'ru';
    const root = ru || locale === 'en' ? '' : locale;
    const page = await html(ru ? 'ru' : 'en', join(root, 'cabinet', 'index.html'));
    const amount = ru ? 35000 : 1400;
    const formatted = new Intl.NumberFormat(locale === 'en' ? 'en-GB' : locale, {
      style: 'currency', currency: ru ? 'RUB' : 'EUR', currencyDisplay: ru ? 'symbol' : 'code', maximumFractionDigits: 0,
    }).format(amount);
    assert(page.includes(`<span data-pt-money="${amount}">${formatted}</span>`), locale);
    assert(page.includes(`data-base="${ru ? 100000 : 4000}"`), locale);
  }
});

test('utility pages stay out of search and both homepages resolve the original Orient Logic link', async () => {
  for (const lang of domains.keys()) {
    const sitemap = await html(lang, 'sitemap.xml');
    for (const [route, file] of [['404.html', '404.html'], ['cabinet/', 'cabinet/index.html']]) {
      const page = await html(lang, file);
      assert(page.includes('name="robots" content="noindex, follow"'), file);
      assert(!sitemap.includes(`/${route}</loc>`), file);
    }
    const home = await html(lang, 'index.html');
    assert.equal([...home.matchAll(/\bid="orient-logic"/g)].length, 1);
    const graph = JSON.parse(home.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])['@graph'];
    const site = graph.find(node => node['@type'] === 'WebSite');
    const organization = graph.find(node => node['@type'] === 'Organization');
    assert.equal(organization['@id'], ru + '/#org');
    assert.equal(site.publisher['@id'], organization['@id']);
    assert.equal(site.inLanguage, lang);
  }
});

test('search metadata describes the same services, cases and prices as the public pages', async () => {
  for (const [locale, base] of siteLanguages) {
    const lang = locale === 'ru' ? 'ru' : 'en';
    const prefix = new URL(base).pathname;
    for (const route of ['website', 'telegram-bot', 'ai-assistant', 'fintech', 'edtech']) {
      const page = await html(lang, join(prefix, route, 'index.html'));
      const nodes = JSON.parse(page.match(/<script type="application\/ld\+json">(.+?)<\/script>/s)[1])['@graph'];
      const service = nodes.find(node => node['@type'] === 'Service');
      assert.equal(service?.url, base + '/' + route + '/');
      assert.equal(service.name, page.match(/<h1>(.*?)<\/h1>/s)[1].replaceAll('&amp;', '&'));
      assert(nodes.some(node => node['@id'] === service.provider['@id']));
      const price = { website: 20000, 'telegram-bot': 20000, 'ai-assistant': 55000 }[route];
      if (price) {
        assert.equal(service.offers.priceSpecification.minPrice, price);
        assert.equal(service.offers.priceSpecification.priceCurrency, 'RUB');
        assert.match(page, /offer-details\.css\?v=[a-f0-9]+/);
      }
    }
    const scenarios = await html(lang, join(prefix, 'scenarios/index.html'));
    for (const route of ['website/', 'telegram-bot/', 'ai-assistant/']) {
      assert(scenarios.split('<main')[1].split('</main>')[0].includes('href="' + base + '/' + route + '"'), route);
    }
    const growth = await html(lang, join(prefix, 'growth-map/index.html'));
    assert.doesNotMatch(growth, /<a\b[^>]*data-gm-pdf-save/);
    const shop = await html(lang, join(prefix, 'shop/index.html'));
    assert(shop.indexOf('<h2') < shop.indexOf('<h3'));
  }
});

test('each host publishes its own service references and only dated content changes in sitemaps', async () => {
  for (const [lang, domain] of domains) {
    const sitemap = await html(lang, 'sitemap.xml');
    assert(sitemap.includes('<loc>' + domain + '/website/</loc><lastmod>2026-12-12</lastmod>'));
    assert(!sitemap.includes('<loc>' + domain + '/licenses/</loc><lastmod>'));
    for (const path of ['llms.txt', 'llms-full.txt']) {
      const body = await html(lang, path);
      for (const route of ['website/', 'telegram-bot/', 'ai-assistant/', 'business/#package-growth', 'start/']) {
        assert(body.includes(domain + '/' + route), path + ' · ' + route);
      }
      assert(!body.includes(lang === 'ru' ? en + '/' : ru + '/'));
      if (lang === 'ru') {
        assert.match(body, /55\s000\s₽/);
        assert.match(body, /120\s000\s₽/);
      } else assert.match(body, /€/);
    }
  }
});

test('profit sharing is an optional enquiry outside the prepaid packages in each locale', async () => {
  for (const [locale, base] of siteLanguages) {
    const lang = locale === 'ru' ? 'ru' : 'en';
    const pageFor = route => html(lang, join(new URL(base).pathname, route, 'index.html'));
    const form = await pageFor('links/');
    assert.equal(form.match(/<option value="partnership">/g)?.length, 1, base);
    assert.ok(form.includes('data-partnership-hint'));
    for (const route of ['', 'services/', 'start/', 'self-employed/', 'business/', 'enterprise/', 'website/', 'telegram-bot/', 'ai-assistant/']) {
      const page = await pageFor(route);
      const blocks = [...page.matchAll(/<aside id="partnership"[^>]*>([\s\S]*?)<\/aside>/g)];
      assert.equal(blocks.length, 1, base + '/' + route);
      const block = blocks[0][1];
      assert.ok(block.includes(base + '/links/?project=partnership#brief'), base + '/' + route);
      assert.doesNotMatch(block, /data-region-price|\d+\s*%|data-studio-offer/);
      if (locale === 'ru') assert.match(block, /за процент от прибыли[\s\S]*без предоплаты/i);
      if (!domains.has(locale)) assert.doesNotMatch(block, /Profit sharing|Discuss a partnership|upfront payment/);
    }
    assert.ok(!(await pageFor('shop/')).includes('id="partnership"'));
  }
});

test('the studio gallery leads with project imagery and links to the original case screens', async () => {
  for (const [locale, base] of siteLanguages) {
    const domain = locale === 'ru' ? 'ru' : 'en';
    const page = path => html(domain, join(new URL(base).pathname, path, 'index.html'));
    const home = await page('');
    const work = home.split('data-home-case-reel')[1].split('id="studio-offers"')[0];
    const projects = await page('projects/');
    for (const file of ['terminal.webp', 'kitchen-oak.png', 'modular-exterior.jpg', 'print.jpg']) {
      assert.ok(work.includes('/assets/work/' + file), locale + ' ' + file);
      assert.ok(projects.includes('/assets/work/' + file), locale + ' ' + file);
    }
    assert.equal(work.match(/data-reel-film/g)?.length, 2);
    assert.ok(!work.includes('kitchens-mobile.webp'));
    if (locale === 'ru') {
      assert.ok(work.includes('Салон «Интерьер»'));
      assert.ok(work.includes('Бот в MAX'));
    }
    const products = home.split('id="products"')[1].split('</section>')[0];
    assert.equal(products.match(/data-studio-product=/g)?.length, 5);
    assert.ok(products.includes('data-product-next'));
    assert.ok(products.includes('data-product-prev'));
    assert.ok(products.includes('aurawatch/'));
    for (const name of ['city', 'axenta', 'cognivue', 'keyway']) {
      const file = 'assets/products/showcase-' + name + '.svg';
      assert.ok(products.includes('/' + file));
      assert.ok((await readFile(join(output, domain, file), 'utf8')).includes('<svg'));
    }
  }
});
