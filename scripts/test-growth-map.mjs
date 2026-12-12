import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { estimator } from '../content/pricing.mjs';

const context = createContext({ window: {} });
const files = new URL('../docs/assets/growth-map/', import.meta.url);
for (const filename of ['gm-copy.js', 'gm-catalog.js', 'gm-engine.js']) {
  runInContext(readFileSync(new URL(filename, files), 'utf8'), context, { filename });
}
const { engine, catalog, copy } = context.window.DevlarionGM;
const readBrief = name => JSON.parse(readFileSync(new URL(`fixtures/growth-map/${name}.json`, import.meta.url), 'utf8'));
const normalizeRealm = value => JSON.parse(JSON.stringify(value));
const metrics = {
  base: { count: [8, 13], floor: .12, cap: .45 },
  boost: { count: [14, 21], floor: .30, cap: 1.2 },
  auto: { count: [20, 30], floor: .60, cap: 2.4 },
};
const blocks = variant => new Set(variant.nodes.map(node => node.block));
const compare = (brief, variants, lang = 'ru') => engine.compare(brief, variants, catalog, { pricing: estimator, lang });
const documentFor = (brief, variants) => ({
  format: 'devlarion.growthmap', version: 1, id: 'gm_test',
  createdAt: '2026-11-22T18:00:00.000Z', updatedAt: '2026-11-22T18:05:00.000Z',
  lang: 'ru', source: 'manual', brief, active: 'boost', variants,
});

test('catalogue IDs, links, pricing services and bilingual copy resolve', () => {
  const ids = new Set(catalog.blocks.map(block => block.id));
  assert.equal(ids.size, catalog.blocks.length);
  for (const block of catalog.blocks) {
    for (const field of ['stage', 'icon', 'title', 'benefit', 'fx', 'tier']) assert.ok(Object.hasOwn(block, field), block.id + '.' + field);
    for (const lang of ['ru', 'en']) {
      assert.ok(block.title[lang], block.id + ' title ' + lang);
      assert.ok(block.benefit[lang], block.id + ' benefit ' + lang);
    }
    assert.ok(block.service === null || Object.hasOwn(estimator, block.service), block.id + ' service');
    for (const target of [...(block.next ?? []), ...(block.replaces ?? [])]) {
      assert.ok(ids.has(target), block.id + ' points to ' + target);
    }
  }
  assert.deepEqual(Object.keys(copy.ru).sort(), Object.keys(copy.en).sort());
});

for (const name of ['barber', 'kitchens', 'course', 'coffee', 'logistics']) {
  const brief = readBrief(name);
  const variants = engine.buildAll(brief, catalog);
  const { economies } = compare(brief, variants);
  test(name + ' has valid and deterministic graphs in the intended size ranges', () => {
    assert.equal(JSON.stringify(variants), JSON.stringify(engine.buildAll(brief, catalog)));
    for (const [key, variant] of Object.entries(variants)) {
      assert.equal(variant.key, key);
      if (metrics[key]) {
        const [low, high] = metrics[key].count;
        assert.ok(variant.nodes.length >= low && variant.nodes.length <= high, `${key}: ${variant.nodes.length}`);
      }
      const nodes = new Set(variant.nodes.map(node => node.id));
      assert.equal(nodes.size, variant.nodes.length);
      for (const node of variant.nodes) {
        assert.ok(Object.hasOwn(catalog.byId, node.block), node.block);
        assert.ok(Number.isFinite(node.x) && Number.isFinite(node.y));
      }
      assert.ok(variant.edges.length < 120);
      for (const edge of variant.edges) {
        assert.ok(nodes.has(edge.from), edge.from);
        assert.ok(nodes.has(edge.to), edge.to);
      }
    }
    for (const [from, to] of [['base', 'boost'], ['boost', 'auto']]) {
      const previous = blocks(variants[from]);
      const next = blocks(variants[to]);
      const replaced = new Set([...next].flatMap(id => catalog.byId[id].replaces ?? []));
      for (const id of previous) assert.ok(next.has(id) || replaced.has(id), `${id} lost in ${from} → ${to}`);
    }
  });

  test(name + ' has rising revenue and prices, bounded growth and usable payback', () => {
    for (const [from, to] of [['now', 'base'], ['base', 'boost'], ['boost', 'auto']]) {
      const previous = economies[from];
      const next = economies[to];
      const { floor, cap } = metrics[to];
      assert.ok(next.revenue > previous.revenue, `${from} → ${to}: ${previous.revenue} → ${next.revenue}`);
      assert.ok(next.growth >= floor && next.growth <= cap);
      assert.ok(previous.price.max <= next.price.max, `${from} → ${to}: ${previous.price.max} → ${next.price.max}`);
      assert.ok(next.price.min <= next.price.max);
      assert.ok(next.payback === null || (next.payback >= 1 && next.payback <= 24 && Number.isInteger(next.payback * 2)));
      if (next.price.tier === 'small') {
        const services = [...blocks(variants[to])].map(id => catalog.byId[id].service);
        if (services.includes('mobile') || services.includes('agents')) assert.equal(next.price.quote, true);
      }
    }
  });

  test(name + ' migrates unchanged and generates complete bilingual comparison text', () => {
    const doc = normalizeRealm(documentFor(brief, variants));
    assert.deepEqual(normalizeRealm(engine.migrate(doc, catalog)), doc);
    assert.throws(() => engine.migrate({ ...doc, version: 99 }, catalog), { message: 'newer' });
    for (const lang of ['ru', 'en']) {
      const { differences } = compare(brief, variants, lang);
      assert.equal(differences.length, 3);
      for (const row of differences) {
        assert.ok(row.title && row.text);
        assert.doesNotMatch(row.title + row.text, /[{}]|undefined|NaN/);
      }
    }
  });
}

