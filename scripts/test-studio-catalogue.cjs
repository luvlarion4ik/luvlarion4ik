// Browser regression for the Russian site. Uses the same local setup as test-home-scroll.cjs.
const assert = require('node:assert/strict');
const playwright = require(process.env.PLAYWRIGHT_DIR || 'playwright');
const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:4821/');
const engine = process.env.BROWSER || 'chromium';

async function exercise(browser, width, height, reducedMotion) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion });
  page.setDefaultTimeout(7500);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  // No enquiries, analytics or cross-origin requests during this check.
  await page.route('**/*', route => {
    const req = route.request();
    return new URL(req.url()).origin === base.origin && ['GET', 'HEAD'].includes(req.method())
      ? route.continue() : route.abort();
  });
  const first = selector => page.locator(selector).first();
  const click = selector => first(selector).click();
  const count = n => page.waitForFunction(value =>
    document.querySelector('[data-shop-count]').textContent === String(value), n);
  try {
    await page.goto(new URL('shop/', base).href);
    assert((await first('#mac-mini .shop-art').boundingBox()).y < height * .8);
    const video = first('.shop-film');
    if (reducedMotion === 'reduce') {
      assert.equal(await video.getAttribute('src'), null);
    } else if (await first('.shop-play').isVisible()) {
      await page.locator('.shop-play[aria-pressed=true]').waitFor();
      await click('.shop-play');
      await page.locator('.shop-play[aria-pressed=false]').waitFor();
      assert(await video.evaluate(element => element.paused));
    }
    const query = first('[data-search]');
    const catalogueGroups = await page.locator('[data-grid]').evaluateAll(grids =>
      grids.map(grid => [grid.dataset.grid, grid.children.length]));
    assert.equal(catalogueGroups.length, 14);
    await click('[data-categories]');
    for (const [id, size] of catalogueGroups) {
      assert.equal(await first(`#shop-categories [data-filter="${id}"] small`).innerText(), String(size));
    }
    await page.keyboard.press('Escape');
    assert(await first('[data-categories]').evaluate(button => document.activeElement === button));
    await page.locator('[data-group="svc-care"]').scrollIntoViewIfNeeded();
    for (const id of ['hw-net', 'hw-rent-month', 'svc-bots', 'hw-apple']) {
      await click('[data-categories]');
      await click(`#shop-categories [data-filter="${id}"]`);
      assert.deepEqual(await page.locator('[data-grid]:visible').evaluateAll(grids => grids.map(g => g.dataset.grid)), [id]);
      // Compare both rectangles in the same frame after WebKit has applied the scroll.
      await page.waitForFunction(id => {
        const toolbar = document.querySelector('.shop-toolbar').getBoundingClientRect();
        const group = document.querySelector(`[data-group="${id}"]`).getBoundingClientRect();
        return group.top >= toolbar.bottom - 1 && group.top < innerHeight;
      }, id);
    }
    await click('[data-refine]');
    await page.keyboard.press('Tab');
    assert(await first('[data-display-filter]').evaluate(select => document.activeElement === select));
    await first('[data-display-filter]').selectOption('yes');
    assert.equal(await page.locator('.shop-item:visible').count(), 1);
    await first('[data-display-filter]').selectOption('');
    await page.keyboard.press('Escape');
    await query.fill('эппл макбук');
    assert.equal(await page.locator('.shop-item:visible').count(), 3);
    await click('[data-clear-search]');
    assert.equal(await query.inputValue(), '');
    assert.equal(await page.locator('.shop-item:visible').count(), 5);
    await click('[data-filter=all]');
    await query.fill('нвидиа ртх5090');
    assert(await first('#rtx5090-ws').isVisible());
    await query.fill('мак мини');
    await click('#mac-mini [data-open-product]');
    const add = await first('[data-pd-add]').boundingBox();
    assert(add.y > 0 && add.y + add.height <= height);
    await click('.pd [data-chip="M6"]');
    await click('.pd [data-pick-cfg]:visible');
    await click('[data-pd-add]');
    await count(1);
    await click('[data-view-basket]');
    assert.match(await first('[data-shop-list]').innerText(), /M6/);
    await click('[data-qty-action="+"]');
    await count(2);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.activeElement.closest('#mac-mini'));
    await page.reload();
    await count(2);
    assert.equal(await first('[data-search]').inputValue(), 'мак мини');
    await first('[data-search]').fill('zzz-no-such-product-123');
    await first('[data-none]').waitFor();
    await click('[data-reset-filters]');
    await click('[data-filter=svc]');
    await click('.shop-row:visible [data-add]');
    await count(3);
    await click('[data-shop-open]');
    assert.equal(await page.locator('li[data-line]').count(), 2);
    const draft = new URL(await first('[data-shop-send]').getAttribute('href'));
    assert.match(draft.searchParams.get('text'), /M6/);
    await click('[data-shop-clear]');
    await count(0);
    await page.keyboard.press('Escape');
    await page.goto(new URL('shop/#dgx-spark', base).href);
    await first('#dgx-spark').waitFor();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    await page.goto(new URL('services/', base).href);
    const search = first('[data-svc-search]');
    assert((await search.boundingBox()).y < height);
    const groups = page.locator('.svc-branch:visible');
    const before = await groups.count();
    await search.fill('GPU');
    assert(await groups.count() > 0 && await groups.count() < before);
    await search.fill('zzz-no-such-service-123');
    assert(await first('[data-svc-none]').isVisible());
    await search.fill('');
    assert.equal(await groups.count(), before);
    await page.goto(new URL('compute/', base).href);
    assert.deepEqual(errors, []);
    console.log('PASS', engine, width, reducedMotion);
  } finally {
    await page.close();
  }
}

async function run() {
  const browser = await playwright[engine].launch();
  try {
    await exercise(browser, 1440, 900, 'no-preference');
    await exercise(browser, 390, 844, 'reduce');
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
