// Local Playwright regression. No external traffic or order submission.
const assert = require('node:assert/strict');
const playwright = require(process.env.PLAYWRIGHT_DIR || 'playwright');
const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:4821/');
const engine = process.env.BROWSER || 'chromium';

async function exercise(browser, viewport) {
  const page = await browser.newPage({ viewport, serviceWorkers: 'block' });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const req = route.request();
    return new URL(req.url()).origin === base.origin && req.method() === 'GET'
      ? route.continue() : route.abort();
  });
  await page.goto(new URL('?currency=RUB#quiz', base).href);
  const quiz = page.locator('[data-estimate]');
  const next = () => quiz.locator('[data-next]').click();
  const back = () => quiz.locator('[data-back]').click();
  const visible = async selector => {
    const target = quiz.locator(selector);
    await target.waitFor();
    await page.waitForFunction(node => {
      const rect = node.getBoundingClientRect();
      return rect.top >= document.querySelector('header').getBoundingClientRect().bottom && rect.bottom <= innerHeight;
    }, await target.elementHandle());
  };
  await next();
  await visible('legend:visible');
  if (viewport.width <= 760) await visible('[data-next]');
  assert.equal(await quiz.locator('[data-next]').getAttribute('data-count'), null);
  await next();
  await visible('[data-selection-needed]');
  await visible('[name=service]:focus');
  await quiz.locator('[value=landing]').check();
  assert.equal(await quiz.locator('[data-next]').getAttribute('data-count'), '1');
  assert.ok(await quiz.locator('[data-selection-needed]').isHidden());
  await next();
  await visible('legend:visible');
  assert.equal(await quiz.locator('[data-next]').getAttribute('data-count'), null);
  await quiz.locator('[value=crm]').check();
  await quiz.locator('[name=timeline]').selectOption('month');
  await back();
  await visible('legend:visible');
  await next();
  assert.ok(await quiz.locator('[value=crm]').isChecked());
  await next();
  await visible('[data-summary]');
  const share = new URL(await quiz.locator('[data-share]').getAttribute('data-share-url'));
  assert.equal(share.searchParams.get('options'), 'crm');
  assert.equal(share.searchParams.get('timeline'), 'month');
  await quiz.locator('[data-edit]').click();
  await visible('legend:visible');
  await page.goto(share.href);
  await quiz.locator('[data-result]').waitFor();

  const builder = page.locator('[data-package-builder]');
  const max = builder.locator('[value=max]');
  const seo = builder.locator('[value=seo]');
  await max.press('Space');
  await seo.press('Space');
  const offer = page.locator('[data-studio-offer=start] a');
  const menu = page.locator('[data-goal=start_menu]');
  const designs = page.locator('#package .pk-links a');
  for (const link of [offer, menu, designs]) {
    const url = new URL(await link.getAttribute('href'));
    assert.equal(url.hash, link === designs ? '' : '#order');
    assert.equal(url.searchParams.get('currency'), 'RUB');
    assert.deepEqual(url.searchParams.getAll('addons').sort(), ['max', 'seo']);
  }
  await seo.press('Space');
  await offer.click();
  const order = page.locator('[data-start-order]');
  await order.locator('button[type=submit]:enabled').waitFor({ state: 'attached' });
  assert.deepEqual(new URL(page.url()).searchParams.getAll('addons'), ['max']);
  assert.ok(await order.locator('[name=addons][value=max]').isChecked());
  assert.ok(!(await order.locator('[name=addons][value=seo]').isChecked()));
  await page.goBack();
  assert.ok(await max.isChecked());
  await max.press('Space');
  assert.equal(new URL(await menu.getAttribute('href')).searchParams.has('addons'), false);
  await page.locator('#partnership a').click();
  const topic = page.locator('#contact-topic');
  await topic.waitFor();
  assert.equal(await topic.inputValue(), 'partnership');
  const hint = page.locator('[data-partnership-hint]');
  assert.ok(await hint.isVisible());
  await topic.selectOption('custom');
  assert.ok(await hint.isHidden());
  assert.ok(await page.locator('[data-standard-hint]').isVisible());
  assert.deepEqual(errors, []);
  await page.close();
  console.log('PASS', engine, base.origin, viewport.width, 'estimate navigation, validation, share, package handoff, partnership brief');
}

(async () => {
  const browser = await playwright[engine].launch();
  try {
    await Promise.all([{ width: 390, height: 844 }, { width: 1366, height: 768 }].map(size => exercise(browser, size)));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
