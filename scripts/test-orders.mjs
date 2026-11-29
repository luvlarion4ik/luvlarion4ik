import test from 'node:test';
import assert from 'node:assert/strict';
import { createOrderHandler } from '../server/orders/handler.mjs';
import { quote } from '../content/start.mjs';

function setup(env = {}) {
  const rows = [];
  const calls = [];
  const store = {
    async add(order) { rows.push(order); },
    async get(id) { return rows.filter(row => row.id === id).reduce((acc, row) => ({ ...acc, ...row }), null); },
    async update(id, patch) { rows.push({ id, ...patch }); },
  };
  const http = async (url, init = {}) => {
    calls.push({ url, init });
    if (url.endsWith('/v3/payments') ) return new Response(JSON.stringify({ id: 'pay_1', confirmation: { confirmation_url: 'https://yoomoney.ru/checkout/pay_1' } }), { status: 200 });
    if (url.includes('/v3/payments/pay_1')) return new Response(JSON.stringify({ id: 'pay_1', status: 'succeeded', amount: { value: '17980.00' }, metadata: { orderId: 'order-1' } }), { status: 200 });
    return new Response('{}', { status: 200 });
  };
  const handle = createOrderHandler({ store, fetch: http, id: () => 'order-1' });
  const send = (body, path = '/api/order', origin = 'https://devlarion.ru') => handle(new Request('https://devlarion.ru' + path, {
    method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(body),
  }), { ALLOWED_ORIGINS: 'https://devlarion.ru,https://devlarion.com', ...env }, '1.2.3.4');
  return { rows, calls, send };
}
const valid = { plan: 'start', design: 'warm', addons: ['max'], hosting: 'care', name: 'Анна', business: 'Салон в Казани', contact: '@anna', email: 'anna@example.com', lang: 'ru' };

test('the price is computed on the server, not taken from the browser', () => {
  assert.deepEqual(quote({ plan: 'start', addons: ['max', 'unknown'], hosting: 'care' }), { plan: 'start', once: 17980, monthly: 1490, addons: ['max'], hosting: 'care' });
  assert.equal(quote({ plan: 'company' }), null);
  assert.deepEqual(quote({ plan: 'business', addons: ['max'] }).addons, [], 'MAX is already part of Business');
});

test('an order without payment keys is stored and sent to the owner', async () => {
  const { rows, calls, send } = setup({ TELEGRAM_BOT_TOKEN: 't', OWNER_CHAT_ID: '1' });
  const response = await send({ ...valid, once: 1 });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).paymentUrl, '');
  assert.equal(rows[0].once, 17980);
  assert.match(JSON.parse(calls.at(-1).init.body).text, /Новый заказ/);
});

test('with YooKassa keys the visitor gets a payment link and the webhook marks it paid', async () => {
  const { rows, send } = setup({ YOOKASSA_SHOP_ID: 's', YOOKASSA_SECRET_KEY: 'k' });
  const body = await (await send(valid)).json();
  assert.equal(body.paymentUrl, 'https://yoomoney.ru/checkout/pay_1');
  await send({ event: 'payment.succeeded', object: { id: 'pay_1' } }, '/api/order/yookassa', '');
  assert.equal(rows.filter(row => row.id === 'order-1').reduce((a, r) => ({ ...a, ...r }), {}).status, 'paid');
});

test('foreign origins and broken input are refused', async () => {
  const { send } = setup();
  assert.equal((await send(valid, '/api/order', 'https://evil.example')).status, 403);
  assert.equal((await send({ ...valid, email: 'nope' })).status, 400);
  assert.equal((await send({ ...valid, plan: 'company' })).status, 400);
});

test('foreign customers get an xRocket USDT invoice and the webhook re-reads it before marking paid', async () => {
  const rows = [];
  const store = {
    async add(order) { rows.push(order); },
    async get(id) { return rows.filter(row => row.id === id).reduce((acc, row) => ({ ...acc, ...row }), null); },
    async update(id, patch) { rows.push({ id, ...patch }); },
  };
  const calls = [];
  const http = async (url, init = {}) => {
    calls.push({ url, init });
    if (url.endsWith('/tg-invoices')) return new Response(JSON.stringify({ success: true, data: { id: 77, link: 'https://t.me/xrocket?start=inv_77' } }), { status: 200 });
    if (url.includes('/tg-invoices/77')) return new Response(JSON.stringify({ success: true, data: { id: 77, status: 'paid', payload: 'order-1' } }), { status: 200 });
    return new Response('{}', { status: 200 });
  };
  const handle = createOrderHandler({ store, fetch: http, id: () => 'order-1' });
  const env = { ALLOWED_ORIGINS: 'https://devlarion.com', XROCKET_API_KEY: 'k', RUB_PER_USD: '80' };
  const post = (path, body) => handle(new Request('https://devlarion.com' + path, { method: 'POST', headers: { origin: 'https://devlarion.com', 'content-type': 'application/json' }, body: JSON.stringify(body) }), env, '1.1.1.1');
  const result = await (await post('/api/order', { ...valid, lang: 'en' })).json();
  assert.equal(result.paymentUrl, 'https://t.me/xrocket?start=inv_77');
  const sent = JSON.parse(calls[0].init.body);
  assert.equal(sent.currency, 'USDT');
  assert.equal(sent.amount, 224.75);
  await post('/api/order/xrocket', { data: { id: 77 } });
  assert.equal(rows.filter(row => row.id === 'order-1').reduce((a, r) => ({ ...a, ...r }), {}).status, 'paid');
});