test('forecast includes the niche-specific blocks in the requested variants', () => {
  const kitchens = engine.buildAll(readBrief('kitchens'), catalog);
  assert.ok(blocks(kitchens.boost).has('cap_quiz'));
  assert.ok(blocks(kitchens.boost).has('proc_kp'));
  const barber = engine.buildAll(readBrief('barber'), catalog);
  assert.ok(blocks(barber.base).has('cap_booking'));
  assert.ok(blocks(barber.base).has('del_remind'));
  const course = engine.buildAll(readBrief('course'), catalog);
  assert.ok(blocks(course.base).has('del_access'));
  assert.ok(!blocks(course.base).has('ent_app'));
  assert.ok(blocks(course.boost).has('ent_app'));
  const logistics = engine.buildAll(readBrief('logistics'), catalog);
  for (const variant of Object.values(logistics)) assert.ok(blocks(variant).has('src_site'));
  assert.deepEqual(normalizeRealm(engine.buildDemo(catalog)), normalizeRealm(engine.buildAll(readBrief('coffee'), catalog)));
});

test('local parser recognises the three example briefs', () => {
  const barber = engine.parseText('Барбершоп в Казани, 3 мастера. Клиенты из Яндекс Карт и Instagram, записываем через WhatsApp. Средний чек 1800, в месяц около 400 стрижек, оборот около 700 тысяч', catalog, 'ru');
  assert.equal(barber.brief.category, 'beauty');
  assert.equal(barber.brief.niche, 'barber');
  assert.equal(barber.brief.check, 1800);
  assert.equal(barber.brief.leads, 400);
  assert.equal(barber.brief.size, 'team');
  assert.equal(barber.brief.revenueBand, 1);
  assert.ok(barber.brief.models.includes('booking'));
  assert.ok(barber.brief.sources.includes('src_maps'));
  assert.ok(barber.brief.sources.includes('src_insta'));
  assert.deepEqual(normalizeRealm(barber.brief.intake), ['dm']);
  assert.ok(barber.detected.includes('check'));

  const kitchens = engine.parseText('Делаю кухни на заказ. Заявки с Авито и от знакомых, считаю всё вручную в Excel. Чек от 250 тысяч, 10–15 заказов в месяц', catalog, 'ru');
  assert.equal(kitchens.brief.category, 'repair');
  assert.equal(kitchens.brief.niche, 'furniture');
  assert.equal(kitchens.brief.check, 250000);
  assert.equal(kitchens.brief.leads, 12.5);
  assert.equal(engine.normalizeBrief(kitchens.brief, catalog).leads, 13);
  assert.ok(kitchens.brief.sources.includes('src_avito'));
  assert.ok(kitchens.brief.sources.includes('src_word'));
  assert.ok(kitchens.brief.intake.includes('table'));

  const course = engine.parseText('Онлайн-курс по иллюстрации. Продаю через Telegram-канал на 12 тысяч подписчиков, оплату принимаю переводом на карту', catalog, 'ru');
  assert.ok(['education/online_school', 'digital/info'].includes(course.brief.category + '/' + course.brief.niche));
  assert.ok(course.brief.models.includes('digital'));
  assert.ok(course.brief.sources.includes('src_tg'));
  assert.ok(course.brief.payment.includes('card'));
  assert.equal(course.brief.leads, undefined);

  const english = engine.parseText('North Street barbershop, 3 barbers. Appointments from Google Maps. Average order 1,800. Around 400 haircuts per month.', catalog, 'en');
  assert.equal(english.brief.category, 'beauty');
  assert.equal(english.brief.check, 1800);
  assert.equal(english.brief.leads, 400);
  assert.equal(english.brief.size, 'team');
});

