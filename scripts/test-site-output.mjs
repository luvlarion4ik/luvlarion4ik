import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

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
    assert.match(home, /class="giant"[^>]*><span>Devlarion<\/span>/, locale);
    for (const [route, demo] of [['modular-houses', 'modular_houses'], ['3d-dom', '3dDom']]) {
      const page = await html('en', join(root, 'work', route, 'index.html'));
      assert(page.includes(`href="https://luvlarion4ik.github.io/${demo}/${locale}/"`), `${locale} ${route}`);
      assert(page.includes(`data-language-link href="${siteLanguages.get(locale)}/work/${route}/" lang="${locale}" hreflang="${locale}" aria-current="page"`));
      assert(!page.includes('/uk/'));
    }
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
