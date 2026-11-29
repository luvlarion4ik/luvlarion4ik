// Optional local E2E. Point PLAYWRIGHT_DIR at an installed Playwright package.
const assert = require('node:assert/strict');
const { randomInt } = require('node:crypto');
const { mkdir } = require('node:fs/promises');
const { resolve, join } = require('node:path');
const playwright = require(process.env.PLAYWRIGHT_DIR || 'playwright');
const engine = process.env.BROWSER || 'chromium';
const site = 'http://127.0.0.1:4821';
const english = 'http://127.0.0.1:4822';
const studio = 'http://localhost:4823';
const allowed = [site, english, studio];
const evidence = resolve(process.env.EVIDENCE_DIR || '../evidence/flows', engine);
const mobile = {width:390,height:844};
const compact = text => text.replace(/\s/g,'');
const visible = (page, selector) => page.locator(selector).filter({visible:true}).first();

async function isolated(browser, options = {}) {
  const context = await browser.newContext({viewport:mobile, hasTouch:true, reducedMotion:'reduce', ...options});
  const testAddress = `198.18.${randomInt(256)}.${randomInt(256)}`;
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if ([site, english].includes(url.origin) && url.pathname === '/api/order') {
      return route.continue({headers:{...route.request().headers(), 'x-forwarded-for':testAddress}});
    }
    if (allowed.includes(url.origin)) return route.continue();
    if (url.hostname === 'api.frankfurter.dev') return route.fulfill({json:[], headers:{'access-control-allow-origin':'*'}});
    return route.abort();
  });
  return context;
}

