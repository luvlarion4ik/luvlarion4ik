import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { renderOfferPage } from '../content/solutions.mjs';
import { renderQuiz, packageStartingPrice } from '../content/pricing.mjs';
import { localizePage } from './site-languages.mjs';

const bases = { ru: 'https://devlarion.ru/', en: 'https://devlarion.com/' };
const offers = ['website/', 'telegram-bot/', 'ai-assistant/'];
const routes = new Set(['', ...offers, 'business/', 'start/', 'services/', 'work/kitchens/', 'work/orient-logic/']);

test('the three offers lead to the relevant estimate, case or package in each language', async () => {
  for (const lang of ['ru', 'en', 'es', 'fr', 'de']) {
    const source = lang === 'ru' ? 'ru' : 'en';
    const home = bases[lang] ?? bases.en + lang + '/';
    const words = bases[lang] ? {} : JSON.parse(await readFile(new URL('../content/locales/' + lang + '.json', import.meta.url), 'utf8'));
    const [website, bot, ai] = offers.map(route => {
      const html = renderOfferPage(source, route, bases[source]);
      return bases[lang] ? html : localizePage(html, { bases, route, routes, lang, words });
    });
    for (const [page, service, price] of [[website, 'landing', 20000], [bot, 'automation', 20000], [ai, 'assistant', 55000]]) {
      assert.equal(page.match(/data-region-price="(\d+)"/)?.[1], String(price), lang + ' ' + service);
      assert.ok(page.includes(home + '?service=' + service + '&amp;tier=small#quiz'), lang + ' ' + service);
      assert.equal(page.match(/<h1>/g)?.length, 1);
    }
    assert.ok(website.includes(home + 'start/'));
    assert.ok(website.includes('data-region-price="12990"'));
    assert.ok(website.includes('service=design&amp;tier=medium#quiz'));
    assert.ok(website.includes('301'));
    assert.ok(bot.includes(home + 'work/kitchens/'));
    assert.ok(!bot.includes('github.io'));
    assert.ok(!ai.includes('options=crm'));
    assert.ok(ai.includes(home + 'business/#package-growth'));
    assert.ok(ai.includes('data-region-price="120000"'));
  }
});

test('overriding the assistant price affects its page and estimator, not Growth', () => {
  const pricing = { assistant: { small: 65000 } };
  const page = renderOfferPage('ru', 'ai-assistant/', bases.ru, pricing);
  assert.ok(page.includes('data-region-price="65000"'));
  assert.ok(page.includes('data-region-price="120000"'));
  assert.equal(packageStartingPrice('growth', pricing), 120000);
  const quiz = renderQuiz('ru', 'https://t.me/example', pricing);
  assert.match(quiz, /value="assistant"[^>]*data-price-small="65000"[^>]*data-scope-small="[^"]*CRM/);
});

test('offer goals use an explicit, stable list without content or customer identifiers', () => {
  const expected = {
    'website/': ['offer_website_quote', 'offer_website_redesign', 'offer_website_case', 'offer_website_start', 'offer_website_custom', 'offer_website_migration'],
    'telegram-bot/': ['offer_bot_quote', 'offer_bot_case', 'offer_bot_booking', 'offer_bot_showroom'],
    'ai-assistant/': ['offer_assistant_quote', 'offer_assistant_standalone', 'offer_assistant_growth'],
  };
  for (const [route, actions] of Object.entries(expected)) {
    const html = renderOfferPage('ru', route, 'https://devlarion.ru/?client=example%40invalid.test');
    assert.deepEqual([...html.matchAll(/data-goal="([^"]*)"/g)].map(match => match[1]), [...actions, 'partnership_brief']);
    assert.ok(html.includes('href="https://devlarion.ru/links/?project=partnership#brief"'));
  }
});