test('English examples preserve the entered currency and detect numeric volume', () => {
  const barber = engine.parseText(copy.en['auto.example1.text'], catalog, 'en');
  assert.equal(barber.brief.check, 28);
  assert.equal(barber.brief.leads, 400);
  assert.equal(barber.brief.currency, 'GBP');
  assert.ok(barber.detected.includes('currency'));
  const kitchens = engine.parseText(copy.en['auto.example2.text'], catalog, 'en');
  assert.equal(kitchens.brief.check, 9000);
  assert.equal(kitchens.brief.leads, 12.5);
  assert.equal(kitchens.brief.currency, 'GBP');
  assert.equal(engine.normalizeBrief(kitchens.brief, catalog).leads, 13);
  const course = engine.parseText(copy.en['auto.example3.text'], catalog, 'en');
  assert.equal(course.brief.leads, undefined);
});

test('migration removes unknown blocks and attached edges', () => {
  const brief = readBrief('barber');
  const variant = normalizeRealm(engine.buildAll(brief, catalog));
  const removed = variant.boost.nodes.find(node => variant.boost.edges.some(edge => edge.from === node.id));
  removed.block = 'missing_from_catalogue';
  const imported = engine.migrate(documentFor(brief, variant), catalog).variants.boost;
  assert.ok(!imported.nodes.some(node => node.id === removed.id));
  assert.ok(!imported.edges.some(edge => edge.from === removed.id || edge.to === removed.id));
});

test('an orphan block contributes half the effect and repeat nodes contribute thirty per cent', () => {
  const brief = readBrief('barber');
  const variant = engine.buildAll(brief, catalog).boost;
  const target = variant.nodes.find(node => node.block === 'proc_notify') ??
    variant.nodes.find(node => node.block === 'cap_booking');
  const regular = engine.economy(brief, variant, catalog, { pricing: estimator });
  const disconnected = {
    ...variant, edges: variant.edges.filter(edge => edge.from !== target.id && edge.to !== target.id),
  };
  const orphan = engine.economy(brief, disconnected, catalog, { pricing: estimator });
  const hours = catalog.byId[target.block].fx.hours;
  assert.ok(regular.hours - orphan.hours >= hours * .5);
  const duplicate = engine.economy(brief, {
    ...variant, nodes: [...variant.nodes, { ...target, id: 'copy' }],
    edges: [...variant.edges, { id: 'extra', from: 'copy', to: variant.nodes[0].id, kind: 'flow' }],
  }, catalog, { pricing: estimator });
  assert.ok(Math.abs(duplicate.hours - regular.hours - hours * .3) < .00001);
});

test('"losing now" means one number everywhere: the monthly leak of the current setup', () => {
  for (const lang of ['ru', 'en']) {
    for (const key of ['verdict.label', 'verdict.unit', 'verdict.text', 'verdict.leads', 'verdict.where', 'verdict.paths', 'verdict.payback', 'verdict.noPayback', 'verdict.price', 'verdict.example']) {
      assert.ok(copy[lang][key], `${lang}: ${key} is missing`);
    }
  }
  const panel = readFileSync(new URL('gm-panel.js', files), 'utf8');
  assert.doesNotMatch(panel, /losingNow/, 'the economy panel must not label the gap to Autopilot as a loss');
  const app = readFileSync(new URL('gm-app.js', files), 'utf8');
  assert.match(app, /now\.leaking/, 'the verdict shows the leak of the current setup');
});

