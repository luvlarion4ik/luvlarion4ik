// Optional Playwright regression, using the same environment variables as test-home-scroll.cjs.
const assert = require('node:assert/strict');
const playwright = require(process.env.PLAYWRIGHT_DIR || 'playwright');
const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:4821/');
const engine = process.env.BROWSER || 'chromium';

async function run() {
  const browser = await playwright[engine].launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      return url.origin === base.origin && route.request().method() === 'GET'
        ? route.continue() : route.abort();
    });
    const menu = page.locator('.bar .services-nav');
    const toggle = menu.locator('summary');
    const go = route => page.goto(new URL(route, base).href);
    await go('services/');
    const branches = page.locator('.svc-branch');
    assert.equal(await branches.count(), 6);
    assert.equal(await branches.locator('.svc-leaves a').count(), 29);
    const input = page.locator('[data-svc-search]');
    await input.fill('GPU');
    assert.deepEqual(await page.locator('.svc-leaves li:visible a').evaluateAll(links => links.map(link => new URL(link.href).pathname.split('/').at(-2)).sort()), ['compute', 'hardware']);
    assert.equal(await page.locator('[data-svc-results] b').textContent(), '2');
    await page.locator('[data-svc-clear]').click();
    assert.equal(await input.inputValue(), '');
    assert(await input.evaluate(el => document.activeElement === el));
    await input.fill('xyz-none');
    assert(await page.locator('[data-svc-none]').isVisible());
    await input.press('Escape');
    assert.equal(await input.inputValue(), '');
    if (await page.locator('html').getAttribute('lang') === 'ru') {
      for (const [query, route] of [['телеграм бот', 'telegram-bot'], ['нейросеть', 'private-ai'], ['видеокарты', 'hardware'], ['сайт разработка', 'website']]) {
        await input.fill(query);
        assert(await page.locator(`.svc-leaves a[href$="/${route}/"]`).isVisible(), query);
      }
      await input.fill('телеграм бот');
      await input.press('Enter');
      await page.waitForURL('**/telegram-bot/');
      await go('services/');
      await input.fill('Интернет магазин');
      assert(await page.locator('.svc-leaves a[href$="/website/"]').isVisible());
    }
    await input.fill('');
    await toggle.click();
    assert(await menu.locator('.services-nav-links').isVisible());
    await page.keyboard.press('Escape');
    assert(await toggle.evaluate(el => document.activeElement === el));
    await toggle.press('Enter');
    const tabs = menu.getByRole('tab');
    assert.equal(await tabs.count(), 4);
    assert(await menu.locator('a:visible').count() <= 8);
    await tabs.first().focus();
    await page.keyboard.press('ArrowDown');
    assert.equal(await tabs.nth(1).getAttribute('aria-selected'), 'true');
    const visible = menu.locator('[role="tabpanel"]:visible');
    assert.equal(await visible.count(), 1);
    assert(await visible.locator('a[href$="/private-ai/"]').isVisible());
    await page.keyboard.press('ArrowRight');
    assert(await visible.locator('a').first().evaluate(el => el === document.activeElement));
    await page.keyboard.press('Escape');
    await toggle.click();
    await menu.locator('a[href$="#svc-cases"]').click();
    await page.locator('#svc-cases details[open]').waitFor();
    assert(!(await menu.evaluate(el => el.open)));
    await input.fill('CRM');
    assert(await page.locator('.svc-leaves li:visible').count() > 0);
    await input.fill('');
    assert(await page.locator('#svc-cases details[open]').isVisible());
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('[data-menu]').click();
    await page.locator('#commands a[href$="/shop/"]').click();
    await page.locator('[data-shop]').waitFor();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.setViewportSize({ width: 320, height: 690 });
    await page.evaluate(() => document.fonts.ready);
    assert(await page.locator('header .bar').evaluate(bar => {
      const logo = bar.querySelector('.wordmark').getBoundingClientRect();
      const tools = bar.querySelector('.tools').getBoundingClientRect();
      return logo.right <= tools.left && tools.right <= innerWidth - 10;
    }), 'Header controls must stay inside the frame');
    assert.deepEqual(errors, []);
    console.log('PASS', engine, 'navigation, search, keyboard, deep link, mobile menu');
  } finally { await browser.close(); }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
