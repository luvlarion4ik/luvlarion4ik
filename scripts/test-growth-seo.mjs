import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { growthMapSeoFaq, growthMapSeoMeta, renderGrowthMapSeoPage, seoRoutes } from '../content/growth-map-seo.mjs';
import { localizePage } from './site-languages.mjs';

const bases = { ru: 'https://devlarion.ru/', en: 'https://devlarion.com/' };
const routes = new Set([...seoRoutes, 'growth-map/', 'privacy/']);
const example = html => JSON.parse(Buffer.from(html.match(/#map=u\.([^"]+)"/)[1], 'base64url').toString('utf8'));

test('each niche keeps its own editable example, including the assumptions used for both amounts', () => {
  const values = new Set();
  for (const route of seoRoutes) {
    const html = renderGrowthMapSeoPage('ru', route, { home: bases.ru });
    const { id, brief } = example(html);
    assert.equal(id, 'gm_seo_' + route.split('/')[1]);
    assert.ok(brief.niche && brief.leads && brief.dropPct && brief.closePct && brief.marginPct, route);
    const lost = brief.leads * brief.dropPct / 100;
    const revenue = Math.round(lost * brief.closePct / 100 * brief.check);
    const contribution = Math.round(revenue * brief.marginPct / 100);
    assert.ok(html.includes('data-region-price="' + revenue + '"'), route);
    assert.ok(html.includes('data-region-price="' + contribution + '"'), route);
    values.add(contribution);
    assert.doesNotMatch(html, /окупается|теряет в месяц|теряют в месяц/i);
    assert.ok(html.includes('<h1>' + growthMapSeoMeta('ru', route).title + '</h1>'));
    const faq = growthMapSeoFaq('ru', route);
    assert.ok(faq.some(([, answer]) => answer.includes('CLODEX')));
    for (const [q, a] of faq) assert.ok(html.includes('<summary>' + q + '</summary><p>' + a + '</p>'));
  }
  assert.equal(values.size, seoRoutes.length);
});

test('queue exits and unfilled bookings are separate, reproducible scenarios', () => {
  const coffee = renderGrowthMapSeoPage('ru', 'growth-map/coffee-shop/', { home: bases.ru });
  const restaurant = renderGrowthMapSeoPage('ru', 'growth-map/restaurant/', { home: bases.ru });
  assert.match(coffee, /очереди/);
  assert.match(coffee, /data-region-price="6000"/);
  assert.match(restaurant, /12.*8.*стол/);
  assert.match(restaurant, /data-region-price="12000"/);
});

test('all niche translations cover the visible page, title, description and calculator links', () => {
  for (const lang of ['es', 'fr', 'de']) {
    const words = JSON.parse(readFileSync(new URL('../content/locales/' + lang + '.json', import.meta.url), 'utf8'));
    for (const route of seoRoutes) {
      const { title, description } = growthMapSeoMeta('en', route);
      const html = renderGrowthMapSeoPage('en', route, { home: bases.en });
      const collect = new Set();
      const page = localizePage('<title>' + title + ' — Devlarion</title><p>' + description + '</p>' + html,
        { bases, routes, route, lang, words, collect });
      assert.deepEqual([...collect].filter(key => !words[key]), [], lang + ' ' + route);
      assert.ok(page.includes(bases.en + lang + '/growth-map/#map=u.'));
      assert.ok(page.includes(bases.en + lang + '/privacy/'));
      assert.equal(example(page).brief.niche, example(html).brief.niche);
    }
  }
});