async function run() {
  await mkdir(evidence, {recursive:true});
  const browser = await playwright[engine].launch();
  console.log(engine, browser.version());
  const context = await isolated(browser);
  const page = await context.newPage();
  const clientErrors = [];
  page.on('pageerror', error => clientErrors.push(error.message));
  const shot = (name, current = page) => current.screenshot({path:join(evidence,name + '.png'), animations:'disabled'});

  try {
    await page.goto(site);
    await page.locator('[data-case-path]').click();
    await page.locator('.studio-project-path').waitFor();
    assert.equal(await page.locator('[data-case-path]').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('.studio-project-path').getAttribute('aria-hidden'), 'false');
    await shot('case-path-mobile');
    await page.locator('[data-case-path]').press('Enter');
    assert.equal(await page.locator('.studio-project-path').getAttribute('aria-hidden'), 'true');
    await page.locator('[data-menu]').click();
    await page.locator('#commands[open]').waitFor();
    await shot('menu-mobile');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.activeElement.matches('[data-menu]'));
    await page.locator('#theme').click();
    await page.locator('input[value="midnight"]').check();
    await page.keyboard.press('Escape');
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('data-theme'),'midnight');
    await shot('midnight-mobile');
    await page.locator('#theme').click();
    await page.locator('input[value="copper"]').check();
    await page.keyboard.press('Escape');
    await page.locator('#system-tab-0').focus();
    await page.keyboard.press('End');
    assert.equal(await page.locator('#system-tab-4').getAttribute('aria-selected'),'true');
    assert.equal(await page.locator('#system-panel-4').isVisible(),true);
    console.log('PASS home, demo, menu focus, persisted theme, keyboard tabs');

    await page.goto(site + '/private-ai/');
    await page.locator('[data-goal="enterprise_brief"]').click();
    await page.locator('form[data-tg-form]').waitFor();
    assert.equal(await page.locator('#contact-topic').inputValue(),'enterprise');
    await page.evaluate(() => { window.open = url => { window.testDraft = String(url); }; });
    await page.locator('#contact-brief').fill('Синтетическая задача: заявки с сайта должны попадать в CRM.');
    await page.locator('form[data-tg-form] button').click();
    const draft = await page.evaluate(() => new URL(window.testDraft).searchParams.get('text'));
    assert.match(draft,/Корпоративный ИИ.*\nСинтетическая задача/);
    await shot('enterprise-brief');
    await page.goBack();
    assert.match(page.url(),/private-ai\/$/);
    console.log('PASS enterprise landing and locally intercepted Telegram brief');

    await page.goto(site + '/?service=landing+automation&options=crm&tier=small&calculated=1&timeline=month#quiz');
    await page.locator('[data-result]').waitFor();
    assert.match(compact(await page.locator('[data-summary]').textContent()), /76000/);
    await page.reload();
    await page.locator('[data-result]').waitFor();
    assert.match(compact(await page.locator('[data-summary]').textContent()), /76000/);
    console.log('PASS estimator deep link, known bundle discount and reload');

    await page.goto(site + '/start/#thanks');
    assert.doesNotMatch(await page.locator('[data-start-return-status]').textContent(), /Оплата прошла|подтверждена/);
    const start = page.locator('form.st-form');
    await page.locator('#plans a[data-plan="start"]').click();
    await start.locator('label:has(input[value="max"])').click();
    assert.match(compact(await start.locator('[data-start-once]').textContent()), /17980/);
    await start.locator('label:has(input[name="plan"][value="business"])').click();
    assert.equal(await start.locator('label:has(input[value="max"])').isVisible(),false);
    assert.match(compact(await start.locator('[data-start-once]').textContent()), /29990/);
    for (const [key,value] of Object.entries({name:'Локальный тест',business:'Тестовая студия',contact:'@testfixture',email:'fixture@example.test'})) {
      await start.locator('[name="' + key + '"]').fill(value);
    }
    await start.locator('button[type="submit"]').click();
    assert.equal(await start.locator('[name="agree"]').evaluate(el => el.validity.valueMissing),true);
    await start.locator('[name="agree"]').check();
    const created = page.waitForResponse(res => res.url() === site + '/api/order' && res.request().method() === 'POST');
    await start.locator('button[type="submit"]').click();
    const order = await (await created).json();
    assert.equal(order.status,'new');
    assert.match(order.id,/^[0-9a-f-]{36}$/);
    await page.getByText('Заказ принят.', {exact:false}).waitFor();
    await shot('checkout-confirmed-request');
    await page.goto(site + '/start/#payment=' + order.id);
    await page.getByText('Ссылка на оплату ещё не выдана.',{exact:false}).waitFor();
    await page.reload();
    await page.getByText('Ссылка на оплату ещё не выдана.',{exact:false}).waitFor();
    console.log('PASS local checkout pricing, consent, order creation and return after reload');

    await page.goto(site + '/shop/#mac-mini');
    const search = page.locator('[data-search]');
    await search.fill('нетсовпаденийлокальнаяпроверка');
    await visible(page,'[data-reset-filters]').click();
    assert.equal(await search.inputValue(),'');
    await page.locator('#mac-mini [data-add]').click();
    assert.equal(await page.locator('[data-shop-count]').textContent(),'1');
    await page.locator('[data-shop-open]').click();
    await page.locator('#shop-cart[open]').waitFor();
    await shot('shop-basket');
    for (let i=0;i<10;i++) {
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement === document.body || Boolean(document.activeElement.closest('#shop-cart'))),true);
    }
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.activeElement.matches('[data-shop-open]'));
    await page.reload();
    assert.equal(await page.locator('[data-shop-count]').textContent(),'1');
    console.log('PASS shop deep link, filters, basket modal, focus and persistence');

    await page.goto(site + '/cabinet/');
    assert.match(await page.locator('meta[name="robots"]').getAttribute('content'), /noindex/);
    await page.locator('[data-pt-mode="active"]').click();
    await page.locator('[data-pt-tab="versions"]').click();
    await page.locator('[data-pt-approve]').click();
    assert.equal(await page.locator('#pt-panel-versions').isVisible(),true);
    await shot('cabinet-demo-versions');
    await page.locator('[data-pt-reset]').click();
    assert.equal((await page.request.get(site + '/account/')).status(),200);
    console.log('PASS cabinet demo versions, reset, and real guest account entrance');

    const en = await context.newPage();
    en.on('pageerror', error => clientErrors.push(error.message));
    await en.goto(english);
    await en.locator('[data-case-path]').click();
    await en.getByRole('heading', {name:'From enquiry to order'}).waitFor();
    assert.equal(await en.locator('#hero-project-path').getAttribute('aria-hidden'), 'false');
    assert.match(await en.locator('#hero-project-path').innerText(), /From enquiry to order/);
    await en.locator('.buying-paths a[href$="enterprise/"]').click();
    await en.locator('[data-goal="enterprise_brief"]').click();
    await en.locator('form[data-tg-form]').waitFor();
    assert.equal(await en.locator('#contact-topic').inputValue(), 'enterprise');
    assert.equal(await en.locator('html').getAttribute('lang'), 'en');
    await en.goto(english + '/start/');
    await en.locator('[data-start-order] button[type="submit"]').waitFor();
    assert.equal(await en.locator('link[rel="alternate"][hreflang="ru"]').getAttribute('href'), site + '/start/');
    await en.waitForFunction(() => window.devlarionRegion?.currency === 'USD');
    await en.locator('[data-region-control] summary').click();
    await en.locator('.currency-quick label:has(input[value="EUR"])').click();
    await en.reload();
    await en.waitForFunction(() => window.devlarionRegion?.currency === 'EUR');
    assert.match(await en.locator('[data-start-once]').textContent(), /€/);
    for (const [key,value] of Object.entries({name:'Local English test',business:'Fixture Ltd',contact:'@englishfixture',email:'english@example.test'})) {
      await en.locator('[data-start-order] [name="' + key + '"]').fill(value);
    }
    await en.locator('[data-start-order] [name="agree"]').check();
    const englishCreated = en.waitForResponse(response => response.url() === english + '/api/order' && response.request().method() === 'POST');
    await en.locator('[data-start-order] button[type="submit"]').click();
    const response = await englishCreated;
    const result = await response.json();
    assert.equal(result.status, 'new', `HTTP ${response.status()} ${JSON.stringify(result)}`);
    await en.getByText('Order received.', {exact:false}).waitFor();
    await shot('english-checkout', en);
    await en.close();
    console.log('PASS English project flow, enterprise brief, EUR persistence, route alternate and local package order');

    await page.goto(studio + '/?view=editor');
    await page.getByRole('button',{name:'Mini App',exact:true}).first().click();
    await page.reload();
    assert.equal(new URL(page.url()).searchParams.get('product'),'mini');
    await page.getByRole('button',{name:'Предпросмотр',exact:true}).click();
    assert.equal(await page.locator('.sx-canvas-preview[data-product="mini"]').isVisible(),true);
    await shot('studio-mini-preview');
    assert.equal((await page.request.get(site + '/gm-ai/health')).status(),200);
    console.log('PASS Studio editor format restoration and Growth Map local service health');
    assert.deepEqual(clientErrors, []);
  } finally {
    await browser.close();
  }
}

run().catch(error => {console.error(error);process.exitCode=1;});
