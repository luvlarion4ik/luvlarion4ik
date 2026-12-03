import test from 'node:test';
import assert from 'node:assert/strict';
import { createOrderHandler } from '../server/orders/handler.mjs';
import { quote } from '../content/start.mjs';

function setup(env = {}, paymentState = 'succeeded', { rejectEmoji = false } = {}) {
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
    if (rejectEmoji && url.endsWith('/sendMessage') && JSON.parse(init.body).entities) {
      return Response.json({ ok: false, error_code: 400, description: 'Bad Request: custom emoji not allowed' }, { status: 400 });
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

test('the fixed extras use catalogue rates and SEO covers indexing once', async () => {
  const { rows, calls, send } = setup({ YOOKASSA_SHOP_ID: 's', YOOKASSA_SECRET_KEY: 'k' });
  const response = await send({ ...valid, addons: ['max', 'seo', 'indexing', 'geo', 'geo'], hosting: 'none' });
  const order = await response.json();
  assert.equal(order.status, 'awaiting_payment');
  assert.deepEqual(rows[0].addons, ['max', 'seo', 'geo']);
  assert.equal(rows[0].once, 52980);
  assert.equal(rows[0].monthly, 0);
  assert.equal(JSON.parse(calls[0].init.body).amount.value, '52980.00');
});

test('custom options save a SMM quote without charging the known subtotal or duplicating a retry', async () => {
  const { rows, calls, send, status } = setup({
    YOOKASSA_SHOP_ID: 's', YOOKASSA_SECRET_KEY: 'k', XROCKET_API_KEY: 'r', TELEGRAM_BOT_TOKEN: 't', OWNER_CHAT_ID: '1',
    ORDER_TG_EMOJI: '{"quote":"5234567890123456789"}',
  }, 'succeeded', { rejectEmoji: true });
  const payload = {
    ...valid, requestId: '8b248122-dd49-4b95-a395-b21ddf4560a0', lang: 'en',
    addons: ['max', 'vk', 'seo', 'indexing', 'smm'], marketing: { channels: ['vk', 'telegram', 'vk', 'unknown'], service: 'launch' },
    once: 1, reviewRequired: false,
  };
  const result = await (await send(payload, '/api/order', 'https://devlarion.com')).json();
  assert.deepEqual(result, { id: payload.requestId, status: 'quote_requested', paymentUrl: '' });
  assert.deepEqual(await (await send(payload, '/api/order', 'https://devlarion.com')).json(), result);
  assert.deepEqual(await (await status(result.id)).json(), { status: 'quote_requested' });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].once, 32980);
  assert.equal(rows[0].reviewRequired, true);
  assert.deepEqual(rows[0].addons, ['max', 'vk', 'seo', 'smm']);
  assert.deepEqual(rows[0].marketing, { channels: ['telegram', 'vk'], service: 'launch' });
  assert.deepEqual(calls.map(call => new URL(call.url).pathname), ['/bott/sendMessage', '/bott/sendMessage']);
  const [rich, fallback] = calls.map(call => JSON.parse(call.init.body));
  assert.deepEqual(rich.entities, [{ type: 'custom_emoji', offset: 0, length: 2, custom_emoji_id: '5234567890123456789' }]);
  assert.equal(fallback.entities, undefined);
  assert.equal(fallback.text, rich.text);
  assert.match(fallback.text, /Позиции с фиксированной ценой: 32980 ₽/);
  assert.match(fallback.text, /SMM: Запуск канала\nПлощадки: Telegram, ВКонтакте/);
  assert.equal((await send({ ...payload, marketing: { service: 'monthly' } })).status, 409);
});

test('indexing alone requests a quote and unrelated marketing fields are discarded', async () => {
  const { rows, calls, send } = setup({ YOOKASSA_SHOP_ID: 's', YOOKASSA_SECRET_KEY: 'k' });
  const result = await (await send({ ...valid, addons: ['indexing'], marketing: { service: 'launch' } })).json();
  assert.equal(result.status, 'quote_requested');
  assert.equal(rows[0].once, 12990);
  assert.equal(rows[0].marketing, undefined);
  assert.deepEqual(calls, []);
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

test('provider invoices and return routes follow every storefront language', async () => {
  const orderId = '09755919-5181-4f66-94e3-71eab5d80000';
  const cases = [
    ['ru', 'https://devlarion.ru', '/start/', 'Сайт и бот', 'Спасибо'],
    ['en', 'https://devlarion.com', '/start/', 'Website and bot', 'Thank you'],
    ['es', 'https://devlarion.com', '/es/start/', 'Sitio web y bot', 'Gracias'],
    ['de', 'https://devlarion.com', '/de/start/', 'Website und Bot', 'Vielen Dank'],
    ['fr', 'https://devlarion.com', '/fr/start/', 'Site web et bot', 'Merci'],
  ];
  for (const [lang, origin, path, description, thanks] of cases) {
    for (const provider of ['xrocket', 'yookassa']) {
      const orders = [];
      let invoice;
      const store = {
        async get() { return orders[0]; },
        async add(order) { orders.push(order); },
        async update(_, patch) { Object.assign(orders[0], patch); },
      };
      const handle = createOrderHandler({ store, id: () => orderId, fetch: async (url, init) => {
        invoice = JSON.parse(init.body);
        return Response.json(provider === 'xrocket'
          ? { success: true, data: { id: 12, link: 'https://example.test/crypto' } }
          : { id: '12', confirmation: { confirmation_url: 'https://example.test/card' } });
      } });
      const env = {
        ALLOWED_ORIGINS: origin, XROCKET_API_KEY: 'test', RUB_PER_USD: '80',
        YOOKASSA_SHOP_ID: 'test', YOOKASSA_SECRET_KEY: 'test',
        [lang === 'ru' ? 'PAYMENT_PROVIDER_RU' : 'PAYMENT_PROVIDER_EN']: provider,
      };
      const result = await handle(new Request(origin + '/api/order', {
        method: 'POST', headers: { origin, 'content-type': 'application/json' },
        body: JSON.stringify({ ...valid, lang }),
      }), env);
      assert.equal((await result.json()).status, 'awaiting_payment');
      assert.equal(orders[0].lang, lang);
      assert.equal(orders[0].once, 17980);
      assert.equal(orders[0].monthly, 1490);
      assert.ok(invoice.description.includes(description));
      assert.equal(invoice.callbackUrl ?? invoice.confirmation.return_url, origin + path + '#payment=' + orderId);
      if (provider === 'xrocket') {
        assert.equal(invoice.amount, 224.75);
        assert.ok(invoice.hiddenMessage.includes(thanks));
      } else {
        assert.deepEqual(invoice.amount, { value: '17980.00', currency: 'RUB' });
      }
      const status = await handle(new Request(origin + '/api/order?status=' + orderId), env);
      assert.deepEqual(await status.json(), { status: 'awaiting_payment' });
    }
  }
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
