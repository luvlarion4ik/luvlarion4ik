// Run against a static preview. No customer data or AI service is involved.
const playwright = require(process.env.PLAYWRIGHT_DIR || 'playwright');
const assert = require('node:assert/strict');

(async () => {
  const base = new URL('growth-map/', process.env.BASE_URL || 'http://127.0.0.1:4821/');
  const browser = await playwright[process.env.BROWSER || 'chromium'].launch();
  try {
    for (const width of [1440, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      page.setDefaultTimeout(4500);
      const errors = [], sent = [];
      page.on('pageerror', err => errors.push(err.message));
      await page.route('**/*', route => {
        const req = route.request();
        if (new URL(req.url()).pathname.endsWith('/gm-ai/analyze')) {
          sent.push(req.postDataJSON());
          return route.fulfill({ status: 502, json: { error: 'unavailable' } });
        }
        return new URL(req.url()).origin === base.origin && req.method() === 'GET' ? route.continue() : route.abort();
      });
      const click = selector => page.locator(selector).first().click();
      const field = id => page.locator('[data-gm-actual="' + id + '"]');
      const submit = page.locator('.gm-fast button[type=submit]');
      const snapshot = async id => {
        if (process.env.GM_SCREEN) await page.screenshot({ path: process.env.GM_SCREEN + '/' + id + width + '.jpg' });
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      };
      await page.goto(base.href);
      await click('[data-gm-p-example="4"]');
      await click('.gm-text-form button[type=submit]');
      await click('[data-gm-p-figures=actual]');
      assert.equal(await submit.isDisabled(), true);
      for (const [id, number] of Object.entries({ leads: 100, lost: 20, paid: 81, revenue: 100000, costs: 60000 })) {
        await field(id).fill(String(number));
      }
      assert.equal(await submit.isDisabled(), true);
      await field('paid').fill('40');
      assert.equal(await submit.isEnabled(), true);
      assert.match((await page.locator('.gm-actual-inline').textContent()).replace(/\s/g, ''), /10000/);
      assert.match(await page.locator('.gm-actual-inline .gm-unit-cost').innerText(), /500/);
      await snapshot('actual');
      await click('[data-gm-p-figures=percent]');
      for (const [key, expected] of Object.entries({ check: 2500, closePct: 50, marginPct: 40, dropPct: 20 })) {
        assert.equal(await page.locator('.gm-fast [data-gm-p-input="' + key + '"]').inputValue(), String(expected));
      }
      await click('[data-gm-p-figures=actual]');
      assert.equal(await field('costs').inputValue(), '60000');
      await page.locator('.gm-fast [data-gm-ai]').check();
      await submit.click();
      await page.locator('#gm-result-title').waitFor();
      await page.locator('.gm-route-wait').waitFor({ state: 'detached' });
      assert.equal(sent.length, 1);
      assert.doesNotMatch(JSON.stringify(sent[0]), /"actual"|"costs"|"revenue"|100000|60000|2500/);
      await snapshot('result');
      assert.match((await page.locator('.gm-verdict-sum').textContent()).replace(/\s/g, ''), /10000/);
      const recovered = page.locator('[data-gm-retained]');
      assert.equal(await recovered.getAttribute('max'), '20');
      assert.equal(await recovered.inputValue(), '5');
      const projected = () => page.locator('.gm-sensitivity output').evaluate(el => el.innerText.replace(/\D/g, ''));
      assert.equal(await projected(), '2500');
      await recovered.press('Home');
      await recovered.press('ArrowRight');
      assert.equal(await projected(), '500');
      await click('[data-gm-action="edit-inputs"]');
      assert.equal(await field('revenue').inputValue(), '100000');
      await field('costs').fill('100000');
      await submit.click();
      await page.locator('#gm-result-title').waitFor();
      assert.match(await page.locator('.gm-verdict-sum strong').textContent(), /^\D*0\D*$/);
      assert.deepEqual(errors, []);
      console.log(width, 'actual figures passed');
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
