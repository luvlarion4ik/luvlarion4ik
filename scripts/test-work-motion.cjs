// Run against the local Russian preview. Chrome exercises the H.264 loops.
const assert = require('node:assert/strict');
const playwright = require(process.env.PLAYWRIGHT_DIR || 'playwright');
const engine = process.env.BROWSER || 'chromium';
const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:4821/');

async function exercise(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'no-preference' });
  page.setDefaultTimeout(7500);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const req = route.request();
    return new URL(req.url()).origin === base.origin && req.method() === 'GET'
      ? route.continue() : route.abort();
  });
  const locate = selector => page.locator(selector);
  const jump = selector => locate(selector).evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
  const overflow = async () => assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const kitchen = '#work-case-kitchens';
  const position = fraction => locate(kitchen).evaluate(async (slot, ratio) => {
    const previous = slot.previousElementSibling;
    const top = slot.parentElement.getBoundingClientRect().top + scrollY + previous.getBoundingClientRect().height;
    scrollTo({ top: top - innerHeight * ratio, behavior: 'instant' });
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return parseFloat(slot.style.getPropertyValue('--draw'));
  }, fraction);

  try {
    await page.goto(base.href);
    await page.evaluate(() => document.fonts.ready);
    await jump('#work');
    await overflow();
    assert.equal(await locate('[data-home-case-slot]').count(), 4);
    if (engine === 'chromium') {
      const film = locate('#orient-logic video');
      const toggle = locate('#orient-logic .film-toggle');
      await page.waitForFunction(() => document.querySelector('#orient-logic video').currentTime > 0);
      await toggle.click();
      assert(await film.evaluate(video => video.paused));
      await toggle.click();
      await page.waitForFunction(() => !document.querySelector('#orient-logic video').paused);
    }
    const half = await position(.575);
    assert(half > 20 && half < 90, 'cabinet drawing is partially visible');
    assert.equal(await position(.2), 100);
    assert(Math.abs(half - await position(.575)) < 1, 'reversing the scroll restores the same drawing');
    await position(.13);
    await locate(kitchen + ' .case-open').click();
    await page.waitForURL(new URL('work/kitchens/', base).href);
    const screens = locate('.case-device-pair img:visible');
    if (width < 760) {
      assert.equal(await screens.count(), 1);
      assert.match(await screens.getAttribute('src'), /kitchens-mobile\.webp/);
      await locate('.case-screens label').last().click();
      assert.equal(await screens.count(), 1);
      assert.match(await screens.getAttribute('src'), /kitchens\.webp/);
      await locate('.case-screens input:checked').press('ArrowLeft');
      assert.match(await screens.getAttribute('src'), /kitchens-mobile\.webp/);
    } else assert.equal(await screens.count(), 2);
    await overflow();

    await page.goto(new URL('#products', base).href);
    await page.evaluate(() => document.fonts.ready);
    await jump('#products');
    const next = locate('[data-product-next]');
    const prev = locate('[data-product-prev]');
    assert(await prev.isDisabled());
    await next.press('Enter');
    await page.waitForFunction(() => document.querySelector('#studio-products').scrollLeft > 50);
    if (width < 760) {
      await locate('[data-studio-product="axenta"] summary').first().click();
      assert(await locate('[data-studio-product="axenta"] details[open]').count());
      await next.press('Enter');
      await page.waitForFunction(() => !document.querySelector('[data-studio-product="axenta"] details[open]'));
    }
    for (let i = 0; i < 5 && await next.isEnabled(); ++i) await next.press('Enter');
    await page.waitForFunction(() => document.querySelector('[data-product-next]').disabled);
    await prev.press('Enter');
    await page.waitForFunction(() => !document.querySelector('[data-product-next]').disabled);
    await overflow();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await jump('#work-case-3d-dom');
    await page.waitForFunction(() => !document.querySelector('.reel-slot[data-stack]'));
    assert(await locate('#work-case-3d-dom video').evaluate(el => el.paused));
    await page.goto(new URL('projects/', base).href);
    const preview = locate('#project-kitchens .project-preview-control');
    await preview.click();
    assert.equal(await preview.getAttribute('aria-pressed'), 'true');
    await preview.click();
    assert.equal(await preview.getAttribute('aria-pressed'), 'false');
    await overflow();
    assert.deepEqual(errors, []);
    console.log(engine, width, 'work, scrubbing, case devices, product navigation, reduced motion and preview passed');
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await playwright[engine].launch(engine === 'chromium' ? { channel: 'chrome' } : {});
  try {
    await exercise(browser, 390, 844);
    await exercise(browser, 1280, 840);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
