// Optional browser regression. Serve the site, then set BASE_URL, BROWSER and PLAYWRIGHT_DIR as needed.
const assert = require('node:assert/strict');
const playwright = require(process.env.PLAYWRIGHT_DIR || 'playwright');

const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:4821/');
const engine = process.env.BROWSER || 'chromium';
const viewport = { width: 1440, height: 940 };
const compactViewport = { width: 390, height: 844 };
const cover = '[data-studio-cover]';
const artwork = cover + ' .studio-cover-art';
const canvas = artwork + ' canvas';
const turnEnd = .74;
const frameCount = 240;

function requestedPaths(context) {
  const paths = [];
  context.on('request', request => paths.push(new URL(request.url()).pathname));
  return paths;
}

const isOldMotion = path => /\/home-copper-motion(?:-small)?\.mp4$/.test(path);
const isDetailSheet = path => /\/assets\/ribbon\/(?:wide|compact)-\d{2}\.webp$/.test(path);

async function frameSources(art, layout) {
  return art.evaluate((element, suffix) => {
    const urlPath = url => new URL(url, location.href).pathname;
    const overview = element.dataset['overview' + suffix];
    const sheets = element.dataset['frames' + suffix]?.trim().split(/\s+/).filter(Boolean) ?? [];
    return { overview: overview && urlPath(overview), sheets: sheets.map(urlPath) };
  }, layout);
}

async function openHome(context, blockDetails = false) {
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== base.origin || blockDetails && isDetailSheet(url.pathname)) return route.abort();
    return route.continue();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(7500);
  await page.goto(base.href);
  await page.locator(cover).waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function scrollTo(page, y) {
  await page.evaluate(target => window.scrollTo({ top: target, behavior: 'instant' }), y);
  await page.waitForFunction(target => Math.abs(window.scrollY - target) <= 1, y);
}

async function readFrame(page) {
  const frame = await page.locator(canvas).evaluate(rendered => {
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
      index: Number(rendered.dataset.frame),
      quality: rendered.dataset.quality,
      pixels,
      opaque,
      contrast: brightest - darkest,
    };
  });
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

async function testScroll(browser, size, quality = 'detail') {
  const context = await browser.newContext({ viewport: size, reducedMotion: 'no-preference' });
  try {
    const requests = requestedPaths(context);
    const page = await openHome(context, quality === 'overview');
    await page.locator(cover + '[data-studio-scroll-ready]').waitFor();
    const art = page.locator(artwork);
    const caseLink = page.locator(cover + ' .studio-cover-case');
    assert.equal(await page.locator(cover + ' video').count(), 0);
    const poster = art.locator('picture img');
    assert.equal(await poster.isVisible(), true);
    assert(await poster.evaluate(image => image.complete && image.naturalWidth > 0), 'The ring should open on a static poster');
    await page.waitForTimeout(300);
    assert.equal(await page.locator(canvas).isVisible(), false);
    assert.equal(await caseLink.isVisible(), false);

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
    const showPose = async fraction => {
      const target = position(fraction);
      const expected = Math.round(((target - start) / travel) / turnEnd * (frameCount - 1));
      await scrollTo(page, target);
      await page.waitForFunction(({ selector, expected, quality }) => {
        const element = document.querySelector(selector);
        return element?.dataset.quality === quality && Math.abs(Number(element.dataset.frame) - expected) <= 1;
      }, { selector: canvas, expected, quality });
      await page.locator(canvas).waitFor();
      return readFrame(page);
    };

    const first = await showPose(.22);
    await page.waitForTimeout(300);
    const idle = await readFrame(page);
    assert.equal(idle.index, first.index);
    assert.equal(idle.quality, first.quality);
    assert(frameDifference(first, idle) <= 1, 'The ring should hold the same pose while idle');

    const forward = await showPose(.53);
    assert(frameDifference(first, forward) > 3, 'Scrolling should visibly rotate the ring');
    const nearEnd = await showPose(.70);
    assert(frameDifference(forward, nearEnd) > 3, 'The ring should complete the turn before the case appears');

    await scrollTo(page, position(.97));
    await art.waitFor({ state: 'hidden' });
    assert.equal(await art.evaluate(element => element.hidden), true);
    assert.equal(await page.locator(canvas).isVisible(), false);
    await caseLink.waitFor();
    assert.equal(await caseLink.evaluate(link => link.inert), false);

    const reverse = await showPose(.22);
    assert.equal(reverse.index, first.index);
    assert(frameDifference(first, reverse) <= 1, 'Reversing to the same scroll position should restore the same pose');
    const sources = await frameSources(art, size === compactViewport ? 'Compact' : 'Wide');
    assert(sources.overview && requests.includes(sources.overview), 'Load the overview for the active layout');
    assert(sources.sheets.some(path => requests.includes(path)), 'Load a detail sheet for the active layout');
    assert(!requests.some(isOldMotion), 'Scroll motion should not request the old MP4');
  } finally {
    await context.close();
  }
}

async function testReducedMotion(browser) {
  const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
  try {
    const requests = requestedPaths(context);
    const page = await openHome(context);
    assert.equal(await page.locator(cover + ' .studio-cover-art picture img').isVisible(), true);
    assert.equal(await page.locator(canvas).isVisible(), false);
    await scrollTo(page, 520);
    await scrollTo(page, 0);
    assert.equal(await page.locator(cover + ' video').count(), 0);
    const art = page.locator(artwork);
    const wide = await frameSources(art, 'Wide');
    const compact = await frameSources(art, 'Compact');
    assert(wide.overview && compact.overview && wide.sheets.length === 15 && compact.sheets.length === 15);
    const motion = [wide.overview, compact.overview, ...wide.sheets, ...compact.sheets];
    assert.deepEqual(requests.filter(path => motion.includes(path) || isOldMotion(path)), [],
      'Reduced motion should only load the static poster');
  } finally {
    await context.close();
  }
}

async function run() {
  const browser = await playwright[engine].launch();
  try {
    await testScroll(browser, viewport);
    await testScroll(browser, compactViewport);
    await testScroll(browser, viewport, 'overview');
    await testReducedMotion(browser);
    console.log(`PASS ${engine}: desktop and compact poses, overview fallback, case handoff and reduced motion`);
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
