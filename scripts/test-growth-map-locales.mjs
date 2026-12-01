import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';
import { growthMapSeoMeta, renderGrowthMapSeoPage, seoTeaser } from '../content/growth-map-seo.mjs';
import rates from '../docs/assets/exchange-rates.json' with { type: 'json' };

const browser = createContext({ window: {} });
for (const name of ['gm-copy.js', 'gm-catalog.js', 'gm-engine.js']) {
  const script = readFileSync(new URL('../docs/assets/growth-map/' + name, import.meta.url), 'utf8');
  runInContext(script, browser, { filename: name });
}
const gm = browser.window.DevlarionGM;
const { engine, catalog } = gm;
const europe = ['en', 'es', 'de', 'fr'];
const route = 'growth-map/coffee-shop/';

test('international sample briefs match their localized inputs and the engine’s accounting', () => {
  for (const [index, lang] of europe.entries()) {
    const coffee = gm.example(lang, 4);
    assert.ok(coffee, lang);
    assert.ok(coffee.text.includes(['Dublin', 'Valencia', 'Leipzig', 'Lyon'][index]), lang);
    const kitchen = gm.example(lang, 2);
    assert.ok(kitchen.text.includes(['Facebook Marketplace', 'Wallapop', 'Kleinanzeigen', 'du Bon Coin'][index]), lang);

    for (const id of [1, 2, 3, 4]) {
      const { brief, text } = gm.example(lang, id);
      const format = new Intl.NumberFormat(lang, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
      assert.equal(brief.currency, 'EUR');
      assert.ok(text.includes(brief.name) && text.includes(format.format(brief.check)), lang);
      assert.ok(text.includes(new Intl.NumberFormat(lang).format(brief.leads)), lang);
      const rubles = brief.check / rates.rates.EUR.rate;
      const normalized = engine.normalizeBrief({ ...brief, check: rubles }, catalog);
      const variants = engine.buildAll(normalized, catalog);
      const local = engine.compare(normalized, variants, catalog, { lang: 'en', money: amount => format.format(amount * rates.rates.EUR.rate) });
      const sterling = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });
      const alternative = engine.compare(normalized, variants, catalog, { lang: 'en', money: amount => sterling.format(amount * rates.rates.GBP.rate) });
      assert.equal(normalized.check, rubles);
      assert.ok(Number.isFinite(local.economies.now.revenue) && local.economies.now.revenue > 0);
      assert.deepEqual(local.economies, alternative.economies, 'Currency display must not change the calculation');
    }
  }
});

test('SEO and teaser amounts use EUR while linked examples keep the matching RUB figures', () => {
  for (const lang of europe) {
    const markup = renderGrowthMapSeoPage(lang, route, { home: 'https://devlarion.com/' });
    assert.match(growthMapSeoMeta(lang, route).description, /Growth Map example/);
    const match = markup.match(/class="gm-seo-sum" data-region-price="(\d+)">≈ ([^<]+)</);
    assert.ok(match, lang);
    assert.match(match[2], /€/);
    assert.match(markup, /uses fictional business figures/);
    const encoded = markup.match(/#map=u\.([^"]+)"/)[1];
    const record = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    assert.equal(record.lang, 'en');
    assert.equal(record.brief.currency, 'EUR');
    assert.equal(record.brief.niche, 'coffee');
    assert.ok(record.brief.sources.includes('src_offline'));
    const { economies } = engine.compare(record.brief, engine.buildAll(record.brief, catalog), catalog);
    assert.equal(Number(match[1]), Math.round(economies.now.leaking / 100) * 100);
    const [teaser] = seoTeaser(lang, ['coffee-shop']);
    assert.equal(teaser.rubles, Math.round(economies.now.leaking / 1000) * 1000);
    assert.match(teaser.money, /€/);
  }
  assert.match(seoTeaser('ru', ['coffee-shop'])[0].money, /₽/);
  assert.equal(gm.example('ru', 4), null);
  assert.equal(engine.demoBrief.check, 450);
  assert.equal(gm.local({ ru: 'Яндекс Карты и 2ГИС', en: 'Yandex Maps and 2GIS' }, 'ru'), 'Яндекс Карты и 2ГИС');
  assert.match(gm.local({ en: 'Yandex Maps and 2GIS' }, 'en'), /^Google Maps/);
});