test('measured zero leads stays zero and produces finite economics', () => {
  const brief = { ...readBrief('barber'), leads: 0 };
  assert.equal(engine.normalizeBrief(brief, catalog).leads, 0);
  const { economies } = compare(brief, engine.buildAll(brief, catalog));
  assert.equal(economies.now.leads, 0);
  assert.equal(economies.now.revenue, 0);
  for (const option of Object.values(economies)) assert.ok(Number.isFinite(option.revenue));
});

test('links keep figures and topology while removing writable business and node text', () => {
  const brief = {
    ...readBrief('coffee'), name: 'Private fixture name', items: ['Private fixture offering'],
    sourcesOther: 'Private fixture source',
    locations: [{ id: 'private-branch', name: 'Private fixture branch', visits: 100, sales: 10, averageCheck: 1200,
      campaigns: [{ id: 'private-campaign', name: 'Private fixture campaign', channel: 'search', leads: 5 }] }],
  };
  const variants = engine.buildAll(brief, catalog);
  variants.boost.nodes[0].note = 'Private fixture note';
  const doc = { ...documentFor(brief, variants), ai: { headline: 'Private fixture headline' } };
  const share = engine.publicRecord(doc, catalog);
  assert.doesNotMatch(JSON.stringify(share), /Private fixture|private-branch|private-campaign/);
  assert.equal(share.brief.locations[0].sales, 10);
  assert.equal(share.variants.boost.edges.length, variants.boost.edges.length);
  assert.equal(compare(share.brief, share.variants).economies.now.revenue, compare(brief, variants).economies.now.revenue);
  assert.doesNotThrow(() => engine.migrate(share, catalog));
  assert.equal(doc.variants.boost.nodes[0].note, 'Private fixture note');
});

test('custom loss inputs survive normalization and sharing, including zero and boundary percentages', () => {
  const brief = { ...readBrief('coffee'), leads: 100, check: 500, dropPct: 20, closePct: 50, marginPct: 25 };
  const doc = documentFor(brief, engine.buildAll(brief, catalog));
  const shared = engine.publicRecord(doc, catalog);
  const restored = engine.migrate(shared, catalog);
  const current = compare(restored.brief, restored.variants).economies.now;
  assert.equal(current.lostLeads, 20);
  assert.equal(current.leaking, 1250);
  for (const field of ['dropPct', 'closePct', 'marginPct']) {
    const zero = { ...brief, [field]: 0 };
    assert.equal(compare(zero, doc.variants).economies.now.leaking, 0, field);
    assert.equal(engine.normalizeBrief({ ...brief, [field]: 101 }, catalog)[field], null);
    assert.equal(engine.normalizeBrief({ ...brief, [field]: -1 }, catalog)[field], null);
    assert.equal(engine.normalizeBrief({ ...brief, [field]: '50' }, catalog)[field], null);
  }
  const extreme = { ...brief, dropPct: 100, closePct: 100 };
  for (const row of Object.values(compare(extreme, doc.variants).economies)) {
    assert.ok(Number.isFinite(row.revenue) && Number.isFinite(row.profit));
    assert.equal(row.leaking, 12500);
  }
});

test('recorded visits, paid visits and ticket size take precedence over manual estimates', () => {
  const brief = { ...readBrief('coffee'), leads: 200, check: 500, dropPct: 90, closePct: 20, marginPct: 25,
    locations: [{ id: 'one', visits: 100, sales: 75, averageCheck: 400 }] };
  const variants = engine.buildAll(brief, catalog);
  const { now } = compare(brief, variants).economies;
  assert.equal(now.revenue, 30000);
  assert.equal(now.leads, 100);
  assert.equal(now.lostLeads, 25);
  assert.equal(now.conv, .75);
  assert.equal(now.leaking, 1875);
  assert.ok(variants.now.edges.some(edge => edge.leak === .25));
});

test('an unchanged flow has no automatic minimum growth, regardless of scenario name', () => {
  const brief = readBrief('barber');
  for (const key of ['base', 'boost', 'auto']) {
    const row = engine.economy(brief, { key, nodes: [], edges: [] }, catalog, { pricing: estimator });
    assert.equal(row.growth, 0);
    assert.equal(row.payback, null);
  }
});

