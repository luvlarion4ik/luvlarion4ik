// Run against the same local build as test-service-menu.cjs. Use Chrome for H.264 playback.
const assert = require('node:assert/strict');
const playwright = require(process.env.PLAYWRIGHT_DIR || 'playwright');
const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:4821/');
const engine = process.env.BROWSER || 'chromium';

async function run() {
  const browser = await playwright[engine].launch(engine === 'chromium' ? { channel: 'chrome' } : {});
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1366, height: 768 } });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => new URL(route.request().url()).origin === base.origin
      ? route.continue() : route.abort());
    for (const [path, name] of [['website/', 'web'], ['private-ai/', 'chip'], ['shop/', 'copper']]) {
      await page.goto(new URL(path, base).href);
      const film = page.locator('[data-studio-film] video');
      const control = page.locator('[data-studio-film] button');
      assert.equal(await film.count(), 1, path);
      assert.match(await film.getAttribute('poster'), new RegExp(name + '\\.webp'));
      assert.equal(await film.getAttribute('src'), null, 'Reduced motion must start on poster');
      if (!await film.evaluate(v => v.canPlayType('video/mp4; codecs="avc1.42E01E"'))) {
        assert.equal(await control.isVisible(), false);
        continue;
      }
      const playing = () => page.waitForFunction(() => {
        const video = document.querySelector('[data-studio-film] video');
        return !video.paused && video.currentTime > 0 && !!document.querySelector('[data-studio-film] button[aria-pressed=true]');
      });
      const pause = () => page.waitForFunction(() => document.querySelector('[data-studio-film] video').paused);
      const scroll = top => page.evaluate(top => window.scrollTo({ top, behavior: 'instant' }), top);
      await control.click();
      await playing();
      await scroll(100000);
      await pause();
      await scroll(0);
      await playing();
      await control.click();
      await pause();
      await scroll(100000);
      await page.waitForTimeout(150);
      await scroll(0);
      await page.waitForTimeout(250);
      assert.ok(await film.evaluate(v => v.paused), 'Manual pause must persist');
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.reload();
      await playing();
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await pause();
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(base.href);
    const keyway = page.locator('#products [data-studio-film]');
    await keyway.scrollIntoViewIfNeeded();
    const keyboard = keyway.locator('video');
    assert.match(await keyboard.getAttribute('poster'), /keys\.webp/);
    await page.waitForTimeout(200);
    assert.equal(await keyboard.getAttribute('src'), null, 'Keyway waits for a user request');
    if (await keyway.locator('button').isVisible()) {
      await keyway.locator('button').click();
      await keyway.locator('button[aria-pressed=true]').waitFor();
    }
    assert.deepEqual(errors, []);
    console.log(engine, 'studio films passed');
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
