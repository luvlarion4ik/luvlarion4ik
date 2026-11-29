import test from 'node:test';
import assert from 'node:assert/strict';
import { createOrderHandler } from '../server/orders/handler.mjs';
import { quote } from '../content/start.mjs';

function setup(env = {}, paymentState = 'succeeded') {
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
    if (url.includes('/v3/payments/pay_1')) {
      const payment = calls.find(call => call.url.endsWith('/v3/payments'));
      const metadata = JSON.parse(payment.init.body).metadata;
      return new Response(JSON.stringify({ id: 'pay_1', status: paymentState, amount: { value: '17980.00', currency: 'RUB' }, metadata }), { status: 200 });
    }
    return new Response('{}', { status: 200 });
  };
  const handle = createOrderHandler({ store, fetch: http, id: () => 'order-1' });
  const status = orderId => handle(new Request('https://devlarion.ru/api/order?status=' + orderId), env);
  const send = (body, path = '/api/order', origin = 'https://devlarion.ru') => handle(new Request('https://devlarion.ru' + path, {
    method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(body),
  }), { ALLOWED_ORIGINS: 'https://devlarion.ru,https://devlarion.com', ...env }, '1.2.3.4');
  return { rows, calls, send, status };
}
const valid = { plan: 'start', design: 'warm', addons: ['max'], hosting: 'care', name: 'Анна', business: 'Салон в Казани', contact: '@anna', email: 'test@example.com', lang: 'ru', consent: true };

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

test('a concurrent retry retains one order and one payment link', async () => {
  const { rows, calls, send } = setup({ YOOKASSA_SHOP_ID: 's', YOOKASSA_SECRET_KEY: 'k' });
  const order = { ...valid, requestId: 'c6cc711f-e02d-4fab-8e24-1723e85cfda0' };
  const submissions = await Promise.all([send(order), send(order)]);
  assert.deepEqual(await submissions[0].json(), await submissions[1].json());
  assert.equal(rows.filter(row => row.createdAt).length, 1);
  assert.equal(calls.filter(call => call.url.endsWith('/v3/payments')).length, 1);
  assert.equal((await send({ ...order, hosting: 'none' })).status, 409);
});

test('orders require an affirmative data-processing choice', async () => {
  const { rows, send } = setup();
  assert.equal((await send({ ...valid, consent: false })).status, 400);
  assert.equal(rows.length, 0);
});

test('provider-confirmed status persists and replay updates the order once', async () => {
  const { rows, send, status } = setup({ YOOKASSA_SHOP_ID: 'shop', YOOKASSA_SECRET_KEY: 'test' });
  const requestId = 'cc1c64a2-a43c-4c07-a076-c0e6f31cb696';
  const created = await (await send({ ...valid, requestId })).json();
  assert.equal(created.status, 'awaiting_payment');
  assert.deepEqual(await (await status(requestId)).json(), { status:'awaiting_payment' });

  // Use the ID from the payment metadata in the provider fixture.
  const webhook = () => send({ event:'payment.succeeded', object:{ id:'pay_1' } }, '/api/order/yookassa', '');
  await Promise.all([webhook(), webhook()]);
  assert.equal(rows.filter(row => row.status === 'paid').length, 1);
  assert.deepEqual(await (await status(requestId)).json(), { status:'paid' });
});

test('the return state reflects a provider cancellation', async () => {
  const { send, status } = setup({ YOOKASSA_SHOP_ID:'shop', YOOKASSA_SECRET_KEY:'test' }, 'canceled');
  const requestId = '6a26ae2e-ee8d-4fca-88f4-0edea30c0e85';
  await send({ ...valid, requestId });
  await send({ event:'payment.canceled', object:{ id:'pay_1' } }, '/api/order/yookassa', '');
  assert.deepEqual(await (await status(requestId)).json(), { status:'canceled' });
});