test('Russian sample descriptions include a monthly volume, average order and source', () => {
  for (let n = 1; n <= 4; n++) {
    const { brief } = engine.parseText(copy.ru['auto.example' + n + '.text'], catalog, 'ru');
    assert.ok(brief.check > 0 && brief.leads > 0 && brief.sources.length);
    if (n === 1) assert.equal(engine.profileFor(brief), 'appointments');
    if (n === 4) assert.equal(engine.profileFor(brief), 'food');
  }
});

test('plain-language loss inputs drive the same estimate as the manual fields', () => {
  const { brief, detected } = engine.parseText(
    'В месяц 100 заявок через Telegram. Средний чек: 25 000 ₽, теряем 20% заявок, конверсия 30%, маржа 40%.',
    catalog, 'ru',
  );
  assert.equal(brief.check, 25000);
  assert.equal(brief.leads, 100);
  assert.ok(brief.sources.includes('src_tg'));
  for (const [field, value] of Object.entries({ dropPct: 20, closePct: 30, marginPct: 40 })) {
    assert.equal(brief[field], value);
    assert.ok(detected.includes(field));
  }
  assert.equal(compare(brief, engine.buildAll(brief, catalog)).economies.now.leaking, 60000);
  const english = engine.parseText(
    '100 leads a month. Average order: $80. Drop-off 0%, close rate 50%, margin 12.5%.',
    catalog, 'en',
  ).brief;
  assert.equal(english.currency, 'USD');
  assert.equal(english.check, 80);
  assert.equal(english.dropPct, 0);
  assert.equal(english.closePct, 50);
  assert.equal(english.marginPct, 12.5);
});

test('local parser keeps volumes, percentages and monetary amounts separate', () => {
  const parse = text => engine.parseText(text, catalog, 'ru').brief;
  const daily = parse('От 20 заявок в день, средний чек 6 тысяч. 15% заявок без ответа, покупают 40%, маржа 23,5%.');
  assert.equal(daily.check, 6000);
  assert.equal(daily.leads, 520);
  assert.equal(daily.dropPct, 15);
  assert.equal(daily.closePct, 40);
  assert.equal(daily.marginPct, 23.5);
  assert.equal(parse('В день около 20 обращений').leads, 520);
  assert.equal(parse('Заявок в месяц: 130').leads, 130);
  assert.equal(parse('От 80 до 100 заявок в месяц').leads, 90);
  assert.equal(parse('2 тыс. заявок за месяц').leads, 2000);
  assert.equal(parse('От 20 заявок в день').check, undefined);
  const invalid = parse('Скидка 20%, маржа -5%, потери 105%, конверсия 120%. Хочу Telegram-бота.');
  for (const field of ['marginPct', 'dropPct', 'closePct', 'sources']) assert.equal(invalid[field], undefined);
  assert.equal(parse('Оборот 25 000 EUR в месяц').revenueBand, undefined);
  assert.equal(parse('Оборот 25 000 ₽ в месяц').revenueBand, 0);
});

test('a zero flow cannot save processing hours or produce a payback period', () => {
  for (const input of [{ leads: 0 }, { locations: [{ visits: 0, sales: 0 }] }]) {
    const brief = { ...readBrief('barber'), ...input };
    const { economies } = compare(brief, engine.buildAll(brief, catalog));
    for (const row of Object.values(economies)) {
      assert.equal(row.hours, 0);
      assert.equal(row.profit, 0);
      assert.equal(row.yearProfit, 0);
      assert.equal(row.payback, null);
    }
  }
});

test('financial payback needs a priced scope and incremental income from sales', () => {
  const brief = readBrief('barber');
  const variants = engine.buildAll(brief, catalog);
  const quotes = engine.compare(brief, variants, catalog, { pricing: {} });
  for (const key of ['base', 'boost', 'auto']) {
    assert.equal(quotes.economies[key].price.quote, true);
    assert.equal(quotes.economies[key].payback, null);
    for (const field of ['closePct', 'marginPct']) {
      const row = compare({ ...brief, [field]: 0 }, variants).economies[key];
      assert.equal(row.payback, null);
    }
  }
});

test('the comparison and its recommendation use the same benefit including time saved', () => {
  const brief = readBrief('barber');
  const { differences, economies } = compare(brief, engine.buildAll(brief, catalog));
  assert.equal(differences[0].money, economies.now.leaking);
  for (const difference of differences.slice(1)) {
    assert.equal(difference.money, economies[difference.to].profit - economies[difference.from].profit);
  }
});

