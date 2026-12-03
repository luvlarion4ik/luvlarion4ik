// Orders for the "website + bot" package. Web-standard Request in, Response out.
//   POST /api/order           create an order; returns { id, paymentUrl, status }
//   GET  /api/order?status=ID check anonymous payment state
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
import { quote, orderLanguage, plans, addons, hosting, designs } from '../../content/start.mjs';
import { marketingChannels, marketingServices, normalizeMarketing } from '../../content/package-offer.mjs';

const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
});
const text = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const rub = value => (Math.round(value * 100) / 100).toFixed(2);
const orderIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const invoiceText = {
  ru: ['Сайт и бот, заказ', 'Спасибо! Илья свяжется с вами и уточнит детали.'],
  en: ['Website and bot, order', 'Thank you! Ilia will contact you to confirm the details.'],
  es: ['Sitio web y bot, pedido', 'Gracias. Ilia se pondrá en contacto contigo para confirmar los detalles.'],
  de: ['Website und Bot, Bestellung', 'Vielen Dank! Ilia meldet sich bei Ihnen, um die Einzelheiten abzustimmen.'],
  fr: ['Site web et bot, commande', 'Merci ! Ilia vous contactera pour confirmer les détails.'],
};
const invoiceDescription = order => 'Devlarion · ' + invoiceText[order.lang][0] + ' ' + order.id.slice(0, 8);
const notificationIcons = { order: '🧾', quote: '📝', paid: '✅' };
const responseFor = order => json({
  id: order.id,
  paymentUrl: order.status === 'awaiting_payment' ? order.paymentUrl || '' : '',
  status: order.status,
});

