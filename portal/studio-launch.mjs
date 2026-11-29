import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { request as httpRequest } from 'node:http';
import { join } from 'node:path';
import { isStudioPublicationSlug } from './studio-published-site.mjs';

const projectId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const paymentId = /^[A-Za-z0-9_-]{1,80}$/;
const maxRetryMs = 23 * 60 * 60_000;
const catalogBase = {
  single: 3990, multiple: 6990, platform: 1490, cap: 11990, seo: 4990, indexing: 2990,
  platforms: ['telegram', 'vk', 'max'], trialDays: [3, 7],
};

export const studioLaunchRoute = /^\/api\/studio\/launch\/([0-9a-f-]{36})(?:\/(trial|checkout|refresh|publish))?$/;
export const studioPublicationRoute = /^\/internal\/studio\/published\/([a-z0-9-]{3,50})$/;

export class StudioLaunchError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function monthAfter(timestamp) {
  const date = new Date(timestamp);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + 1);
  const endOfMonth = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, endOfMonth));
  return date.toISOString();
}

function rubleValue(amount) { return `${amount}.00`; }

function confirmationUrl(payment) {
  try {
    const url = new URL(payment.confirmation?.confirmation_url);
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port
      && ['yookassa.ru', 'yoomoney.ru'].some(domain => url.hostname === domain || url.hostname.endsWith('.' + domain))) return url.href;
  } catch { /* Some provider statuses have no redirect. */ }
  return null;
}