test('partial location data must not be extrapolated to all branches or used as an ad conversion rate', () => {
  const locations = [
    { visits: 100, sales: 70, averageCheck: 500, campaigns: [
      { spend: 1200, leads: 6, reach: 1000 }, { spend: 800, reach: 500 },
    ] },
    { visits: 50, campaigns: [{ spend: 300, leads: 3, reach: 500 }] },
  ];
  const stats = engine.locationSummary(locations);
  assert.equal(stats.totals.costPerLead, null);
  assert.equal(stats.totals.costPerThousand, 1150);
  assert.equal(stats.locations[0].campaigns[0].costPerLead, 200);
  assert.equal(stats.coverage.revenue, 1);
  assert.equal(stats.complete.revenue, false);
  assert.equal(stats.complete.conversion, false);
  const brief = { ...readBrief('coffee'), locations, closePct: 30, dropPct: 10, marginPct: 50, check: 200 };
  const now = compare(brief, engine.buildAll(brief, catalog)).economies.now;
  assert.equal(now.leads, 150);
  assert.equal(now.conv, .3);
  assert.equal(now.leaking, 450);
});

test('AI copy uses the same placeholders as the server and rejects invented amounts and counts', async () => {
  const { placeholders } = await import('../server/growth-map/prompts.mjs');
  for (const key of placeholders) {
    const phrase = 'Проверить {' + key + '}';
    assert.equal(engine.sanitizeAi({ headline: phrase }, catalog).headline, phrase, key);
  }
  for (const phrase of [
    '$15,000 в месяц', 'Вы теряете €8 000', 'Лучше на 3000 USD', '12 клиентов', '€ 2.7k',
    'Скидка 20%', 'Три шага за 6 дней', '{t1} и 20 заявок', '{t3}', '{made.up}', 'Придёт １２ клиентов',
  ]) {
    const result = engine.sanitizeAi({
      headline: phrase, reasons: [phrase], pitch: { base: phrase },
      gaps: [{ title: 'Рост', text: phrase }], objections: [{ q: 'Как?', a: phrase }],
      notes: { ent_site: phrase },
    }, catalog);
    assert.equal(result.headline, '', phrase);
    assert.equal(result.reasons.length, 0);
    assert.equal(result.pitch.base, '');
    assert.equal(result.gaps.length, 0);
    assert.equal(result.objections.length, 0);
    assert.ok(!result.notes.ent_site);
  }
  const phrases = ['Проверить 2ГИС и 1С', 'Compare 2GIS and Bitrix24 for B2B', '{t1} и {t2}: {gap.base_boost}'];
  const result = engine.sanitizeAi({ reasons: phrases }, catalog);
  assert.deepEqual(normalizeRealm(result.reasons), phrases);
});

test('loss counts never replace monthly volume and explicit percentages take priority', () => {
  const parse = text => engine.parseText(text, catalog, 'ru').brief;
  const monthly = parse('100 заявок в месяц — 20 без ответа. Маржа 20%, покупают 50%, чек 1000.');
  assert.equal(monthly.leads, 100);
  assert.equal(monthly.dropPct, 20);
  assert.equal(compare(monthly, engine.buildAll(monthly, catalog)).economies.now.leaking, 2000);
  const clients = parse('В месяц 200 лидов, из них 20 без ответа. Средний чек 12 тыс.');
  assert.equal(clients.dropPct, 10);
  assert.equal(parse('2 000 заявок в месяц, из них 1 200 без ответа').dropPct, 60);
  assert.equal(parse('120 заявок в месяц, примерно 15 теряем.').dropPct, 12.5);
  const plain = parse('100 заявок ежемесячно, из них теряем 20 заявок. Цена от 150 тыс. рублей.');
  assert.equal(plain.check, 150000);
  assert.equal(plain.dropPct, 20);
  assert.ok(!plain.models?.includes('subscription'));
  assert.equal(parse('120 заявок в месяц. Теряем 25 000 рублей.').dropPct, undefined);
  assert.equal(parse('20 заявок в месяц, из них 80 без ответа.').dropPct, undefined);
  assert.equal(parse('100 заявок в месяц, из них 20 без ответа. Потери 0%.').dropPct, 0);
});

