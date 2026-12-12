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

const isScene = path => path.endsWith('/ribbon/copper-scene.bin');
const isRenderer = path => path.endsWith('/ribbon/ribbon-renderer.js');

async function openHome(context, quality = 'logo', deferOrbit = false) {
  const page = await context.newPage();
  page.setDefaultTimeout(7500);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    // The SVG mark is the default. Exercise the older ribbon separately.
    if (url.origin !== base.origin || quality !== 'logo' && url.pathname.endsWith('/home-logo3d.js') ||
        !['logo', 'geometry'].includes(quality) && isScene(url.pathname) ||
        quality === 'overview' && isDetailSheet(url.pathname)) return route.abort();
    if (deferOrbit && url.pathname.endsWith('/home-orbit.js')) {
      // Exercise progress updates before the orbit measures the layout.
      await page.locator(cover + '[data-studio-scroll-ready]').waitFor({ state: 'attached' });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    }
    return route.continue();
  });
  await page.goto(base.href);
  await page.locator(cover + '[data-studio-scroll-ready][data-orbit-ready]').waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert.deepEqual(errors, [], 'The opening should initialize without script errors');
  return page;
}

async function scrollTo(page, y) {
  await page.evaluate(target => window.scrollTo({ top: target, behavior: 'instant' }), y);
  // WebKit can update scrollY before the scroll event has reached the scene.
  await page.waitForFunction(target => {
    if (Math.abs(scrollY - target) > 1) return false;
    const { studioStart, studioTravel, studioProgress } = document.querySelector('[data-studio-cover]').dataset;
    const distance = Number(studioTravel);
    if (!distance) return true;
    const progress = Math.min(1, Math.max(0, (scrollY - Number(studioStart)) / distance));
    return Math.abs(Number(studioProgress) - progress) <= 1 / distance + .0001;
  }, y);
}

