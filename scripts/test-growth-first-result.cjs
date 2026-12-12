// Serve the Russian preview first. Hold the model response until the customer navigates.
const assert = require('node:assert/strict');
const playwright = require(process.env.PLAYWRIGHT_DIR || 'playwright');
const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:4821/');
const engine = process.env.BROWSER || 'chromium';
const headline = 'Проверьте очередь перед кассой';
const analysis = {
  headline,
  reasons: ['Считайте гостей, ушедших из очереди.', 'Перенесите меню к началу очереди.', 'Сравните долю оплат в одинаковые часы.'],
  variants: { base: {}, boost: {}, auto: {} },
};

async function run(browser, width, demo) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  let release, requests = 0;
  const held = new Promise(resolve => { release = resolve; });
  await page.route('**/*', async route => {
    const req = route.request(), url = new URL(req.url());
    if (url.pathname.endsWith('/gm-ai/analyze')) {
      requests++;
      await held;
      return route.fulfill({ json: analysis });
    }
    return req.method() === 'GET' && url.origin === base.origin ? route.continue() : route.abort();
  });
  const first = selector => page.locator(selector).first();
  const variant = key => first('[data-gm-toolbar] [data-gm-variant="' + key + '"]');
  const settled = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  try {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: async value => { window.testColumns = value; } } });
    });
    await page.goto(new URL('growth-map/', base).href);
    await first('.gm-start').waitFor();
    await page.evaluate(() => document.fonts.ready);
    if (demo) {
      await first('[data-gm-p-example="2"]').click();
      const sample = await first('.gm-sample strong').innerText();
      await first('[data-gm-p-mode="example"]').press('Enter');
      assert.equal(await first('.gm-verdict-sum strong').innerText(), sample, 'Uses the selected example');
    } else {
      await first('#gm-business-text').fill('Кофейня. В месяц 1200 посещений. Средний чек 450 ₽. Очередь у кассы.');
      await first('.gm-text-form button[type=submit]').click();
      await first('.gm-fast [data-gm-ai]').check();
      const sent = page.waitForRequest(req => req.url().endsWith('/gm-ai/analyze'));
      await first('.gm-fast button[type=submit]').press('Enter');
      await sent;
    }
    // Never scroll the page or wait for the model before measuring the first result.
    await settled();
    const stage = first('[data-gm-stage]');
    const view = await stage.evaluate(el => {
      const box = el.getBoundingClientRect();
      const top = Math.max(box.top, 0), bottom = Math.min(box.bottom, innerHeight);
      const cards = [...el.querySelectorAll('.gm-node')].filter(node => {
        const r = node.getBoundingClientRect();
        return r.height > 0 && r.width > 0 && r.top >= top - 1 && r.bottom <= bottom + 1 &&
          r.left >= box.left - 1 && r.right <= box.right + 1;
      });
      return { top: Math.round(box.top), visible: Math.round(bottom - top), cards: cards.length,
        overflow: document.documentElement.scrollWidth - innerWidth, disabled: el.inert };
    });
    assert.ok(!view.disabled && view.visible >= 150 && view.cards >= 1,
      'The first screen needs a visible interactive diagram, even while AI is pending. ' + JSON.stringify(view));
    assert.ok(view.overflow <= 1, 'No page overflow');
    assert.ok(await first('[data-gm-overview]').evaluate(el => {
      const r = el.getBoundingClientRect();
      return r.height > 0 && r.top >= -1 && r.bottom <= innerHeight && el.innerText.trim().length > 20;
    }), 'A short explanation is visible with the diagram');
    assert.equal(requests, demo ? 0 : 1);
    if (demo) {
      await stage.locator('.gm-leak').first().click({ timeout: 1800 });
      await settled();
      assert.ok(await first('#gm-steps-title').evaluate(el => {
        const rect = el.getBoundingClientRect();
        return document.activeElement === el && rect.top > 0 && rect.top < innerHeight;
      }), 'Selecting the loss marker opens the action plan');
      await first('.gm-plan [data-gm-p-back-to-map]').click();
      await settled();
      assert.ok(await stage.evaluate(el => el.getBoundingClientRect().top < innerHeight));
    }
    if (!demo) assert.equal(await variant('now').getAttribute('aria-pressed'), 'true');
    await variant('auto').press('Enter');
    assert.equal(await variant('auto').getAttribute('aria-pressed'), 'true');
    assert.equal(await stage.evaluate(el => el.getAnimations({ subtree: true }).filter(a => a.playState === 'running').length), 0);
    if (!demo) {
      await page.evaluate(() => window.scrollBy({ top: 180, behavior: 'instant' }));
      await settled();
      const y = await page.evaluate(() => scrollY);
      release();
      await page.getByText(headline, { exact: true }).first().waitFor({ state: 'attached' });
      await settled();
      assert.equal(await variant('auto').getAttribute('aria-pressed'), 'true', 'Keep the chosen scenario');
      assert.ok(Math.abs((await page.evaluate(() => scrollY)) - y) < 6, 'The AI reply must not scroll the page');
      assert.ok(await variant('auto').evaluate(el => document.activeElement === el), 'Keep keyboard focus on the scenario');
      assert.match(await first('.gm-action-example').innerText(), /меню с ценами/);
      await first('[data-gm-action="copy-columns"]').click();
      const columns = await page.evaluate(() => window.testColumns);
      assert.ok(columns.split('\t').length >= 4 && columns.includes('очередь'), 'Reusable spreadsheet columns match the bottleneck');
    }
    assert.deepEqual(errors, []);
    console.log('PASS', engine, width, demo ? 'selected example' : 'map before AI and stable navigation', view);
  } finally {
    release();
    await page.close();
  }
}

(async () => {
  const browser = await playwright[engine].launch();
  try {
    for (const width of [1366, 390]) {
      for (const demo of [true, false]) {
        try { await run(browser, width, demo); }
        catch (error) { console.error(engine, width, demo ? 'example' : 'AI', error.message); process.exitCode = 1; }
      }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