export function createOrderHandler({ store, fetch: http = fetch, now = () => Date.now(), id = () => crypto.randomUUID() } = {}) {
  const hits = new Map();
  const writes = new Map();
  async function serialize(orderId, operation) {
    const previous = writes.get(orderId) ?? Promise.resolve();
    const current = previous.catch(() => {}).then(operation);
    writes.set(orderId, current);
    try { return await current; }
    finally { if (writes.get(orderId) === current) writes.delete(orderId); }
  }
  const limited = ip => {
    const t = now(), recent = (hits.get(ip) ?? []).filter(at => t - at < 10 * 60 * 1000);
    recent.push(t); hits.set(ip, recent);
    return recent.length > 5;
  };

  async function notify(env, kind, message) {
    if (!env.TELEGRAM_BOT_TOKEN || !env.OWNER_CHAT_ID) return;
    const icon = notificationIcons[kind];
    let emojiId;
    try { emojiId = JSON.parse(env.ORDER_TG_EMOJI || '{}')?.[kind]; } catch { /* Use the standard emoji. */ }
    const entity = typeof emojiId === 'string' && /^\d{5,25}$/.test(emojiId)
      ? { type: 'custom_emoji', offset: 0, length: icon.length, custom_emoji_id: emojiId } : null;
    const body = { chat_id: env.OWNER_CHAT_ID, text: icon + ' ' + message, link_preview_options: { is_disabled: true } };
    const endpoint = String(env.TELEGRAM_API_BASE || 'https://api.telegram.org').replace(/\/+$/, '') + '/bot' + env.TELEGRAM_BOT_TOKEN + '/sendMessage';
    const send = entities => http(endpoint, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify(entities ? { ...body, entities } : body), signal: AbortSignal.timeout(5000),
    });
    try {
      let response = await send(entity ? [entity] : null);
      if (response.status === 400 && entity) {
        const failure = await response.json().catch(() => null);
        if (failure?.ok === false && failure.error_code === 400 && /custom[ _-]+emoji|tg-emoji/i.test(failure.description || '')) {
          response = await send(null);
        }
      }
      if (!response.ok) console.error('Order notification failed:', response.status);
    } catch { console.error('Order notification failed'); }
  }

  function summary(order, head) {
    const name = (list, key) => list.find(item => item.id === key);
    const plan = name(plans, order.plan).ru.name;
    const extras = order.addons.map(key => {
      const addon = name(addons, key);
      return addon ? addon.ru + (addon.price === null ? ' (по смете)' : '') : key;
    }).join(', ');
    const marketing = order.marketing && normalizeMarketing(order.marketing);
    return [
      head, `Заказ ${order.id.slice(0, 8)} · ${plan} · дизайн «${name(designs, order.design).ru[0]}»`,
      extras && 'Доп.: ' + extras, 'Хостинг: ' + name(hosting, order.hosting).ru.name + (order.monthly ? ` (${order.monthly} ₽/мес)` : ''),
      marketing && 'SMM: ' + name(marketingServices, marketing.service).ru[0],
      marketing?.channels.length ? 'Площадки: ' + marketing.channels.map(id => name(marketingChannels, id).ru).join(', ') : '',
      `${order.reviewRequired ? 'Позиции с фиксированной ценой' : 'Сумма'}: ${order.once} ₽`, `${order.name}, ${order.business}`, `${order.contact} · ${order.email}`, order.notes && 'Пожелания: ' + order.notes,
    ].filter(Boolean).join('\n');
  }

  async function createPayment(env, order, returnUrl) {
    const auth = 'Basic ' + btoa(env.YOOKASSA_SHOP_ID + ':' + env.YOOKASSA_SECRET_KEY);
    const description = invoiceDescription(order);
    const body = {
      amount: { value: rub(order.once), currency: 'RUB' }, capture: true,
      confirmation: { type: 'redirect', return_url: returnUrl }, description, metadata: { orderId: order.id },
      ...(env.YOOKASSA_RECEIPT === 'on' ? { receipt: { customer: { email: order.email }, items: [{
        description: description.slice(0, 128), quantity: '1.00', amount: { value: rub(order.once), currency: 'RUB' },
        vat_code: Number(env.YOOKASSA_VAT_CODE || 1), payment_mode: 'full_payment', payment_subject: 'service',
      }] } } : {}),
    };
    const response = await http('https://api.yookassa.ru/v3/payments', {
      method: 'POST', headers: { authorization: auth, 'content-type': 'application/json', 'idempotence-key': order.id }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.id || !data.confirmation?.confirmation_url) throw new Error('yookassa ' + response.status);
    return { paymentId: data.id, url: data.confirmation.confirmation_url };
  }

  async function createXRocket(env, order, returnUrl) {
    const rate = Number(env.RUB_PER_USD) > 0 ? Number(env.RUB_PER_USD) : 80;
    const amount = Math.max(1, Math.round(order.once / rate * 100) / 100);
    const response = await http('https://pay.xrocket.tg/tg-invoices', {
      method: 'POST', headers: { 'Rocket-Pay-Key': env.XROCKET_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({
        amount, currency: 'USDT', numPayments: 1, description: invoiceDescription(order),
        hiddenMessage: invoiceText[order.lang][1], payload: order.id, expiredIn: 3600,
        callbackUrl: returnUrl,
      }),
      signal: AbortSignal.timeout(10000),
    });
    const data = await response.json().catch(() => ({}));
    const link = data?.data?.link;
    if (!response.ok || !data?.success || !data.data?.id || !link) throw new Error('xrocket ' + response.status);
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
      const response = await http('https://api.yookassa.ru/v3/payments/' + encodeURIComponent(paymentId), {
        headers: { authorization: auth }, signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) return json({ error: 'provider_unavailable' }, 502);
      const payment = await response.json().catch(() => ({}));
      const orderId = payment.metadata?.orderId;
      if (!orderId || payment.id !== paymentId || !['succeeded', 'canceled'].includes(payment.status)) return json({ ok: true });
      return serialize(orderId, async () => {
        const order = await store.get(orderId);
        if (!order || order.status !== 'awaiting_payment' || order.provider !== 'yookassa' || order.paymentId !== paymentId ||
          payment.amount?.currency !== 'RUB' || Number(payment.amount.value) !== order.once) return json({ ok: true });
        if (payment.status === 'canceled') {
          await store.update(orderId, { status: 'canceled' });
        } else {
          await store.update(orderId, { status: 'paid', paidAt: new Date(now()).toISOString() });
          await notify(env, 'paid', summary(order, 'Оплачен заказ'));
        }
        return json({ ok: true });
      });
    }

    if (url.pathname.endsWith('/api/order/xrocket') && request.method === 'POST') {
      const event = await request.json().catch(() => null);
      const invoiceId = event?.data?.id ?? event?.id;
      if (!invoiceId || !env.XROCKET_API_KEY) return json({ ok: true });
      const response = await http('https://pay.xrocket.tg/tg-invoices/' + encodeURIComponent(invoiceId), {
        headers: { 'Rocket-Pay-Key': env.XROCKET_API_KEY }, signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) return json({ error: 'provider_unavailable' }, 502);
      const invoice = (await response.json().catch(() => ({})))?.data;
      const orderId = invoice?.payload;
      if (!orderId || invoice.status !== 'paid') return json({ ok: true });
      return serialize(orderId, async () => {
        const order = await store.get(orderId);
        if (!order || order.status !== 'awaiting_payment' || order.provider !== 'xrocket' ||
          String(order.paymentId) !== String(invoice.id)) return json({ ok: true });
        await store.update(orderId, { status: 'paid', paidAt: new Date(now()).toISOString() });
        await notify(env, 'paid', summary(order, 'Оплачен заказ (крипто)'));
        return json({ ok: true });
      });
    }

    if (!url.pathname.endsWith('/api/order')) return json({ error: 'not_found' }, 404);
    if (request.method === 'GET') {
      if ((origin && allowed.length && !allowed.includes(origin)) || request.headers.get('sec-fetch-site') === 'cross-site') {
        return json({ error: 'forbidden_origin' }, 403);
      }
      const orderId = url.searchParams.get('status') ?? '';
      const order = orderIdPattern.test(orderId) && await store.get(orderId);
      return order ? json({ status: order.status }) : json({ error: 'not_found' }, 404);
    }
    if (request.method !== 'POST') return json({ error: 'method' }, 405);
    if (allowed.length && !allowed.includes(origin)) return json({ error: 'forbidden_origin' }, 403);
    if (limited(ip)) return json({ error: 'too_many' }, 429);

    const input = await request.json().catch(() => null);
    if (!input || typeof input !== 'object') return json({ error: 'invalid' }, 400);
    const priced = quote({ plan: input.plan, addons: Array.isArray(input.addons) ? input.addons.map(String) : [], hosting: input.hosting });
    const fields = { name: text(input.name, 80), business: text(input.business, 120), contact: text(input.contact, 80), email: text(input.email, 120), notes: text(input.notes, 1000) };
    const design = designs.some(item => item.id === input.design) ? input.design : designs[0].id;
    if (!priced || !fields.name || !fields.business || !fields.contact || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(fields.email)) return json({ error: 'invalid' }, 400);

    const requestId = input.requestId;
    if (requestId !== undefined && (typeof requestId !== 'string' || !orderIdPattern.test(requestId))) {
      return json({ error: 'invalid' }, 400);
    }
    if (input.consent !== true) return json({ error: 'consent_required' }, 400);

    const orderId = requestId ?? id();
    const details = {
      lang: orderLanguage(input.lang), design, ...priced, ...fields,
      ...(priced.addons.includes('smm') ? { marketing: normalizeMarketing(input.marketing) } : {}),
    };
    return serialize(orderId, async () => {
      const existing = await store.get(orderId);
      if (existing) {
        const matches = Object.entries(details).every(([key, value]) => JSON.stringify(existing[key]) === JSON.stringify(value));
        return matches ? responseFor(existing) : json({ error: 'order_conflict' }, 409);
      }

      const createdAt = new Date(now()).toISOString();
      const order = { id: orderId, createdAt, consentAt: createdAt, status: priced.reviewRequired ? 'quote_requested' : 'new', ...details };
      await store.add(order);

      if (order.reviewRequired) {
        await notify(env, 'quote', summary(order, 'Новая заявка на смету'));
        return responseFor(order);
      }

      const provider = order.lang !== 'ru'
        ? env.PAYMENT_PROVIDER_EN || (env.XROCKET_API_KEY ? 'xrocket' : 'manual')
        : env.PAYMENT_PROVIDER_RU || (env.YOOKASSA_SHOP_ID ? 'yookassa' : 'manual');
      const site = allowed.includes(origin) ? origin : (allowed[0] || 'https://devlarion.ru');
      const back = new URL(['ru', 'en'].includes(order.lang) ? '/start/' : '/' + order.lang + '/start/', site);
      back.hash = 'payment=' + orderId;
      let payment;
      try {
        if (provider === 'yookassa' && env.YOOKASSA_SHOP_ID && env.YOOKASSA_SECRET_KEY) {
          payment = await createPayment(env, order, back.href);
        } else if (provider === 'xrocket' && env.XROCKET_API_KEY) {
          payment = await createXRocket(env, order, back.href);
        }
      } catch { console.error('Order payment link creation failed:', provider); }

      if (payment) {
        const patch = {
          status: 'awaiting_payment', provider, paymentId: payment.paymentId, paymentUrl: payment.url,
          ...(payment.amount === undefined ? {} : { usdt: payment.amount }),
        };
        await store.update(orderId, patch);
        Object.assign(order, patch);
      }
      await notify(env, 'order', summary(order, payment ? 'Новый заказ, ждёт оплаты' : 'Новый заказ (без онлайн-оплаты, пришлите ссылку)'));
      return responseFor(order);
    });
  };
}

// Append-only JSON lines store: one file, easy to read and back up.
export function fileStore(path, fs) {
  const read = async () => (await fs.readFile(path, 'utf8').catch(error => {
    if (error.code === 'ENOENT') return '';
    throw error;
  })).split('\n').filter(Boolean).map(line => JSON.parse(line));
  return {
    async add(order) { await fs.appendFile(path, JSON.stringify(order) + '\n'); },
    async get(id) { return (await read()).filter(row => row.id === id).reduce((acc, row) => ({ ...acc, ...row }), null); },
    async update(id, patch) { await fs.appendFile(path, JSON.stringify({ id, ...patch }) + '\n'); },
  };
}
