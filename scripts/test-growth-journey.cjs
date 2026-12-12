// Playwright regression against a local build. Model traffic is intercepted in every case.
const assert = require('node:assert/strict');
const playwright = require(process.env.PLAYWRIGHT_DIR || 'playwright');
const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:4821/');
const engine = process.env.BROWSER || 'chromium';
const brief = 'Кофейня, 4 сотрудника. В месяц 100 заявок через Telegram. Средний чек 2500 ₽.';
const headline = 'Проверьте, где прерывается разговор с клиентом';
const mock = { headline, reasons: ['Сверьте сообщения и обращения.', 'Проверьте, кому ответили.', 'Измерьте конверсию.'],
  variants: { base: {}, boost: {}, auto: {} } };

async function journey(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: width < 500 ? 'reduce' : 'no-preference' });
  page.setDefaultTimeout(6500);
  const errors = [], calls = [];
  let fail = false;
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => {
    const req = route.request(), url = new URL(req.url());
    if (url.pathname.includes('/gm-ai/')) {
      calls.push({ path: url.pathname, body: req.postDataJSON() });
      if (fail) return route.fulfill({ status: 429, json: { error: 'rate_limit' } });
      const parsed = { category: 'food', check: 45000, leads: 350, currency: 'RUB', size: 'team' };
      return route.fulfill({ json: url.pathname.endsWith('/parse') ? { brief: parsed } : mock });
    }
    return req.method() === 'GET' && url.origin === base.origin ? route.continue() : route.abort();
  });
  const el = s => page.locator(s).first();
  const click = s => el(s).click();
  const field = id => el(`.gm-fast [data-gm-p-input="${id}"]`);
  const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  const open = async () => page.goto(new URL('growth-map/', base).href);
  await open();
  await el('.gm-start').waitFor();
  await fits();
  const prompt = el('#gm-business-text');
  const chosen = '[data-gm-p-example][aria-pressed="true"]';
  assert.equal(await page.locator(chosen).count(), 0);
  await prompt.fill(brief);
  await click('[data-gm-p-example="1"]');
  await click('[data-gm-p-example="2"]');
  assert.match(await el('.gm-sample').innerText(), /Кухни/i);
  assert.equal(await el(chosen).getAttribute('data-gm-p-example'), '2');
  await click('[data-gm-p-restore]');
  assert.equal(await prompt.inputValue(), brief);
  assert.equal(await page.locator(chosen).count(), 0);
  await click('[data-gm-p-example="3"]');
  await click('[data-gm-p-example="3"]');
  assert.equal(await prompt.inputValue(), brief);
  await click('[data-gm-p-example="4"]');
  await click('[data-gm-p-mode="example"]');
  await click('.gm-plan-actions [data-gm-p-mode="restart"]');
  assert.equal(await prompt.inputValue(), brief);
  assert.equal(calls.length, 0);
  await el('#gm-business-text').fill(brief);
  await el('[data-gm-ai-text]').check();
  await click('.gm-text-form button[type=submit]');
  await el('.gm-fast').waitFor();
  await el('[data-gm-parsing]').waitFor({ state: 'detached' });
  await click('.gm-fast [data-gm-p-step="1"]');
  await click('.gm-form-actions [data-gm-p-step="7"]');
  assert.equal(await field('leads').inputValue(), '100');
  assert.equal(await field('check').inputValue(), '2500');
  for (const [key, value] of [['dropPct','20'],['closePct','50'],['marginPct','40']]) await field(key).fill(value);
  await fits();
  await el('.gm-fast [data-gm-ai]').check();
  await click('.gm-fast button[type=submit]');
  await el('#gm-result-title').waitFor();
  const amount = () => el('.gm-verdict-sum strong').evaluate(node => node.textContent.replace(/\D/g, ''));
  assert.equal(await amount(), '10000');
  assert.ok((await el('.gm-plan').innerText()).includes(headline));
  assert.equal(calls.length, 2);
  assert.deepEqual(calls.map(c => c.path.split('/').pop()), ['parse', 'analyze']);
  assert.deepEqual(calls[1].body.brief.flow, { traffic: 'some', lost: 'some', paid: 'some' });
  assert(!('check' in calls[1].body.brief));
  assert(!('name' in calls[1].body.brief));
  assert(!('text' in calls[1].body));
  const slider = el('[data-gm-retained]');
  await slider.press('Home');
  await slider.press('ArrowRight');
  assert.equal(await slider.inputValue(), '5');
  assert.equal(await el('.gm-sensitivity output').evaluate(node => node.textContent.replace(/\D/g, '')), '500');
  assert.equal(await amount(), '10000');
  await el('.gm-formula summary').click();
  assert.equal(await page.locator('.gm-formula dt').count(), 5);
  await fits();
  await click('[data-gm-action="edit-inputs"]');
  assert.equal(await el('.gm-app').getAttribute('data-phase'), 'brief');
  await field('leads').fill('1');
  await click('.gm-fast [data-gm-p-mode="back"]');
  await el('#gm-result-title').waitFor();
  assert.equal(await amount(), '10000');
  await click('[data-gm-action="edit-inputs"]');
  assert.equal(await field('leads').inputValue(), '100');
  await field('leads').fill('0');
  await el('.gm-fast [data-gm-ai]').uncheck();
  await click('.gm-fast button[type=submit]');
  await el('#gm-result-title').waitFor();
  assert.equal(await amount(), '0');
  assert.equal(calls.length, 2);
  assert.ok(!(await el('.gm-plan').innerText()).includes(headline));
  await fits();
  fail = true;
  await click('[data-gm-action="edit-inputs"]');
  await field('leads').fill('100');
  await el('.gm-fast [data-gm-ai]').check();
  await click('.gm-fast button[type=submit]');
  await el('.gm-plan').getByText(/лимит/i).waitFor();
  assert.equal(await amount(), '10000');
  await fits();
  assert.deepEqual(errors, []);
  await page.close();
  console.log('PASS', engine, width, 'review, model conflict, estimate, edits, zero, AI fallback');
}

(async () => {
  const browser = await playwright[engine].launch();
  try { for (const width of [1366,390]) await journey(browser, width); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
