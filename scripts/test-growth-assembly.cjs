// Serve the Russian preview. Keep the provider pending throughout the reveal.
const assert = require('node:assert/strict');
const playwright = require(process.env.PLAYWRIGHT_DIR || 'playwright');
const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:4821/');

async function run(browser, width, interrupt) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'no-preference' });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  let release;
  const held = new Promise(resolve => { release = resolve; });
  await page.route('**/*', async route => {
    const req = route.request(), url = new URL(req.url());
    if (url.pathname.endsWith('/gm-ai/analyze')) {
      if (interrupt === 'verification') {
        await new Promise(resolve => setTimeout(resolve, 600));
        return route.fulfill({ status: 403, json: { code: 'captcha_required', siteKey: 'offline' } });
      }
      await held;
      return route.abort();
    }
    return req.method() === 'GET' && url.origin === base.origin ? route.continue() : route.abort();
  });
  const first = selector => page.locator(selector).first();
  const stage = first('[data-gm-stage]');
  const timings = () => stage.evaluate(el => el.getAnimations({ subtree: true })
    .filter(a => a.id === 'gm-assembly')
    .map(a => ({ target: a.effect.target.getAttribute('class') || '', delay: a.effect.getTiming().delay,
      end: a.effect.getComputedTiming().endTime, iterations: a.effect.getTiming().iterations })));
  try {
    await page.goto(new URL('growth-map/', base).href);
    await first('#gm-business-text').fill('Кофейня. В месяц 1200 посещений. Средний чек 450 ₽. Очередь у кассы.');
    await first('.gm-text-form button[type=submit]').click();
    await first('.gm-fast [data-gm-ai]').check();
    const sent = page.waitForRequest(req => req.url().endsWith('/gm-ai/analyze'));
    await first('.gm-fast button[type=submit]').press('Enter');
    await sent;
    const steps = await timings();
    const delays = selector => steps.filter(step => step.target.includes(selector)).map(step => step.delay);
    assert.ok(delays('gm-lane').length && new Set(delays('gm-node-face')).size >= 2, 'Actual stages and cards appear in order');
    assert.ok(delays('gm-edge-main').length && Math.min(...delays('gm-leak')) > Math.max(...delays('gm-edge-main')), 'Loss follows the connections');
    assert.ok(delays('gm-leak').length && steps.every(step => step.iterations === 1 && step.end <= 2400));
    const camera = () => stage.locator('.gm-world').evaluate(el => el.style.transform);
    const initial = await camera();
    if (interrupt === 'verification') {
      const dialog = first('.gm-captcha-overlay');
      await dialog.waitFor();
      const playing = state => stage.evaluate((el, state) => el.getAnimations({ subtree: true })
        .some(a => a.id === 'gm-assembly' && a.playState === state), state);
      assert.ok(await playing('paused'), 'Do not play the reveal behind the verification dialog');
      const paused = await timings();
      await page.waitForTimeout(2250);
      assert.ok(await playing('paused'));
      await dialog.locator('button').click();
      await dialog.waitFor({ state: 'detached' });
      assert.ok(await playing('running'), 'Resume the diagram after continuing without AI');
      assert.ok((await timings()).length <= paused.length, 'Finished cards must not reappear');
    } else if (interrupt === 'keyboard') {
      await page.keyboard.press('Tab');
    } else if (interrupt === 'reduce') {
      await page.emulateMedia({ reducedMotion: 'reduce' });
    } else if (interrupt === 'pointer') {
      await stage.locator('.gm-node').first().click();
    } else if (interrupt === 'hidden') {
      await stage.evaluate(el => { el.style.display = 'none'; });
    }
    await page.waitForFunction(() => !document.getAnimations().some(a => a.id === 'gm-assembly'), null,
      { timeout: interrupt && interrupt !== 'verification' ? 600 : 2700 });
    if (interrupt === 'hidden') {
      await stage.evaluate(el => { el.style.removeProperty('display'); });
      await stage.waitFor();
      assert.equal((await timings()).length, 0, 'Returning to the diagram must not replay the animation');
    }
    if (!interrupt) assert.equal(await camera(), initial, 'No camera jump or pan');
    assert.ok(await stage.evaluate(el => !el.inert && [...el.querySelectorAll('.gm-node-face,.gm-leak')]
      .every(card => getComputedStyle(card).opacity === '1')), 'All controls revealed while AI is still pending');
    assert.deepEqual(errors, []);
    console.log(width, interrupt || 'complete', Math.max(...steps.map(step => step.end)), 'ms');
  } finally {
    release();
    await page.close();
  }
}

(async () => {
  const browser = await playwright[process.env.BROWSER || 'chromium'].launch();
  try {
    await run(browser, 1240, 'verification');
    await run(browser, 1240);
    await run(browser, 390, 'keyboard');
    await run(browser, 1240, 'pointer');
    await run(browser, 390, 'reduce');
    await run(browser, 1240, 'hidden');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
