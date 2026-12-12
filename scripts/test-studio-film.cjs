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
    // Playwright WebKit may enforce gesture-only playback even for muted inline media.
    if (engine === 'webkit') await page.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        return play.call(this).catch(error => {
          this.dataset.playError = error.name;
          throw error;
        });
      };
    });
    const film = page.locator('[data-studio-film] video');
    const control = page.locator('[data-studio-film] button');
    const playing = () => page.waitForFunction(() => {
      const video = document.querySelector('[data-studio-film] video');
      return !video.paused && video.muted && video.currentTime > 0 && !!document.querySelector('[data-studio-film] button[aria-pressed=true]');
    });
    const show = () => film.evaluate(v => v.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const auto = async () => {
      if (engine === 'webkit') {
        await page.waitForFunction(() => document.querySelector('[data-studio-film] button[aria-pressed=true], video[data-play-error]'));
        const error = await film.getAttribute('data-play-error');
        if (error) {
          assert.equal(error, 'NotAllowedError');
          assert.equal(await control.getAttribute('aria-pressed'), 'false');
          await control.click();
          console.log('Autoplay blocked by WebKit, testing manual start', page.url());
        }
      }
      await playing();
    };
    const pause = () => page.waitForFunction(() => document.querySelector('[data-studio-film] video').paused);
    const scroll = top => page.evaluate(top => window.scrollTo({ top, behavior: 'instant' }), top);
    for (const [path, name] of [['', 'keys'], ['website/', 'web'], ['private-ai/', 'chip'], ['shop/', 'copper'], ['compute/', 'compute-loop']]) {
      await page.goto(new URL(path, base).href);
      assert.equal(await film.count(), 1, path);
      assert.match(await film.getAttribute('poster'), !path ? /showcase-keyway[.]svg/ : new RegExp(name + (path === 'compute/' ? '[.]jpg' : '[.]webp')));
      await show();
      assert.equal(await film.getAttribute('src'), null, 'Reduced motion must start on poster');
      if (!await film.evaluate(v => v.canPlayType('video/mp4; codecs="avc1.42E01E"'))) {
        assert.equal(await control.isVisible(), false);
        continue;
      }
      await control.click();
      await playing();
      await scroll(100000);
      await pause();
      await show();
      await playing();
      await control.click();
      await pause();
      await scroll(100000);
      await page.waitForTimeout(140);
      await show();
      await page.waitForTimeout(220);
      assert.ok(await film.evaluate(v => v.paused), 'Manual pause must persist');
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await scroll(0);
      await page.reload();
      if (!path) {
        assert.equal(await film.getAttribute('src'), null, 'Offscreen keyboard stays unloaded');
        await show();
      }
      await auto();
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await pause();
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(new URL('compute/', base).href);
    if (await control.isVisible()) {
      await show();
      await auto();
      assert.match(await film.getAttribute('src'), /compute-loop-sm[.]mp4/);
      await page.locator('[data-menu]').click();
      await pause();
      await page.keyboard.press('Escape');
      await playing();
    }
    // A blocked autoplay leaves an operable play button.
    await page.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      let first = true;
      HTMLMediaElement.prototype.play = function () {
        if (first) {
          first = false;
          this.dataset.denied = 'true';
          return Promise.reject(new DOMException('Blocked', 'NotAllowedError'));
        }
        return play.call(this);
      };
    });
    await page.goto(new URL('website/', base).href);
    if (await control.isVisible()) {
      await show();
      await page.locator('video[data-denied]').waitFor();
      await control.click();
      await playing();
    }
    assert.deepEqual(errors, []);
    console.log(engine, 'studio films passed');
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
