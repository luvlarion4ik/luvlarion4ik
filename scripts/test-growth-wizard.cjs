// Playwright regression for the manual Growth Map. Only same-origin static reads are allowed.
const assert = require('node:assert/strict');
const { inflateRawSync } = require('node:zlib');
const playwright = require(process.env.PLAYWRIGHT_DIR || 'playwright');
const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:4821/');
const engine = process.env.BROWSER || 'chromium';

async function exercise(browser, width) {
  const errors = [];
  async function createPage() {
    const page = await browser.newPage({
      viewport: { width, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block',
    });
    page.setDefaultTimeout(6500);
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.pathname.includes('/gm-ai/')) errors.push('Unexpected AI request ' + url.pathname);
      return url.origin === base.origin && request.method() === 'GET' && !url.pathname.includes('/gm-ai/')
        ? route.continue() : route.abort();
    });
    return page;
  }
  const page = await createPage();
  const wizard = page.locator('.gm-brief');
  const field = key => wizard.locator('[data-gm-p-input="' + key + '"]');
  const choose = (key, value) => wizard.locator('[data-gm-p-field="' + key + '"][data-gm-p-value="' + value + '"]').click();
  const jump = step => wizard.locator('.gm-progress [data-gm-p-step="' + step + '"]');
  const next = () => wizard.locator('button[type=submit]').click();
  const step = number => wizard.locator('[data-step="' + number + '"]');
  const estimate = async tab => {
    const amount = tab.locator('.gm-verdict-sum strong');
    await amount.waitFor();
    return amount.evaluate(el => el.textContent.replace(/\D/g, ''));
  };
  await page.goto(new URL('growth-map/?currency=RUB', base).href);
  await page.locator('[data-gm-p-mode="manual"]').click();
  await wizard.locator('[data-gm-p-format="online"]').click();
  await choose('category', 'education');
  await next();

  await field('check').fill('0');
  await next();
  assert.ok(await step(2).isVisible(), 'A zero ticket must not turn into a model estimate');
  await field('check').fill('2500');
  await next();
  await choose('size', 'team');
  await field('leads').fill('100');
  if (!await field('dropPct').isVisible()) await wizard.locator('.gm-assumptions summary').click();
  await field('dropPct').fill('20');
  await field('closePct').fill('50');
  await field('marginPct').fill('40');
  await next();
  await choose('sources', 'src_site');
  await next();
  await step(5).waitFor();
  await next();
  await step(6).waitFor();

  // Previously visited steps must not allow submission after a required answer is cleared.
  await jump(4).click();
  await choose('sources', 'src_site');
  if (await jump(6).isEnabled()) await jump(6).click();
  if (await step(6).isVisible()) await next();
  assert.ok(await step(4).isVisible(), 'Return to the missing source before building the map');
  assert.equal(await page.locator('#gm-result-title').isVisible(), false);
  await choose('sources', 'src_site');
  await next();
  await step(5).waitFor();
  await next();
  const name = 'Private studio sample';
  await field('name').fill(name);
  await next();
  assert.equal(await estimate(page), '10000', '100 × 20% × 50% × 2500 × 40%');

  await page.locator('[data-gm-action="pdf"]:visible').first().click();
  const save = page.locator('[data-gm-pdf-save]');
  await save.waitFor({ timeout: 20000 });
  assert.match(await save.getAttribute('download'), /\.pdf$/);
  assert.equal(await save.evaluate(async link => {
    const blob = await (await fetch(link.href)).blob();
    return blob.slice(0, 5).text();
  }), '%PDF-');
  await page.keyboard.press('Escape');

  await page.locator('[data-gm-action="share"]:visible').first().click();
  const link = page.locator('[data-gm-map-url]');
  await link.waitFor();
  const url = new URL(await link.inputValue());
  assert.equal(url.origin, base.origin);
  assert.match(url.hash, /^#map=[uz]\./);
  const [encoding, payload] = url.hash.slice('#map='.length).split('.');
  const bytes = Buffer.from(payload, 'base64url');
  const shared = JSON.parse((encoding === 'z' ? inflateRawSync(bytes) : bytes).toString());
  assert.equal(shared.brief.name, '', 'The shared record must not contain the business name');
  assert.equal(shared.brief.check, 2500);
  assert.equal(shared.brief.leads, 100);
  const recipient = await createPage();
  await recipient.goto(url.href);
  assert.equal(await estimate(recipient), '10000');
  assert.equal(await recipient.getByText(name, { exact: false }).count(), 0);
  assert.deepEqual(errors, []);
  await recipient.close();
  await page.close();
  console.log('PASS', engine, width, 'manual Growth Map, validation, PDF and shared estimate');
}

(async () => {
  const browser = await playwright[engine].launch();
  try {
    await exercise(browser, 390);
    await exercise(browser, 1366);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
