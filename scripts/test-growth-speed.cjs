// Deliberately hold both endpoints to prove that neither gates the interface.
const assert = require('node:assert/strict');
const playwright = require(process.env.PLAYWRIGHT_DIR || 'playwright');
const base = new URL('growth-map/', process.env.BASE_URL || 'http://127.0.0.1:4821/');
const engine = process.env.BROWSER || 'chromium';

async function run(browser, partial) {
  const page = await browser.newPage({ viewport: { width: partial ? 390 : 1366, height: 844 } });
  page.setDefaultTimeout(4500);
  const calls = [], errors = [];
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const reply = { headline: 'Уходят до оплаты?', reasons: ['Сверьте очередь.', 'Покажите меню.', 'Сравните доли.'],
    variants: { base: {}, boost: {}, auto: {} } };
  page.on('pageerror', err => errors.push(err.message));
  await page.route('**/*', async route => {
    const req = route.request(), url = new URL(req.url());
    if (!url.pathname.includes('/gm-ai/')) {
      return req.method() === 'GET' && url.origin === base.origin ? route.continue() : route.abort();
    }
    calls.push({ path: url.pathname.split('/').pop(), body: req.postDataJSON() });
    await gate;
    const parsed = { brief: { check: 45000, leads: 777, category: 'food' } };
    await route.fulfill({ json: url.pathname.endsWith('/parse') ? parsed : reply }).catch(() => {});
  });
  const el = s => page.locator(s).first();
  const field = key => el('.gm-fast [data-gm-p-input="' + key + '"]');
  const submit = () => el('.gm-fast button[type=submit]').click();
  const edit = () => el('[data-gm-action="edit-inputs"]').click();
  try {
    await page.goto(base.href);
    await page.evaluate(() => document.fonts.ready);
    await el('#gm-business-text').fill(partial ? 'Кофейня. Средний чек 500 ₽.' :
      'Кофейня с собой. За месяц 1200 посещений. Средний чек 450 ₽, маржа 32%. Утром у кассы очередь.');
    await el('[data-gm-ai-text]').check();
    await el('.gm-text-form button[type=submit]').click();
    await el('.gm-fast').waitFor();
    if (partial) {
      await el('[data-gm-parsing]').waitFor();
      await field('leads').fill('64');
      release();
      await el('[data-gm-parsing]').waitFor({ state: 'detached' });
      await submit();
      await el('#gm-result-title').waitFor();
      await edit();
      assert.equal(await field('leads').inputValue(), '64');
      assert.equal(await field('check').inputValue(), '500');
      assert.deepEqual(calls.map(c => c.path), ['parse']);
    } else {
      assert.deepEqual(calls, [], 'No raw text upload for a recognised issue');
      await el('.gm-fast [data-gm-ai]').check();
      await submit();
      await el('.gm-route-wait').waitFor();
      const sum = () => el('.gm-verdict-sum strong').textContent();
      const initial = await sum();
      assert.equal(await el('.gm-loss dd').textContent(), initial);
      // The response must land on the recalculated document without another CAPTCHA.
      await edit();
      await field('check').fill('620');
      await submit();
      await el('.gm-route-wait').waitFor();
      assert.notEqual(await sum(), initial);
      release();
      await el('.gm-plan').getByText(reply.headline).waitFor();
      await edit();
      await field('check').fill('700');
      await submit();
      await el('.gm-plan').getByText(reply.headline).waitFor();
      assert.notEqual(await sum(), initial);
      assert.deepEqual(calls.map(c => c.path), ['analyze']);
      assert(!('economy' in calls[0].body));
      assert(!('check' in calls[0].body.brief));
      await edit();
      await field('leads').fill('0');
      const sent = page.waitForRequest(r => r.url().endsWith('/gm-ai/analyze'));
      await submit();
      await sent;
      assert.equal(calls.length, 2, 'A change to zero traffic needs a new plan');
    }
    assert.deepEqual(errors, []);
    console.log('PASS', engine, partial ? 'instant editable partial brief' : 'single request and recalculation');
  } finally { release(); await page.close(); }
}

(async () => {
  const browser = await playwright[engine].launch();
  try { for (const partial of [true, false]) await run(browser, partial); }
  finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
