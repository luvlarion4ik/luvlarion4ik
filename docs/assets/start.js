/* The server recalculates the price and confirms payment status independently of the return URL. */
(() => {
  const root = document.querySelector('[data-start-order]');
  if (!root) return;
  const form = root.querySelector('form');
  const config = JSON.parse(root.querySelector('[data-start-config]').textContent);
  const ru = config.lang === 'ru';
  const locale = document.documentElement.lang || config.lang;
  const t = (rus, eng) => ru ? rus : (window.devlarionTranslate?.(eng) ?? eng);
  const status = root.querySelector('[data-start-status]');
  const pay = root.querySelector('[data-start-payment]');
  const draft = root.querySelector('[data-start-draft]');
  const reference = root.querySelector('[data-start-reference]');
  const button = form.querySelector('button[type="submit"]');
  const marketing = form.querySelector('[data-start-marketing]');
  const mobileSummary = root.querySelector('.st-mobile-summary');
  if ('ResizeObserver' in window) {
    new ResizeObserver(([entry]) => {
      root.style.setProperty('--checkout-mobile-offset', Math.ceil(entry.contentRect.height) + 12 + 'px');
    }).observe(mobileSummary);
  }
  const extraFields = [...form.querySelectorAll('.st-check')].map(label => {
    const input = label.querySelector('input');
    return { label, input, item: config.addons.find(addon => addon.id === input.value) };
  });
  const fmt = rub => {
    const region = window.devlarionRegion;
    const currency = region?.currency ?? 'RUB';
    const value = new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 }).format(rub * (region?.rate ?? 1));
    return (currency === 'RUB' ? '' : '≈ ') + value;
  };
  const byId = (list, id) => list.find(item => item.id === id);
  const chooseRadio = (name, value) => {
    const field = [...form.querySelectorAll('input[type="radio"]')].find(input => input.name === name && input.value === value);
    if (field) field.checked = true;
  };
  const preset = new URLSearchParams(location.search);
  chooseRadio('plan', preset.get('plan'));
  chooseRadio('design', preset.get('design'));
  chooseRadio('hosting', preset.get('hosting'));
  const picked = new Set(preset.getAll('addons'));
  for (const { input } of extraFields) {
    if (picked.has(input.value)) input.checked = true;
  }

  const requestedAddon = field => field.included ? field.requested : field.input.checked;

  function writePackage(url) {
    const data = new FormData(form);
    ['plan', 'design', 'hosting'].forEach(key => url.searchParams.set(key, data.get(key)));
    url.searchParams.delete('addons');
    extraFields.forEach(field => {
      if (requestedAddon(field) && !field.label.hidden) url.searchParams.append('addons', field.input.value);
    });
    return url;
  }

  const languageLinks = [...document.querySelectorAll(
    'header .site-languages [data-language-link], header .tools > a[hreflang], #commands a[hreflang]',
  )].filter(link => new URL(link.href).pathname.endsWith('/start/'));
  const packageLinks = document.querySelectorAll('a[data-plan], a[data-add-marketing]');
  const currencyKeys = ['currency', 'region'];

  function syncCurrencyLinks() {
    const current = new URLSearchParams(location.search);
    for (const link of [...languageLinks, ...packageLinks]) {
      const url = new URL(link.href);
      for (const key of currencyKeys) {
        if (current.has(key)) url.searchParams.set(key, current.get(key));
        else url.searchParams.delete(key);
      }
      link.href = url.href;
    }
  }

  function syncLanguageLinks() {
    for (const link of languageLinks) {
      const url = writePackage(new URL(link.href));
      url.hash = 'order';
      link.href = url.href;
    }
  }

  function rememberPackage() {
    const url = writePackage(new URL(location.href));
    try { history.replaceState(history.state, '', url); } catch { /* The form still works. */ }
    syncLanguageLinks();
  }

  const basePrices = document.querySelectorAll('[data-start-base-price]');
  const rubleFormat = new Intl.NumberFormat(locale, { style: 'currency', currency: 'RUB', currencyDisplay: 'code', maximumFractionDigits: 0 });
  for (const price of basePrices) price.querySelector('[data-start-base-amount]').textContent = rubleFormat.format(Number(price.dataset.startBasePrice));

  function render() {
    for (const price of basePrices) price.hidden = (window.devlarionRegion?.currency ?? 'RUB') === 'RUB';
    const initial = new FormData(form);
    const plan = byId(config.plans, initial.get('plan'));
    const host = byId(config.hosting, initial.get('hosting'));
    const design = initial.get('design');
    const selected = new Set(extraFields.filter(field => requestedAddon(field) && field.item.plans.includes(plan.id)).map(({ item }) => item.id));
    for (const field of extraFields) {
      const { label, input, item } = field;
      const allowed = item.plans.includes(plan.id);
      const included = selected.has(item.includedWith);
      field.requested = allowed && requestedAddon(field);
      field.included = included;
      label.hidden = !allowed;
      input.disabled = !allowed || included;
      input.checked = field.requested || included;
      if (item.includedWith) {
        label.querySelector('[data-addon-included]').hidden = !included;
        label.querySelector('[data-addon-price]').hidden = included;
      }
    }
    const extras = config.addons.filter(item => selected.has(item.id) && !selected.has(item.includedWith));
    const reviewRequired = extras.some(item => item.price === null);
    const showMarketing = selected.has('smm');
    marketing.hidden = marketing.disabled = !showMarketing;
    root.querySelector('[data-start-max-included]').hidden = plan.id !== 'business';

    const once = plan.price + extras.reduce((sum, item) => sum + (item.price ?? 0), 0);
    const monthly = host.price ? ' + ' + fmt(host.price) + (' ' + t('/ мес', '/ mo')) : '';
    root.dataset.review = String(reviewRequired);
    root.querySelector('[data-start-total-label]').textContent = reviewRequired
      ? t('Позиции с фиксированной ценой', 'Fixed-price items')
      : t('Разовая оплата', 'One-off total');
    root.querySelector('[data-start-quote-note]').hidden = !reviewRequired;
    button.textContent = reviewRequired ? t('Запросить смету', 'Request a quote') : t('Оформить заказ', 'Place order');
    root.querySelector('[data-start-once]').textContent = fmt(once);
    root.querySelector('[data-start-mobile-once]').textContent = reviewRequired ? t('От {amount}', 'From {amount}').replace('{amount}', () => fmt(once)) : fmt(once);
    for (const amount of root.querySelectorAll('[data-start-monthly], [data-start-mobile-monthly]')) amount.textContent = monthly;
    root.querySelector('[data-start-lines]').replaceChildren(...[
      [plan.name + ' · ' + byId(config.designs, design).name, plan.price],
      ...extras.map(a => [a.name, a.price]),
      ...(host.price ? [[host.name, host.price, true]] : []),
    ].map(([name, price, monthly]) => {
      const line = document.createElement('li');
      const label = document.createElement('span');
      const amount = document.createElement('b');
      label.textContent = name;
      amount.textContent = price === null ? t('По смете', 'By quote') : fmt(price) + (monthly ? t('/мес', '/mo') : '');
      line.append(label, amount);
      return line;
    }));
    const data = new FormData(form);
    return {
      plan, design, hosting: host.id, addons: extras.map(item => item.id), once, monthly: host.price, reviewRequired,
      ...(showMarketing ? { marketing: { service: data.get('marketing-service'), channels: data.getAll('marketing-channels') } } : {}),
    };
  }

  const amounts = root.querySelectorAll('.st-sum, .st-mobile-summary > p');
  let directSelection = false;
  root.addEventListener('pointerup', event => {
    directSelection = Boolean(event.target.closest('.st-option, .st-check'));
  });
  root.addEventListener('keydown', () => { directSelection = false; });
  root.addEventListener('change', event => {
    const old = root.querySelector('[data-start-once]').textContent;
    render();
    if (['plan', 'design', 'hosting', 'addons'].includes(event.target.name)) rememberPackage();
    if (directSelection && old !== root.querySelector('[data-start-once]').textContent &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      amounts.forEach(amount => {
        amount.getAnimations().forEach(animation => animation.cancel());
        amount.animate([{opacity:.65, transform:'translateY(3px)'}, {opacity:1, transform:'translateY(0)'}],
          {duration:145, easing:'cubic-bezier(.23,1,.32,1)'});
      });
    }
    directSelection = false;
  });
  document.addEventListener('devlarion:regionchange', () => {
    render();
    syncCurrencyLinks();
  });
  const followsInCurrentTab = event => !event.defaultPrevented && event.button === 0
    && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey;

  function showSelectedPackage() {
    render();
    rememberPackage();
    form.dispatchEvent(new Event('input', { bubbles: true }));
    if (!root.hasAttribute('tabindex')) root.tabIndex = -1;
    if (location.hash === '#order') root.scrollIntoView();
    else location.hash = 'order';
    root.focus({ preventScroll: true });
  }

  document.querySelectorAll('a[data-plan]').forEach(link => link.addEventListener('click', event => {
    if (!followsInCurrentTab(event)) return;
    event.preventDefault();
    chooseRadio('plan', link.dataset.plan);
    showSelectedPackage();
  }));
  document.querySelector('[data-add-marketing]').addEventListener('click', event => {
    if (!followsInCurrentTab(event)) return;
    event.preventDefault();
    extraFields.find(({ item }) => item.id === 'smm').input.checked = true;
    showSelectedPackage();
  });
  render();
  if (['plan', 'design', 'hosting', 'addons'].some(key => preset.has(key))) syncLanguageLinks();
  syncCurrencyLinks();

  button.disabled = false;
  let attempt;
  form.addEventListener('input', () => {
    pay.hidden = draft.hidden = reference.hidden = true;
    if (!button.disabled) status.textContent = '';
  });
  function telegramDraft(order, fields) {
    const lines = [
      t('Заказ: сайт и бот', 'Order: website and bot'),
      (t('Тариф', 'Plan') + ': ') + order.plan.name + ', ' + (t('дизайн', 'design') + ': ') + byId(config.designs, order.design).name,
      ...(order.addons.length ? [(t('Доп.', 'Extras') + ': ') + config.addons.filter(a => order.addons.includes(a.id)).map(a => a.name).join(', ')] : []),
      ...(order.marketing ? [
        'SMM: ' + byId(config.marketingServices, order.marketing.service).name,
        ...(order.marketing.channels.length ? [t('Площадки', 'Channels') + ': ' + order.marketing.channels.map(id => byId(config.marketingChannels, id).name).join(', ')] : []),
      ] : []),
      (t('Хостинг', 'Hosting') + ': ') + byId(config.hosting, order.hosting).name,
      (order.reviewRequired ? t('Фиксированные позиции', 'Fixed-price items') : t('Итого', 'Total')) + ': ' + fmt(order.once) + (order.monthly ? ' + ' + fmt(order.monthly) + t('/мес', '/mo') : ''),
      fields.get('name') + ', ' + fields.get('business'), fields.get('contact') + ', ' + fields.get('email'),
      ...(fields.get('notes') ? [fields.get('notes')] : []),
    ];
    return root.dataset.telegram + '?text=' + encodeURIComponent(lines.join('\n'));
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled || !form.reportValidity()) return;
    const order = render();
    const fields = new FormData(form);
    const data = JSON.stringify({
      lang: config.lang, plan: order.plan.id, design: order.design, addons: order.addons, hosting: order.hosting,
      ...(order.marketing ? { marketing: order.marketing } : {}),
      name: fields.get('name'), business: fields.get('business'), contact: fields.get('contact'),
      email: fields.get('email'), notes: fields.get('notes'), consent: fields.has('agree'),
    });
    if (attempt?.data !== data) attempt = { data, id: crypto.randomUUID() };
    const requestId = attempt.id;
    button.disabled = true;
    const fieldsInProgress = form.querySelectorAll('.st-group');
    fieldsInProgress.forEach(fieldset => { fieldset.inert = true; });
    pay.hidden = draft.hidden = reference.hidden = true;
    status.textContent = t('Создаём заказ…', 'Creating your order…');
    try {
      const response = await fetch(config.endpoint, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...JSON.parse(data), requestId }),
        signal: AbortSignal.timeout(20000),
      });
      const result = await response.json();
      if (!response.ok || !result.id) throw new Error('order');
      if (!attempt.reported) {
        attempt.reported = true;
        document.dispatchEvent(new CustomEvent('bureau-goal', {detail: 'start_order_created'}));
      }
      reference.href = '#payment=' + encodeURIComponent(result.id);
      reference.textContent = t('Статус заказа {id}', 'Order status {id}').replace('{id}', () => result.id.slice(0, 8));
      reference.hidden = false;
      if (result.status === 'paid') {
        status.textContent = t('Оплата подтверждена.', 'Payment confirmed.');
      } else if (result.status === 'quote_requested') {
        status.textContent = t('Заявка на смету принята. Согласуем стоимость и сроки до оплаты.', 'Quote requested. We’ll agree the price and timing with you before payment.');
      } else if (result.status === 'canceled') {
        status.textContent = t('Платёж отменён. Измените заказ или запросите новую ссылку.', 'This payment was cancelled. Edit the order or request a new link.');
        draft.href = telegramDraft(order, fields);
        draft.hidden = false;
      } else if (result.paymentUrl && new URL(result.paymentUrl).protocol === 'https:') {
        pay.href = result.paymentUrl;
        pay.hidden = false;
        status.textContent = t('Заказ создан. Ссылка на оплату готова.', 'Order created. Your payment link is ready.');
      } else if (result.status === 'awaiting_payment') {
        status.textContent = t('Заказ ожидает подтверждения оплаты.', 'The order is awaiting payment confirmation.');
      } else {
        status.textContent = t('Заказ принят. Илья свяжется с вами и пришлёт ссылку на оплату.', 'Order received. Ilia will contact you with a payment link.');
      }
    } catch {
      status.textContent = t('Статус заказа не удалось получить. Повторите попытку или свяжитесь с Ильёй в Telegram.', 'We could not check the order. Retry or contact Ilia on Telegram.');
      draft.href = telegramDraft(order, fields);
      draft.hidden = false;
    } finally {
      fieldsInProgress.forEach(fieldset => { fieldset.inert = false; });
      button.disabled = false;
    }
  });

  const returned = document.querySelector('[data-start-return]');
  const resultStatus = returned.querySelector('[data-start-return-status]');
  const refresh = returned.querySelector('[data-start-refresh]');
  let paymentId = '';
  async function checkStatus() {
    const checkedId = paymentId;
    refresh.disabled = true;
    returned.dataset.state = 'loading';
    resultStatus.textContent = t('Проверяем статус…', 'Checking status…');
    const messages = {
      paid: t('Оплата подтверждена.', 'Payment confirmed.'),
      canceled: t('Платёж отменён. Свяжитесь с Ильёй, чтобы получить новую ссылку.', 'Payment cancelled. Contact Ilia for a new link.'),
      new: t('Заказ оформлен. Ссылка на оплату ещё не выдана.', 'Order received. A payment link has yet to be issued.'),
      quote_requested: t('Заявка на смету принята. Стоимость и сроки согласуем до оплаты.', 'Quote requested. We’ll agree the price and timing before payment.'),
      awaiting_payment: t('Платёж ещё ожидает подтверждения. Проверьте статус чуть позже.', 'Payment is awaiting confirmation. Check again shortly.'),
    };
    try {
      const response = await fetch(config.endpoint + '?status=' + encodeURIComponent(checkedId), { signal: AbortSignal.timeout(8000) });
      const result = await response.json();
      if (!response.ok || !Object.hasOwn(messages, result.status)) throw new Error('status');
      if (paymentId === checkedId) {
        returned.dataset.state = result.status;
        resultStatus.textContent = messages[result.status];
      }
    } catch {
      if (paymentId === checkedId) {
        returned.dataset.state = 'error';
        resultStatus.textContent = t('Статус недоступен. Проверьте его снова или свяжитесь с Ильёй.', 'Status is unavailable. Check again or contact Ilia.');
      }
    } finally {
      if (paymentId === checkedId) refresh.disabled = false;
    }
  }
  function showReturn() {
    paymentId = location.hash.startsWith('#payment=') ? location.hash.slice(9) : '';
    returned.hidden = !paymentId && location.hash !== '#thanks';
    if (returned.hidden) return;
    refresh.hidden = !paymentId;
    returned.dataset.state = 'neutral';
    returned.scrollIntoView({ block: 'start', behavior: 'instant' });
    returned.focus({ preventScroll: true });
    if (paymentId) {
      void checkStatus();
    } else {
      resultStatus.textContent = t('Проверить оплату по этой ссылке нельзя. Статус можно уточнить у Ильи.', 'Contact Ilia to check payment from this return link.');
    }
  }
  refresh.addEventListener('click', checkStatus);
  window.addEventListener('hashchange', showReturn);
  showReturn();
})();
