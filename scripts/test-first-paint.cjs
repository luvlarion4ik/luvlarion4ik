// Delay the deferred scene scripts to compare the first painted frame with the
// interactive one. Local preview only, no analytics or third-party requests.
const assert = require('node:assert/strict');
const playwright = require(process.env.PLAYWRIGHT_DIR || 'playwright');
const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:4821/');

async function firstPaint(browser, path, viewport) {
  const page = await browser.newPage({ viewport, reducedMotion: 'no-preference' });
  let release;
  const ready = new Promise(resolve => { release = resolve; });
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== base.origin) return route.abort();
    // One deferred script holds execution order without tying up the browser's
    // connection pool, so fonts and CSS can still finish loading.
    if (url.pathname === (path ? '/assets/projects-scene.js' : '/assets/home-logo3d.js')) await ready;
    return route.continue();
  });
  const measure = () => page.evaluate(async () => {
    // WebKit can postpone fonts.ready until the deferred scripts have run.
    await document.fonts.load('500 16px "Bureau Sans"', 'RU Сайты');
    return Object.fromEntries(['header nav', '.studio-cover-copy', '.project-catalog-region'].map(selector => {
      const rect = document.querySelector(selector)?.getBoundingClientRect();
      return [selector, rect && { x: rect.x, y: rect.y }];
    }));
  });
  try {
    await page.goto(new URL(path, base).href, { waitUntil: 'commit' });
    await page.locator(path ? '.project-scene-stage' : '.studio-cover-copy').waitFor();
    const before = await measure();
    release();
    await page.locator(path ? '[data-project-scene-live]' : '[data-studio-scroll-ready]').waitFor();
    await page.locator('[data-region-control]:not([hidden])').waitFor({ state: 'attached' });
    const after = await measure();
    if (path) {
      assert.ok(before['.project-catalog-region'].y >= viewport.height - 1, 'Catalogue peeks into the opening frame');
    } else {
      assert.ok(Math.abs(before['.studio-cover-copy'].y - after['.studio-cover-copy'].y) < 2, 'Cover copy moves');
      assert.ok(Math.abs(before['header nav'].x - after['header nav'].x) < 2, 'Header links move');
    }
  } finally {
    release();
    await page.close();
  }
}

(async () => {
  const browser = await playwright[process.env.BROWSER || 'chromium'].launch();
  try {
    await firstPaint(browser, '', { width: 1350, height: 940 });
    await firstPaint(browser, 'projects/', { width: 412, height: 823 });
    console.log('PASS stable header, home copy and project opening with deferred scripts');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
