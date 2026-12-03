// Optional browser regression. Serve the site, then set BASE_URL, BROWSER and PLAYWRIGHT_DIR as needed.
const assert = require('node:assert/strict');
const playwright = require(process.env.PLAYWRIGHT_DIR || 'playwright');

const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:4821/');
const engine = process.env.BROWSER || 'chromium';
const viewport = { width: 1440, height: 940 };
const cover = '[data-studio-cover]';
const video = cover + ' video';
const canvas = cover + ' .studio-cover-art canvas';
const turnEnd = .74;

async function openHome(context) {
  await context.route('**/*', route =>
    new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort()
  );
  const page = await context.newPage();
  await page.goto(base.href);
  await page.locator(cover + '[data-studio-scroll-ready]').waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function scrollTo(page, y) {
  await page.evaluate(target => window.scrollTo({ top: target, behavior: 'instant' }), y);
  await page.waitForFunction(target => Math.abs(window.scrollY - target) <= 1, y);
}

async function readFrame(page) {
  const frame = await page.locator(canvas).evaluate((rendered, videoSelector) => {
    const movie = document.querySelector(videoSelector);
    const sample = document.createElement('canvas');
    sample.width = 48;
    sample.height = 32;
    const context = sample.getContext('2d');
    context.drawImage(rendered, 0, 0, sample.width, sample.height);
    const pixels = Array.from(context.getImageData(0, 0, sample.width, sample.height).data);
    let opaque = 0;
    let darkest = 255;
    let brightest = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] < 128) continue;
      opaque++;
      const light = (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3;
      darkest = Math.min(darkest, light);
      brightest = Math.max(brightest, light);
    }
    return {
      time: movie.currentTime,
      paused: movie.paused,
      pixels,
      opaque,
      contrast: brightest - darkest,
    };
  }, video);
  assert(frame.opaque > frame.pixels.length / 8 && frame.contrast > 25,
    'The visible canvas should contain a rendered frame');
  return frame;
}

function frameDifference(a, b) {
  const difference = a.pixels.reduce((sum, value, index) => {
    return index % 4 === 3 ? sum : sum + Math.abs(value - b.pixels[index]);
  }, 0);
  return difference / (a.pixels.length * .75);
}

async function testScroll(browser) {
  const context = await browser.newContext({ viewport, reducedMotion: 'no-preference' });
  try {
    await context.addInitScript(() => {
      window.homeScrollTestPlays = 0;
      document.addEventListener('play', event => {
        if (event.target.matches?.('[data-studio-cover] video')) window.homeScrollTestPlays++;
      }, true);
    });
    const page = await openHome(context);
    const movie = page.locator(video);
    const art = page.locator(cover + ' .studio-cover-art');
    const caseLink = page.locator(cover + ' .studio-cover-case');
    assert.equal(await movie.evaluate(element => element.paused && !element.autoplay), true);
    assert.equal(await art.locator('picture img').isVisible(), true);
    assert.equal(await page.locator(canvas).isVisible(), false);
    assert.equal(await caseLink.isVisible(), false);
    const openingTime = await movie.evaluate(element => element.currentTime);
    await page.waitForTimeout(300);
    assert.equal(await movie.evaluate(element => element.currentTime), openingTime);

    const { start, travel } = await page.locator(cover).evaluate(section => {
      const panel = section.querySelector('.studio-cover-panel');
      const top = parseFloat(getComputedStyle(panel).top);
      return {
        start: Math.max(0, window.scrollY + section.getBoundingClientRect().top - top),
        travel: section.offsetHeight - panel.offsetHeight,
      };
    });
    assert(travel > 200, 'The viewport should show the sticky scroll sequence');
    const position = fraction => Math.round(start + travel * fraction);
    const seek = async fraction => {
      await scrollTo(page, position(fraction));
      await page.waitForFunction(({ selector, expected }) => {
        const element = document.querySelector(selector);
        return element.hasAttribute('data-ready') && element.paused && !element.seeking &&
          Math.abs(element.currentTime / element.duration - expected) < .07;
      }, { selector: video, expected: fraction / turnEnd });
      await page.locator(canvas).waitFor();
      return readFrame(page);
    };

    const first = await seek(.22);
    // Let several 30 fps frames elapse while the page stays at the same scroll position.
    await page.waitForTimeout(300);
    const idle = await readFrame(page);
    assert.equal(idle.paused, true);
    assert.equal(idle.time, first.time);
    assert(frameDifference(first, idle) <= 1, 'The ring should hold the same pose while idle');

    const forward = await seek(.53);
    assert(forward.time > first.time + 1);
    assert(frameDifference(first, forward) > 3, 'Scrolling should visibly rotate the ring');
    const nearEnd = await seek(.70);
    assert(nearEnd.time > forward.time + 1, 'The sequence should use the rest of the turn');

    await scrollTo(page, position(.97));
    await art.waitFor({ state: 'hidden' });
    assert.equal(await page.locator(canvas).isVisible(), false);
    await caseLink.waitFor();
    assert.equal(await caseLink.evaluate(link => link.inert), false);

    const reverse = await seek(.22);
    assert(Math.abs(reverse.time - first.time) < 1 / 30);
    assert(frameDifference(first, reverse) <= 1, 'Reversing to the same scroll position should restore the same pose');
    assert.equal(await movie.evaluate(element => element.paused), true);
    assert.equal(await page.evaluate(() => window.homeScrollTestPlays), 0);
  } finally {
    await context.close();
  }
}

async function testReducedMotion(browser) {
  const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
  try {
    const requests = [];
    context.on('request', request => {
      if (/\/home-copper-motion(?:-small)?\.mp4$/.test(new URL(request.url()).pathname)) {
        requests.push(request.url());
      }
    });
    const page = await openHome(context);
    assert.equal(await page.locator(cover + ' .studio-cover-art picture img').isVisible(), true);
    assert.equal(await page.locator(canvas).isVisible(), false);
    await scrollTo(page, 520);
    await scrollTo(page, 0);
    assert.equal(await page.locator(video).getAttribute('src'), null);
    assert.deepEqual(requests, [], 'Reduced motion should not request the video');
  } finally {
    await context.close();
  }
}

async function run() {
  const browser = await playwright[engine].launch();
  try {
    await testScroll(browser);
    await testReducedMotion(browser);
    console.log(`PASS ${engine}: scroll poses, reverse, case handoff and reduced motion`);
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
