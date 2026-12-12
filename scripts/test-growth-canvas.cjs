// Optional browser regression. Serve the static site first (see test-service-menu.cjs).
const assert = require('node:assert/strict');
const playwright = require(process.env.PLAYWRIGHT_DIR || 'playwright');
const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:4821/');
const engine = process.env.BROWSER || 'chromium';

async function run() {
  const browser = await playwright[engine].launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 820 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => {
      const req = route.request();
      return new URL(req.url()).origin === base.origin && req.method() === 'GET'
        ? route.continue() : route.abort();
    });
    const stage = page.locator('[data-gm-stage]');
    const example = page.locator('[data-gm-p-mode="example"]').first();
    const action = key => page.locator(`[data-gm-toolbar] [data-gm-action="${key}"]`).first();
    const variant = key => page.locator(`[data-gm-toolbar] [data-gm-variant="${key}"]`).first();
    const open = async () => {
      await page.goto(new URL('growth-map/', base).href);
      await example.click();
      await stage.waitFor();
      await page.evaluate(() => document.fonts.ready);
      await stage.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    };
    await open();
    await variant('auto').click();
    const nodes = stage.locator('.gm-node');
    assert(await nodes.count() > 5);
    assert(await stage.evaluate(el => {
      const frame = el.getBoundingClientRect();
      return [...el.querySelectorAll('.gm-node')].every(node => {
        const card = node.getBoundingClientRect();
        return card.left >= frame.left - 1 && card.right <= frame.right + 1;
      });
    }), 'All stages fit on a laptop');
    const card = nodes.first();
    const neighbor = nodes.nth(1);
    const first = await card.getAttribute('data-node');
    const next = await neighbor.getAttribute('data-node');
    await card.click();
    assert(await stage.locator('.gm-edges .is-connected').count() > 0);
    await neighbor.press('Delete');
    assert.equal(await stage.locator(`[data-node="${first}"]`).count(), 1);
    assert.equal(await stage.locator(`[data-node="${next}"]`).count(), 0);
    await action('undo').click();
    assert.equal(await stage.locator(`[data-node="${next}"]`).count(), 1);
    const initial = await card.evaluate(el => el.style.left);
    await card.press('ArrowRight');
    assert.equal(await card.evaluate(el => el.style.left), parseFloat(initial) + 8 + 'px');
    await action('undo').click();
    assert.equal(await card.evaluate(el => el.style.left), initial);
    const drag = async (target, dx, dy) => {
      const box = await target.boundingBox();
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + dx, y + dy, { steps: 6 });
      await page.mouse.up();
    };
    await drag(card, 14, 8);
    assert.notEqual(await card.evaluate(el => el.style.left), initial, 'Pointer drag moves a card');
    await action('undo').click();
    assert.equal(await card.evaluate(el => el.style.left), initial);
    const count = await stage.locator('[data-edge]').count();
    const port = card.locator('[data-port=out]');
    const source = await port.boundingBox();
    const dest = await neighbor.boundingBox();
    await drag(port, dest.x + (dest.width - source.width) / 2 - source.x, dest.y + (dest.height - source.height) / 2 - source.y);
    assert.equal(await stage.locator('[data-edge]').count(), count + 1, 'Dragging from a port connects two cards');
    await action('undo').click();
    assert.equal(await stage.locator('[data-edge]').count(), count);
    const world = stage.locator('.gm-world');
    const before = await world.evaluate(el => el.style.transform);
    const consumed = await stage.evaluate(el => !el.dispatchEvent(new WheelEvent('wheel', {
      bubbles: true, cancelable: true, deltaY: 3000,
    })));
    assert.equal(consumed, false, 'A fitted map lets the page scroll');
    assert.equal(await world.evaluate(el => el.style.transform), before);
    await action('plus').click();
    assert.notEqual(await world.evaluate(el => el.style.transform), before);
    await action('fit').click();
    await variant('now').click();
    assert(!await stage.evaluate(el => el.getAnimations({ subtree: true }).some(a => a.playState === 'running')),
      'Reduced motion must also skip the Web Animations API transitions');
    await action('list').click();
    assert(await stage.locator('.gm-list-node').first().isVisible());
    assert.match(await stage.innerText(), /\d+%/);
    await action('list').click();
    assert(await stage.locator('.gm-leak').first().isVisible());
    await action('3d').click();
    assert(await stage.evaluate(el => el.classList.contains('is-volume')));
    await page.keyboard.press('Escape');
    assert(await stage.evaluate(el => !el.classList.contains('is-volume')));
    for (const [width, sample] of [[320, 4], [390, 2], [390, 3], [390, 4]]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(new URL('growth-map/', base).href);
      await page.locator(`[data-gm-p-example="${sample}"]`).first().click();
      await example.click();
      await variant('now').click();
      await page.evaluate(() => document.fonts.ready);
      assert(await stage.evaluate(el => {
        const bounds = el.getBoundingClientRect();
        const inside = elem => {
          const box = elem.getBoundingClientRect();
          return box.width > 0 && box.left >= bounds.left - 1 && box.right <= bounds.right + 1 &&
            box.top >= bounds.top - 1 && box.bottom <= bounds.bottom + 1;
        };
        return [...el.querySelectorAll('.gm-leak')].some(inside) &&
          [...el.querySelectorAll('.gm-node.is-leaking')].some(inside) &&
          [...el.querySelectorAll('.gm-node')].filter(inside).length >= 2;
      }), `Show the loss and two complete nodes on a ${width}px phone, example ${sample}`);
    }
    await action('list').click();
    assert(await stage.locator('.gm-list-node').first().isVisible());
    assert.match(await stage.innerText(), /\d+%/);
    await action('list').click();
    await stage.locator('.gm-node').last().focus();
    assert(await stage.evaluate(el => {
      const target = document.activeElement.getBoundingClientRect();
      const bounds = el.getBoundingClientRect();
      return target.right <= bounds.right + 1 && target.left >= bounds.left - 1;
    }), 'Keyboard navigation reveals a node outside the initial phone viewport');
    assert.deepEqual(errors, []);
    console.log('PASS', engine, 'growth map camera, keyboard edits, connections, loss labels and phone navigation');
  } finally { await browser.close(); }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
