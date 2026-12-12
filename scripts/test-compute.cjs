// Run against the same local build as test-service-menu.cjs.
const assert = require('node:assert/strict');
const playwright = require(process.env.PLAYWRIGHT_DIR || 'playwright');
const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:4821/');
const engine = process.env.BROWSER || 'chromium';

async function run() {
  const browser = await playwright[engine].launch(engine === 'chromium' ? { channel: 'chrome' } : {});
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => new URL(route.request().url()).origin === base.origin
      ? route.continue() : route.abort());
    await page.goto(new URL('compute/', base).href);
    const picks = page.locator('[data-model-pick]');
    assert.equal(await picks.count(), 5);
    for (const pick of await picks.all()) {
      await pick.click();
      const model = await pick.getAttribute('data-model-pick');
      assert.equal(await page.locator('[data-model-pick][aria-pressed=true]').count(), 1);
      assert.equal(await page.locator('[data-model-preview]:visible').getAttribute('data-model-preview'), model);
      assert.equal(await page.locator('[data-model-link]:visible').getAttribute('data-model-link'), model);
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await picks.first().press('Enter');
    assert.equal(await page.locator('[data-model-preview]:visible').evaluate(el => el.getAnimations().length), 0);
    const users = page.locator('[data-gpucalc] input[name=u]');
    const memory = page.locator('[data-mem]');
    const initial = await memory.textContent();
    await users.press('Home');
    assert.equal(await page.locator('[data-u]').textContent(), '1');
    assert.notEqual(await memory.textContent(), initial);
    const bars = await page.locator('[data-bar]').evaluateAll(items => items.map(el => el.getBoundingClientRect().width));
    const width = await page.locator('.calc-bars').evaluate(el => el.clientWidth);
    assert.ok(bars.every(value => value > 0) && Math.abs(bars.reduce((sum, n) => sum + n) - width) < 1);
    const prices = page.locator('[data-options] .calc-row:not(.calc-head) [role=cell]:last-child');
    async function region(code) {
      await page.evaluate(code => {
        window.devlarionRegion = { code, currency: code === 'usd' ? 'USD' : 'RUB', rate: code === 'usd' ? .01 : 1 };
        document.dispatchEvent(new Event('devlarion:regionchange'));
      }, code);
    }
    await region('usd');
    assert.match(await prices.allTextContents().then(cells => cells.join(' ')), /\$|USD/);
    await users.press('ArrowRight');
    assert.match(await prices.last().textContent(), /\$|USD/);
    await region('other');
    assert.doesNotMatch(await prices.allTextContents().then(cells => cells.join(' ')), /₽|\$|RUB|USD/);
    await region('rub');
    assert.match(await prices.last().textContent(), /₽|RUB/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    console.log('PASS', engine, 'compute viewer, memory and regional estimates');
  } finally { await browser.close(); }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
