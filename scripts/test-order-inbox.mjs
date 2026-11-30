import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs, { appendFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { readPackageOrders } from '../portal/order-inbox.mjs';
import { fileStore } from '../server/orders/handler.mjs';

async function scratch(t) {
  const dir = await mkdtemp(join(tmpdir(), 'devlarion-orders-admin-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

const id = sequence => '38fd4d76-99f2-453e-beaa-' + String(sequence).padStart(12, '0');
const draft = (sequence, details = {}) => ({
  id: id(sequence),
  createdAt: new Date(Date.UTC(2026, 10, 30, 12, 0, sequence)).toISOString(),
  status: 'new',
  lang: 'ru',
  plan: 'start',
  design: 'clean',
  addons: ['page'],
  hosting: 'basic',
  once: 15980,
  monthly: 490,
  name: 'Тестовый клиент',
  business: 'Тестовый бизнес',
  contact: '@fixture',
  email: 'fixture@example.test',
  ...details,
});

test('order inbox distinguishes disabled, unavailable, and empty sources', async t => {
  const dir = await scratch(t);
  assert.deepEqual(await readPackageOrders(), { state: 'unavailable', reason: 'not_configured', orders: [] });
  assert.deepEqual(await readPackageOrders(join(dir, 'missing')), { state: 'unavailable', orders: [] });
  assert.deepEqual(await readPackageOrders(dir), { state: 'ready', orders: [], hasMore: false, skipped: false });
  await mkdir(join(dir, 'orders.jsonl'));
  assert.equal((await readPackageOrders(dir)).state, 'unavailable');
});

test('order inbox merges real append-only payment records and exposes a bounded projection', async t => {
  const dir = await scratch(t);
  const path = join(dir, 'orders.jsonl');
  const store = fileStore(path, fs);
  await store.add(draft(1));
  await store.add(draft(2, { status: 'awaiting_payment', provider: 'fixture', paymentId: 'never-disclosed', paymentUrl: 'https://fixture.invalid/payment' }));
  await store.add(draft(3, { status: 'new' }));
  await store.add(draft(4, { status: 'quote_requested', reviewRequired: true, marketing: { service: 'monthly', channels: ['telegram', 'vk', 'max', 'other', 'unknown'] }, notes: '<b>Plain customer text</b>' }));
  await store.update(id(2), { status: 'paid', once: 1, providerReceipt: 'never-disclosed', paidAt: '2026-11-30T13:30:00.000Z' });
  await store.update(id(3), { status: 'canceled' });
  const inbox = await readPackageOrders(dir);
  assert.deepEqual(inbox.orders.map(o => o.status), ['quote_requested', 'canceled', 'paid', 'new']);
  assert.deepEqual(inbox.orders[0].marketing, { service: 'monthly', channels: ['telegram', 'vk', 'max', 'other'] });
  assert.equal(inbox.orders[0].reviewRequired, true);
  assert.equal(inbox.orders[0].business, 'Тестовый бизнес');
  assert.equal(inbox.orders[0].notes, '<b>Plain customer text</b>');
  assert.equal(inbox.orders[2].once, 15980);
  assert.equal(inbox.orders[2].monthly, 490);
  assert.equal(inbox.orders[2].plan, 'Старт');
  assert.equal(inbox.orders[2].contact, '@fixture');
  assert.doesNotMatch(JSON.stringify(inbox), /paymentUrl|paymentId|never-disclosed|fixture\.invalid/);
});

test('order inbox scans a fixed tail and omits partial, malformed, or patch-only records', async t => {
  const dir = await scratch(t);
  const path = join(dir, 'orders.jsonl');
  const preface = JSON.stringify(draft(1)) + '\n' + 'X'.repeat(700 * 1024) + '\n';
  await writeFile(path, preface);
  const newest = Array.from({ length: 35 }, (_, index) => draft(index + 2));
  const lines = [
    '{ malformed',
    JSON.stringify({ id: id(1), status: 'paid' }),
    ...newest.map(order => JSON.stringify(order)),
    JSON.stringify({ id: id(36), status: 'awaiting_payment' }),
  ];
  await appendFile(path, lines.join('\n') + '\n' + JSON.stringify({ id: id(36), status: 'paid' }));
  const inbox = await readPackageOrders(dir);
  assert.equal(inbox.hasMore, true);
  assert.equal(inbox.skipped, true);
  assert.equal(inbox.orders.length, 30);
  assert.equal(inbox.orders[0].id, id(36));
  assert.equal(inbox.orders[0].status, 'awaiting_payment');
  assert.equal(inbox.orders.at(-1).id, id(7));
  assert.ok(!inbox.orders.some(order => order.id === id(1)));
});

async function reservePort() {
  const probe = createServer();
  probe.listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  await new Promise(resolve => probe.close(resolve));
  return port;
}

test('package orders exist only on the portal admin listener and do not return provider fields', async t => {
  const dir = await scratch(t);
  const ordersDir = join(dir, 'orders');
  await mkdir(ordersDir);
  const store = fileStore(join(ordersDir, 'orders.jsonl'), fs);
  await store.add(draft(55, { paymentUrl: 'https://fixture.invalid/payment' }));
  const [portalPort, adminPort] = await Promise.all([reservePort(), reservePort()]);
  const portal = 'http://127.0.0.1:' + portalPort;
  const admin = 'http://127.0.0.1:' + adminPort;
  const child = spawn(process.execPath, [fileURLToPath(new URL('../portal/server.mjs', import.meta.url))], {
    env: { PATH: process.env.PATH, PORTAL_DEV: '1', PORTAL_DATA: join(dir, 'portal'), PORTAL_ORDERS_DATA_DIR: ordersDir,
      PORTAL_ORIGIN: portal, PORTAL_PORT: String(portalPort), PORTAL_ADMIN_PORT: String(adminPort) },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  t.after(async () => {
    if (child.exitCode !== null || child.signalCode) return;
    const stopped = once(child, 'exit');
    child.kill();
    await stopped;
  });
  let started = false;
  let log = '';
  child.stdout.on('data', chunk => { log += chunk; started = log.includes('Управление:'); });
  for (let index = 0; index < 100 && !started && child.exitCode === null; index++) await delay(25);
  assert.ok(started);

  const page = await fetch(admin);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Заказы готовых пакетов/);
  const inbox = await fetch(admin + '/api/package-orders');
  assert.equal(inbox.status, 200);
  assert.equal(inbox.headers.get('cache-control'), 'no-store');
  const { orders } = await inbox.json();
  assert.equal(orders[0].id, id(55));
  assert.equal(orders[0].contact, '@fixture');
  assert.equal(orders[0].paymentUrl, undefined);

  for (const route of ['/api/package-orders', '/account/api/package-orders', '/account/admin/api/package-orders']) {
    const publicResponse = await fetch(portal + route);
    assert.equal(publicResponse.status, 404);
    assert.doesNotMatch(await publicResponse.text(), /@fixture/);
  }
  assert.equal((await fetch(admin + '/api/package-orders', { method: 'POST', headers: { origin: admin } })).status, 404);
});
