import assert from 'node:assert/strict';
import test from 'node:test';
import { formatStartingPrice, regionControl, site } from '../content/site.mjs';
import { renderStartPage } from '../content/start.mjs';
import { packageBasePrice } from '../content/package-offer.mjs';
import snapshot from '../docs/assets/exchange-rates.json' with { type: 'json' };

const optionCodes = markup => [...markup.matchAll(/name="region" value="([A-Z]+)"/g)]
  .map(([, code]) => code);
const embeddedRates = markup => JSON.parse(markup.match(/data-initial-rates="([^"]+)"/)[1].replaceAll('&quot;', '"'));

test('English page prices and the currency control start at the same dated EUR rate', () => {
  const markup = regionControl('en', '/assets/');
  const rates = embeddedRates(markup);
  assert.match(markup, /data-default-currency="EUR"/);
  assert.match(markup, /value="EUR" checked/);
  assert.deepEqual(optionCodes(markup), ['EUR', 'GBP', 'CHF', 'USD']);
  for (const code of optionCodes(markup)) {
    assert.deepEqual(rates[code], { ...snapshot.rates[code], source: 'Frankfurter' });
  }

  const amount = new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'EUR', maximumFractionDigits: 0,
  }).format(packageBasePrice * rates.EUR.rate);
  const expected = '≈ ' + amount;
  assert.equal(formatStartingPrice(packageBasePrice, 'en'), expected);

  const start = renderStartPage('en', {
    home: 'https://devlarion.com/',
    tg: 'https://t.me/LuvLarion4ik',
    studio: 'https://studio.devlarion.ru/',
  });
  const price = `<span data-region-price="${packageBasePrice}">${expected}</span>`;
  assert(start.match(/<h1>(.*)<\/h1>/)[1].includes(price));
  assert(start.includes(`<b data-start-once>${price}</b>`));
});

test('Russian page prices and existing quick currency fallbacks are preserved', () => {
  const markup = regionControl('ru', '/assets/');
  const rates = embeddedRates(markup);
  assert.match(markup, /data-default-currency="RUB"/);
  assert.match(markup, /value="RUB" checked/);
  assert.deepEqual(optionCodes(markup), ['RUB', 'USD', 'EUR', 'BYN', 'KZT']);
  assert.deepEqual(rates.BYN, {
    rate: 1 / site.exchange.BYN, date: site.exchange.date, source: 'Банк России',
  });
  assert.equal(rates.KZT.rate, 100 / site.exchange.KZT);
  assert.equal(formatStartingPrice(packageBasePrice, 'ru'), new Intl.NumberFormat('ru-RU', {
    style: 'currency', currency: 'RUB', maximumFractionDigits: 0,
  }).format(packageBasePrice));
});

test('European language variants format the same EUR estimate with their own conventions', () => {
  const amount = 450000 * snapshot.rates.EUR.rate;
  const locales = { es: 'es-ES', de: 'de-DE', fr: 'fr-FR' };
  for (const [lang, locale] of Object.entries(locales)) {
    const expected = new Intl.NumberFormat(locale, {
      style: 'currency', currency: 'EUR', maximumFractionDigits: 0,
    }).format(amount);
    assert.equal(formatStartingPrice(450000, lang), '≈ ' + expected);
    assert.match(regionControl(lang, '/assets/'), /data-default-currency="EUR"/);
  }
});