test('a stated fraction of lost enquiries is tied to its denominator, not to an unrelated number', () => {
  const parse = text => engine.parseText(text, catalog, 'ru').brief;
  const salon = parse('Салон красоты. Теряется 12 из 80 заявок, средний чек 1500 руб.');
  assert.equal(salon.leads, 80);
  assert.equal(salon.dropPct, 15);
  assert.equal(parse('Теряем 0 из 40 обращений.').dropPct, 0);
  assert.equal(parse('Теряем 12 из 8 заявок.').dropPct, undefined);
  assert.equal(parse('Теряем 12 из 80 заявок. 40 заявок в месяц.').dropPct, undefined);
  assert.equal(parse('Заявок в месяц 120, в среднем заказ 90 тыс. рублей.').check, 90000);
});

test('specific places where customers drop out survive normalization without sending the original story', () => {
  for (const [story, signal] of [
    ['После сметы часть клиентов молчит. Записываем в таблице.', 'quote_followup'],
    ['Барбершоп. Клиенты записываются, потом не приходят.', 'missed_booking'],
    ['Кофейня. Утром у кассы очередь. Меню у бариста.', 'counter_wait'],
    ['Покупатели бросают корзину перед оплатой.', 'cart_abandon'],
    ['Customers stop replying after the quote.', 'quote_followup'],
  ]) {
    const { brief } = engine.parseText(story, catalog, 'ru');
    assert.ok(engine.normalizeBrief(brief, catalog).signals?.includes(signal), story);
  }
  assert.ok(!engine.parseText('Нет очереди, приходят по записи.', catalog, 'ru').brief.signals?.length);
  assert.ok(!engine.normalizeBrief({ signals: ['private user text'] }, catalog).signals?.length);
});

test('monthly accounts use paid sales once and only price missed enquiries at processed conversion', () => {
  const actual = { leads: 100, lost: 20, paid: 40, revenue: 100000, costs: 60000 };
  const brief = engine.normalizeBrief({ ...readBrief('course'), actual, repeatBand: 2 });
  const result = compare(brief, engine.buildAll(brief)).economies;
  assert.equal(brief.check, 2500);
  assert.equal(brief.dropPct, 20);
  assert.equal(brief.closePct, 50);
  assert.equal(brief.marginPct, 40);
  assert.equal(result.now.revenue, 100000);
  assert.equal(result.now.profit, 40000);
  assert.equal(result.now.lostLeads, 20);
  assert.equal(result.now.leaking, 10000);
  assert.ok(result.boost.revenue > result.now.revenue);
  const doc = documentFor(brief, engine.buildAll(brief));
  const shared = engine.publicRecord(doc);
  assert.equal(shared.brief.actual, undefined);
  assert.equal(compare(shared.brief, shared.variants).economies.now.revenue, 100000);
  assert.deepEqual(normalizeRealm(engine.migrate(doc).brief.actual), actual);
  const tampered = { ...doc, brief: { ...brief, actual: { ...actual, lost: 999 } } };
  assert.throws(() => engine.migrate(tampered), /invalid/);
});

test('actual figures require one consistent period, preserve zero costs and fractional rates', () => {
  const data = { leads: 31, lost: 1, paid: 7, revenue: 12345.61, costs: 0 };
  for (const patch of [{ lost: 32 }, { paid: 31 }, { leads: 1.5 }, { paid: 0 }, { costs: null }, { costs: 14000 },
    { leads: Infinity }, { costs: -1 }, { revenue: NaN }, { revenue: 0 }, { lost: '0' }]) {
    assert.ok(engine.actualFigures({ ...data, ...patch }).error);
  }
  const normalized = engine.normalizeBrief({ actual: { ...data, hidden: 'discard' } });
  assert.deepEqual(normalizeRealm(normalized.actual), data);
  assert.equal(normalized.marginPct, 100);
  const now = compare(normalized, engine.buildAll(normalized)).economies.now;
  assert.equal(now.revenue, data.revenue);
  assert.ok(Math.abs(now.leaking - data.revenue / 30) < .00001);
  const zero = engine.normalizeBrief({ actual: { ...data, lost: 0, costs: data.revenue } });
  assert.equal(compare(zero, engine.buildAll(zero)).economies.now.leaking, 0);
  assert.equal(zero.margin, 0);
  assert.equal(engine.normalizeBrief({ actual: data, locations: [{ id: 'a', visits: 8, sales: 3 }] }).actual, undefined);
});
