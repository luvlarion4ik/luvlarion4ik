// Orders for the "website + bot" package. Web-standard Request in, Response out.
//   POST /api/order           create an order; returns { id, paymentUrl? }
//   POST /api/order/yookassa  YooKassa webhook; the payment is re-read from the API before it counts
// Payment providers (chosen per language, so Russian and foreign customers can pay differently):
//   PAYMENT_PROVIDER_RU=manual|yookassa   PAYMENT_PROVIDER_EN=xrocket|manual|yookassa
//   manual   = no online payment: the order reaches the owner, who sends a payment link
//   xrocket  = crypto invoice in USDT through xRocket Pay (XROCKET_API_KEY)
// Environment:
//   ALLOWED_ORIGINS=https://devlarion.ru,https://devlarion.com
//   XROCKET_API_KEY, RUB_PER_USD               (xRocket: rubles are converted to USDT at RUB_PER_USD)
//   YOOKASSA_SHOP_ID, YOOKASSA_SECRET_KEY      (without them orders still arrive, just without a payment link)
//   YOOKASSA_RECEIPT=on                        (send a 54-FZ receipt; needs online cash register in YooKassa)
//   TELEGRAM_BOT_TOKEN, OWNER_CHAT_ID          (owner notifications)
//   TELEGRAM_API_BASE=http://127.0.0.1:8088    (the server in Russia reaches Telegram through the Riga bridge)
import { quote, plans, addons, hosting, designs } from '../../content/start.mjs';

const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
});
const text = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const rub = value => (Math.round(value * 100) / 100).toFixed(2);