async function selectLastChapter(page) {
  const button = page.locator('[data-orbit-go="8"]');
  await button.waitFor({ state: 'visible' });
  await button.focus();
  await page.waitForFunction(() => document.activeElement.matches('[data-orbit-go="8"]'));
  await page.keyboard.press('Enter');
  await page.locator('[data-orbit-go="8"][aria-current="true"]').waitFor();
  return button;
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
      pose: Number(rendered.dataset.pose),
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

async function checkFineScroll(page, start) {
  const samples = [];
  for (let step = 0; step < 9; step++) {
    await scrollTo(page, start + step);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    samples.push(await readFrame(page));
  }
  const changes = samples.slice(1).filter((frame, i) => frameDifference(frame, samples[i]) > .015);
  assert(changes.length >= 7, 'Single-pixel scroll steps should visibly advance the ring between source poses');
}

async function checkWheelStep(page, travel) {
  const initialY = await page.evaluate(() => scrollY);
  const initial = await readFrame(page);
  await page.evaluate(() => {
    const poses = [];
    window.ribbonStepSamples = poses;
    const observer = new MutationObserver(() => {
      poses.push(Number(document.querySelector('.studio-cover-art canvas').dataset.pose));
    });
    observer.observe(document.querySelector('.studio-cover-art'), {
      subtree: true, attributes: true, attributeFilter: ['data-pose'],
    });
    window.stopRibbonSampling = () => observer.disconnect();
  });
  await page.mouse.wheel(0, 100);
  await page.waitForFunction(y => scrollY > y + 50, initialY);
  const delta = await page.evaluate(y => scrollY - y, initialY);
  const expected = initial.pose + delta * (frameCount - 1) / (travel * turnEnd);
  await page.waitForFunction(end => Math.abs(Number(document.querySelector('.studio-cover-art canvas').dataset.pose) - end) < .0001, expected);
  const samples = await page.evaluate(() => {
    window.stopRibbonSampling();
    return window.ribbonStepSamples;
  });
  assert(samples.filter(pose => pose > initial.pose + .5 && pose < expected - .5).length >= 2,
    'A wheel notch should draw intermediate angles on its way to the scroll position');
  const final = await readFrame(page);
  await page.waitForTimeout(140);
  assert.equal((await readFrame(page)).index, final.index, 'A completed wheel step must stay at rest');
}

async function testScroll(browser, size, quality = 'geometry') {
  const context = await browser.newContext({ viewport: size, reducedMotion: 'no-preference' });
  try {
    const requests = requestedPaths(context);
    const page = await openHome(context, quality);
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

    if (size === viewport && quality !== 'overview') {
      await checkFineScroll(page, position(.22));
      await checkWheelStep(page, travel);
    }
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
    if (quality !== 'geometry') assert(requests.includes(sources.overview), 'Load the overview after the scene fails');
    if (quality === 'geometry') {
      assert.equal(requests.filter(isScene).length, 1, 'The same scene should cover the entire turn');
      assert(!requests.some(isDetailSheet), 'Rotating the model should not fetch new views');
      const lost = await page.locator(canvas).evaluate(element => {
        const extension = element.getContext('webgl2').getExtension('WEBGL_lose_context');
        if (extension) extension.loseContext();
        return Boolean(extension);
      });
      if (lost) {
        await page.waitForFunction(selector => document.querySelector(selector)?.dataset.quality === 'detail', canvas);
        assert.equal((await readFrame(page)).index, first.index, 'Losing the GPU should retain the current angle');
      }
    } else if (!sources.sheets.some(path => requests.includes(path))) {
      // The overview can already rotate while the browser is still loading the renderer.
      await page.waitForRequest(request => sources.sheets.includes(new URL(request.url()).pathname));
    }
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
    const logo = page.locator('.studio-orbit-logo');
    await page.locator('[data-orbit-go="4"]').click();
    assert.equal(await logo.evaluate(el => parseFloat(el.style.getPropertyValue('--logo-light'))), -30,
      'Reduced motion must keep the light still even at the middle chapter');
    const last = await selectLastChapter(page);
    assert.equal(await last.getAttribute('aria-current'), 'true');
    assert.equal(await page.evaluate(() => scrollY), 0);
    assert.equal(await page.locator(cover).getAttribute('data-studio-travel'), '0');
    assert.equal(await page.locator(canvas).isVisible(), false);
    await scrollTo(page, 520);
    await scrollTo(page, 0);
    assert.equal(await page.locator(cover + ' video').count(), 0);
    const art = page.locator(artwork);
    const wide = await frameSources(art, 'Wide');
    const compact = await frameSources(art, 'Compact');
    assert(wide.overview && compact.overview && wide.sheets.length === 15 && compact.sheets.length === 15);
    const motion = [wide.overview, compact.overview, ...wide.sheets, ...compact.sheets];
    assert.deepEqual(requests.filter(path => motion.includes(path) || isOldMotion(path) || isScene(path) || isRenderer(path)), [],
      'Reduced motion should only load the static poster');
  } finally {
    await context.close();
  }
}

async function testOpening(browser, size) {
  const context = await browser.newContext({ viewport: size, reducedMotion: 'no-preference' });
  try {
    const requests = requestedPaths(context);
    if (size === compactViewport) await context.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        return type.startsWith('webgl') ? null : getContext.call(this, type, ...args);
      };
    });
    const page = await openHome(context, 'logo', size === compactViewport);
    await page.locator('[data-orbit-ready]').waitFor();
    const logo = page.locator('div.studio-orbit-logo');
    await logo.waitFor();
    const mask = await logo.evaluate(el => {
      const css = getComputedStyle(el);
      return [css.maskImage || css.webkitMaskImage, css.maskSize || css.webkitMaskSize,
        css.maskRepeat || css.webkitMaskRepeat, css.maskPosition || css.webkitMaskPosition];
    });
    assert(mask[0].includes('/assets/brand/mark.svg'), 'Use the official D with its L cutout');
    assert.deepEqual(mask.slice(1), ['contain', 'no-repeat', '50% 50%']);
    const light = () => logo.evaluate(el => parseFloat(el.style.getPropertyValue('--logo-light')));
    assert.equal(await light(), -30);
    const { start, travel } = await page.locator(cover).evaluate(section => ({
      start: Number(section.dataset.studioStart), travel: Number(section.dataset.studioTravel),
    }));
    assert(travel > 200);
    const at = progress => scrollTo(page, Math.round(start + travel * progress));
    await at(turnEnd / 2);
    assert(Math.abs(await light() - 130) < 1, 'The highlight should travel across the mark');
    if (size === viewport) {
      const last = await selectLastChapter(page);
      await page.waitForFunction(() => Number(document.querySelector('[data-studio-cover]').dataset.studioProgress) >= .739);
      assert(await last.evaluate(button => button.getBoundingClientRect().bottom <= innerHeight));
    } else await at(turnEnd);
    assert(Math.abs(await light() + 30) < 1, 'The highlight should return to its starting point');
    assert(!requests.some(isScene), 'The SVG mark must not also load the fallback scene');
    const orbit = page.locator('[data-studio-orbit]');
    assert.equal(await orbit.evaluate(element => getComputedStyle(element).opacity), '1');
    for (const progress of [.77, .81, .84, .87, .92, .85, .79]) {
      await at(progress);
      const [artAlpha, caseAlpha, creditAlpha] = await page.locator('.studio-cover-panel').evaluate(panel => {
        const opacity = selector => Number(getComputedStyle(panel.querySelector(selector)).opacity);
        return [opacity('.studio-orbit'), opacity('.studio-cover-case'), opacity('.studio-cover-credit')];
      });
      assert(artAlpha + caseAlpha >= 1, 'The case and orbit should transition without a blank frame');
      if (progress === .84) assert.equal(caseAlpha, 1, 'The project screen should be opaque before the orbit disappears');
      if (creditAlpha > .1) assert(artAlpha < .1, 'Cards must not obscure the case caption');
    }
    await at(.97);
    await orbit.waitFor({ state: 'hidden' });
    assert.equal(await page.locator('.studio-cover-case').evaluate(link => link.inert), false);
    await at(.22);
    await orbit.waitFor();
    await page.waitForFunction(() => document.querySelector('[data-orbit-go="2"]').getAttribute('aria-current') === 'true');
    await at(0);
    assert.equal(await light(), -30);
  } finally {
    await context.close();
  }
}

