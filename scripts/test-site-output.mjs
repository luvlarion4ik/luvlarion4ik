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

test('both sitemaps and page heads agree on canonical URLs and reciprocal locales', async () => {
  const routes = new Map();
  for (const [lang, domain] of domains) {
    const sitemap = await html(lang, 'sitemap.xml');
    const entries = [...sitemap.matchAll(/<url><loc>([^<]+)<\/loc>(.*?)<\/url>/g)];
    assert(entries.length > 1, 'Expected a populated sitemap');
    const paths = new Set();
    for (const [, location, xml] of entries) {
      const url = new URL(location);
      assert.equal(url.origin, domain);
      assert(!paths.has(url.pathname), `Duplicate sitemap entry: ${location}`);
      paths.add(url.pathname);
      const page = await html(lang, join(url.pathname, 'index.html'));
      assert(page.includes(`<link rel="canonical" href="${location}">`), location);
      assert(!page.includes('name="robots" content="noindex'), location);
      for (const [locale, host] of [...domains, ['x-default', en]]) {
        const href = host + url.pathname;
        assert(page.includes(`rel="alternate" hreflang="${locale}" href="${href}"`), location);
        assert(xml.includes(`rel="alternate" hreflang="${locale}" href="${href}"`), location);
      }
    }
    routes.set(lang, paths);
  }
  assert.deepEqual(routes.get('ru'), routes.get('en'));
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