export function createStudioPaymentProvider(env, fetchImpl = fetch) {
  const shopId = env.YOOKASSA_SHOP_ID?.trim();
  const secret = env.YOOKASSA_SECRET_KEY?.trim();
  const receiptMode = env.PORTAL_STUDIO_RECEIPTS;
  const vatCode = Number(env.PORTAL_STUDIO_RECEIPT_VAT_CODE);
  if (env.PORTAL_STUDIO_CHECKOUT !== '1' || !shopId || !secret) return null;
  if (receiptMode !== 'external' && !(receiptMode === 'yookassa' && Number.isInteger(vatCode) && vatCode >= 1 && vatCode <= 12)) return null;
  const authorization = 'Basic ' + Buffer.from(`${shopId}:${secret}`).toString('base64');
  async function request(path, init = {}) {
    try {
      const response = await fetchImpl(`https://api.yookassa.ru/v3/payments${path}`, {
        ...init, headers: { Authorization: authorization, ...init.headers },
        signal: AbortSignal.timeout(7_000), redirect: 'error',
      });
      if (!response.ok) throw new Error('Payment API rejected request');
      return await response.json();
    } catch {
      throw new StudioLaunchError(502, 'ЮKassa временно недоступна. Повторите проверку через минуту.');
    }
  }
  return {
    receiptEmailRequired: receiptMode === 'yookassa',
    testPayments: env.PORTAL_STUDIO_PAYMENTS_TEST === '1' && env.PORTAL_DEV === '1',
    create(order, project, returnUrl) {
      const amount = { value: rubleValue(order.quote.total), currency: 'RUB' };
      const body = {
        amount, capture: true, description: 'Подписка DevLarion Studio',
        confirmation: { type: 'redirect', return_url: returnUrl },
        metadata: { studioOrder: order.key, projectId: project },
      };
      if (receiptMode === 'yookassa') body.receipt = {
        customer: { email: order.email },
        items: [
          { description: 'Подписка DevLarion Studio за месяц', quantity: '1.00', amount: { value: rubleValue(order.quote.monthly), currency: 'RUB' }, vat_code: vatCode, payment_mode: 'full_payment', payment_subject: 'service' },
          ...(order.quote.oneTime ? [{ description: 'Подготовка и отправка сайта на индексацию', quantity: '1.00', amount: { value: rubleValue(order.quote.oneTime), currency: 'RUB' }, vat_code: vatCode, payment_mode: 'full_payment', payment_subject: 'service' }] : []),
        ],
      };
      return request('', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotence-Key': order.key }, body: JSON.stringify(body) });
    },
    read(id) { return request('/' + encodeURIComponent(id)); },
  };
}

export function createStudioTrialStarter(studio, runtime) {
  const upstream = new URL(runtime);
  if (upstream.protocol !== 'http:' || !['127.0.0.1', '[::1]'].includes(upstream.hostname) || upstream.origin !== runtime) {
    throw new Error('PORTAL_STUDIO_RUNTIME must be an HTTP loopback origin.');
  }
  return async function startTrial(project, days) {
    if (!project.name.trim()) throw new StudioLaunchError(422, 'Укажите название проекта в редакторе перед пробным запуском.');
    try {
      const body = JSON.stringify({ project, days });
      const [status, trial] = await new Promise((resolve, reject) => {
        const request = httpRequest(new URL('/api/studio/trials', upstream), {
          method: 'POST', headers: { Host: new URL(studio).host, Origin: studio, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
          signal: AbortSignal.timeout(7_000),
        }, async response => {
          try {
            const chunks = [];
            let length = 0;
            for await (const chunk of response) {
              length += chunk.length;
              if (length > 4096) throw new Error('Invalid trial response');
              chunks.push(chunk);
            }
            resolve([response.statusCode, JSON.parse(Buffer.concat(chunks).toString('utf8'))]);
          } catch (error) { reject(error); }
        });
        request.on('error', reject);
        request.end(body);
      });
      if (status === 422 || status === 400) throw new StudioLaunchError(422, 'Проверьте название и содержание проекта в редакторе.');
      if (status !== 201 || !projectId.test(trial.id || '') || !Number.isFinite(Date.parse(trial.expiresAt))) throw new Error('Invalid trial');
      return { id: trial.id, expiresAt: trial.expiresAt };
    } catch (error) {
      if (error instanceof StudioLaunchError) throw error;
      throw new StudioLaunchError(503, 'Пробный запуск временно недоступен. Попробуйте ещё раз.');
    }
  };
}

export function createStudioLaunch({ directory, projectStore, studioOrigin, cabinetUrl, domain, provider = null, startTrial, clock = Date.now }) {
  const site = new URL(studioOrigin);
  const domainSuffix = domain === site.hostname && site.protocol === 'https:' ? domain : undefined;
  const catalog = { ...catalogBase, domainSuffix: domainSuffix ?? site.hostname };
  const file = join(directory, 'launches.json');
  const running = new Map();
  let writing = Promise.resolve();

  async function read() {
    try { return JSON.parse(await readFile(file, 'utf8')); }
    catch (error) { if (error.code === 'ENOENT') return {}; throw error; }
  }

  function change(key, work) {
    const action = writing.then(async () => {
      const all = await read();
      const before = all[key];
      const next = work(before, all);
      if (next === before) return before;
      all[key] = next;
      await mkdir(directory, { recursive: true, mode: 0o700 });
      const temporary = `${file}.${randomUUID()}.tmp`;
      try {
        await writeFile(temporary, JSON.stringify(all), { mode: 0o600, flag: 'wx' });
        await rename(temporary, file);
      } finally {
        await unlink(temporary).catch(error => { if (error.code !== 'ENOENT') throw error; });
      }
      return next;
    });
    writing = action.catch(() => {});
    return action;
  }

  async function serialize(key, work) {
    if (running.has(key)) throw new StudioLaunchError(409, 'Запуск уже обрабатывается. Подождите несколько секунд.');
    const action = Promise.resolve().then(work);
    running.set(key, action);
    try { return await action; } finally { running.delete(key); }
  }

  const active = subscription => subscription && Date.parse(subscription.activeUntil) > clock();
  const publicationUrl = slug => `https://${slug}.${domainSuffix}/`;
  const empty = (owner, id) => ({ owner, id, trials: {} });
  const unsettled = checkout => checkout && ['creating', 'pending'].includes(checkout.status);

  function expose(record, project) {
    const { lastTrial, subscription, checkout } = record;
    const trials = Object.entries(record.trials).map(([product, trial]) => ({ ...trial, product, url: new URL(`/?trial=${trial.id}`, site).href }));
    const trial = trials.find(entry => entry.product === lastTrial) ?? null;
    return {
      catalog, project, checkoutEnabled: Boolean(provider && (!project.products.includes('site') || domainSuffix)),
      receiptEmailRequired: Boolean(provider?.receiptEmailRequired),
      launch: {
        trial, trials,
        subscription: subscription ? {
          slug: subscription.slug, activeUntil: subscription.activeUntil,
          publishedUrl: active(subscription) && subscription.slug && domainSuffix ? publicationUrl(subscription.slug) : null,
          seo: subscription.seo, indexing: subscription.indexing, platforms: subscription.platforms, products: subscription.products || [],
        } : null,
        checkout: checkout ? { status: checkout.status, confirmationUrl: checkout.confirmationUrl || null, quote: checkout.quote } : null,
      },
    };
  }

  function configuration(body, products, subscription) {
    const siteSelected = products.includes('site');
    const hasSlugField = typeof body?.slug === 'string' || (!siteSelected && body?.slug === undefined);
    if (!hasSlugField || typeof body?.seo !== 'boolean' || typeof body.indexing !== 'boolean' || !Array.isArray(body.platforms)) {
      throw new StudioLaunchError(422, 'Проверьте варианты запуска.');
    }
    const botSelected = products.includes('bot');
    const slug = (body.slug ?? '').trim().toLowerCase();
    if (siteSelected ? !isStudioPublicationSlug(slug) : Boolean(slug || body.seo || body.indexing)) {
      throw new StudioLaunchError(422, 'Укажите доступный поддомен сайта: от 3 до 50 латинских символов, цифр или дефисов.');
    }
    if (subscription?.slug && subscription.slug !== slug) throw new StudioLaunchError(409, 'Адрес действующей подписки уже закреплён за проектом.');
    const platforms = [...new Set(body.platforms)];
    if (platforms.length !== body.platforms.length || platforms.some(platform => !catalog.platforms.includes(platform))
      || (botSelected ? !platforms.length : platforms.length > 0)) throw new StudioLaunchError(422, 'Выберите платформы бота.');
    const monthly = Math.min(catalog.cap, (products.length === 1 ? catalog.single : catalog.multiple) + Math.max(0, platforms.length - 1) * catalog.platform) + (body.seo ? catalog.seo : 0);
    const oneTime = body.indexing && !subscription?.indexing ? catalog.indexing : 0;
    return { slug, seo: body.seo, indexing: Boolean(body.indexing || subscription?.indexing), platforms, quote: { monthly, oneTime, total: monthly + oneTime } };
  }

  async function openPayment(key, record) {
    const order = record.checkout;
    if (order.status !== 'creating') return record;
    if (clock() - order.createdAt >= maxRetryMs) throw new StudioLaunchError(409, 'Проверка незавершённой оплаты требует помощи команды Studio.');
    const back = new URL(cabinetUrl);
    back.searchParams.set('launch', record.id);
    back.hash = 'studio-projects';
    const payment = await provider.create(order, record.id, back.href);
    if (!paymentId.test(payment?.id || '')) throw new StudioLaunchError(502, 'ЮKassa вернула неполные данные платежа. Попробуйте проверить его позже.');
    const { email, ...stored } = order;
    return change(key, value => ({ ...value, checkout: {
      ...stored, paymentId: payment.id, status: payment.status === 'canceled' ? 'canceled' : 'pending', confirmationUrl: confirmationUrl(payment),
    }}));
  }

  async function refreshPayment(key, record) {
    if (!unsettled(record.checkout)) return record;
    const current = await openPayment(key, record);
    const order = current.checkout;
    if (order.status !== 'pending') return current;
    const payment = await provider.read(order.paymentId);
    if (payment?.id !== order.paymentId || payment.metadata?.studioOrder !== order.key || payment.metadata?.projectId !== record.id
      || payment.amount?.currency !== 'RUB' || payment.amount?.value !== rubleValue(order.quote.total)
      || (provider.testPayments ? payment.test !== true : payment.test !== false)) {
      throw new StudioLaunchError(409, 'Не удалось сверить платёж с заказом. Напишите команде Studio.');
    }
    if (payment.status === 'canceled') return change(key, value => ({ ...value, checkout: { ...order, status: 'canceled', confirmationUrl: null } }));
    if (payment.status !== 'succeeded' || payment.paid !== true) return current;
    const now = clock();
    const activeUntil = monthAfter(Math.max(now, Date.parse(current.subscription?.activeUntil) || now));
    const { slug, seo, indexing, platforms, products } = order;
    // Renewing an existing address should not undo edits explicitly published while payment was pending.
    const previous = slug && current.subscription?.slug === slug && current.subscription.project ? current.subscription : null;
    return change(key, value => ({ ...value, subscription: {
      slug, seo, indexing, platforms, products, project: previous?.project ?? order.project,
      name: previous?.name ?? order.name, activeUntil, updatedAt: previous?.updatedAt ?? new Date(now).toISOString(),
    },
      checkout: { ...order, project: undefined, status: 'succeeded', confirmationUrl: null } }));
  }

  async function access(owner, id, action, body, allowed) {
    if (!projectId.test(id)) throw new StudioLaunchError(404, 'Этот проект не найден в вашем аккаунте.');
    const key = createHash('sha256').update(JSON.stringify([owner, id])).digest('hex');
    const saved = await projectStore.read(owner, id);
    if (!saved || !allowed()) throw new StudioLaunchError(404, 'Этот проект не найден в вашем аккаунте.');
    const draft = saved.draft;
    const products = [...new Set([...draft.session.products, draft.product])];
    const project = { id, products, name: draft.project.name.trim() || draft.session.bot.name.trim() || draft.session.mini.name.trim() || 'Без названия' };
    if (!action) return expose((await read())[key] || empty(owner, id), project);

    return serialize(key, async () => {
      let record = (await read())[key] || empty(owner, id);
      if (!allowed()) throw new StudioLaunchError(401, 'Войдите в кабинет, чтобы продолжить запуск.');
      if (action === 'trial') {
        const { product, days } = body || {};
        if (!catalog.trialDays.includes(days) || !['site', 'mini'].includes(product) || !products.includes(product)) {
          throw new StudioLaunchError(422, 'Выберите срок и сайт или мини-приложение из этого проекта.');
        }
        const trial = record.trials[product] || await startTrial(product === 'site' ? draft.project : draft.session.mini, days);
        record = await change(key, value => ({ ...(value || record), trials: { ...record.trials, [product]: trial }, lastTrial: product }));
        return expose(record, project);
      }
      if (action === 'publish') {
        const subscription = record.subscription;
        if (!active(subscription) || !subscription.slug || !domainSuffix || !products.includes('site')) {
          throw new StudioLaunchError(403, 'Для публикации изменений нужна действующая подписка сайта.');
        }
        if (!draft.project.name.trim()) throw new StudioLaunchError(422, 'Укажите название сайта в редакторе.');
        record = await change(key, value => JSON.stringify(subscription.project) === JSON.stringify(draft.project) ? value : {
          ...value, subscription: { ...subscription, project: draft.project, name: project.name, updatedAt: new Date(clock()).toISOString() },
        });
        return expose(record, project);
      }
      if (!provider || (action === 'checkout' && products.includes('site') && !domainSuffix)) {
        throw new StudioLaunchError(503, 'Подписка пока недоступна для оплаты. Пробный запуск остаётся бесплатным.');
      }
      if (action === 'refresh') return expose(await refreshPayment(key, record), project);
      if (unsettled(record.checkout)) return expose(await openPayment(key, record), project);
      if ((body?.renewFrom ?? null) !== (record.subscription?.activeUntil ?? null)) return expose(record, project);
      const settings = configuration(body, products, record.subscription);
      const email = provider.receiptEmailRequired && typeof body.email === 'string' ? body.email.trim() : '';
      if (provider.receiptEmailRequired && (email.length > 254 || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email))) {
        throw new StudioLaunchError(422, 'Укажите действующий email для чека.');
      }
      if (products.includes('site') && !draft.project.name.trim()) throw new StudioLaunchError(422, 'Укажите название сайта перед оплатой.');
      record = await change(key, (value, all) => {
        const occupied = settings.slug && Object.entries(all).some(([other, entry]) => other !== key
          && (entry.subscription?.slug === settings.slug || (unsettled(entry.checkout) && entry.checkout.slug === settings.slug)));
        if (occupied) throw new StudioLaunchError(409, 'Этот поддомен уже занят. Выберите другой.');
        return { ...(value || record), checkout: { ...settings, email, products, name: project.name, project: products.includes('site') ? draft.project : null,
          key: randomUUID(), createdAt: clock(), status: 'creating', confirmationUrl: null } };
      });
      return expose(await openPayment(key, record), project);
    });
  }

  async function readPublic(slug) {
    if (!domainSuffix || !isStudioPublicationSlug(slug)) return null;
    const record = Object.values(await read()).find(entry => entry.subscription?.slug === slug);
    const subscription = record?.subscription;
    if (!subscription?.project || !active(subscription)) return null;
    const { project, activeUntil, updatedAt } = subscription;
    return { slug, project, activeUntil, updatedAt, canonicalUrl: publicationUrl(slug) };
  }

  async function listForAdmin() {
    return Object.values(await read()).filter(entry => entry.subscription).map(({ owner, id, subscription }) => ({
      clientId: owner, projectId: id, slug: subscription.slug, activeUntil: subscription.activeUntil,
      name: subscription.name || subscription.project?.name || 'Проект Studio',
      publishedUrl: active(subscription) && subscription.slug && domainSuffix ? publicationUrl(subscription.slug) : null,
      seo: subscription.seo, indexing: subscription.indexing, platforms: subscription.platforms,
      products: subscription.products || [],
    }));
  }

  return { access, readPublic, listForAdmin };
}