// A short window can still fit the entire opening. Keep the scroll handoff
// available even when the chapter buttons reflow or the phone turns sideways.
async function testShortOpening(browser) {
  const context = await browser.newContext({ viewport: { width: 375, height: 620 }, reducedMotion: 'no-preference' });
  try {
    const page = await openHome(context);
    for (const [width, height] of [[375, 620], [320, 568], [844, 390], [1366, 550]]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(() => Number(document.querySelector('[data-studio-cover]').dataset.studioTravel) > 200,
        null, { timeout: 1750 });
      const { start, travel, bottom } = await page.locator(cover).evaluate(section => ({
        start: Number(section.dataset.studioStart),
        travel: Number(section.dataset.studioTravel),
        bottom: section.querySelector('.studio-cover-panel').getBoundingClientRect().bottom,
      }));
      assert(bottom <= height + 1, 'Keep the entire pinned scene in view');
      await scrollTo(page, start + travel * .97);
      await page.locator('.studio-cover-case:not([inert])').waitFor({ timeout: 1750 });
      await scrollTo(page, 0);
      await page.locator('[data-studio-orbit]').waitFor({ timeout: 1750 });
    }
  } finally { await context.close(); }
}

async function run() {
  const browser = await playwright[engine].launch();
  try {
    await testShortOpening(browser);
    await testOpening(browser, viewport);
    await testOpening(browser, compactViewport);
    await testScroll(browser, viewport);
    await testScroll(browser, compactViewport);
    await testScroll(browser, viewport, 'detail');
    await testScroll(browser, viewport, 'overview');
    await testReducedMotion(browser);
    console.log(`PASS ${engine}: logo, chapter buttons, desktop and compact poses, overview fallback, case handoff and reduced motion`);
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
