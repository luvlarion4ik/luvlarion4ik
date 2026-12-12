// Playwright regression for scroll-linked illustrations and the two homepage tab lists.
const assert = require('node:assert/strict');
const playwright = require(process.env.PLAYWRIGHT_DIR || 'playwright');
const engine = process.env.BROWSER || 'chromium';
const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:4821/');

async function visit(browser, width, reducedMotion) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.setDefaultTimeout(7500);
  await page.route('**/*', route => {
    const req = route.request();
    return new URL(req.url()).origin === base.origin && req.method() === 'GET'
      ? route.continue() : route.abort();
  });
  const get = selector => page.locator(selector);
  const jump = selector => get(selector).evaluate(node => node.scrollIntoView({ block: 'start', behavior: 'instant' }));
  const idle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const ink = () => page.evaluate(() => {
    const canvas = document.querySelector('[data-kinetic]');
    const bytes = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    let sum = 0;
    for (let i = 3; i < bytes.length; i += 28) sum += bytes[i] * (bytes[i - 1] + 1);
    return sum;
  });
  try {
    await page.goto(new URL('#process', base).href);
    await page.evaluate(() => document.fonts.ready);
    await jump('#process');
    await idle();
    const initialHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    const art = get('#process canvas');
    await page.waitForFunction(() => document.querySelector('#process canvas').width > 0);
    assert(await art.isVisible());
    assert(await ink() > 0);
    await get('[data-process-next]').click();
    assert(await get('#process-panel-2').isVisible());
    assert(await get('#process-panel-1').isHidden());
    await get('[data-process-back]').click();
    await get('#process-step-1').press('End');
    assert(await get('#process-panel-5').isVisible());
    assert.equal(await get('.tl-panel:visible').count(), 1);
    await jump('#system');
    await get('#system-tab-0').press('ArrowDown');
    assert(await get('#system-panel-1').isVisible());
    assert.equal(await get('.sys-panel:visible').count(), 1);
    await jump('#contact');
    await idle();
    const finalHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    assert(Math.abs(finalHeight - initialHeight) < 3, 'tab navigation and scrolling preserve page height');
    await jump('#faq');
    await get('#faq summary').first().click();
    assert.equal(await get('#faq details[open]').count(), 1);
    await page.goto(new URL('ai-assistant/', base).href);
    await page.waitForFunction(() => document.querySelector('[data-kinetic]').width > 0);
    await page.waitForTimeout(reducedMotion === 'reduce' ? 100 : 1300);
    const before = await ink();
    assert(before > 0);
    await page.evaluate(() => window.scrollBy({top: 98, behavior: 'instant'}));
    await idle();
    assert.equal(before === await ink(), reducedMotion === 'reduce', 'only motion-enabled artwork reacts to scrolling');
    assert.deepEqual(errors, []);
    console.log('PASS', engine, width, reducedMotion);
  } finally { await page.close(); }
}

(async () => {
  const browser = await playwright[engine].launch();
  try {
    await visit(browser, 390, 'no-preference');
    await visit(browser, 1366, 'reduce');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