export function createOrderHandler({ store, fetch: http = fetch, now = () => Date.now(), id = () => crypto.randomUUID() } = {}) {
  const hits = new Map();
  const limited = ip => {
    const t = now(), recent = (hits.get(ip) ?? []).filter(at => t - at < 10 * 60 * 1000);
    recent.push(t); hits.set(ip, recent);
    return recent.length > 5;
  };

  async function notify(env, message) {
    if (!env.TELEGRAM_BOT_TOKEN || !env.OWNER_CHAT_ID) return;
    try {
      await http(String(env.TELEGRAM_API_BASE || 'https://api.telegram.org').replace(/\/+$/, '') + '/bot' + env.TELEGRAM_BOT_TOKEN + '/sendMessage', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chat_id: env.OWNER_CHAT_ID, text: message, link_preview_options: { is_disabled: true } }),
      });
    } catch (error) { console.error('telegram notify failed', error.message); }
  }

  function summary(order, head) {
    const name = (list, key) => list.find(item => item.id === key);
    const plan = name(plans, order.plan).ru.name;
    const extras = order.addons.map(key => name(addons, key).ru).join(', ');
    return [
      head, `Заказ ${order.id.slice(0, 8)} · ${plan} · дизайн «${name(designs, order.design).ru[0]}»`,
      extras && 'Доп.: ' + extras, 'Хостинг: ' + name(hosting, order.hosting).ru.name + (order.monthly ? ` (${order.monthly} ₽/мес)` : ''),
      `Сумма: ${order.once} ₽`, `${order.name}, ${order.business}`, `${order.contact} · ${order.email}`, order.notes && 'Пожелания: ' + order.notes,
    ].filter(Boolean).join('\n');
  }

  async function createPayment(env, order, returnUrl) {
    const auth = 'Basic ' + btoa(env.YOOKASSA_SHOP_ID + ':' + env.YOOKASSA_SECRET_KEY);
    const description = ('Devlarion: сайт и бот, заказ ' + order.id.slice(0, 8)).slice(0, 128);
    const body = {
      amount: { value: rub(order.once), currency: 'RUB' }, capture: true,
      confirmation: { type: 'redirect', return_url: returnUrl }, description, metadata: { orderId: order.id },
      ...(env.YOOKASSA_RECEIPT === 'on' ? { receipt: { customer: { email: order.email }, items: [{
        description: description.slice(0, 128), quantity: '1.00', amount: { value: rub(order.once), currency: 'RUB' },
        vat_code: Number(env.YOOKASSA_VAT_CODE || 1), payment_mode: 'full_payment', payment_subject: 'service',
      }] } } : {}),
    };
    const response = await http('https://api.yookassa.ru/v3/payments', {
      method: 'POST', headers: { authorization: auth, 'content-type': 'application/json', 'idempotence-key': order.id }, body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.confirmation?.confirmation_url) throw new Error('yookassa ' + response.status + ' ' + (data.description || ''));
    return { paymentId: data.id, url: data.confirmation.confirmation_url };
  }

  async function createXRocket(env, order, returnUrl) {
    const rate = Number(env.RUB_PER_USD) > 0 ? Number(env.RUB_PER_USD) : 80;
    const amount = Math.max(1, Math.round(order.once / rate * 100) / 100);
    const response = await http('https://pay.xrocket.tg/tg-invoices', {
      method: 'POST', headers: { 'Rocket-Pay-Key': env.XROCKET_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({
        amount, currency: 'USDT', numPayments: 1, description: ('Devlarion: website and bot, order ' + order.id.slice(0, 8)).slice(0, 1000),
        hiddenMessage: 'Thank you! Ilia will contact you to confirm the details.', payload: order.id, expiredIn: 3600,
        callbackUrl: returnUrl,
      }),
    });
    const data = await response.json().catch(() => ({}));
    const link = data?.data?.link;
    if (!response.ok || !data?.success || !link) throw new Error('xrocket ' + response.status);
    return { paymentId: String(data.data.id), url: link, amount };
  }

  return async function handle(request, env = {}, ip = '') {
    const url = new URL(request.url);
    const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map(item => item.trim()).filter(Boolean);
    const origin = request.headers.get('origin') || '';

    if (url.pathname.endsWith('/api/order/yookassa') && request.method === 'POST') {
      const event = await request.json().catch(() => null);
      const paymentId = event?.object?.id;
      if (!paymentId || !env.YOOKASSA_SHOP_ID) return json({ ok: true });
      // Never trust the webhook body: read the payment back from YooKassa.
      const auth = 'Basic ' + btoa(env.YOOKASSA_SHOP_ID + ':' + env.YOOKASSA_SECRET_KEY);
      const response = await http('https://api.yookassa.ru/v3/payments/' + encodeURIComponent(paymentId), { headers: { authorization: auth } });
      const payment = await response.json().catch(() => ({}));
      const orderId = payment.metadata?.orderId;
      const order = orderId && await store.get(orderId);
      if (!order || payment.status !== 'succeeded' || order.status === 'paid') return json({ ok: true });
      if (Number(payment.amount?.value) !== order.once) return json({ ok: true });
      await store.update(orderId, { status: 'paid', paidAt: new Date(now()).toISOString(), paymentId });
      await notify(env, summary(order, '✅ Оплачен заказ'));
      return json({ ok: true });
    }

    if (url.pathname.endsWith('/api/order/xrocket') && request.method === 'POST') {
      const event = await request.json().catch(() => null);
      const invoiceId = event?.data?.id ?? event?.id;
      if (!invoiceId || !env.XROCKET_API_KEY) return json({ ok: true });
      // Never trust the webhook body: read the invoice back from xRocket.
      const response = await http('https://pay.xrocket.tg/tg-invoices/' + encodeURIComponent(invoiceId), { headers: { 'Rocket-Pay-Key': env.XROCKET_API_KEY } });
      const invoice = (await response.json().catch(() => ({})))?.data;
      const orderId = invoice?.payload;
      const order = orderId && await store.get(orderId);
      if (!order || invoice.status !== 'paid' || order.status === 'paid' || String(order.paymentId) !== String(invoice.id)) return json({ ok: true });
      await store.update(orderId, { status: 'paid', paidAt: new Date(now()).toISOString() });
      await notify(env, summary(order, '✅ Оплачен заказ (крипто)'));
      return json({ ok: true });
    }

    if (!url.pathname.endsWith('/api/order')) return json({ error: 'not_found' }, 404);
    if (request.method !== 'POST') return json({ error: 'method' }, 405);
    if (allowed.length && !allowed.includes(origin)) return json({ error: 'forbidden_origin' }, 403);
    if (limited(ip)) return json({ error: 'too_many' }, 429);

    const input = await request.json().catch(() => null);
    if (!input || typeof input !== 'object') return json({ error: 'invalid' }, 400);
    const priced = quote({ plan: input.plan, addons: Array.isArray(input.addons) ? input.addons.map(String) : [], hosting: input.hosting });
    const fields = { name: text(input.name, 80), business: text(input.business, 120), contact: text(input.contact, 80), email: text(input.email, 120), notes: text(input.notes, 1000) };
    const design = designs.some(item => item.id === input.design) ? input.design : designs[0].id;
    if (!priced || !fields.name || !fields.business || !fields.contact || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(fields.email)) return json({ error: 'invalid' }, 400);

    const order = { id: id(), createdAt: new Date(now()).toISOString(), lang: input.lang === 'en' ? 'en' : 'ru', status: 'new', design, ...priced, ...fields };
    await store.add(order);

    let paymentUrl = '';
    const provider = String(order.lang === 'en' ? (env.PAYMENT_PROVIDER_EN || (env.XROCKET_API_KEY ? 'xrocket' : 'manual')) : (env.PAYMENT_PROVIDER_RU || (env.YOOKASSA_SHOP_ID ? 'yookassa' : 'manual')));
    const site = allowed.includes(origin) ? origin : (allowed[0] || 'https://devlarion.ru');
    const back = typeof input.returnUrl === 'string' && input.returnUrl.startsWith(site + '/') ? input.returnUrl : site + '/start/#thanks';
    try {
      if (provider === 'yookassa' && env.YOOKASSA_SHOP_ID && env.YOOKASSA_SECRET_KEY) {
        const payment = await createPayment(env, order, back);
        paymentUrl = payment.url;
        await store.update(order.id, { status: 'awaiting_payment', provider, paymentId: payment.paymentId });
      } else if (provider === 'xrocket' && env.XROCKET_API_KEY) {
        const payment = await createXRocket(env, order, back);
        paymentUrl = payment.url;
        await store.update(order.id, { status: 'awaiting_payment', provider, paymentId: payment.paymentId, usdt: payment.amount });
      }
    } catch (error) {
      console.error(error.message);
    }
    await notify(env, summary(order, paymentUrl ? '🧾 Новый заказ, ждёт оплаты' : '🧾 Новый заказ (без онлайн-оплаты, пришлите ссылку)'));
    return json({ id: order.id, paymentUrl });
  };
}

// Append-only JSON lines store: one file, easy to read and back up.
export function fileStore(path, fs) {
  const read = async () => (await fs.readFile(path, 'utf8').catch(() => '')).split('\n').filter(Boolean).map(line => JSON.parse(line));
  return {
    async add(order) { await fs.appendFile(path, JSON.stringify(order) + '\n'); },
    async get(id) { return (await read()).filter(row => row.id === id).reduce((acc, row) => ({ ...acc, ...row }), null); },
    async update(id, patch) { await fs.appendFile(path, JSON.stringify({ id, ...patch }) + '\n'); },
  };
}
